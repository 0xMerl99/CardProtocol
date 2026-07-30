import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { CodeBlock } from "@/components/CodeBlock";
import { cardEntropyAddress, cardStakingAddress, cardTokenAddress, defaultDealerAddress, demoGameAddress } from "@/lib/contracts";
import { FEE_AMOUNT, GAS_TOKEN_SYMBOL, MAX_CARDS, REFUND_DELAY_SECONDS } from "@/lib/site";

export const metadata: Metadata = { title: "Docs | Card Protocol" };

const INSTALL_SNIPPET = `npm install viem
# then copy packages/sdk/src into your project, or
# publish it to your own npm registry - it's a plain
# workspace package with no Card-Protocol-specific build step`;

const CONSUMER_SNIPPET = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ICardConsumer} from "./interfaces/ICardConsumer.sol";

interface ICardEntropyMinimal {
    function requestDraw(address provider, bytes32 userRandom, uint32 gasLimit, uint8 numCards)
        external payable returns (uint64);
    function getFee(address provider) external view returns (uint128);
}

contract MyCardGame is ICardConsumer {
    ICardEntropyMinimal public immutable cardEntropy;
    address public immutable dealer;

    constructor(address entropy, address dealerAddress) {
        cardEntropy = ICardEntropyMinimal(entropy);
        dealer = dealerAddress;
    }

    function dealHand(bytes32 userRandom) external payable returns (uint64) {
        uint128 fee = cardEntropy.getFee(dealer);
        require(msg.value == fee, "wrong fee");
        return cardEntropy.requestDraw{value: msg.value}(dealer, userRandom, 200_000, 5);
    }

    function cardCallback(uint64 sequenceNumber, address, uint8[] calldata cards) external override {
        require(msg.sender == address(cardEntropy), "only CardEntropy");
        // cards[i] in 0..51 - rank = id % 13, suit = id / 13
    }
}`;

const SDK_SNIPPET = `import { createPublicClient, createWalletClient, http, custom } from "viem";
import { CardProtocolClient, decodeCards } from "@card-protocol/sdk";

const publicClient = createPublicClient({ transport: http(RPC_URL) });
const walletClient = createWalletClient({ transport: custom(window.ethereum) });

const client = new CardProtocolClient({
  cardEntropyAddress: CARD_ENTROPY_ADDRESS,
  publicClient,
  walletClient,
});

const { sequenceNumber } = await client.requestDraw({
  provider: DEALER_ADDRESS,
  numCards: 5,
  account: userAddress,
});

const { cardIds } = await client.waitForReveal(sequenceNumber);
console.log(decodeCards(cardIds).map((c) => c.label));`;

function AddressRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex items-center justify-between border-b border-white/5 py-3 text-sm last:border-0">
      <span className="text-zinc-400">{label}</span>
      <span className="font-mono text-xs text-zinc-200">
        {value ?? <span className="text-zinc-600">not yet deployed</span>}
      </span>
    </div>
  );
}

export default function DocsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Documentation"
        title="Wiring up CardEntropy"
        description="What a consumer contract or a frontend actually needs to ask for cards, get them, and check the result."
      />

      <div className="container-page prose-card pb-24">
        <h2>The short version</h2>
        <p>
          CardEntropy is one immutable contract. A dealer registers by committing to the tip of a hash chain it
          built off-chain; each reveal steps one link down that chain, checked with <code>keccak256</code> right
          there in the contract. Asking for all {MAX_CARDS} cards costs the same gas as asking for one - the full
          deck comes out of a single combined seed via Fisher-Yates.
        </p>

        <h2>1. Implement ICardConsumer</h2>
        <p>
          One callback is all it takes. CardEntropy calls it once a request has been revealed and checked - see{" "}
          <code>contracts/examples/DemoCardGame.sol</code> for the working version this snippet is trimmed down
          from.
        </p>
        <CodeBlock code={CONSUMER_SNIPPET} language="solidity" filename="MyCardGame.sol" />

        <h2>2. Or request a draw straight from a frontend</h2>
        <p>The TypeScript SDK handles the read/write calls and turns the resulting card ids into ranks and suits.</p>
        <CodeBlock code={INSTALL_SNIPPET} language="bash" filename="install" />
        <CodeBlock code={SDK_SNIPPET} language="typescript" filename="deal-hand.ts" />

        <h2>Fees &amp; refunds</h2>
        <ul>
          <li>Each provider sets its own fee via <code>setFee</code>; the default dealer charges {FEE_AMOUNT} {GAS_TOKEN_SYMBOL}.</li>
          <li>Payment must match the fee exactly - both over- and under-payment revert.</li>
          <li>
            If a request sits unrevealed for {REFUND_DELAY_SECONDS} seconds, the original requester can call{" "}
            <code>refundRequest(sequenceNumber)</code> to reclaim the fee.
          </li>
        </ul>

        <h2>Deployed addresses</h2>
        <p>Populated from this deployment&apos;s environment variables - see the root README for how to fill these in.</p>
        <div className="rounded-lg border border-gray-800 p-6">
          <AddressRow label="CardEntropy" value={cardEntropyAddress} />
          <AddressRow label="CardToken ($CARD)" value={cardTokenAddress} />
          <AddressRow label="CardStaking" value={cardStakingAddress} />
          <AddressRow label="DemoCardGame" value={demoGameAddress} />
          <AddressRow label="Default dealer" value={defaultDealerAddress} />
        </div>

        <h2>Events</h2>
        <ul>
          <li><code>RequestedDraw(sequenceNumber, provider, requester, numCards, userRandom, gasLimit)</code></li>
          <li><code>Revealed(sequenceNumber, provider, requester, cards, combinedSeed)</code></li>
          <li><code>CallbackFailed(sequenceNumber, requester, reason)</code> - the reveal still succeeded on-chain even if your callback reverted.</li>
          <li><code>Refunded(sequenceNumber, requester, amount)</code></li>
        </ul>
      </div>
    </>
  );
}
