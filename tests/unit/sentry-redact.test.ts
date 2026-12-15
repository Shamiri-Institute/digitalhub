// @vitest-environment node
import type { ErrorEvent } from "@sentry/nextjs";
import { DrizzleQueryError } from "drizzle-orm";
import { DatabaseError } from "pg";
import { describe, expect, it } from "vitest";

import { redactDatabaseErrors } from "#/lib/sentry-redact";

function failedQuery() {
  const cause = new DatabaseError('invalid input syntax for type uuid: "secret-value"', 0, "error");
  cause.code = "22P02";
  return new DrizzleQueryError(
    "select * from transcription where id = $1",
    ["transcript text"],
    cause,
  );
}

// The shape Sentry gives a thrown error and its linked cause.
function eventFor(error: Error, valueLength = Infinity): ErrorEvent {
  const chain = [error, error.cause as Error];
  return {
    type: undefined,
    exception: {
      values: chain.map((e) => ({ type: e.name, value: e.message.slice(0, valueLength) })),
    },
  };
}

const leaks = /select|transcript text|secret-value/;

describe("redactDatabaseErrors", () => {
  it("replaces a failed query and its Postgres cause with the Postgres code", () => {
    const error = failedQuery();
    const event = redactDatabaseErrors(eventFor(error), { originalException: error });
    expect(event.exception?.values).toEqual([
      { type: "DrizzleQueryError", value: "Database error 22P02" },
      { type: "DatabaseError", value: "Database error 22P02" },
    ]);
  });

  it("recognises a value Sentry truncated", () => {
    const error = failedQuery();
    const event = redactDatabaseErrors(eventFor(error, 20), { originalException: error });
    expect(JSON.stringify(event)).not.toMatch(leaks);
  });

  it("redacts a failed query the hint doesn't carry", () => {
    const event = redactDatabaseErrors(eventFor(failedQuery()), {});
    expect(event.exception?.values?.[0]?.value).toBe("Database error");
  });

  it("redacts a logged failed query in the breadcrumbs", () => {
    const event: ErrorEvent = {
      type: undefined,
      breadcrumbs: [
        { category: "console", message: "kept" },
        { category: "console", message: String(failedQuery()), data: { arguments: [] } },
      ],
    };
    const redacted = redactDatabaseErrors(event, {});
    expect(redacted.breadcrumbs?.[0]?.message).toBe("kept");
    expect(JSON.stringify(redacted)).not.toMatch(leaks);
  });

  it("leaves other errors alone", () => {
    const error = new Error("S3 refused the upload", { cause: new Error("timeout") });
    const event = redactDatabaseErrors(eventFor(error), { originalException: error });
    expect(event.exception?.values?.map((e) => e.value)).toEqual([
      "S3 refused the upload",
      "timeout",
    ]);
  });
});
