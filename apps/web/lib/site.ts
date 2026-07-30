export const GITHUB_URL = process.env.NEXT_PUBLIC_GITHUB_URL || "https://github.com/0xMerl99/CardProtocol";

export interface NavLink {
  href: string;
  label: string;
  disabled?: boolean;
}

export const NAV_LINKS: NavLink[] = [
  { href: "/docs", label: "Docs" },
  { href: "/whitepaper", label: "Whitepaper" },
  { href: "/roadmap", label: "Roadmap" },
  { href: "/sdk", label: "SDK" },
  // Disabled for now - re-enable once $CARD is actually trading somewhere.
  { href: "/staking", label: "Staking", disabled: true },
];

export const FEE_AMOUNT = "0.000025";
// The chain's native gas token symbol - varies by chain (ETH, USDC on
// Arc, etc.), so it's config-driven rather than hardcoded.
export const GAS_TOKEN_SYMBOL = process.env.NEXT_PUBLIC_GAS_TOKEN_SYMBOL || "ETH";
export const REFUND_DELAY_SECONDS = 90;
export const REVEAL_LATENCY = "1-3 seconds";
export const MAX_CARDS = 52;

// Chain-ids of well-known EVM testnets. Anything not in this list is
// treated as a live/production chain, which flips the site's copy to
// something that doesn't misrepresent a real deployment as play money.
const KNOWN_TESTNET_CHAIN_IDS = [11155111, 421614, 84532, 11155420, 31337];

export const CURRENT_CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 11155111);
export const CURRENT_CHAIN_NAME = process.env.NEXT_PUBLIC_CHAIN_NAME || "Ethereum Sepolia";
export const IS_TESTNET = KNOWN_TESTNET_CHAIN_IDS.includes(CURRENT_CHAIN_ID);

export const NETWORK_BADGE = IS_TESTNET ? `Testnet · ${CURRENT_CHAIN_NAME}` : `Live on ${CURRENT_CHAIN_NAME}`;

export const FOOTER_DISCLAIMER = IS_TESTNET
  ? "Testnet only - no real funds, no wagering."
  : `Live on ${CURRENT_CHAIN_NAME}. This is randomness infrastructure only - no wagering logic ships anywhere in this repo.`;

export const STAKING_BANNER = IS_TESTNET
  ? "Testnet only. $CARD and this staking contract are illustrative - not a real yield product, not an investment. Numbers reset whenever the testnet contracts are redeployed."
  : "$CARD and this staking contract use an illustrative economic model - not audited, not a real yield product, not investment advice - even though this deployment is on a live chain.";

export interface RoadmapPhase {
  version: string;
  status: "shipped" | "in-progress" | "planned";
  title: string;
  window: string;
  items: string[];
}

export const ROADMAP: RoadmapPhase[] = [
  {
    version: "v1.0",
    status: "shipped",
    title: "First deal",
    window: "Current",
    items: [
      `CardEntropy live on ${CURRENT_CHAIN_NAME}`,
      "Dealer keeper running - watches for requests, posts reveals",
      "TypeScript SDK published for anyone building a consumer contract",
      "DemoCardGame as a copy-paste starting point",
    ],
  },
  {
    version: "v1.1",
    status: "in-progress",
    title: "More hands at once",
    window: "Next",
    items: [
      "Room for several dealers at once, so requesters aren't stuck with one provider",
      "A public status page showing reveal latency and keeper uptime",
      "A dedicated RPC endpoint so reads aren't fighting shared public infra",
    ],
  },
  {
    version: "v2.0",
    status: "planned",
    title: "Making dealers accountable",
    window: "Later",
    items: [
      "Consequences for a dealer that goes dark mid-chain",
      "Fees that respond to actual demand instead of a fixed number",
      "Expanding past this initial deployment to more chains",
    ],
  },
];

export interface FeatureItem {
  title: string;
  description: string;
}

export const FEATURES_HEADING = "Four things you get for free";
export const FEATURES_SUBHEADING = "Plug into CardEntropy instead of building your own randomness stack from scratch.";

export const FEATURES: FeatureItem[] = [
  {
    title: "No single party controls the deck",
    description:
      "A dealer's hash-chain reveal gets mixed with your own client-side randomness before any card is drawn. Neither side can steer a hand by itself.",
  },
  {
    title: "Check the math yourself",
    description: "A reveal is just a value anyone can hash and compare against what was committed. Recompute a shuffle from its seed and you get the same hand, every time.",
  },
  {
    title: "A real SDK, not just a spec",
    description: "A typed TypeScript client, a one-function Solidity interface (ICardConsumer), and a working reference contract to copy from.",
  },
  {
    title: "Not locked to one chain",
    description: "The contracts, the keeper, and this site all take their target chain as configuration, not as something baked into the code.",
  },
];

export interface WorkflowStep {
  step: string;
  title: string;
  description: string;
}

export const WORKFLOW_HEADING = "Request, reveal, deal";
export const WORKFLOW_SUBHEADING = "Usually settles in a few seconds. Miss the window entirely and your fee comes back automatically.";

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    step: "01",
    title: "Place the request",
    description:
      "Your contract calls requestDraw() with a fresh random value and pays the dealer's posted fee. Nothing shows up within 90 seconds? Call refundRequest() and get the fee back.",
  },
  {
    step: "02",
    title: "The dealer turns their card",
    description:
      "Whoever gets there first - usually the Dealer keeper, but reveal submission is open to anyone - posts the next link in the dealer's hash chain.",
  },
  {
    step: "03",
    title: "Your contract gets dealt in",
    description:
      "CardEntropy checks the reveal, mixes it with your random value, shuffles a 52-card deck from the result, and calls cardCallback() with the cards.",
  },
];

export const QUICKSTART_EYEBROW = "Get dealt in";
export const QUICKSTART_HEADING = "One callback. That's the integration.";
