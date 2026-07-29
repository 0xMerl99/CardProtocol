// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title CardStaking
/// @notice Stake $CARD to earn a pro-rata share of dealer fees swept in via
///         `depositRewards`. This is a deliberately simple demo economic
///         model - illustrative numbers only, not audited, not a real
///         yield product. (The reference site's staking page didn't
///         publish real numbers either; this fills that gap with a
///         standard, well-understood accumulator pattern instead of
///         inventing unsupported tokenomics.)
contract CardStaking is ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable cardToken;

    uint256 public totalStaked;
    uint256 public rewardPerTokenStored;

    mapping(address => uint256) public stakedBalance;
    mapping(address => uint256) public rewardPerTokenPaid;
    mapping(address => uint256) public rewards;

    event Staked(address indexed user, uint256 amount);
    event Unstaked(address indexed user, uint256 amount);
    event RewardsClaimed(address indexed user, uint256 amount);
    event RewardsDeposited(address indexed from, uint256 amount);

    constructor(address cardTokenAddress) {
        cardToken = IERC20(cardTokenAddress);
    }

    modifier updateReward(address account) {
        if (account != address(0)) {
            rewards[account] = earned(account);
            rewardPerTokenPaid[account] = rewardPerTokenStored;
        }
        _;
    }

    function earned(address account) public view returns (uint256) {
        uint256 delta = rewardPerTokenStored - rewardPerTokenPaid[account];
        return rewards[account] + (stakedBalance[account] * delta) / 1e18;
    }

    function stake(uint256 amount) external nonReentrant updateReward(msg.sender) {
        require(amount > 0, "CardStaking: amount must be > 0");
        totalStaked += amount;
        stakedBalance[msg.sender] += amount;
        cardToken.safeTransferFrom(msg.sender, address(this), amount);
        emit Staked(msg.sender, amount);
    }

    function unstake(uint256 amount) public nonReentrant updateReward(msg.sender) {
        _unstake(amount);
    }

    function claimRewards() public nonReentrant updateReward(msg.sender) {
        _claimRewards();
    }

    /// @notice Unstakes everything and claims rewards in a single tx.
    function exit() external nonReentrant updateReward(msg.sender) {
        _unstake(stakedBalance[msg.sender]);
        _claimRewards();
    }

    /// @notice Anyone (typically a dealer sweeping CardEntropy fees via
    ///         `CardEntropy.withdrawFees`) can top up the reward pool.
    ///         Distributed pro-rata to current stakers going forward.
    function depositRewards() external payable updateReward(address(0)) {
        require(msg.value > 0, "CardStaking: no reward sent");
        require(totalStaked > 0, "CardStaking: nothing staked");
        rewardPerTokenStored += (msg.value * 1e18) / totalStaked;
        emit RewardsDeposited(msg.sender, msg.value);
    }

    function _unstake(uint256 amount) private {
        require(amount > 0 && amount <= stakedBalance[msg.sender], "CardStaking: invalid amount");
        totalStaked -= amount;
        stakedBalance[msg.sender] -= amount;
        cardToken.safeTransfer(msg.sender, amount);
        emit Unstaked(msg.sender, amount);
    }

    function _claimRewards() private {
        uint256 reward = rewards[msg.sender];
        if (reward > 0) {
            rewards[msg.sender] = 0;
            (bool ok, ) = payable(msg.sender).call{value: reward}("");
            require(ok, "CardStaking: reward transfer failed");
            emit RewardsClaimed(msg.sender, reward);
        }
    }

    receive() external payable {
        revert("CardStaking: use depositRewards()");
    }
}
