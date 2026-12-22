"use client";

import * as Sentry from "@sentry/nextjs";

const BUG_MAILTO =
  "mailto:tech-support@shamiri.institute?subject=Bug%20report%20for%20Shamiri%20Hub";

/** Opens Sentry's built-in bug report modal on demand, falling back to email when Sentry is off. */
export async function openBugReport() {
  try {
    let feedback = Sentry.getFeedback();
    if (!feedback && Sentry.isEnabled()) {
      const { feedbackIntegration } = await import("@sentry/nextjs");
      feedback = feedbackIntegration({ colorScheme: "system", autoInject: false });
      Sentry.addIntegration(feedback);
    }
    if (feedback) {
      const form = await feedback.createForm();
      form.appendToDom();
      form.open();
      return;
    }
  } catch {
    // Fall back to email below when Sentry feedback cannot initialize.
  }
  window.location.assign(BUG_MAILTO);
}
