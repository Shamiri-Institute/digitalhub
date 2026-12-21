"use client";

import { openBugReport } from "#/lib/open-bug-report";

export function BugReportButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        void openBugReport();
      }}
    >
      Report a bug
    </button>
  );
}
