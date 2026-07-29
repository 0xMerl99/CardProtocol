import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var ${name}`);
  return value;
}

export const config = {
  rpcUrl: required("RPC_URL"),
  chainId: Number(process.env.CHAIN_ID ?? 11155111),
  chainName: process.env.CHAIN_NAME ?? "sepolia",
  privateKey: required("KEEPER_PRIVATE_KEY") as `0x${string}`,
  cardEntropyAddress: required("CARD_ENTROPY_ADDRESS") as `0x${string}`,
  dealerAddress: required("DEALER_ADDRESS") as `0x${string}`,
  hashChainFile: required("DEALER_HASH_CHAIN_FILE"),
  databaseUrl: required("DATABASE_URL"),
  pollingIntervalMs: Number(process.env.POLLING_INTERVAL_MS ?? 3000),
  startBlock: process.env.START_BLOCK ? BigInt(process.env.START_BLOCK) : undefined,
};
