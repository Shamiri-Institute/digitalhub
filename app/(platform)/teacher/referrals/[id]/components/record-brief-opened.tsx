"use client";

import { useEffect } from "react";

import { recordBriefOpened } from "#/lib/actions/teacher/referrals";

/** Tells the clinical team the teacher has opened the brief. */
export function RecordBriefOpened({ referralId }: { referralId: string }) {
  // A server render would count a prefetch of the page as opening the brief.
  // effect: records that a browser showed the brief.
  useEffect(() => {
    void recordBriefOpened(referralId);
  }, [referralId]);
  return null;
}
