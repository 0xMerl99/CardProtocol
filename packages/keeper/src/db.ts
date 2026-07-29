import { Pool } from "pg";
import * as fs from "fs";
import * as path from "path";
import { config } from "./config";

export const pool = new Pool({ connectionString: config.databaseUrl });

/** Re-runs the (idempotent) schema on every startup - no separate migration tracker needed at this scale. */
export async function runMigrations(): Promise<void> {
  const migrationsDir = path.join(__dirname, "..", "migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8");
    await pool.query(sql);
  }
}
