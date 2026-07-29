import { http } from "wagmi";
import { defineChain } from "viem";
import { getDefaultConfig } from "@rainbow-me/rainbowkit";

const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 11155111);
const chainName = process.env.NEXT_PUBLIC_CHAIN_NAME ?? "Ethereum Sepolia";
const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL ?? "https://ethereum-sepolia-rpc.publicnode.com";
const explorerUrl = process.env.NEXT_PUBLIC_EXPLORER_URL ?? "https://sepolia.etherscan.io";

/**
 * Defined from env vars instead of imported from a viem/chains preset -
 * that's what lets this site (and the rest of Card Protocol) point at any
 * EVM chain by changing config, not code.
 */
export const cardProtocolChain = defineChain({
  id: chainId,
  name: chainName,
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [rpcUrl] } },
  blockExplorers: { default: { name: "Explorer", url: explorerUrl } },
  testnet: true,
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
