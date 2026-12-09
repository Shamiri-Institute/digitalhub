import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";

import {
  ForbiddenRoleError,
  NotFoundError,
  UnauthenticatedError,
} from "#/lib/auth/require-auth-role";
import { captureHandledError } from "#/lib/capture-error";

/** An expected failure whose message is safe to show the user. Not reported to Sentry. */
export class ActionError extends Error {}

function isExpected(error: unknown): error is Error {
  return (
    error instanceof ZodError ||
    error instanceof ActionError ||
    error instanceof ForbiddenRoleError ||
    error instanceof UnauthenticatedError ||
    error instanceof NotFoundError
  );
}

/**
 * Logs and reports an error a server action caught, unless it is an expected failure. Next's
 * redirects and not-found are thrown on, so Next carries them out.
 */
export function reportUnexpected(error: unknown) {
  unstable_rethrow(error);
  if (isExpected(error)) return;
  console.error(error);
  captureHandledError(error, "server-action");
}

/**
 * The failed response for an error a server action caught: an expected failure's own message, and
 * otherwise the fallback, as an unexpected error's message can carry a query or a stack's detail.
 */
export function actionFailure(
  error: unknown,
  fallback: string,
): { success: false; message: string } {
  reportUnexpected(error);
  if (error instanceof ZodError) {
    return { success: false, message: error.issues[0]?.message ?? fallback };
  }
  if (isExpected(error)) {
    return { success: false, message: error.message };
  }
  return { success: false, message: fallback };
}
