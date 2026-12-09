import "server-only";

import * as Sentry from "@sentry/nextjs";
import { DrizzleQueryError } from "drizzle-orm";
import { DatabaseError } from "pg";

import { errorMessageWithoutQuery } from "#/db/client";

/**
 * The error as Sentry may see it. A failed query's message carries its SQL and bound parameters,
 * and the Postgres error under it can quote a value, so a database error is sent as a new error
 * with only its Postgres code and the original's stack frames, and without its cause.
 */
export function reportableError(error: unknown): unknown {
  if (!(error instanceof DrizzleQueryError || error instanceof DatabaseError)) return error;
  const isQuery = error instanceof DrizzleQueryError;
  const reported = new Error(
    isQuery
      ? errorMessageWithoutQuery(error)
      : error.code
        ? `Database error ${error.code}`
        : "Database error",
  );
  // Neither class names its errors (pg's name is "error"), and the name groups issues in Sentry.
  reported.name = isQuery ? "DrizzleQueryError" : "DatabaseError";
  const frames = (error.stack ?? "").split("\n").filter((line) => /^\s+at /.test(line));
  reported.stack = [`${reported.name}: ${reported.message}`, ...frames].join("\n");
  return reported;
}

/**
 * Reports an error that is caught and handled, which would otherwise reach only the logs: Sentry's
 * request hook sees only errors a request throws.
 */
export function captureHandledError(error: unknown, area: string) {
  Sentry.captureException(reportableError(error), { tags: { area } });
}
