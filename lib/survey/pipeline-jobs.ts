import "server-only";

import { and, eq, inArray } from "drizzle-orm";

import { db, type Transaction } from "#/db/client";
import { SurveyAuditActor, SurveyUploadStatus } from "#/db/enums";
import { surveyUpload } from "#/db/schema";
import { SurveyError } from "#/lib/actions/survey/respond";
import type { AdminScope } from "#/lib/auth/admin-access";
import { NotFoundError } from "#/lib/auth/require-auth-role";
import { implementerHubsInProject } from "#/lib/auth/require-hub-role";
import {
  recordSurveyEvent,
  SurveyAuditAction,
  SurveyAuditEntity,
  type SurveyEventActor,
} from "#/lib/survey/audit";
import { isStuck } from "#/lib/survey/pipeline-deadlines";
import { mayRunAgain } from "#/lib/survey/scan-upload-status";

/**
 * Runs a failed or stuck upload again, as its next attempt. It goes back to UPLOADED, so the next
 * notification run queues it and tells the pipeline; from then on the old attempt's page images,
 * page posts and status reports are refused as stale (a download link or a lookup carries no
 * attempt, so the old job finds out on its next of those). Pages an earlier attempt placed on a
 * printed page stay as they are.
 */
export async function rerunScanUpload(scope: AdminScope, uploadId: string) {
  return db.transaction(async (tx) => {
    const [upload] = await tx
      .select({
        status: surveyUpload.status,
        attempt: surveyUpload.attempt,
        fileName: surveyUpload.fileName,
        stuck: isStuck(surveyUpload.status, surveyUpload.stuckAfter),
      })
      .from(surveyUpload)
      .where(
        and(
          eq(surveyUpload.id, uploadId),
          inArray(
            surveyUpload.hubId,
            implementerHubsInProject(scope.implementerId, scope.projectId),
          ),
        ),
      )
      .for("update");
    if (!upload) {
      throw new NotFoundError("Upload");
    }
    if (!mayRunAgain(upload)) {
      throw new SurveyError("Only a failed or stuck upload can be run again");
    }

    const attempt = await startNextAttempt(tx, {
      uploadId,
      from: { status: upload.status, attempt: upload.attempt, stuck: upload.stuck },
      actor: { kind: SurveyAuditActor.USER, userId: scope.userId },
      automatically: false,
    });
    return { fileName: upload.fileName, attempt };
  });
}

/**
 * Moves a locked upload to its next attempt, back at UPLOADED, and records who did it. Takes the
 * upload as locked, so it refuses to run if the attempt changed since.
 */
export async function startNextAttempt(
  tx: Transaction,
  {
    uploadId,
    from,
    actor,
    automatically,
  }: {
    uploadId: string;
    from: { status: SurveyUploadStatus; attempt: number; stuck: boolean };
    actor: SurveyEventActor;
    automatically: boolean;
  },
) {
  const [rerun] = await tx
    .update(surveyUpload)
    .set({
      status: SurveyUploadStatus.UPLOADED,
      attempt: from.attempt + 1,
      // Counted again, so a re-run can recover from a count an earlier attempt got wrong.
      pageCount: null,
      error: null,
      lastHeartbeatAt: null,
      notifyTries: 0,
      notifyNextAt: null,
      notifiedAt: null,
      notifyError: null,
      stuckAfter: null,
      rerunAutomatically: automatically,
    })
    .where(and(eq(surveyUpload.id, uploadId), eq(surveyUpload.attempt, from.attempt)))
    .returning({ attempt: surveyUpload.attempt });
  if (!rerun) {
    throw new Error(`Upload ${uploadId} changed while locked`);
  }
  await recordSurveyEvent(tx, {
    actor,
    entityType: SurveyAuditEntity.SCAN_UPLOAD,
    entityId: uploadId,
    action: SurveyAuditAction.SCAN_RERUN,
    before: from,
    after: { status: SurveyUploadStatus.UPLOADED, attempt: rerun.attempt, automatically },
    ...(automatically && { reason: "the pipeline stopped before reading every page" }),
  });
  return rerun.attempt;
}
