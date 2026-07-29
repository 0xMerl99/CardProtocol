import { parseAbi } from "viem";

/** Minimal ABI covering everything the SDK, keeper, and website need from CardEntropy. */
export const cardEntropyAbi = parseAbi([
  "struct Provider { bool isRegistered; bytes32 currentCommitment; uint64 currentSequenceNumber; uint64 endSequenceNumber; uint128 feeInWei; uint128 accruedFees; address feeRecipient; }",
  "struct Request { address requester; address provider; uint64 sequenceNumber; uint32 gasLimit; uint8 numCards; uint64 requestTimestamp; bytes32 userRandom; uint128 paidFee; bool fulfilled; bool refunded; }",
  "function registerProvider(bytes32 initialCommitment, uint128 feeInWei, uint64 numReveals)",
  "function setFee(uint128 feeInWei)",
  "function setFeeRecipient(address newRecipient)",
  "function getFee(address provider) view returns (uint128)",
  "function requestDraw(address provider, bytes32 userRandom, uint32 gasLimit, uint8 numCards) payable returns (uint64)",
  "function requestShuffle(address provider, bytes32 userRandom, uint32 gasLimit) payable returns (uint64)",
  "function revealDraw(uint64 sequenceNumber, bytes32 revealedValue)",
  "function refundRequest(uint64 sequenceNumber)",
  "function withdrawFees(address provider)",
  "function getRequest(uint64 sequenceNumber) view returns (Request)",
  "function getProvider(address provider) view returns (Provider)",
  "function REFUND_DELAY() view returns (uint256)",
  "function MAX_CARDS() view returns (uint8)",
  "event ProviderRegistered(address indexed provider, bytes32 initialCommitment, uint128 feeInWei, uint64 numReveals)",
  "event ProviderFeeUpdated(address indexed provider, uint128 feeInWei)",
  "event ProviderFeeRecipientUpdated(address indexed provider, address feeRecipient)",
  "event RequestedDraw(uint64 indexed sequenceNumber, address indexed provider, address indexed requester, uint8 numCards, bytes32 userRandom, uint32 gasLimit)",
  "event Revealed(uint64 indexed sequenceNumber, address indexed provider, address indexed requester, uint8[] cards, bytes32 combinedSeed)",
  "event CallbackFailed(uint64 indexed sequenceNumber, address indexed requester, bytes reason)",
  "event Refunded(uint64 indexed sequenceNumber, address indexed requester, uint256 amount)",
  "event FeesWithdrawn(address indexed provider, address indexed feeRecipient, uint256 amount)",
]);

/** Just the ERC20 surface CardToken actually needs on the client side. */
export const cardTokenAbi = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address account) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "event Approval(address indexed owner, address indexed spender, uint256 value)",
]);

export const cardStakingAbi = parseAbi([
  "function cardToken() view returns (address)",
  "function totalStaked() view returns (uint256)",
  "function stakedBalance(address account) view returns (uint256)",
  "function earned(address account) view returns (uint256)",
  "function stake(uint256 amount)",
  "function unstake(uint256 amount)",
  "function claimRewards()",
  "function exit()",
  "function depositRewards() payable",
  "event Staked(address indexed user, uint256 amount)",
  "event Unstaked(address indexed user, uint256 amount)",
  "event RewardsClaimed(address indexed user, uint256 amount)",
  "event RewardsDeposited(address indexed from, uint256 amount)",
]);

export const demoCardGameAbi = parseAbi([
  "function cardEntropy() view returns (address)",
  "function defaultProvider() view returns (address)",
  "function playerForSequence(uint64 sequenceNumber) view returns (address)",
  "function dealHand(uint8 numCards, bytes32 userRandom) payable returns (uint64)",
  "function getHand(uint64 sequenceNumber) view returns (uint8[])",
  "event HandRequested(uint64 indexed sequenceNumber, address indexed player, uint8 numCards)",
  "event HandDealt(uint64 indexed sequenceNumber, address indexed player, uint8[] cards)",
]);
