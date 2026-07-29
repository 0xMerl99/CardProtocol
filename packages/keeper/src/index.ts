import { config } from "./config";
import { runMigrations } from "./db";
import { chainCapacity } from "./hashChainStore";
import { startWatcher } from "./watcher";
import { startRevealer } from "./revealer";
import { log } from "./logger";

async function main(): Promise<void> {
  log.info(`Card Protocol Dealer keeper starting for provider ${config.dealerAddress} on chain ${config.chainId}`);
  log.info(`Loaded hash chain supports ${chainCapacity()} reveals`);

  await runMigrations();
  log.info("Database schema ready");

  // The watcher (indexes RequestedDraw events) and the revealer (submits
  // reveal transactions) run concurrently and only talk to each other
  // through the `requests` table.
  await Promise.all([startWatcher(), startRevealer()]);
}

main().catch((err) => {
  log.error("fatal:", err);
  process.exit(1);
});
