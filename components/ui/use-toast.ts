import { Toast as ToastPrimitive } from "@base-ui/react/toast";
import type * as React from "react";

const toastManager = ToastPrimitive.createToastManager();

type ToastOptions = {
  title?: React.ReactNode;
  description?: React.ReactNode;
  variant?: "default" | "destructive";
  action?: { label: string; onClick: () => void };
};

// The error toasts on screen, by their text: the same failure twice shows once.
const openErrors = new Map<string, string>();

function toast({ title, description, variant = "default", action }: ToastOptions) {
  const isError = variant === "destructive";
  const errorKey =
    isError && typeof title !== "object" && typeof description !== "object"
      ? `${title ?? ""}\n${description ?? ""}`
      : null;
  const repeated = errorKey === null ? undefined : openErrors.get(errorKey);
  if (repeated) toastManager.close(repeated);
  let id = "";
  id = toastManager.add({
    title,
    description,
    type: variant,
    // An error stays twice as long as a confirmation, and its timer pauses while it is hovered or
    // focused. It does not stay for good: the toast sits over a dialog's buttons, and the action
    // that failed is often the one to try again.
    ...(isError && { timeout: 10_000 }),
    actionProps: action && { children: action.label, onClick: action.onClick },
    // Only while it is still the one on screen: the toast it replaced closes after this one opens.
    onClose: () => {
      if (errorKey !== null && openErrors.get(errorKey) === id) openErrors.delete(errorKey);
    },
  });
  if (errorKey !== null) openErrors.set(errorKey, id);
  return { id, dismiss: () => toastManager.close(id) };
}

const unexpectedFailure = {
  title: "Something went wrong, please try again",
  description: "Check your connection, then try again.",
};

/**
 * Wraps an async event handler so React gets a handler that returns void.
 * A rejection shows a destructive toast and is rethrown, so it still reaches the
 * console in development and Sentry in production as an unhandled rejection.
 */
function toastOnError<A extends unknown[]>(fn: (...args: A) => Promise<unknown>) {
  return (...args: A): void => {
    void fn(...args).catch((error: unknown) => {
      toast({ ...unexpectedFailure, variant: "destructive" });
      throw error;
    });
  };
}

/**
 * Runs async work inside `startTransition` without rejecting: React sends an error thrown in a
 * transition to the nearest error boundary. A failure shows a destructive toast and goes to
 * `reportError`, so Sentry still records it.
 */
async function toastOnFailure(work: () => Promise<unknown>) {
  try {
    await work();
  } catch (error) {
    toast({ ...unexpectedFailure, variant: "destructive" });
    reportError(error);
  }
}

export { toast, toastManager, toastOnError, toastOnFailure };
