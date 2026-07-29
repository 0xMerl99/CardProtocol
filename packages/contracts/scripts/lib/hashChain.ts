import { keccak256, randomBytes, hexlify } from "ethers";

/**
 * A one-way hash chain: chain[0] is a random seed, chain[i] =
 * keccak256(chain[i-1]). The dealer publishes chain[chain.length - 1] (the
 * "tip") on-chain as its commitment via `CardEntropy.registerProvider`,
 * then reveals backwards - tip's preimage first, then that value's
 * preimage, and so on - one link per request.
 *
 * packages/sdk/src/hashChain.ts ships the same algorithm for the Dealer
 * keeper (and anyone else off-chain) to use. This copy exists so the
 * contracts package's deploy/test scripts don't need a build-time
 * dependency on the sdk package; the two are kept in lockstep because both
 * just implement the (documented, ~10-line) hash-chain scheme described in
 * CardEntropy.sol's NatSpec.
 */
export function generateHashChain(length: number, seed?: string): string[] {
  const chain: string[] = [seed ?? hexlify(randomBytes(32))];
  for (let i = 1; i < length; i++) {
    chain.push(keccak256(chain[i - 1]));
  }
  return chain;
}

export function chainTip(chain: string[]): string {
  return chain[chain.length - 1];
}

/** Reveal value for the Nth request (0-indexed) against a provider using this chain. */
export function revealForRequestIndex(chain: string[], requestIndex: number): string {
  const idx = chain.length - 2 - requestIndex;
  if (idx < 0) throw new Error("hashChain: chain exhausted");
  return chain[idx];
}
