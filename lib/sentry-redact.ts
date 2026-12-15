import type { Breadcrumb, ErrorEvent, EventHint } from "@sentry/nextjs";
import { DrizzleQueryError } from "drizzle-orm";
import { DatabaseError } from "pg";

// Imported by sentry.server.config.ts, so it must not import the database client: that would open
// the pool when the server starts.

// A failed query's message carries its SQL and bound parameters, which can be a transcript or
// feedback, and the Postgres error under it can quote a value. Only the Postgres code leaves.
const QUERY_MESSAGE = /^Failed query: /;

function databaseErrorMessage(code?: string) {
  return code ? `Database error ${code}` : "Database error";
}

type Redaction = { message: string; type: string; replacement: string };

/** The database errors in an error's cause chain, each with the text Sentry gets instead. */
function databaseErrors(error: unknown) {
  const found: Redaction[] = [];
  for (let current = error, depth = 0; current instanceof Error && depth < 5; depth += 1) {
    if (current instanceof DrizzleQueryError) {
      const code = current.cause instanceof DatabaseError ? current.cause.code : undefined;
      found.push({
        message: current.message,
        type: "DrizzleQueryError",
        replacement: databaseErrorMessage(code),
      });
    } else if (current instanceof DatabaseError) {
      found.push({
        message: current.message,
        type: "DatabaseError",
        replacement: databaseErrorMessage(current.code),
      });
    }
    current = current.cause;
  }
  return found;
}

/** Whether Sentry's value is the message, or the start of it truncated to its value length. */
function isValueOf(value: string, message: string) {
  const kept = value.replace(/\.\.\.$|…$/, "");
  return value === message || (kept.length > 0 && message.startsWith(kept));
}

/**
 * Sentry's `beforeSend` for server events: replaces every database error's message, in the event's
 * exception and its linked causes, with its Postgres code. Errors reach Sentry from
 * `onRequestError`, the pool's error handler and handled-error reports alike, so it is done once
 * here rather than at each.
 */
export function redactDatabaseErrors(event: ErrorEvent, hint: EventHint): ErrorEvent {
  const redactions = databaseErrors(hint.originalException);
  for (const exception of event.exception?.values ?? []) {
    const value = exception.value ?? "";
    const redaction = redactions.find(({ message }) => isValueOf(value, message));
    if (redaction) {
      exception.type = redaction.type;
      exception.value = redaction.replacement;
    } else if (QUERY_MESSAGE.test(value)) {
      // A query error the hint doesn't carry, as when another copy of drizzle-orm threw it.
      exception.type = "DrizzleQueryError";
      exception.value = databaseErrorMessage();
    }
  }
  if (event.message && QUERY_MESSAGE.test(event.message)) {
    event.message = databaseErrorMessage();
  }
  event.breadcrumbs = event.breadcrumbs?.map(redactBreadcrumb);
  return event;
}

/** A logged failed query, as a console breadcrumb, keeps only that it was one. */
function redactBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb {
  const logged = [breadcrumb.message, JSON.stringify(breadcrumb.data ?? {})].join(" ");
  if (!logged.includes("Failed query: ")) return breadcrumb;
  return { ...breadcrumb, message: "Database error (logged; redacted)", data: undefined };
}
