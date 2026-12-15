// How the survey actions answer a refused or failed request. Kept out of the "use server" files,
// where every export would be a public endpoint.

import { refresh } from "next/cache";
import type { z } from "zod";

import { SurveyQuestionnaireStatus } from "#/db/enums";
import { NotFoundError } from "#/lib/auth/require-auth-role";
import { ActionError } from "#/lib/errors";
import type { CopyCommandResult } from "#/lib/survey/copy/copy";
import { refusalMessage } from "#/lib/survey/copy/decide";
import { unavailableMessage } from "#/lib/survey/scan-pages/place";
import type { MoveResult } from "#/lib/survey/scan-pages/set-aside";
import type { ActionResponse } from "#/types/actions.types";

/** An expected failure whose message is safe to show the research user. */
export class SurveyError extends ActionError {}

export function invalid<T>(error: z.ZodError): ActionResponse<T> {
  return { success: false, message: error.issues[0]?.message ?? "Please check the form" };
}

/**
 * The reply to verifying or reopening a copy. An unchanged or refused copy refreshes the page too,
 * since someone else's change can be the reason and the page should show it.
 */
export function copyActionResponse(result: CopyCommandResult): ActionResponse {
  switch (result.kind) {
    case "changed":
      refresh();
      return {
        success: true,
        message:
          result.to === SurveyQuestionnaireStatus.VERIFIED
            ? "The copy is verified"
            : "The copy is reopened",
      };
    case "unchanged":
      refresh();
      return {
        success: true,
        message:
          result.because === "already-verified"
            ? "This copy is already verified"
            : "This copy is already open",
      };
    case "refused":
      refresh();
      return { success: false, message: refusalMessage(result.refusal) };
    case "not-found":
      throw new NotFoundError("Copy");
    default:
      return result satisfies never;
  }
}

// A deleted upload or a page out of the viewer's scope; refreshing takes its card off the list.
export const SCAN_PAGE_GONE_MESSAGE = "This page is no longer in your list.";

/** The reply to setting a page aside or putting it back. Either way it leaves the viewer's list. */
export function scanPageMoveResponse(
  result: MoveResult<"waiting"> | MoveResult<"set-aside">,
  movedMessage: string,
): ActionResponse {
  switch (result.kind) {
    case "moved":
      refresh();
      return { success: true, message: movedMessage };
    case "unavailable":
      refresh();
      return { success: false, message: unavailableMessage(result.because) };
    case "not-found":
      refresh();
      return { success: false, message: SCAN_PAGE_GONE_MESSAGE };
    default:
      return result satisfies never;
  }
}
