import type { Address } from "viem";
import { cardEntropyAbi, cardStakingAbi, cardTokenAbi, demoCardGameAbi } from "@card-protocol/sdk";

function envAddress(name: string): Address | undefined {
  // .trim() guards against stray whitespace from pasting into a
  // dashboard env var field (Render, etc.) - easy to pick up, easy to miss.
  const value = process.env[name]?.trim();
  return value ? (value as Address) : undefined;
}

export const ZERO_ADDRESS: Address = "0x0000000000000000000000000000000000000000";

export const cardEntropyAddress = envAddress("NEXT_PUBLIC_CARD_ENTROPY_ADDRESS");
export const cardTokenAddress = envAddress("NEXT_PUBLIC_CARD_TOKEN_ADDRESS");
export const cardStakingAddress = envAddress("NEXT_PUBLIC_CARD_STAKING_ADDRESS");
export const demoGameAddress = envAddress("NEXT_PUBLIC_DEMO_GAME_ADDRESS");
export const defaultDealerAddress = envAddress("NEXT_PUBLIC_DEALER_ADDRESS");

export const cardEntropyContract = { address: cardEntropyAddress, abi: cardEntropyAbi } as const;
export const cardTokenContract = { address: cardTokenAddress, abi: cardTokenAbi } as const;
export const cardStakingContract = { address: cardStakingAddress, abi: cardStakingAbi } as const;
export const demoGameContract = { address: demoGameAddress, abi: demoCardGameAbi } as const;

export const contractsDeployed = Boolean(cardEntropyAddress && cardTokenAddress && cardStakingAddress);

// The token Pons would actually list - separate from cardTokenAddress
// (our own already-deployed CardToken.sol ERC20). Defaults to the zero
// address until $CARD actually launches on Pons; update
// NEXT_PUBLIC_CARD_PONS_ADDRESS once it does.
export const cardPonsAddress: Address = envAddress("NEXT_PUBLIC_CARD_PONS_ADDRESS") ?? ZERO_ADDRESS;
export const isPonsLaunched = cardPonsAddress.toLowerCase() !== ZERO_ADDRESS;

export const PONS_LAUNCHPAD_BASE_URL = "https://www.ponsfamily.com/launchpad";

const explorerBaseUrl = (process.env.NEXT_PUBLIC_EXPLORER_URL || "").replace(/\/+$/, "");

export function explorerAddressUrl(address: Address): string | null {
  if (!explorerBaseUrl) return null;
  return `${explorerBaseUrl}/address/${address}`;
}
