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

    function refundRequest(uint64 sequenceNumber) external;
}

/// @notice Test-only consumer used by the Hardhat suite to exercise
///         CardEntropy's request/reveal/callback flow, including the path
///         where a consumer's callback reverts.
contract TestCardConsumer is ICardConsumer {
    ICardEntropyMinimal public immutable cardEntropy;
    bool public shouldRevertOnCallback;

    uint64 public lastSequenceNumber;
    address public lastProvider;
    uint8[] private lastCards;
    uint256 public callbackCount;

    constructor(address cardEntropyAddress) {
        cardEntropy = ICardEntropyMinimal(cardEntropyAddress);
    }

    function setShouldRevertOnCallback(bool value) external {
        shouldRevertOnCallback = value;
    }

    function requestDraw(
        address provider,
        bytes32 userRandom,
        uint32 gasLimit,
        uint8 numCards
    ) external payable returns (uint64) {
        return cardEntropy.requestDraw{value: msg.value}(provider, userRandom, gasLimit, numCards);
    }

    function refundRequest(uint64 sequenceNumber) external {
        cardEntropy.refundRequest(sequenceNumber);
    }

    function cardCallback(uint64 sequenceNumber, address provider, uint8[] calldata cards) external override {
        if (shouldRevertOnCallback) {
            revert("TestCardConsumer: forced revert");
        }
        lastSequenceNumber = sequenceNumber;
        lastProvider = provider;
        delete lastCards;
        for (uint256 i = 0; i < cards.length; i++) {
            lastCards.push(cards[i]);
        }
        callbackCount++;
    }

    function getLastCards() external view returns (uint8[] memory) {
        return lastCards;
    }

    receive() external payable {}
}
