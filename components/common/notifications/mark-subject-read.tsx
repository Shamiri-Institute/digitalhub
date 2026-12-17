"use client";

import { useEffect } from "react";

import { readSubjectNotifications } from "#/lib/actions/notifications";
import type { SubjectType } from "#/lib/notifications/registry";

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
    void readSubjectNotifications(subjectType, subjectId);
  }, [subjectType, subjectId, version]);
  return null;
}
