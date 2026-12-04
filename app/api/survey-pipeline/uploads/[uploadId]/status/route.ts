import { reportUploadStatus } from "#/lib/survey/pipeline-api";
import { notifyPipelineSoon } from "#/lib/survey/pipeline-notify";
import { pipelineRoute } from "#/lib/survey/pipeline-route";

export const POST = pipelineRoute<{ uploadId: string }>(async (rawBody, { uploadId }) => {
  const report = await reportUploadStatus(uploadId, rawBody);
  if (report.nextAttemptStarted) {
    notifyPipelineSoon(uploadId);
  }
  return report;
});
