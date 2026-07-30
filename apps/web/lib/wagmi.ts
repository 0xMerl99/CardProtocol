import { http } from "wagmi";
import { defineChain } from "viem";
import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { GAS_TOKEN_SYMBOL, IS_TESTNET } from "./site";

const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 11155111);
const chainName = process.env.NEXT_PUBLIC_CHAIN_NAME ?? "Ethereum Sepolia";
const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL ?? "https://ethereum-sepolia-rpc.publicnode.com";
const explorerUrl = process.env.NEXT_PUBLIC_EXPLORER_URL;

/**
 * Defined from env vars instead of imported from a viem/chains preset -
 * that's what lets this site (and the rest of Card Protocol) point at any
 * EVM chain by changing config, not code.
 */
export const cardProtocolChain = defineChain({
  id: chainId,
  name: chainName,
  nativeCurrency: { name: GAS_TOKEN_SYMBOL, symbol: GAS_TOKEN_SYMBOL, decimals: 18 },
  rpcUrls: { default: { http: [rpcUrl] } },
  // Omit entirely rather than pointing wallets at an empty/broken URL when
  // no explorer is configured yet (e.g. Arc mainnet doesn't have a
  // confirmed public one).
  ...(explorerUrl ? { blockExplorers: { default: { name: "Explorer", url: explorerUrl } } } : {}),
  testnet: IS_TESTNET,
});

export const wagmiConfig = getDefaultConfig({
  appName: "Card Protocol",
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "card-protocol-fallback",
  chains: [cardProtocolChain],
  transports: {
    [cardProtocolChain.id]: http(rpcUrl),
  },
  ssr: true,
});
