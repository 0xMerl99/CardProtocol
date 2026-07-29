import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/PageHeader";
import {
  cardPonsAddress,
  cardTokenAddress,
  explorerAddressUrl,
  isPonsLaunched,
  PONS_LAUNCHPAD_BASE_URL,
} from "@/lib/contracts";
import { CURRENT_CHAIN_ID, CURRENT_CHAIN_NAME, GITHUB_URL } from "@/lib/site";

export const metadata: Metadata = { title: "$CARD | Card Protocol" };

const SUPPLY = "100,000,000";
const PONS_URL = `${PONS_LAUNCHPAD_BASE_URL}/${cardPonsAddress}`;

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-gray-800/70 py-3 text-sm last:border-0">
      <span className="text-gray-500">{label}</span>
      <span className="text-right font-mono text-gray-200">{value}</span>
    </div>
  );
}

export default function TokenPage() {
  const cardTokenExplorerUrl = cardTokenAddress ? explorerAddressUrl(cardTokenAddress) : null;

  return (
    <>
      <PageHeader
        eyebrow="Token"
        title="$CARD"
        description={`The native token of Card Protocol. Trade on Pons, ${CURRENT_CHAIN_NAME}.`}
      />

      <div className="container-page pb-24">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Contract & trading */}
          <div className="rounded-lg border border-gray-800 p-6">
            <p className="mb-1 text-xs uppercase tracking-wider text-gray-600">Pons listing</p>
            <a
              href={PONS_URL}
              target="_blank"
              rel="noreferrer"
              className="block break-all font-mono text-sm text-gray-400 underline underline-offset-4 hover:text-white"
            >
              {cardPonsAddress}
            </a>

            <div className="mt-4">
              <a
                href={PONS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-block bg-white px-5 py-2.5 text-sm font-medium text-black transition-colors hover:bg-gray-200"
              >
                Trade on Pons
              </a>
            </div>

            {cardTokenExplorerUrl && (
              <p className="mt-4 text-xs text-gray-600">
                A $CARD ERC-20 already exists on {CURRENT_CHAIN_NAME} at{" "}
                <a href={cardTokenExplorerUrl} target="_blank" rel="noreferrer" className="text-gray-400 underline underline-offset-4 hover:text-white">
                  {cardTokenAddress}
                </a>
                . That&apos;s a separate thing from a Pons listing - it&apos;ll only show a price/pool once it (or a
                token Pons creates for the launch) actually gets paired there.
              </p>
            )}
          </div>

          {/* Status */}
          <div className="rounded-lg border border-gray-800 p-6">
            <p className="mb-3 text-xs uppercase tracking-wider text-gray-600">Status</p>
            {isPonsLaunched ? (
              <p className="text-sm leading-relaxed text-gray-400">
                $CARD is listed on Pons. &quot;Graduated&quot; just means a liquidity threshold was reached - it
                isn&apos;t a quality rating, and trading happens wallet-to-wallet, non-custodially.
              </p>
            ) : (
              <p className="text-sm leading-relaxed text-gray-400">
                $CARD hasn&apos;t launched on Pons yet. This page will switch over to real contract details the
                moment that changes.
              </p>
            )}
          </div>
        </div>

        {/* Launch path */}
        <div className="mt-6 rounded-lg border border-gray-800 p-6">
          <p className="mb-3 text-xs uppercase tracking-wider text-gray-600">Launch path</p>
          <Row label="Venue" value={`Pons, ${CURRENT_CHAIN_NAME}`} />
          <Row label="Network ID" value={CURRENT_CHAIN_ID} />
          <Row label="Status" value={isPonsLaunched ? "Listed" : "Not yet launched"} />
          <Row label="If it graduates" value="Same pool stays in place - no migration" />
        </div>

        {/* Token parameters */}
        <div className="mt-6 rounded-lg border border-gray-800 p-6">
          <p className="mb-3 text-xs uppercase tracking-wider text-gray-600">Token parameters</p>
          <Row label="Supply" value={`${SUPPLY} $CARD`} />
          <Row label="Quote asset" value="WETH (planned)" />
          <Row label="Pool fee" value="Set by Pons at launch" />
          <Row label="Custody" value="Non-custodial - your wallet signs, Pons never holds the funds" />
        </div>

        <p className="mt-6 text-sm text-gray-600">
          $CARD&apos;s numbers are illustrative and unaudited - see the{" "}
          <a href="/whitepaper" className="text-gray-400 underline underline-offset-4 hover:text-white">
            whitepaper
          </a>{" "}
          for the full picture. Prices, if and when $CARD trades anywhere, can move sharply in either direction.
        </p>

        <p className="mt-6 text-sm text-gray-600">
          Official channels:{" "}
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="text-gray-400 underline underline-offset-4 hover:text-white">
            GitHub
          </a>
        </p>
      </div>
    </>
  );
}
