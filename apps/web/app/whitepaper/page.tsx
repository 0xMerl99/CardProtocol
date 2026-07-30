import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { CodeBlock } from "@/components/CodeBlock";
import { FEE_AMOUNT, GAS_TOKEN_SYMBOL, REFUND_DELAY_SECONDS } from "@/lib/site";

export const metadata: Metadata = { title: "Whitepaper | Card Protocol" };

const HASH_CHAIN_SNIPPET = `chain[0]              = random 32-byte seed
chain[i]               = keccak256(chain[i-1])
tip = chain[N-1]        -> published on-chain as the commitment

reveal(request #0)  = chain[N-2]   // keccak256(chain[N-2]) == tip
reveal(request #1)  = chain[N-3]   // keccak256(chain[N-3]) == chain[N-2]
...
reveal(request #N-2) = chain[0]    // chain exhausted after this`;

export default function WhitepaperPage() {
  return (
    <>
      <PageHeader
        eyebrow="Whitepaper"
        title="How the deck stays honest"
        description="The mechanics behind CardEntropy, and the (illustrative) economics around $CARD."
      />

      <div className="container-page prose-card pb-24">
        <h2>1. Why this exists</h2>
        <p>
          For a card game, the shuffle basically *is* the game - so whoever controls it controls the outcome. That's
          the problem a verifiable, permissionlessly-relayed randomness source solves: it lets a game trust the
          deck without trusting whoever built the game, and without every team having to build its own oracle from
          scratch.
        </p>

        <h2>2. The moving parts</h2>
        <p>Three of them:</p>
        <ul>
          <li>
            <strong>CardEntropy</strong> - one immutable contract handling dealer registration, requests, reveal
            checks, and callbacks back to whoever asked.
          </li>
          <li>
            <strong>Dealer keeper</strong> - an off-chain process watching for requests and posting reveals. It's a
            convenience, not a dependency - anyone can submit a valid reveal, so there's no single point that has to
            stay honest or even stay online.
          </li>
          <li>
            <strong>Consumer contracts</strong> - anything implementing <code>ICardConsumer</code>, like the
            reference <code>DemoCardGame</code>.
          </li>
        </ul>

        <h2>3. The commit-reveal chain</h2>
        <p>
          A dealer builds a one-way hash chain off-chain and publishes only its tip. Each reveal hands over the
          next preimage down that chain - self-checking, since anyone can hash it and compare it against what was
          committed before.
        </p>
        <CodeBlock code={HASH_CHAIN_SNIPPET} language="text" filename="hash-chain.txt" />
        <p>
          The actual card ids fall out of combining that reveal with the requester&apos;s own client-supplied
          value: <code>combinedSeed = keccak256(userRandom, revealedValue, sequenceNumber)</code>, run through a
          standard Fisher-Yates shuffle over a 52-card deck. Neither side knows enough in advance to predict or
          steer the result on its own.
        </p>

        <h2>4. Who pays what</h2>
        <p>
          Providers set their own per-request fee (the default dealer charges {FEE_AMOUNT} {GAS_TOKEN_SYMBOL}). Unrevealed requests are
          refundable to the requester after {REFUND_DELAY_SECONDS} seconds. Accrued fees are swept by a provider&apos;s
          fee recipient and can be routed into <code>CardStaking</code> for distribution to <strong>$CARD</strong>{" "}
          stakers.
        </p>
        <p>
          <strong>These numbers are illustrative.</strong> This repository ships no real tokenomics, no vesting
          schedule, and no token sale - $CARD and its staking contract exist to demonstrate the mechanism, not as
          an investment product. Replace the constants in <code>CardToken.sol</code> and{" "}
          <code>CardStaking.sol</code> before using this for anything beyond an early testnet deployment.
        </p>

        <h2>5. What's next</h2>
        <p>
          See the <Link href="/roadmap" className="text-white underline underline-offset-4 hover:text-gray-300">roadmap</Link> for
          where this goes from here - more dealers running at once, and eventually some accountability for the ones
          that don't hold up their end.
        </p>
      </div>
    </>
  );
}
