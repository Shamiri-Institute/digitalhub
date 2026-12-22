import "server-only";

import { today } from "@internationalized/date";
import { CalendarCheck, CheckCircle2, ChevronRight, Clock } from "lucide-react";
import Link from "next/link";

import type { Session } from "#/lib/actions/fetch-sessions";
import { SCHOOL_TIME_ZONE, sessionsAt } from "#/lib/schedule-view";
import { cn, sessionDisplayName } from "#/lib/utils";
import { viewerTimeZone } from "#/lib/viewer-time-zone";

/**
 * Zero-extra-query daily briefing for Supervisors above their hub calendar. Reuses the already
 * loaded schedule sessions promise so it adds zero database overhead.
 */
export async function SupervisorToday({
  loadedSessions,
  loadedRange,
  loadedTimeZone,
}: {
  loadedSessions: Promise<Session[]> | null;
  loadedRange: { start: Date; end: Date } | null;
  loadedTimeZone: string | null;
}) {
  if (!loadedSessions || !loadedRange) return <SupervisorTodaySkeleton />;
  const timeZone = loadedTimeZone ?? (await viewerTimeZone()) ?? SCHOOL_TIME_ZONE;
  const date = today(timeZone);
  const now = date.toDate(timeZone);
  if (now < loadedRange.start || now > loadedRange.end) return null;

  const allSessions = await loadedSessions;
  const todaySessions = sessionsAt(allSessions, date, undefined, timeZone);

  const time = new Intl.DateTimeFormat("en-KE", { timeZone, hour: "numeric", minute: "2-digit" });
  const heading = new Intl.DateTimeFormat("en-KE", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);

  if (todaySessions.length === 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background-secondary/70 px-4 py-2.5 text-sm">
        <span className="flex items-center gap-2 text-shamiri-text-dark-grey">
          <CalendarCheck aria-hidden className="size-4 shrink-0 text-shamiri-green" />
          <span>No hub sessions scheduled for today.</span>
        </span>
        <span className="text-xs font-medium text-shamiri-text-grey">{heading}</span>
      </div>
    );
  }

  const visibleSessions = todaySessions.slice(0, 4);
  const hiddenCount = todaySessions.length - visibleSessions.length;

  return (
    <section
      aria-labelledby="supervisor-today"
      className="overflow-hidden rounded-xl border bg-background-secondary/70"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-white/80 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <h2
            id="supervisor-today"
            className="font-heading text-sm font-semibold text-shamiri-black"
          >
            Today across your hub
          </h2>
          <span className="inline-flex items-center rounded-full bg-shamiri-lime-soft px-2 py-0.5 text-xs font-semibold tabular-nums text-shamiri-new-blue">
            {todaySessions.length} {todaySessions.length === 1 ? "session" : "sessions"}
          </span>
        </div>
        <span className="text-xs font-medium text-shamiri-text-grey">{heading}</span>
      </div>
      <ul className="grid grid-cols-1 divide-y divide-grey-border bg-white sm:grid-cols-2 sm:divide-y-0">
        {visibleSessions.map((session, index) => {
          const completed = session.occurred;
          const cancelled = session.status === "Cancelled";
          return (
            <li
              key={session.id}
              className={cn(
                index >= 2 && "sm:border-t",
                index % 2 === 1 && "sm:border-l",
                "border-grey-border",
              )}
            >
              <Link
                href={
                  session.school
                    ? `/sc/schools/${session.school.visibleId}/sessions`
                    : "/sc/schools"
                }
                prefetch={false}
                className="group flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-background-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-shamiri-new-blue focus-visible:outline-hidden"
              >
                <span className="inline-flex w-16 shrink-0 items-center gap-1 text-xs font-semibold tabular-nums text-shamiri-text-dark-grey">
                  <Clock aria-hidden className="size-3.5 text-shamiri-text-grey" />
                  {time.format(session.sessionDate)}
                </span>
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
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-shamiri-black">
                  {session.school?.schoolName ?? session.venue ?? "School"}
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
      {hiddenCount > 0 && (
        <div className="border-t bg-background-secondary/60 px-4 py-1.5 text-xs font-medium text-shamiri-text-grey">
          +{hiddenCount} more {hiddenCount === 1 ? "session" : "sessions"} today in the calendar
          below
        </div>
      )}
    </section>
  );
}

export function SupervisorTodaySkeleton() {
  return (
    <div
      aria-hidden
      className="h-[5.375rem] animate-pulse rounded-xl border bg-background-secondary/70"
    />
  );
}
