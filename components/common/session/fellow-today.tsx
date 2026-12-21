import "server-only";

import { today } from "@internationalized/date";
import { CalendarCheck, ChevronRight } from "lucide-react";
import Link from "next/link";

import { fetchInterventionSessions } from "#/lib/actions/fetch-sessions";
import { SCHOOL_TIME_ZONE, scheduleRange } from "#/lib/schedule-view";
import { sessionDisplayName } from "#/lib/utils";
import { viewerTimeZone } from "#/lib/viewer-time-zone";

/**
 * What a fellow opens the app for: today's sessions at their schools, first on their home page, each
 * a tap from the school's sessions. The counts and the calendar follow it.
 */
export async function FellowToday({ fellowId, hubId }: { fellowId: string; hubId: string }) {
  // Before the browser has sent its zone, today is the schools' day.
  const timeZone = (await viewerTimeZone()) ?? SCHOOL_TIME_ZONE;
  const date = today(timeZone);
  const sessions = await fetchInterventionSessions(
    scheduleRange({ mode: "day", date, span: "day", attendanceRole: "fellows" }, timeZone),
    { hubIds: [hubId], fellowId },
  );
  const time = new Intl.DateTimeFormat("en-KE", { timeZone, hour: "numeric", minute: "2-digit" });
  const heading = new Intl.DateTimeFormat("en-KE", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date.toDate(timeZone));

  return (
    <section aria-labelledby="fellow-today" className="rounded-xl bg-white p-4 shadow-panel">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="fellow-today" className="font-heading text-lg font-semibold text-shamiri-black">
          Today
        </h2>
        <p className="text-sm text-muted-foreground">{heading}</p>
      </div>
      {sessions.length === 0 ? (
        <p className="mt-2 flex items-center gap-2 text-sm text-shamiri-text-dark-grey">
          <CalendarCheck aria-hidden className="size-4 text-shamiri-text-grey" />
          No sessions today. Your upcoming sessions are in the schedule below.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-grey-border">
          {sessions.map((session) => {
            const groups = session.school?.interventionGroups.map((group) => group.groupName);
            return (
              <li key={session.id}>
                <Link
                  href={
                    session.school
                      ? `/fel/schools/${session.school.visibleId}/sessions`
                      : "/fel/schools"
                  }
                  className="-mx-2 flex min-h-14 items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-background-secondary focus-visible:ring-2 focus-visible:ring-shamiri-new-blue focus-visible:outline-hidden"
                >
                  <span className="w-20 shrink-0 text-sm font-medium tabular-nums text-shamiri-black">
                    {time.format(session.sessionDate)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-shamiri-black">
                      {sessionDisplayName(session.session?.sessionName)} ·{" "}
                      {session.school?.schoolName ?? "School"}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {[groups?.join(", "), session.status === "Scheduled" ? null : session.status]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-shamiri-text-grey" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function FellowTodaySkeleton() {
  return <div aria-hidden className="h-24 animate-pulse rounded-xl bg-white shadow-panel" />;
}
