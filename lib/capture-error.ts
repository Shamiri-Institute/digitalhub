import "server-only";

import * as Sentry from "@sentry/nextjs";

/**
 * Reports an error that is caught and handled, which would otherwise reach only the logs: Sentry's
 * request hook sees only errors a request throws. Database errors are redacted by the server's
 * `beforeSend` (lib/sentry-redact.ts).
 */
export function captureHandledError(error: unknown, area: string) {
  Sentry.captureException(error, { tags: { area } });
}
