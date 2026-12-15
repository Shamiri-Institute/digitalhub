// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";

import { expect, it } from "vitest";

import { migrationsOutOfOrder } from "#/scripts/db/migration-journal";

it("accepts the repository's migration journal", () => {
  const journal = JSON.parse(
    readFileSync(path.join(__dirname, "../../drizzle/meta/_journal.json"), "utf8"),
  ) as { entries: Parameters<typeof migrationsOutOfOrder>[0] };

  expect(journal.entries.length).toBeGreaterThan(0);
  expect(migrationsOutOfOrder(journal.entries)).toEqual([]);
});

it("flags a migration dated no later than the one before it", () => {
  const entries = [
    { idx: 0, tag: "0000_first", when: 2000 },
    { idx: 1, tag: "0001_merged_late", when: 1000 },
    { idx: 2, tag: "0002_same_time", when: 2000 },
    { idx: 3, tag: "0003_later", when: 3000 },
  ];

  expect(migrationsOutOfOrder(entries)).toEqual([
    "0001_merged_late is dated no later than 0000_first, so drizzle skips it",
  ]);
  entries[1] = { idx: 1, tag: "0001_merged_late", when: 2000 };
  expect(migrationsOutOfOrder(entries)).toEqual([
    "0001_merged_late is dated no later than 0000_first, so drizzle skips it",
    "0002_same_time is dated no later than 0001_merged_late, so drizzle skips it",
  ]);
});

it("flags an entry whose idx is not its position", () => {
  expect(
    migrationsOutOfOrder([
      { idx: 0, tag: "0000_first", when: 1000 },
      { idx: 2, tag: "0002_gap", when: 2000 },
    ]),
  ).toEqual(["0002_gap has idx 2 at position 1"]);
});
