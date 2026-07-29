import * as fs from "fs";
import type { Hex } from "viem";
import { revealForRequestIndex, maxReveals } from "@card-protocol/sdk";
import { config } from "./config";

interface SecretFile {
  dealer: string;
  hashChain: Hex[];
}

let cachedChain: Hex[] | null = null;

function loadHashChain(): Hex[] {
  if (cachedChain) return cachedChain;
  const raw = fs.readFileSync(config.hashChainFile, "utf-8");
  const parsed: SecretFile = JSON.parse(raw);
  if (parsed.dealer.toLowerCase() !== config.dealerAddress.toLowerCase()) {
    throw new Error(
      `hashChainStore: chain file's dealer (${parsed.dealer}) does not match DEALER_ADDRESS (${config.dealerAddress})`
    );
  }
  cachedChain = parsed.hashChain;
  return cachedChain;
}

/** Reveal value for the Nth request (0-indexed) made against this dealer. */
export function revealForIndex(index: number): Hex {
  return revealForRequestIndex(loadHashChain(), index);
}

export function chainCapacity(): number {
  return maxReveals(loadHashChain());
}
