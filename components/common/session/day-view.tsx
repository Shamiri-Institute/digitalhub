"use client";

import { isToday } from "@internationalized/date";
import type { ImplementerRole } from "#/db/enums";
import { formatInTimeZone } from "date-fns-tz";
import type { CalendarState } from "react-stately";
import type { Session } from "#/lib/actions/fetch-sessions";
import { sessionsAt } from "#/lib/schedule-view";
import { cn } from "#/lib/utils";
import { SessionList, type SessionDialogOpener } from "./session-list";

// 6 AM - 6 PM session scheduling window
const HOURS = Array.from({ length: 13 }, (_, i) => 6 + i);

function formatHour(hour: number) {
  const hourIn12HourFormat = hour % 12 === 0 ? 12 : hour % 12;
  const period = hour < 12 ? "AM" : "PM";
  return `${hourIn12HourFormat}:00 ${period}`;
}

export function DayView({
  state,
  timeZone,
  role,
  openDialog,
  supervisorId,
  fellowId,
  sessions: allSessions,
}: {
  state: CalendarState;
  timeZone: string;
  role: ImplementerRole;
  openDialog: SessionDialogOpener;
  supervisorId?: string;
  fellowId?: string;
  sessions: Session[];
}) {
  const currentDate = state.visibleRange.start;
  const isTodayCell = isToday(currentDate, timeZone);
  const dayInstant = currentDate.toDate(timeZone);
  const headerLabel = formatInTimeZone(dayInstant, timeZone, "EEEE, d MMMM");
  const sessions = sessionsAt(allSessions, currentDate, undefined, timeZone);

  return (
    <div className="overflow-hidden rounded-xl border border-grey-border bg-white">
      <div
        className={cn(
          "sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-grey-border px-4 py-3",
          isTodayCell ? "bg-shamiri-lime-subtle" : "bg-background-secondary",
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums",
              isTodayCell
                ? "bg-shamiri-new-blue text-white"
                : "bg-white text-shamiri-black ring-1 ring-black/[0.08]",
            )}
          >
            {currentDate.day}
          </span>
          <span
            className={cn(
              "text-sm font-semibold sm:text-base",
              isTodayCell ? "text-shamiri-new-blue" : "text-shamiri-black",
            )}
          >
            {headerLabel}
          </span>
          {isTodayCell && (
            <span className="rounded-full bg-shamiri-lime-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-shamiri-new-blue ring-1 ring-shamiri-new-blue/15">
              Today
            </span>
          )}
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums",
            sessions.length > 0
              ? isTodayCell
                ? "bg-shamiri-lime-soft text-shamiri-new-blue ring-1 ring-shamiri-new-blue/15"
                : "bg-shamiri-new-light-blue text-shamiri-new-blue"
              : "bg-white text-shamiri-text-grey ring-1 ring-black/[0.06]",
          )}
        >
          {sessions.length === 0
            ? "No sessions"
            : `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"}`}
        </span>
      </div>

      <div>
        {HOURS.map((hour) => (
          <div
            key={hour}
            className="grid grid-cols-[4.5rem_minmax(0,1fr)] divide-x divide-grey-border border-t border-grey-border first:border-t-0 sm:grid-cols-[5.75rem_minmax(0,1fr)]"
          >
            <div className="bg-background-secondary/70 px-2.5 py-2.5 text-xs font-medium tabular-nums text-shamiri-text-grey sm:px-3.5 sm:text-[0.8125rem]">
              {formatHour(hour)}
            </div>
            <div className="min-h-[4rem] p-2 sm:min-h-[4.75rem] sm:p-2.5 lg:min-h-[5.5rem]">
              <SessionList
                sessions={sessionsAt(sessions, currentDate, hour, timeZone)}
                role={role}
                openDialog={openDialog}
                fellowId={fellowId}
                supervisorId={supervisorId}
                timeZone={timeZone}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
