import { cardEntropyAbi } from "@card-protocol/sdk";
import { publicClient } from "./chain";
import { pool } from "./db";
import { config } from "./config";
import { log } from "./logger";

export async function ensureDealerState(): Promise<void> {
  await pool.query(
    `INSERT INTO dealer_state (dealer_address, card_entropy_address, last_scanned_block)
     VALUES ($1, $2, $3)
     ON CONFLICT (dealer_address) DO NOTHING`,
    [config.dealerAddress, config.cardEntropyAddress, (config.startBlock ?? 0n).toString()]
  );
}

async function getFromBlock(): Promise<bigint> {
  const { rows } = await pool.query<{ last_scanned_block: string }>(
    `SELECT last_scanned_block FROM dealer_state WHERE dealer_address = $1`,
    [config.dealerAddress]
  );
  const stored = rows.length ? BigInt(rows[0].last_scanned_block) : 0n;
  const floor = config.startBlock ?? 0n;
  return (stored > floor ? stored : floor) + 1n;
}

async function saveLastScannedBlock(block: bigint): Promise<void> {
  await pool.query(
    `UPDATE dealer_state SET last_scanned_block = $1, updated_at = now() WHERE dealer_address = $2`,
    [block.toString(), config.dealerAddress]
  );
}

async function persistRequest(args: {
  sequenceNumber: bigint;
  provider: string;
  requester: string;
  numCards: number;
  userRandom: string;
  gasLimit: number;
  blockNumber: bigint;
  txHash: string;
}): Promise<void> {
  await pool.query(
    `INSERT INTO requests
       (sequence_number, provider, requester, num_cards, user_random, gas_limit, request_block, request_tx_hash, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
     ON CONFLICT (sequence_number) DO NOTHING`,
    [
      args.sequenceNumber.toString(),
      args.provider,
      args.requester,
      args.numCards,
      args.userRandom,
      args.gasLimit,
      args.blockNumber.toString(),
      args.txHash,
    ]
  );
}

/** Scans one batch of new blocks for RequestedDraw events addressed to this dealer. */
export async function pollOnce(): Promise<void> {
  const fromBlock = await getFromBlock();
  const latest = await publicClient.getBlockNumber();
  if (fromBlock > latest) return;

  const logs = await publicClient.getContractEvents({
    address: config.cardEntropyAddress,
    abi: cardEntropyAbi,
    eventName: "RequestedDraw",
    args: { provider: config.dealerAddress },
    fromBlock,
    toBlock: latest,
  });

  for (const entry of logs) {
    const { sequenceNumber, provider, requester, numCards, userRandom, gasLimit } = entry.args;
    if (sequenceNumber === undefined || !provider || !requester || numCards === undefined || !userRandom) continue;

    await persistRequest({
      sequenceNumber,
      provider,
      requester,
      numCards: Number(numCards),
      userRandom,
      gasLimit: Number(gasLimit ?? 0),
      blockNumber: entry.blockNumber,
      txHash: entry.transactionHash,
    });
    log.info(`Indexed request #${sequenceNumber} from ${requester} (${numCards} cards)`);
  }

  await saveLastScannedBlock(latest);
}

export async function startWatcher(): Promise<never> {
  await ensureDealerState();
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      await pollOnce();
    } catch (err) {
      log.error("watcher error:", err);
    }
    await new Promise((resolve) => setTimeout(resolve, config.pollingIntervalMs));
  }
}
