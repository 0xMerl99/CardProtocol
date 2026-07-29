// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title CardToken ($CARD)
/// @notice Demo utility token for Card Protocol, staked in CardStaking for
///         a share of dealer fees.
///
///         NOTE: the supply below is illustrative. This repo ships with no
///         real tokenomics, no vesting schedule, and no token sale - the
///         upstream reference site didn't publish real numbers for its
///         token either. Replace INITIAL_SUPPLY and the distribution logic
///         before using this for anything but a testnet demo.
contract CardToken is ERC20, Ownable {
    uint256 public constant INITIAL_SUPPLY = 100_000_000 ether; // 100M $CARD, 18 decimals

    constructor(address initialHolder) ERC20("Card Protocol", "CARD") Ownable(msg.sender) {
        _mint(initialHolder, INITIAL_SUPPLY);
    }
}
