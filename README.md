# Card Protocol

An onchain commit-reveal randomness oracle for **verifiable card shuffling and
drawing**, deployable on any EVM testnet and hosted on [Render](https://render.com).

A "dealer" provider commits to the tip of an off-chain hash chain. Each
reveal exposes the next preimage down that chain - self-verifying, since
anyone can check `keccak256(revealedValue)` against the previous on-chain
commitment. Combine that reveal with a requester's own client-side entropy
and you get a Fisher-Yates shuffle neither party could have predicted or
biased alone.

This is infrastructure, not a betting product: the contracts here produce
verifiable randomness and nothing else. There is no wagering, staking-on-outcome,
or payout logic anywhere in this repo. `$CARD` and its staking contract are an
illustrative demo economic model, not a real token or investment product.

**Status: testnet demo.** Everything defaults to Ethereum Sepolia and is
reconfigurable to any EVM chain via environment variables - see
[Configuring a different chain](#configuring-a-different-chain).

## How it works

1. A consumer contract calls `requestDraw(provider, userRandom, gasLimit, numCards)`
   on `CardEntropy`, paying the provider's exact fee.
2. The Dealer keeper (or anyone - reveal submission is permissionless) submits
   the provider's next hash-chain preimage via `revealDraw`.
3. `CardEntropy` verifies the reveal, derives a shuffle from
   `keccak256(userRandom, revealedValue, sequenceNumber)`, and calls the
   consumer's `cardCallback(sequenceNumber, provider, cards)` with the result.

Full writeup: the [Whitepaper page](apps/web/app/whitepaper/page.tsx) (or run
the site and visit `/whitepaper`).

## Repository structure

```
card-protocol/
├── apps/
│   └── web/            Next.js site - Home, Docs, Whitepaper, Roadmap, SDK, Staking
├── packages/
│   ├── contracts/      Hardhat project: CardEntropy, CardToken, CardStaking, DemoCardGame
│   ├── keeper/          Dealer keeper: watches requests, relays hash-chain reveals
│   └── sdk/              TypeScript SDK shared by the keeper, deploy scripts, and the site
├── render.yaml          Render Blueprint (web service + background worker + Postgres)
└── package.json          npm workspaces root
```

Each package/app has its own `.env.example` - copy it to `.env` (or
`.env.local` for the Next.js app) and fill in the values described below.

## Prerequisites

- Node.js 18.18+ (Node 20 recommended - matches `render.yaml`)
- npm 10+
- A PostgreSQL database for the keeper (local Postgres, or a Render/managed instance)
- A Sepolia wallet with testnet ETH for deploying contracts and running the keeper -
  get some from a [Sepolia faucet](https://sepoliafaucet.com)

## Local development

```bash
npm install                     # installs every workspace from the repo root

npm run contracts:compile
npm run contracts:test          # 27 tests: CardDeck, CardEntropy, CardStaking, DemoCardGame

# Terminal 1: local chain
npm run contracts:node

# Terminal 2: deploy to it
npm run contracts:deploy:local
```

The deploy script prints contract addresses and writes:

- `packages/contracts/deployments/localhost.json` - public info (addresses, fee, dealer)
- `packages/contracts/deployments/localhost.secret.json` - the dealer's hash chain
  (**gitignored, keeper-only, never commit or share this file**)

Then wire up the keeper and site against that local deployment:

```bash
cp packages/keeper/.env.example packages/keeper/.env
# fill in RPC_URL=http://127.0.0.1:8545, CARD_ENTROPY_ADDRESS, DEALER_ADDRESS,
# DEALER_HASH_CHAIN_FILE=../contracts/deployments/localhost.secret.json,
# DATABASE_URL=<your local postgres>
npm run keeper:dev

cp apps/web/.env.example apps/web/.env.local
# fill in the NEXT_PUBLIC_* addresses from deployments/localhost.json
npm run web:dev
```

Visit `http://localhost:3000`.

## Deploying contracts to Sepolia

```bash
cp packages/contracts/.env.example packages/contracts/.env
# fill in SEPOLIA_RPC_URL and DEPLOYER_PRIVATE_KEY (funded with testnet ETH)

npm run contracts:deploy:sepolia
```

This deploys `CardToken`, `CardEntropy`, `CardStaking`, registers the deployer
as the default dealer with a fresh 10,000-request hash chain, deploys
`DemoCardGame`, and writes `packages/contracts/deployments/sepolia.json` /
`sepolia.secret.json` the same way the local flow does.

## Deploying to Arc

Arc (chain id `5042`) is Circle's L1, live and production - **not a
testnet**. Gas is paid in USDC (native 18 decimals - don't confuse this
with the separate ERC-20 USDC interface's 6 decimals). Deploying here
means real gas costs and a real, publicly-visible `$CARD` token and
staking contract. Go in deliberately:

- Fund a **dedicated deployer wallet** - don't reuse a wallet that holds
  funds you'd be upset to lose, and don't reuse this key anywhere else.
- **Never paste a private key into a chat, an AI assistant, or any tool
  that isn't your own local `.env` file.** Add `packages/contracts/.env`
  yourself, directly in your editor:

  ```bash
  cp packages/contracts/.env.example packages/contracts/.env
  # in your own editor, fill in:
  #   ARC_RPC_URL=https://rpc.blockdaemon.mainnet.arc.io  (or leave blank for the default)
  #   DEPLOYER_PRIVATE_KEY=<your funded deployer wallet's key>
  ```

  The deploy script reads this file directly via `dotenv` inside the Node
  process - the key is never printed to the terminal or logged anywhere.

- Then deploy:

  ```bash
  npm run contracts:deploy:arc
  ```

- Point `apps/web/.env.local` and `packages/keeper/.env` at
  `NEXT_PUBLIC_CHAIN_ID=5042` / `CHAIN_ID=5042`, and set
  `NEXT_PUBLIC_GAS_TOKEN_SYMBOL=USDC` on the web app (see the commented
  example block in each `.env.example`). The site automatically drops its
  "testnet demo" language once it detects a non-testnet chain id - see
  `IS_TESTNET` in `apps/web/lib/site.ts`.
- No public mainnet block explorer for Arc is confirmed yet - leave
  `NEXT_PUBLIC_EXPLORER_URL` unset until there is one; the site shows
  plain-text addresses instead of dead/wrong links in the meantime.
- Consider whether you actually want a real token/staking deployment at
  all here - `CardToken`/`CardStaking` ship with illustrative demo
  economics (see the Whitepaper page), not audited or designed for real
  value.

## Deploying to Render

1. Push this repo to GitHub/GitLab.
2. In the Render dashboard: **New → Blueprint**, point it at the repo. Render
   reads `render.yaml` and provisions:
   - `card-protocol-web` (Next.js site, Web Service)
   - `card-protocol-keeper` (Dealer keeper, Background Worker)
   - `card-protocol-keeper-db` (managed Postgres)
3. Deploy the contracts to Sepolia first (see above) if you haven't - Render
   doesn't run a blockchain, so this step happens outside Render.
4. Fill in every environment variable marked `sync: false` in `render.yaml`,
   via the Render dashboard, for both services:
   - **card-protocol-web**: the `NEXT_PUBLIC_*` contract addresses from
     `deployments/sepolia.json`, your RPC URL, and (optionally) a
     [WalletConnect project id](https://cloud.reown.com) for the wallet-connect
     modal on the Staking page.
   - **card-protocol-keeper**: `RPC_URL`, `KEEPER_PRIVATE_KEY` (a wallet funded
     with Sepolia ETH to pay gas - it does *not* need to be the dealer's own
     key, since `revealDraw` is permissionless), `CARD_ENTROPY_ADDRESS`,
     `DEALER_ADDRESS`.
5. For `DEALER_HASH_CHAIN_FILE`, use Render's **Secret Files** feature (on the
   keeper service's Environment tab) to upload `sepolia.secret.json` - Render
   mounts it at `/etc/secrets/sepolia.secret.json`. Set
   `DEALER_HASH_CHAIN_FILE=/etc/secrets/sepolia.secret.json`. Never commit this
   file to git or paste its contents into a plain env var.
6. Trigger a deploy. The keeper's logs should show it indexing requests and
   submitting reveals; the site should show live contract addresses on `/docs`.

## Configuring a different chain

Nothing here is hardcoded to Sepolia. Arc is already wired up as an `arc`
network (see above); to point at any other EVM chain (another testnet, an
L2, a private devnet):

- `packages/contracts/hardhat.config.ts` - add/edit a network entry
- `packages/keeper/.env` - `RPC_URL`, `CHAIN_ID`, `CHAIN_NAME`
- `apps/web/.env.local` - `NEXT_PUBLIC_RPC_URL`, `NEXT_PUBLIC_CHAIN_ID`,
  `NEXT_PUBLIC_CHAIN_NAME`, `NEXT_PUBLIC_EXPLORER_URL`

## Package reference

| Package | What it does | Key commands |
|---|---|---|
| `packages/contracts` | Solidity: `CardEntropy` oracle, `CardToken`, `CardStaking`, `DemoCardGame` reference consumer, `CardDeck` shuffle library | `npm run contracts:compile`, `npm run contracts:test` |
| `packages/sdk` | TypeScript SDK: typed ABIs, `CardProtocolClient`, card id ↔ rank/suit decoding, dealer hash-chain generation | `npm run sdk:build` |
| `packages/keeper` | Dealer keeper: Postgres-backed event watcher + reveal submitter | `npm run keeper:dev` / `npm run keeper:build` |
| `apps/web` | Next.js site: Home, Docs, Whitepaper, Roadmap, SDK, Staking | `npm run web:dev` / `npm run web:build` |

## Security notes

- Not audited. This is a demo/reference implementation.
- Testnet only by default - no mainnet deployment scripts or real-value flows are included.
- `CardToken` / `CardStaking` economics are illustrative placeholders, not real tokenomics.
- The Dealer keeper's private key only needs to be funded for gas; `revealDraw`
  is permissionless, so it never needs to hold or approve any consumer's funds.
- Never commit a `.env` file or a `*.secret.json` deployment artifact - both are gitignored.

## License

MIT - see [LICENSE](LICENSE).
