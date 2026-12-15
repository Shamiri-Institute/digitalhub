import * as Sentry from "@sentry/nextjs";

export async function setReplayConsent(enabled: boolean) {
  if (!Sentry.isEnabled()) return;
  const replay = Sentry.getReplay();

  if (!enabled) {
    // Withdrawal: stop now, and send nothing still waiting in the buffer.
    if (replay?.getRecordingMode() !== undefined) await replay.stop({ flush: false });
    return;
  }

  if (replay) {
    // Given again after a withdrawal on this page: keep a buffer to send if an error happens,
    // as `replaysOnErrorSampleRate` does from a fresh load.
    if (replay.getRecordingMode() === undefined) replay.startBuffering();
    return;
  }
  // Replay is most of the SDK's bytes, so it loads only when it will run.
  const { replayIntegration } = await import("@sentry/nextjs");
  Sentry.addIntegration(replayIntegration({ maskAllText: true, blockAllMedia: true }));
}
