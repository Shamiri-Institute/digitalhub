import "server-only";

import { today } from "@internationalized/date";
import { CalendarCheck, CheckCircle2, ChevronRight, Clock } from "lucide-react";
import Link from "next/link";

import { fetchInterventionSessions, type Session } from "#/lib/actions/fetch-sessions";
import { SCHOOL_TIME_ZONE, scheduleRange, sessionsAt } from "#/lib/schedule-view";
import { cn, sessionDisplayName } from "#/lib/utils";
import { viewerTimeZone } from "#/lib/viewer-time-zone";

/**
 * What a fellow opens the app for: today's sessions at their schools, first on their home page,
 * each a tap from the school's sessions. Reuses the calendar's session promise whenever today is
 * already inside the loaded range so default loads execute zero duplicate DB queries.
 */
export async function FellowToday({
  fellowId,
  hubId,
  loadedSessions,
  loadedRange,
  loadedTimeZone,
}: {
  fellowId: string;
  hubId: string;
  loadedSessions?: Promise<Session[]> | null;
  loadedRange?: { start: Date; end: Date } | null;
  loadedTimeZone?: string | null;
}) {
  const timeZone = loadedTimeZone ?? (await viewerTimeZone()) ?? SCHOOL_TIME_ZONE;
  const date = today(timeZone);
  const todayRange = scheduleRange(
    { mode: "day", date, span: "day", attendanceRole: "fellows" },
    timeZone,
  );

  const coversToday =
    loadedSessions &&
    loadedRange &&
    loadedRange.start <= todayRange.start &&
    loadedRange.end >= todayRange.end;

  const sessions = coversToday
    ? sessionsAt(await loadedSessions, date, undefined, timeZone)
    : await fetchInterventionSessions(todayRange, { hubIds: [hubId], fellowId });

  const time = new Intl.DateTimeFormat("en-KE", { timeZone, hour: "numeric", minute: "2-digit" });
  const heading = new Intl.DateTimeFormat("en-KE", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date.toDate(timeZone));

  return (
    <section
      aria-labelledby="fellow-today"
      className="overflow-hidden rounded-xl border bg-background-secondary/70"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-white/80 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <h2 id="fellow-today" className="font-heading text-base font-semibold text-shamiri-black">
            Today&apos;s sessions
          </h2>
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-0.5 text-xs tabular-nums",
              sessions.length > 0
                ? "bg-shamiri-lime-soft font-semibold text-shamiri-new-blue"
                : "bg-shell font-medium text-shamiri-text-grey",
            )}
          >
            {sessions.length === 0
              ? "All clear"
              : `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"}`}
          </span>
        </div>
        <p className="text-xs font-medium text-shamiri-text-grey">{heading}</p>
      </div>

      {sessions.length === 0 ? (
        <p className="flex items-center gap-2.5 px-4 py-3.5 text-sm text-shamiri-text-dark-grey">
          <CalendarCheck aria-hidden className="size-4 shrink-0 text-shamiri-green" />
          No sessions scheduled today. Check your upcoming sessions below.
        </p>
      ) : (
        <ul className="divide-y divide-grey-border bg-white">
          {sessions.map((session) => {
            const groups = session.school?.interventionGroups
              .map((group) => group.groupName)
              .filter(Boolean);
            const completed = session.occurred;
            const cancelled = session.status === "Cancelled";
            return (
              <li key={session.id}>
                <Link
                  href={
                    session.school
                      ? `/fel/schools/${session.school.visibleId}/sessions`
                      : "/fel/schools"
                  }
                  prefetch={false}
                  className="group flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-background-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-shamiri-new-blue focus-visible:outline-hidden"
                >
                  <span className="inline-flex w-[4.5rem] shrink-0 items-center gap-1 text-sm font-semibold tabular-nums text-shamiri-black">
                    <Clock aria-hidden className="size-3.5 text-shamiri-text-grey" />
                    {time.format(session.sessionDate)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-semibold",
                          cancelled
                            ? "border-red-border bg-red-bg text-red-base"
                            : completed
                              ? "border-green-border bg-green-bg text-green-base"
                              : "border-blue-border bg-blue-bg text-blue-base",
                        )}
                      >
                        {completed && <CheckCircle2 aria-hidden className="size-3" />}
                        {sessionDisplayName(session.session?.sessionName)}
                      </span>
                      <span className="truncate text-sm font-semibold text-shamiri-black">
                        {session.school?.schoolName ?? "School"}
                      </span>
                    </span>
                    {(groups?.length || (session.status && session.status !== "Scheduled")) && (
                      <span className="mt-0.5 block truncate text-xs text-shamiri-text-grey">
                        {[
                          groups?.length ? groups.join(", ") : null,
                          session.status === "Scheduled" ? null : session.status,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </span>
                  <span className="hidden text-xs font-medium text-shamiri-new-blue opacity-0 transition-opacity group-hover:opacity-100 sm:inline">
                    Open school
                  </span>
                  <ChevronRight
                    aria-hidden
                    className="size-4 shrink-0 text-shamiri-text-grey transition-transform group-hover:translate-x-0.5 group-hover:text-shamiri-new-blue"
                  />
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
  return (
    <div
      aria-hidden
      className="h-[9.5rem] animate-pulse rounded-xl border bg-background-secondary/70 sm:h-[6.5rem]"
    />
  );
}
