import "server-only";

import { today } from "@internationalized/date";
import { CalendarCheck, CheckCircle2, ChevronRight, Clock } from "lucide-react";
import Link from "next/link";

import { Separator } from "#/components/ui/separator";
import { type Session } from "#/lib/actions/fetch-sessions";
import { sessionsAt } from "#/lib/schedule-view";
import { cn, sessionDisplayName } from "#/lib/utils";

/**
 * Zero-extra-query daily briefing for Supervisors and Hub Coordinators above their hub calendar.
 * Uses a constant two-band height (header + single horizontal/grid row = 82px) matching
 * `SupervisorTodaySkeleton` so cold `no-tz` refreshes and streamed loads cause zero layout shift.
 */
export async function SupervisorToday({
  loadedSessions,
  loadedRange,
  loadedTimeZone,
  basePath = "/sc/schools",
}: {
  loadedSessions: Promise<Session[]> | null;
  loadedRange: { start: Date; end: Date } | null;
  loadedTimeZone: string | null;
  basePath?: "/sc/schools" | "/hc/schools";
}) {
  if (!loadedSessions || !loadedRange || !loadedTimeZone) {
    return <SupervisorTodaySkeleton />;
  }

  const timeZone = loadedTimeZone;
  const date = today(timeZone);
  const now = date.toDate(timeZone);
  if (now < loadedRange.start || now > loadedRange.end) return null;

  const todaySessions = sessionsAt(await loadedSessions, date, undefined, timeZone);

  const time = new Intl.DateTimeFormat("en-KE", { timeZone, hour: "numeric", minute: "2-digit" });
  const heading = new Intl.DateTimeFormat("en-KE", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(now);

  const visibleSessions = todaySessions.slice(0, 4);

  return (
    <>
      <section
        aria-labelledby="supervisor-today"
        className="overflow-hidden rounded-xl border bg-background-secondary/70"
      >
        <div className="flex h-9 items-center justify-between gap-2 border-b bg-white/80 px-4">
          <div className="flex min-w-0 items-center gap-2">
            <h2
              id="supervisor-today"
              className="truncate font-heading text-sm font-semibold text-shamiri-black"
            >
              Today across your hub
            </h2>
            <span
              className={cn(
                "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs tabular-nums",
                todaySessions.length > 0
                  ? "bg-shamiri-lime-soft font-semibold text-shamiri-new-blue"
                  : "bg-shell font-medium text-shamiri-text-grey",
              )}
            >
              {todaySessions.length === 0
                ? "All clear"
                : `${todaySessions.length} ${todaySessions.length === 1 ? "session" : "sessions"}`}
            </span>
          </div>
          <span className="shrink-0 text-xs font-medium text-shamiri-text-grey">{heading}</span>
        </div>

        {todaySessions.length === 0 ? (
          <p className="flex h-11 items-center gap-2 bg-white px-4 text-sm text-shamiri-text-dark-grey">
            <CalendarCheck aria-hidden className="size-4 shrink-0 text-shamiri-green" />
            <span className="truncate">No hub sessions scheduled for today.</span>
          </p>
        ) : (
          <ul
            className={cn(
              "no-scrollbar flex h-11 snap-x snap-mandatory overflow-x-auto overscroll-x-contain divide-x divide-grey-border bg-white",
              visibleSessions.length === 1 && "sm:grid sm:grid-cols-1",
              visibleSessions.length === 2 && "sm:grid sm:grid-cols-2",
              visibleSessions.length === 3 && "xl:grid xl:grid-cols-3",
            )}
          >
            {visibleSessions.map((session) => {
              const completed = session.occurred;
              const cancelled = session.status === "Cancelled";
              return (
                <li
                  key={session.id}
                  className={cn(
                    "shrink-0 snap-start",
                    visibleSessions.length === 1
                      ? "w-full"
                      : "w-[84%] sm:w-auto sm:min-w-[16rem] sm:flex-1",
                  )}
                >
                  <Link
                    href={
                      session.school ? `${basePath}/${session.school.visibleId}/sessions` : basePath
                    }
                    prefetch={false}
                    className="group flex h-11 items-center gap-2.5 px-4 transition-colors hover:bg-background-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-shamiri-new-blue focus-visible:outline-hidden"
                  >
                    <span className="inline-flex w-[4.25rem] shrink-0 items-center gap-1 text-xs font-semibold tabular-nums text-shamiri-text-dark-grey">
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
        )}
      </section>
      <Separator className="bg-shamiri-light-grey" />
    </>
  );
}

export function SupervisorTodaySkeleton() {
  return (
    <>
      <div
        aria-hidden
        className="h-[5.125rem] animate-pulse rounded-xl border bg-background-secondary/70"
      />
      <Separator className="bg-shamiri-light-grey" />
    </>
  );
}
