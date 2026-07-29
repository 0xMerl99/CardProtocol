// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ICardConsumer
/// @notice Implement this in any contract that wants to receive verifiable
///         card draws from CardEntropy.
interface ICardConsumer {
    /// @notice Called back by CardEntropy once a request has been revealed
    ///         and verified. `cards` are 0-51 ids into a standard 52-card
    ///         deck (rank = id % 13, suit = id / 13). Reverts here are
    ///         caught by CardEntropy and surfaced as a `CallbackFailed`
    ///         event rather than blocking the reveal.
    function cardCallback(uint64 sequenceNumber, address provider, uint8[] calldata cards) external;
}
