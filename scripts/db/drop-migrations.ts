// A drop takes an ACCESS EXCLUSIVE lock on its table; without a lock_timeout a busy table queues all
// traffic behind it for the whole deploy. drizzle runs every pending migration in one transaction,
// so the timeout must be set before the migration's first statement takes any lock.

function statementsOf(migration: string) {
  return migration
    .replaceAll(/\/\*[\s\S]*?\*\//g, " ")
    .replaceAll(/--[^\n]*/g, " ")
    .split(";")
    .map((statement) => statement.trim().replaceAll(/\s+/g, " "))
    .filter(Boolean);
}

// Postgres accepts `ALTER TABLE t DROP c` without COLUMN. The words after DROP that drop something
// other than a column are listed so they do not count.
const DROPS_COLUMN_OR_TABLE =
  /^(DROP TABLE\b|ALTER TABLE\b.*\bDROP (?!CONSTRAINT\b|DEFAULT\b|NOT NULL\b|EXPRESSION\b|IDENTITY\b))/i;
const SETS_LOCK_TIMEOUT = /^SET LOCAL lock_timeout ?(=|TO) ?'?([0-9]+) ?(ms|s|min)?'?$/i;

/** Whether the migration drops a column or table without starting with a non-zero lock_timeout. */
export function dropsWithoutLockTimeout(migration: string) {
  const statements = statementsOf(migration);
  if (!statements.some((statement) => DROPS_COLUMN_OR_TABLE.test(statement))) return false;
  const timeout = statements[0]?.match(SETS_LOCK_TIMEOUT);
  return !timeout || Number(timeout[2]) === 0;
}
