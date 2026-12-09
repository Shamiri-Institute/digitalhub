// @vitest-environment node
import { DrizzleQueryError } from "drizzle-orm";
import { DatabaseError } from "pg";
import { describe, expect, it } from "vitest";

import { reportableError } from "#/lib/capture-error";

function failedQuery() {
  const cause = new DatabaseError('invalid input syntax for type uuid: "secret-value"', 0, "error");
  cause.code = "22P02";
  return new DrizzleQueryError(
    "select * from transcription where id = $1",
    ["transcript text"],
    cause,
  );
}

describe("reportableError", () => {
  it("keeps only the Postgres code of a failed query, and its stack frames", () => {
    const original = failedQuery();
    const reported = reportableError(original) as Error;
    expect(reported.message).toBe("Database error 22P02");
    expect(reported.cause).toBeUndefined();
    expect(reported.stack).not.toMatch(/select|transcript text|secret-value/);
    expect(reported.stack).toMatch(/^DrizzleQueryError: Database error 22P02\n\s+at /);
  });

  it("drops the message of a bare Postgres error", () => {
    const original = new DatabaseError('duplicate key: "secret-value"', 0, "error");
    original.code = "23505";
    const reported = reportableError(original) as Error;
    expect(reported.message).toBe("Database error 23505");
    expect(reported.stack).not.toMatch(/secret-value/);
    expect(reported.stack).toMatch(/^DatabaseError: Database error 23505\n/);
  });

  it("passes other errors through", () => {
    const original = new Error("S3 refused the upload");
    expect(reportableError(original)).toBe(original);
  });
});
