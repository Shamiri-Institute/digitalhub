// @vitest-environment node
import { sql } from "drizzle-orm";
import { beforeAll, expect, it } from "vitest";
import fc from "fast-check";

import { db } from "#/db/client";
import { nextStudentVisibleId } from "#/db/sql";

// fix(students): number new students from a sequence so visible IDs cannot repeat (#960)
export const commits = ["cfe3494ea6c614062dec2c250071e48a364549b3"] as const;

// The migration creates the sequence. Create it here only when this database has not migrated.
beforeAll(async () => {
  await db.execute(sql`CREATE SEQUENCE IF NOT EXISTS student_visible_number_seq`);
});

async function draw(prefix: string) {
  const result = await db.execute<{ id: string }>(
    sql`select ${nextStudentVisibleId(prefix)} as id`,
  );
  const id = result.rows[0]?.id;
  if (!id) throw new Error("The sequence returned no id");
  return id;
}

it("draws distinct student visible ids even when the draws overlap", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.stringMatching(/^[A-Z]{1,6}$/),
      fc.integer({ min: 2, max: 6 }),
      async (prefix, count) => {
        const ids = await Promise.all(Array.from({ length: count }, () => draw(prefix)));
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) {
          expect(id).toMatch(new RegExp(`^${prefix}_\\d+$`));
        }
      },
    ),
    { numRuns: 15 },
  );
});
