#!/usr/bin/env node
// Applies db/migrations/*.sql in filename order and records them in porchpost_migrations.
// Usage: DATABASE_URL=postgres://... npm run db:migrate
import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "db", "migrations");
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(url) || url.includes("host=/");
const client = new pg.Client({
  connectionString: url,
  // Neon and most hosted Postgres require TLS; local servers usually don't offer it.
  ssl: local || /sslmode=disable/.test(url) ? false : { rejectUnauthorized: true },
});

await client.connect();
try {
  await client.query(`CREATE TABLE IF NOT EXISTS porchpost_migrations (
    name text PRIMARY KEY,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);
  // Serialize concurrent runs.
  await client.query("SELECT pg_advisory_lock(7461626)");
  const { rows } = await client.query("SELECT name FROM porchpost_migrations");
  const applied = new Set(rows.map((r) => r.name));
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  let count = 0;
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(join(dir, file), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query("INSERT INTO porchpost_migrations (name) VALUES ($1)", [file]);
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw new Error(`Migration ${file} failed: ${err.message}`);
    }
    console.log(`applied ${file}`);
    count++;
  }
  console.log(count ? `${count} migration(s) applied.` : "Database is up to date.");
} finally {
  await client.query("SELECT pg_advisory_unlock(7461626)").catch(() => {});
  await client.end();
}
