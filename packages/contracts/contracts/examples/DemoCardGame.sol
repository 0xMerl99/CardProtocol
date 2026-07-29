// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ICardConsumer} from "../interfaces/ICardConsumer.sol";

interface ICardEntropyMinimal {
    function requestDraw(
        address provider,
        bytes32 userRandom,
        uint32 gasLimit,
        uint8 numCards
    ) external payable returns (uint64);

    function getFee(address provider) external view returns (uint128);
}

/// @title DemoCardGame
/// @notice Reference integration showing how a consumer contract requests
///         and receives a verifiable hand of cards from CardEntropy.
///
///         This is a demo only: it deals a hand and emits an event, full
///         stop. It has no betting, wagering, staking-of-value-on-outcome,
///         or payout logic of any kind - plug your own game rules in on
///         top of `cardCallback` for whatever you're building.
contract DemoCardGame is ICardConsumer {
    ICardEntropyMinimal public immutable cardEntropy;
    address public immutable defaultProvider;

    mapping(uint64 => address) public playerForSequence;
    mapping(uint64 => uint8[]) private handForSequence;

    event HandRequested(uint64 indexed sequenceNumber, address indexed player, uint8 numCards);
    event HandDealt(uint64 indexed sequenceNumber, address indexed player, uint8[] cards);

    error IncorrectFee(uint256 expected, uint256 sent);
    error OnlyCardEntropy();

    constructor(address cardEntropyAddress, address provider) {
        cardEntropy = ICardEntropyMinimal(cardEntropyAddress);
        defaultProvider = provider;
    }

    /// @notice Requests a `numCards`-card hand for msg.sender. `userRandom`
    ///         should be a fresh, unpredictable value the caller generates
    ///         client-side (e.g. via the SDK's `randomBytes32()` helper).
    function dealHand(uint8 numCards, bytes32 userRandom) external payable returns (uint64 sequenceNumber) {
        uint128 fee = cardEntropy.getFee(defaultProvider);
        if (msg.value != fee) revert IncorrectFee(fee, msg.value);

        sequenceNumber = cardEntropy.requestDraw{value: msg.value}(defaultProvider, userRandom, 200_000, numCards);
        playerForSequence[sequenceNumber] = msg.sender;
        emit HandRequested(sequenceNumber, msg.sender, numCards);
    }

    /// @inheritdoc ICardConsumer
    function cardCallback(uint64 sequenceNumber, address /* provider */, uint8[] calldata cards) external override {
        if (msg.sender != address(cardEntropy)) revert OnlyCardEntropy();
        handForSequence[sequenceNumber] = cards;
        emit HandDealt(sequenceNumber, playerForSequence[sequenceNumber], cards);
    }

    function getHand(uint64 sequenceNumber) external view returns (uint8[] memory) {
        return handForSequence[sequenceNumber];
    }
}
