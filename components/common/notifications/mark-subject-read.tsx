"use client";

import { useEffect } from "react";

import { readSubjectNotifications } from "#/lib/actions/notifications";
import type { SubjectType } from "#/lib/notifications/registry";

/** Sent on `window` when notifications were marked read outside the bell, so it recounts. */
export const NOTIFICATIONS_CHANGED = "notifications-changed";

/** Marks the viewer's notifications about a subject read once its page is open. */
export function MarkSubjectRead({
  subjectType,
  subjectId,
  version,
}: {
  subjectType: SubjectType;
  subjectId: string;
  /** Changes when the page shows something new, such as a comment the viewer was notified of. */
  version: number;
}) {
  // effect: a prefetch renders the page too, so only an open page may mark its notifications read
  useEffect(() => {
    readSubjectNotifications(subjectType, subjectId)
      .then((response) => {
        if (response.data) window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
      })
      // Best effort: offline or mid-deploy, the notifications stay unread and nothing breaks.
      .catch(() => {});
  }, [subjectType, subjectId, version]);
  return null;
}
