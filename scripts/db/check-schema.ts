// 1. Every foreign key needs an index on its referencing columns; a partial index does not count
// 2. A migration that drops a column or table starts by setting lock_timeout, so a busy table
//    fails the deploy instead of queueing all traffic behind the lock (see drop-migrations.ts).
// 3. The migration journal is in order (see migration-journal.ts).
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { pool } from "#/db/client";
import { dropsWithoutLockTimeout } from "./drop-migrations";
import { migrationsOutOfOrder } from "./migration-journal";

const migrationsDir = path.join(__dirname, "../../drizzle");
const firstMigrationNeedingLockTimeout = 18;

async function unindexedForeignKeys() {
  const { rows } = await pool.query<{ name: string }>(`
    select c.conrelid::regclass || '.' || c.conname as name
    from pg_constraint c
    where c.contype = 'f'
      and c.connamespace = 'public'::regnamespace
      and not exists (
        select 1 from pg_index i
        where i.indrelid = c.conrelid
          and i.indpred is null
          and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] @> c.conkey
          and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] <@ c.conkey
      )
    order by 1`);
  return rows.map((r) => r.name);
}

function dropMigrationsWithoutLockTimeout() {
  return readdirSync(migrationsDir)
    .filter(
      (file) =>
        file.endsWith(".sql") && Number(file.slice(0, 4)) >= firstMigrationNeedingLockTimeout,
    )
    .filter((file) =>
      dropsWithoutLockTimeout(readFileSync(path.join(migrationsDir, file), "utf8")),
    );
}

async function main() {
  let unindexed: string[];
  try {
    unindexed = await unindexedForeignKeys();
  } finally {
    await pool.end();
  }
  const missingLockTimeout = dropMigrationsWithoutLockTimeout();
  const journal = JSON.parse(
    readFileSync(path.join(migrationsDir, "meta/_journal.json"), "utf8"),
  ) as { entries: Parameters<typeof migrationsOutOfOrder>[0] };

  const problems = [
    ...unindexed.map((name) => `foreign key without an index: ${name}`),
    ...missingLockTimeout.map(
      (file) =>
        `drizzle/${file}: a migration that drops a column or table must start with SET LOCAL lock_timeout = '5s';`,
    ),
    ...migrationsOutOfOrder(journal.entries).map(
      (problem) => `drizzle/meta/_journal.json: ${problem}`,
    ),
  ];
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exitCode = 1;
  } else {
    console.log("check-schema: ok");
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
