import { z } from "zod";

/**
 * Zod's own wording for a value the form never set ("Invalid input: expected string, received
 * undefined") reaches users of every form whose schema gives no message of its own. This replaces
 * that one case, app-wide, with what it means to them; every other message stays as written.
 */
export function requiredFieldMessage(issue: { code?: string; input?: unknown }) {
  const unset = issue.input === undefined || issue.input === null;
  // invalid_value is an enum or literal (a select) left empty; invalid_type any other field. For
  // anything else Zod keeps its own message (the undefined).
  return unset && (issue.code === "invalid_type" || issue.code === "invalid_value")
    ? "This field is required"
    : undefined;
}

z.config({ customError: requiredFieldMessage });
