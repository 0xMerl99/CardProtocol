// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {CardDeck} from "../libraries/CardDeck.sol";

/// @notice Test-only harness that exposes CardDeck's internal pure
///         functions externally so they can be exercised from the Hardhat
///         test suite. Not part of the deployed protocol.
contract CardDeckHarness {
    function shuffle(uint256 seed) external pure returns (uint8[52] memory) {
        return CardDeck.shuffle(seed);
    }

    function drawUnique(uint256 seed, uint8 count) external pure returns (uint8[] memory) {
        return CardDeck.drawUnique(seed, count);
    }
}
