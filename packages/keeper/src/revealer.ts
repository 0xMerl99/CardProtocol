import { decodeEventLog } from "viem";
import { cardEntropyAbi } from "@card-protocol/sdk";
import { publicClient, walletClient, account } from "./chain";
import { pool } from "./db";
import { config } from "./config";
import { revealForIndex } from "./hashChainStore";
import { log } from "./logger";

interface PendingRequest {
  sequence_number: string;
}

/**
 * How many requests against this dealer have already had their reveal
 * relayed. The hash chain is strictly sequential, so this count doubles as
 * "which link of the chain comes next" - see revealForIndex.
 */
async function revealedCount(): Promise<number> {
  const { rows } = await pool.query<{ count: string }>(
    `SELECT count(*) FROM requests WHERE provider = $1 AND status IN ('revealed', 'callback_failed')`,
    [config.dealerAddress]
  );
  return Number(rows[0].count);
}

async function nextPendingRequest(): Promise<PendingRequest | null> {
  const { rows } = await pool.query<PendingRequest>(
    `SELECT sequence_number FROM requests WHERE provider = $1 AND status = 'pending' ORDER BY sequence_number ASC LIMIT 1`,
    [config.dealerAddress]
  );
  return rows[0] ?? null;
}

async function markStatus(
  sequenceNumber: string,
  status: "revealed" | "callback_failed" | "error",
  extra: { reveal_tx_hash?: string; revealed_at?: string; error_message?: string } = {}
): Promise<void> {
  await pool.query(
    `UPDATE requests
     SET status = $1, updated_at = now(), reveal_tx_hash = COALESCE($2, reveal_tx_hash),
         revealed_at = COALESCE($3, revealed_at), error_message = $4
     WHERE sequence_number = $5`,
    [status, extra.reveal_tx_hash ?? null, extra.revealed_at ?? null, extra.error_message ?? null, sequenceNumber]
  );
}

/** Reveals the single oldest pending request, if any. Returns true if it did work. */
export async function revealNextOnce(): Promise<boolean> {
  const request = await nextPendingRequest();
  if (!request) return false;

  const index = await revealedCount();
  const reveal = revealForIndex(index);

  try {
    const hash = await walletClient.writeContract({
      address: config.cardEntropyAddress,
      abi: cardEntropyAbi,
      functionName: "revealDraw",
      args: [BigInt(request.sequence_number), reveal],
      account,
      chain: walletClient.chain,
    } as unknown as Parameters<typeof walletClient.writeContract>[0]);

    const receipt = await publicClient.waitForTransactionReceipt({ hash });

    let callbackFailed = false;
    for (const eventLog of receipt.logs) {
      try {
        const decoded = decodeEventLog({ abi: cardEntropyAbi, data: eventLog.data, topics: eventLog.topics });
        if (decoded.eventName === "CallbackFailed") callbackFailed = true;
      } catch {
        // log from a different contract - ignore
      }
    }

    await markStatus(request.sequence_number, callbackFailed ? "callback_failed" : "revealed", {
      reveal_tx_hash: hash,
      revealed_at: new Date().toISOString(),
    });
    log.info(
      `Revealed request #${request.sequence_number} (tx ${hash})${callbackFailed ? " - consumer callback reverted" : ""}`
    );
  } catch (err) {
    log.error(`Failed to reveal request #${request.sequence_number}:`, err);
    await markStatus(request.sequence_number, "error", { error_message: String((err as Error)?.message ?? err) });
  }

  return true;
}

export async function startRevealer(): Promise<never> {
  // eslint-disable-next-line no-constant-condition
  while (true) {
    let didWork = false;
    try {
      didWork = await revealNextOnce();
    } catch (err) {
      log.error("revealer loop error:", err);
    }
    await new Promise((resolve) => setTimeout(resolve, didWork ? 250 : config.pollingIntervalMs));
  }
}
