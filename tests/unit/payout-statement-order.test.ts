// @vitest-environment node
import { inArray, sql } from "drizzle-orm";
import { afterAll, expect, it } from "vitest";

import { db, pool } from "#/db/client";
import { payoutStatements } from "#/db/schema";

const insertedIds: string[] = [];

afterAll(async () => {
  if (insertedIds.length > 0) {
    await db.delete(payoutStatements).where(inArray(payoutStatements.id, insertedIds));
  }
});

// Marking and unmarking an attendance each write the statement that the latest one calls for, so
// the newest by created_at must be the one written last, even from a transaction that began first.
it("dates a statement by when it was written, not when its transaction began", async () => {
  const {
    rows: [attendance],
  } = await db.execute<{ id: number; createdBy: string }>(sql`
    select a.id, (select id from users order by id limit 1) as "createdBy"
    from fellow_attendances a order by a.id limit 1`);
  if (!attendance) throw new Error("Seed the database first");
  const statement = (id: string, reason: string) => ({
    id,
    fellowAttendanceId: attendance.id,
    amount: 0,
    reason,
    createdBy: attendance.createdBy,
  });
  const beganFirst = `payout_e2e_first_${Date.now()}`;
  const wroteFirst = `payout_e2e_second_${Date.now()}`;
  insertedIds.push(beganFirst, wroteFirst);

  const slow = await pool.connect();
  try {
    await slow.query("begin");
    await slow.query("select 1");
    await db.insert(payoutStatements).values(statement(wroteFirst, "MARK_SESSION_ATTENDANCE"));
    await slow.query(
      "insert into payout_statements (id, fellow_attendance_id, amount, reason, created_by, updated_at) values ($1, $2, 0, 'UNMARK_SESSION_ATTENDANCE', $3, now())",
      [beganFirst, attendance.id, attendance.createdBy],
    );
    await slow.query("commit");
  } finally {
    slow.release();
  }

  const stored = await db
    .select({ id: payoutStatements.id, createdAt: payoutStatements.createdAt })
    .from(payoutStatements)
    .where(inArray(payoutStatements.id, insertedIds))
    .orderBy(payoutStatements.createdAt);
  expect(stored.map((row) => row.id)).toEqual([wroteFirst, beganFirst]);
});
