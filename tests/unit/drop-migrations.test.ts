// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { expect, it } from "vitest";

import { dropsWithoutLockTimeout } from "#/scripts/db/drop-migrations";

const SET_TIMEOUT = "SET LOCAL lock_timeout = '5s';--> statement-breakpoint\n";

it.each([
  ['ALTER TABLE "students" DROP COLUMN "phone_number";'],
  ['ALTER TABLE "students" DROP "phone_number";'],
  ['ALTER TABLE "students" DROP COLUMN IF EXISTS "phone_number" CASCADE;'],
  ['DROP TABLE "files";'],
  ['-- lock_timeout is set elsewhere\nALTER TABLE "students" DROP COLUMN "phone_number";'],
  [`ALTER TABLE "students" DROP COLUMN "phone_number";\n${SET_TIMEOUT}`],
  ['SET LOCAL lock_timeout = 0;\nALTER TABLE "students" DROP COLUMN "phone_number";'],
  ["SET LOCAL lock_timeout = '0';\nDROP TABLE \"files\";"],
])("refuses a drop that does not start with a lock_timeout: %s", (migration) => {
  expect(dropsWithoutLockTimeout(migration)).toBe(true);
});

it.each([
  [`${SET_TIMEOUT}ALTER TABLE "students" DROP COLUMN "phone_number";`],
  [`/* drop the phone number */\n${SET_TIMEOUT}ALTER TABLE "students" DROP "phone_number";`],
  ["SET LOCAL lock_timeout TO '2s';\nDROP TABLE \"files\";"],
  ['ALTER TABLE "hubs" ALTER COLUMN "visible_id" DROP NOT NULL;'],
  ['ALTER TABLE "hubs" ALTER COLUMN "visible_id" DROP DEFAULT;'],
  ['ALTER TABLE "ticket_events" DROP CONSTRAINT "ticket_events_actor_check";'],
  ['CREATE TEMP TABLE "duplicate_users" ON COMMIT DROP AS SELECT 1;'],
  ['DROP INDEX "students_school_id_idx";'],
])("passes a migration that drops no column or table unguarded: %s", (migration) => {
  expect(dropsWithoutLockTimeout(migration)).toBe(false);
});

it("passes every migration the rule has applied to", () => {
  const migrationsDir = path.join(__dirname, "../../drizzle");
  const offending = readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql") && Number(file.slice(0, 4)) >= 18)
    .filter((file) =>
      dropsWithoutLockTimeout(readFileSync(path.join(migrationsDir, file), "utf8")),
    );

  expect(offending).toEqual([]);
});
