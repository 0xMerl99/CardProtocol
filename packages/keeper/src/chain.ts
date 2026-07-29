import { createPublicClient, createWalletClient, defineChain, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { config } from "./config";

/**
 * Defined generically from env vars rather than imported from viem/chains -
 * that's what lets Card Protocol point at any EVM chain (a public testnet,
 * an L2, a private devnet) by changing config, not code.
 */
export const chain = defineChain({
  id: config.chainId,
  name: config.chainName,
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [config.rpcUrl] } },
});

export const account = privateKeyToAccount(config.privateKey);

export const publicClient = createPublicClient({
  chain,
  transport: http(config.rpcUrl),
});

export const walletClient = createWalletClient({
  account,
  chain,
  transport: http(config.rpcUrl),
});
