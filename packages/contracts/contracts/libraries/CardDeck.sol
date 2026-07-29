// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title CardDeck
/// @notice Pure functions that turn a single combined random seed into a
///         deterministic, independently-verifiable shuffle or partial draw
///         of a standard 52-card deck.
///
///         Card ids run 0..51: rank = id % 13 (0=Ace ... 12=King), suit =
///         id / 13 (0=Spades, 1=Hearts, 2=Diamonds, 3=Clubs). Anyone can
///         recompute `shuffle(seed)` off-chain from the same seed and get
///         byte-for-byte the same deck - that reproducibility is what makes
///         a draw auditable rather than just "trust us."
library CardDeck {
    uint8 internal constant DECK_SIZE = 52;

    /// @notice Fisher-Yates shuffle of a 52-card deck, seeded by `seed`.
    function shuffle(uint256 seed) internal pure returns (uint8[52] memory deck) {
        for (uint8 i = 0; i < DECK_SIZE; i++) {
            deck[i] = i;
        }
        for (uint8 i = DECK_SIZE - 1; i > 0; i--) {
            uint256 rand = uint256(keccak256(abi.encodePacked(seed, i)));
            uint8 j = uint8(rand % (uint256(i) + 1));
            (deck[i], deck[j]) = (deck[j], deck[i]);
        }
    }

    /// @notice Draws `count` unique cards (1-52) by taking the first
    ///         `count` entries of a full deterministic shuffle.
    function drawUnique(uint256 seed, uint8 count) internal pure returns (uint8[] memory cards) {
        require(count > 0 && count <= DECK_SIZE, "CardDeck: count out of range");
        uint8[52] memory full = shuffle(seed);
        cards = new uint8[](count);
        for (uint8 i = 0; i < count; i++) {
            cards[i] = full[i];
        }
    }
}
