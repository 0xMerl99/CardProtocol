// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {CardDeck} from "./libraries/CardDeck.sol";
import {ICardConsumer} from "./interfaces/ICardConsumer.sol";

/// @title CardEntropy
/// @notice An immutable, permissionless commit-reveal randomness oracle
///         specialized for verifiable card draws and shuffles.
///
///         A "dealer" provider commits upfront to the tip of an off-chain
///         keccak256 hash chain. Each reveal moves one link back down that
///         chain. Because a hash chain only runs one way, nobody - not even
///         the dealer - can bias a reveal without being caught: anyone can
///         recompute keccak256(revealedValue) and check it matches the
///         provider's previous on-chain commitment. Reveal submission is
///         therefore permissionless; the Dealer keeper is just the fastest
///         relayer, not a trusted gatekeeper.
///
///         This contract intentionally contains no wagering or betting
///         logic. It only produces verifiable randomness, delivered as
///         shuffled/drawn card ids; what a consumer contract does with that
///         randomness is entirely up to it.
contract CardEntropy is ReentrancyGuard {
    /// @notice Requests are refundable once they've sat unrevealed this long.
    uint256 public constant REFUND_DELAY = 90 seconds;

    /// @notice Hard cap on cards returnable from a single request (one deck).
    uint8 public constant MAX_CARDS = CardDeck.DECK_SIZE;

    struct Provider {
        bool isRegistered;
        bytes32 currentCommitment;
        uint64 currentSequenceNumber;
        uint64 endSequenceNumber;
        uint128 feeInWei;
        uint128 accruedFees;
        address feeRecipient;
    }

    struct Request {
        address requester;
        address provider;
        uint64 sequenceNumber;
        uint32 gasLimit;
        uint8 numCards;
        uint64 requestTimestamp;
        bytes32 userRandom;
        uint128 paidFee;
        bool fulfilled;
        bool refunded;
    }

    /// @dev provider address => provider state
    mapping(address => Provider) public providers;

    /// @dev global sequence number => request
    mapping(uint64 => Request) public requests;

    uint64 private _nextSequenceNumber = 1;

    event ProviderRegistered(address indexed provider, bytes32 initialCommitment, uint128 feeInWei, uint64 numReveals);
    event ProviderFeeUpdated(address indexed provider, uint128 feeInWei);
    event ProviderFeeRecipientUpdated(address indexed provider, address feeRecipient);
    event RequestedDraw(
        uint64 indexed sequenceNumber,
        address indexed provider,
        address indexed requester,
        uint8 numCards,
        bytes32 userRandom,
        uint32 gasLimit
    );
    event Revealed(
        uint64 indexed sequenceNumber,
        address indexed provider,
        address indexed requester,
        uint8[] cards,
        bytes32 combinedSeed
    );
    event CallbackFailed(uint64 indexed sequenceNumber, address indexed requester, bytes reason);
    event Refunded(uint64 indexed sequenceNumber, address indexed requester, uint256 amount);
    event FeesWithdrawn(address indexed provider, address indexed feeRecipient, uint256 amount);

    error AlreadyRegistered();
    error NotRegistered();
    error IncorrectPayment(uint256 expected, uint256 sent);
    error InvalidCardCount();
    error RequestNotFound();
    error AlreadyFulfilled();
    error IncorrectRevelation();
    error OutOfRandomness();
    error TooEarlyForRefund();
    error NotRequester();
    error NotFeeRecipient();
    error NothingToWithdraw();

    /// @notice Registers `msg.sender` as a dealer/provider by committing to
    ///         the tip of an off-chain-generated hash chain. `numReveals`
    ///         must equal `chain.length - 1` for the chain the Dealer
    ///         keeper generated (see packages/sdk hashChain helpers).
    function registerProvider(bytes32 initialCommitment, uint128 feeInWei, uint64 numReveals) external {
        if (providers[msg.sender].isRegistered) revert AlreadyRegistered();
        providers[msg.sender] = Provider({
            isRegistered: true,
            currentCommitment: initialCommitment,
            currentSequenceNumber: 0,
            endSequenceNumber: numReveals,
            feeInWei: feeInWei,
            accruedFees: 0,
            feeRecipient: msg.sender
        });
        emit ProviderRegistered(msg.sender, initialCommitment, feeInWei, numReveals);
    }

    function setFee(uint128 feeInWei) external {
        if (!providers[msg.sender].isRegistered) revert NotRegistered();
        providers[msg.sender].feeInWei = feeInWei;
        emit ProviderFeeUpdated(msg.sender, feeInWei);
    }

    function setFeeRecipient(address newRecipient) external {
        Provider storage p = providers[msg.sender];
        if (!p.isRegistered) revert NotRegistered();
        p.feeRecipient = newRecipient;
        emit ProviderFeeRecipientUpdated(msg.sender, newRecipient);
    }

    function getFee(address provider) external view returns (uint128) {
        return providers[provider].feeInWei;
    }

    /// @notice Requests `numCards` unique cards (1-52), drawn from a
    ///         deterministic shuffle seeded by combining `provider`'s next
    ///         hash-chain reveal with the caller-supplied `userRandom`.
    function requestDraw(
        address provider,
        bytes32 userRandom,
        uint32 gasLimit,
        uint8 numCards
    ) public payable nonReentrant returns (uint64 sequenceNumber) {
        Provider storage p = providers[provider];
        if (!p.isRegistered) revert NotRegistered();
        if (numCards == 0 || numCards > MAX_CARDS) revert InvalidCardCount();
        if (msg.value != p.feeInWei) revert IncorrectPayment(p.feeInWei, msg.value);
        if (p.currentSequenceNumber >= p.endSequenceNumber) revert OutOfRandomness();

        sequenceNumber = _nextSequenceNumber++;
        p.currentSequenceNumber += 1;
        p.accruedFees += uint128(msg.value);

        requests[sequenceNumber] = Request({
            requester: msg.sender,
            provider: provider,
            sequenceNumber: sequenceNumber,
            gasLimit: gasLimit,
            numCards: numCards,
            requestTimestamp: uint64(block.timestamp),
            userRandom: userRandom,
            paidFee: uint128(msg.value),
            fulfilled: false,
            refunded: false
        });

        emit RequestedDraw(sequenceNumber, provider, msg.sender, numCards, userRandom, gasLimit);
    }

    /// @notice Sugar for `requestDraw(provider, userRandom, gasLimit, 52)` -
    ///         a full-deck shuffle rather than a partial draw.
    function requestShuffle(
        address provider,
        bytes32 userRandom,
        uint32 gasLimit
    ) external payable returns (uint64 sequenceNumber) {
        return requestDraw(provider, userRandom, gasLimit, MAX_CARDS);
    }

    /// @notice Permissionlessly relays the dealer's next hash-chain reveal.
    ///         Anyone can call this - the one-way hash chain is what makes
    ///         permissionless relaying safe: a reveal is only accepted if
    ///         keccak256(revealedValue) equals the provider's currently
    ///         committed value.
    function revealDraw(uint64 sequenceNumber, bytes32 revealedValue) external nonReentrant {
        Request storage req = requests[sequenceNumber];
        if (req.requester == address(0)) revert RequestNotFound();
        if (req.fulfilled || req.refunded) revert AlreadyFulfilled();

        Provider storage p = providers[req.provider];
        if (keccak256(abi.encodePacked(revealedValue)) != p.currentCommitment) {
            revert IncorrectRevelation();
        }

        // Move the hash chain forward one link before any external call.
        p.currentCommitment = revealedValue;
        req.fulfilled = true;

        bytes32 combinedSeed = keccak256(abi.encodePacked(req.userRandom, revealedValue, sequenceNumber));
        uint8[] memory cards = CardDeck.drawUnique(uint256(combinedSeed), req.numCards);

        emit Revealed(sequenceNumber, req.provider, req.requester, cards, combinedSeed);

        uint256 callGas = req.gasLimit == 0 ? gasleft() : req.gasLimit;
        try ICardConsumer(req.requester).cardCallback{gas: callGas}(sequenceNumber, req.provider, cards) {
            // callback succeeded
        } catch (bytes memory reason) {
            emit CallbackFailed(sequenceNumber, req.requester, reason);
        }
    }

    /// @notice Refunds the fee for a request that has sat unrevealed for at
    ///         least REFUND_DELAY. Only the original requester can claim it.
    function refundRequest(uint64 sequenceNumber) external nonReentrant {
        Request storage req = requests[sequenceNumber];
        if (req.requester == address(0)) revert RequestNotFound();
        if (msg.sender != req.requester) revert NotRequester();
        if (req.fulfilled || req.refunded) revert AlreadyFulfilled();
        if (block.timestamp < req.requestTimestamp + REFUND_DELAY) revert TooEarlyForRefund();

        req.refunded = true;
        uint256 amount = req.paidFee;
        providers[req.provider].accruedFees -= req.paidFee;

        (bool ok, ) = payable(req.requester).call{value: amount}("");
        require(ok, "CardEntropy: refund transfer failed");

        emit Refunded(sequenceNumber, req.requester, amount);
    }

    /// @notice Lets a provider's fee recipient sweep accrued request fees.
    function withdrawFees(address provider) external nonReentrant {
        Provider storage p = providers[provider];
        if (!p.isRegistered) revert NotRegistered();
        if (msg.sender != p.feeRecipient) revert NotFeeRecipient();
        uint256 amount = p.accruedFees;
        if (amount == 0) revert NothingToWithdraw();
        p.accruedFees = 0;

        (bool ok, ) = payable(p.feeRecipient).call{value: amount}("");
        require(ok, "CardEntropy: withdraw transfer failed");

        emit FeesWithdrawn(provider, p.feeRecipient, amount);
    }

    function getRequest(uint64 sequenceNumber) external view returns (Request memory) {
        return requests[sequenceNumber];
    }

    function getProvider(address provider) external view returns (Provider memory) {
        return providers[provider];
    }
}
