import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var ${name}`);
  return value.trim();
}

/**
 * `as \`0x${string}\`` is a compile-time-only assertion - it doesn't
 * actually add a missing "0x" prefix or strip stray whitespace from a
 * pasted value. Dashboard env var fields (Render, etc.) are a common
 * source of both, so normalize for real instead of just telling
 * TypeScript to trust it.
 */
function requiredHex(name: string): `0x${string}` {
  const value = required(name);
  return (value.startsWith("0x") ? value : `0x${value}`) as `0x${string}`;
}

export const config = {
  rpcUrl: required("RPC_URL"),
  chainId: Number(process.env.CHAIN_ID ?? 11155111),
  chainName: process.env.CHAIN_NAME ?? "sepolia",
  privateKey: requiredHex("KEEPER_PRIVATE_KEY"),
  cardEntropyAddress: requiredHex("CARD_ENTROPY_ADDRESS"),
  dealerAddress: requiredHex("DEALER_ADDRESS"),
  hashChainFile: required("DEALER_HASH_CHAIN_FILE"),
  databaseUrl: required("DATABASE_URL"),
  pollingIntervalMs: Number(process.env.POLLING_INTERVAL_MS ?? 3000),
  startBlock: process.env.START_BLOCK ? BigInt(process.env.START_BLOCK) : undefined,
};
