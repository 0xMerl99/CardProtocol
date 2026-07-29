import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { CodeBlock } from "@/components/CodeBlock";
import { GITHUB_URL } from "@/lib/site";

export const metadata: Metadata = { title: "SDK | Card Protocol" };

const USAGE_SNIPPET = `import { createPublicClient, createWalletClient, http } from "viem";
import { CardProtocolClient, decodeCards, generateHashChain } from "@card-protocol/sdk";

const publicClient = createPublicClient({ transport: http(RPC_URL) });
const walletClient = createWalletClient({ account, transport: http(RPC_URL) });

const client = new CardProtocolClient({ cardEntropyAddress, publicClient, walletClient });

// Request 5 cards
const { sequenceNumber } = await client.requestDraw({ provider: dealer, numCards: 5, account });

// Wait for the reveal and decode the result
const { cards } = await client.waitForReveal(sequenceNumber);
console.log(cards.map((c) => c.label)); // e.g. ["K♠", "4♥", "9♦", "A♣", "10♥"]`;

interface ApiEntry {
  signature: string;
  description: string;
}

const CLIENT_API: ApiEntry[] = [
  { signature: "getFee(provider)", description: "Reads a provider's current per-request fee, in wei." },
  { signature: "requestDraw({ provider, numCards, account, userRandom?, gasLimit? })", description: "Sends the request transaction and returns its sequenceNumber once mined." },
  { signature: "requestShuffle({ provider, account })", description: "Sugar for requestDraw(..., numCards: 52) - a full-deck shuffle." },
  { signature: "waitForReveal(sequenceNumber)", description: "Watches for the Revealed event and resolves with decoded cards." },
  { signature: "refundRequest(sequenceNumber, account)", description: "Reclaims the fee for a request unrevealed past the refund delay." },
  { signature: "getRequest(sequenceNumber) / getProvider(address)", description: "Read the raw on-chain Request / Provider structs." },
];

const DECK_API: ApiEntry[] = [
  { signature: "decodeCard(id) / decodeCards(ids)", description: "Turns a 0-51 card id (or array of them) into { rank, suit, suitSymbol, label }." },
  { signature: "RANKS / SUITS / SUIT_SYMBOLS", description: "The raw lookup tables decodeCard is built on, in case you need custom rendering." },
];

const HASH_CHAIN_API: ApiEntry[] = [
  { signature: "generateHashChain(length, seed?)", description: "Builds a dealer's hash chain. Used by the deploy script and the Dealer keeper." },
  { signature: "chainTip(chain) / maxReveals(chain)", description: "The value to publish via registerProvider, and how many reveals the chain supports." },
  { signature: "revealForRequestIndex(chain, index)", description: "The reveal value for the Nth (0-indexed) request served by this chain." },
  { signature: "verifyReveal(revealedValue, previousCommitment)", description: "Independently checks a reveal the same way CardEntropy does on-chain." },
];

function ApiTable({ title, rows }: { title: string; rows: ApiEntry[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-gray-800">
      <div className="border-b border-gray-800 px-5 py-3 text-sm font-semibold text-zinc-200">{title}</div>
      <div className="divide-y divide-gray-800/60">
        {rows.map((row) => (
          <div key={row.signature} className="grid gap-1 px-5 py-4 sm:grid-cols-[minmax(0,260px)_1fr] sm:gap-4">
            <code className="font-mono text-xs text-ruby-400 sm:text-sm">{row.signature}</code>
            <p className="text-sm text-zinc-400">{row.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SdkPage() {
  return (
    <>
      <PageHeader
        eyebrow="SDK"
        title="Everything the client ships with"
        description="packages/sdk wraps CardEntropy's ABI, turns card ids into something readable, and does the same hash-chain math the keeper runs."
      />

      <div className="container-page prose-card pb-24">
        <h2>Usage</h2>
        <CodeBlock code={USAGE_SNIPPET} language="typescript" filename="usage.ts" />

        <h2>CardProtocolClient</h2>
        <div className="not-prose">
          <ApiTable title="Reads &amp; writes against CardEntropy" rows={CLIENT_API} />
        </div>

        <h2 className="mt-10">Deck decoding</h2>
        <div className="not-prose">
          <ApiTable title="Card id <-> rank/suit" rows={DECK_API} />
        </div>

        <h2 className="mt-10">Hash chain helpers</h2>
        <p>
          Shared by the contracts package&apos;s deploy script and the Dealer keeper - see the whitepaper for the
          underlying scheme.
        </p>
        <div className="not-prose">
          <ApiTable title="Dealer commit-reveal chains" rows={HASH_CHAIN_API} />
        </div>

        <p className="mt-10 text-sm text-zinc-500">
          Full source: <a href={`${GITHUB_URL}/tree/main/packages/sdk`} className="text-white underline underline-offset-4 hover:text-gray-300" target="_blank" rel="noreferrer">packages/sdk</a>
        </p>
      </div>
    </>
  );
}
