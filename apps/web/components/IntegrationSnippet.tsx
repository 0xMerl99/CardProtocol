import { CodeBlock } from "./CodeBlock";
import { QUICKSTART_EYEBROW, QUICKSTART_HEADING } from "@/lib/site";

const SOLIDITY_SNIPPET = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ICardConsumer} from "card-protocol/ICardConsumer.sol";

contract MyCardGame is ICardConsumer {
    ICardEntropy public immutable cardEntropy;

    constructor(address entropy) {
        cardEntropy = ICardEntropy(entropy);
    }

    function dealHand(address dealer, bytes32 userRandom) external payable {
        cardEntropy.requestDraw{value: msg.value}(
            dealer, userRandom, 200_000, 5
        );
    }

    function cardCallback(uint64 seq, address, uint8[] calldata cards)
        external override
    {
        // cards[i] is 0-51: rank = id % 13, suit = id / 13
    }
}`;

export function IntegrationSnippet() {
  return (
    <section className="border-y border-gray-800 px-6 py-24">
      <div className="mx-auto max-w-3xl">
        <div className="mb-12 text-center">
          <p className="mb-3 text-xs uppercase tracking-wider text-gray-600">{QUICKSTART_EYEBROW}</p>
          <h2 className="text-4xl font-bold tracking-tight">{QUICKSTART_HEADING}</h2>
        </div>
        <CodeBlock code={SOLIDITY_SNIPPET} filename="MyCardGame.sol" />
      </div>
    </section>
  );
}
