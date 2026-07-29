import { keccak256, toHex } from "viem";
import type { Hex } from "viem";

/**
 * Card Protocol's randomness is a one-way hash chain: `chain[0]` is a
 * random seed, and `chain[i] = keccak256(chain[i-1])`. A dealer publishes
 * `chain[chain.length - 1]` (the "tip") on-chain via
 * `CardEntropy.registerProvider` as its commitment, then reveals
 * backwards - one link per request - via `CardEntropy.revealDraw`.
 *
 * Because the chain only runs one way, a reveal is self-verifying: anyone
 * can check `keccak256(revealedValue) === previousCommitment` without
 * trusting the dealer. That's the whole security model. The Dealer keeper
 * (packages/keeper) is the canonical caller of these helpers, but the
 * contracts package's deploy script implements the identical algorithm
 * independently (see packages/contracts/scripts/lib/hashChain.ts) so that
 * package doesn't need a build-time dependency on this one.
 */

/** Generates a fresh, random 32-byte seed suitable as chain[0]. */
export function randomSeed(): Hex {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

/** Builds a hash chain of the given length, starting from `seed` (or a fresh random one). */
export function generateHashChain(length: number, seed?: Hex): Hex[] {
  if (length < 2) throw new Error("generateHashChain: length must be >= 2");
  const chain: Hex[] = [seed ?? randomSeed()];
  for (let i = 1; i < length; i++) {
    chain.push(keccak256(chain[i - 1]));
  }
  return chain;
}

/** The value a dealer publishes on-chain as its initial commitment. */
export function chainTip(chain: Hex[]): Hex {
  return chain[chain.length - 1];
}

/** Number of reveals a chain of this length supports - pass this as `numReveals` to registerProvider. */
export function maxReveals(chain: Hex[]): number {
  return chain.length - 1;
}

/**
 * The reveal value for the Nth request (0-indexed) served by this chain.
 * request 0 reveals chain[length-2] (whose hash is the published tip),
 * request 1 reveals chain[length-3], and so on down to chain[0].
 */
export function revealForRequestIndex(chain: Hex[], requestIndex: number): Hex {
  const idx = chain.length - 2 - requestIndex;
  if (idx < 0) throw new Error("revealForRequestIndex: chain exhausted");
  return chain[idx];
}

/** Verifies that `revealedValue`'s hash matches the previously committed value. */
export function verifyReveal(revealedValue: Hex, previousCommitment: Hex): boolean {
  return keccak256(revealedValue).toLowerCase() === previousCommitment.toLowerCase();
}
