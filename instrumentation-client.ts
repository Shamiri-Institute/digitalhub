import * as Sentry from "@sentry/nextjs";

import { consentCookieValue, parseConsent } from "./lib/consent";
import { setReplayConsent } from "./lib/sentry-replay-consent";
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
// Replay records the screen, so it waits for the viewer's consent (lib/consent.ts); the cookie
// banner starts or stops it when the viewer chooses later.
if (Sentry.isEnabled()) {
  window.addEventListener("load", () => {
    void import("@sentry/nextjs").then(({ feedbackIntegration }) => {
      Sentry.addIntegration(feedbackIntegration({ colorScheme: "system" }));
    });
    if (parseConsent(consentCookieValue(document.cookie))?.replay) {
      void setReplayConsent(true);
    }
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
