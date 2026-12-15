type JournalEntry = { idx: number; tag: string; when: number };

// drizzle applies a migration only when its `when` is later than the newest one the database has
// applied, so an entry no later than the one before it is skipped, without an error, on every
// database that already ran that one: a branch generated before another but merged after it.
export function migrationsOutOfOrder(entries: JournalEntry[]) {
  return entries.flatMap((entry, position) => {
    const previous = entries[position - 1];
    const problems: string[] = [];
    if (entry.idx !== position) {
      problems.push(`${entry.tag} has idx ${entry.idx} at position ${position}`);
    }
    if (previous && entry.when <= previous.when) {
      problems.push(`${entry.tag} is dated no later than ${previous.tag}, so drizzle skips it`);
    }
    return problems;
  });
}
