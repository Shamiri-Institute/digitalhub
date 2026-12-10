import * as Sentry from "@sentry/nextjs";

import { dataCollection, sentryEnvironment, tracesSampler } from "./sentry.shared";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  environment: sentryEnvironment,

  tracesSampler,

  debug: false,

  dataCollection,

  replaysOnErrorSampleRate: 1.0,

  replaysSessionSampleRate: 0.1,
});

// Replay and the "Report a Bug" widget are most of the SDK's bytes, so they load after the page.
if (Sentry.isEnabled()) {
  window.addEventListener("load", () => {
    void import("@sentry/nextjs").then(({ replayIntegration, feedbackIntegration }) => {
      Sentry.addIntegration(replayIntegration({ maskAllText: true, blockAllMedia: true }));
      Sentry.addIntegration(feedbackIntegration({ colorScheme: "system" }));
    });
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
