"use client";

import { parseDate, today as todayInZone } from "@internationalized/date";
import { type ImplementerRole, SessionStatus } from "#/db/enums";
import { addDays, addHours } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { CalendarCheck, CheckCircle2, Clock, XCircle } from "lucide-react";
import type { CalendarState } from "react-stately";
import { RowActionsTrigger } from "#/components/common/row-actions-menu";
import {
  SessionDropDown,
  type SessionDialogOpener,
} from "#/components/common/session/session-list";
import type { Session } from "#/lib/actions/fetch-sessions";
import { cn, sessionDisplayName } from "#/lib/utils";

export function ListView({
  state,
  timeZone,
  role,
  openDialog,
  supervisorId,
  fellowId,
  sessions,
}: {
  state: CalendarState;
  timeZone: string;
  role: ImplementerRole;
  openDialog: SessionDialogOpener;
  supervisorId?: string;
  fellowId?: string;
  sessions: Session[];
}) {
  const todayDate = todayInZone(timeZone);
  const today = todayDate.toString();
  const rangeStart = state.visibleRange.start.toDate(timeZone);
  const rangeEnd = addDays(state.visibleRange.end.toDate(timeZone), 1);
  const sessionDays = new Set(
    sessions
      .filter((session) => session.sessionDate >= rangeStart && session.sessionDate < rangeEnd)
      .map((session) => formatInTimeZone(session.sessionDate, timeZone, "yyyy-MM-dd")),
  );
  if (
    todayDate.compare(state.visibleRange.start) >= 0 &&
    todayDate.compare(state.visibleRange.end) <= 0
  ) {
    sessionDays.add(today);
  }
  const sessionGroups = [...sessionDays].toSorted();

  if (sessionGroups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border bg-background-secondary/60 px-6 py-12 text-center">
        <CalendarCheck aria-hidden className="size-5 text-shamiri-text-grey" />
        <p className="text-sm font-medium text-shamiri-text-dark-grey">
          No sessions scheduled in this period.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-white">
      <table className="w-full table-fixed border-collapse bg-white">
        {sessionGroups.map((groupDate, groupIndex) => {
          const dayInstant = parseDate(groupDate).toDate(timeZone);
          const isToday = groupDate === today;
          const daySessions = sessions
            .filter(
              (session) =>
                formatInTimeZone(session.sessionDate, timeZone, "yyyy-MM-dd") === groupDate,
            )
            .toSorted((a, b) => a.sessionDate.getTime() - b.sessionDate.getTime());

          return (
            <tbody key={groupDate} className={cn(groupIndex > 0 && "border-t border-grey-border")}>
              <tr
                className={cn(
                  "border-b border-grey-border",
                  isToday ? "bg-shamiri-lime-subtle" : "bg-background-secondary",
                )}
              >
                <td colSpan={2} className="px-4 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums",
                          isToday
                            ? "bg-shamiri-new-blue text-white"
                            : "bg-white text-shamiri-black ring-1 ring-black/[0.08]",
                        )}
                      >
                        {formatInTimeZone(dayInstant, timeZone, "d")}
                      </span>
                      <span
                        className={cn(
                          "text-sm font-semibold",
                          isToday ? "text-shamiri-new-blue" : "text-shamiri-black",
                        )}
                      >
                        {formatInTimeZone(dayInstant, timeZone, "EEEE, MMMM")}
                      </span>
                      {isToday && (
                        <span className="rounded-full bg-shamiri-lime-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-shamiri-new-blue ring-1 ring-shamiri-new-blue/15">
                          Today
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-medium tabular-nums text-shamiri-text-grey">
                      {daySessions.length === 0
                        ? "No sessions"
                        : `${daySessions.length} ${daySessions.length === 1 ? "session" : "sessions"}`}
                    </span>
                  </div>
                </td>
              </tr>

              {daySessions.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-4 py-3.5 text-sm text-shamiri-text-grey">
                    No sessions today.
                  </td>
                </tr>
              ) : (
                daySessions.map((session, rowIndex) => {
                  const time = `${formatInTimeZone(session.sessionDate, timeZone, "h:mm")} - ${formatInTimeZone(
                    session.sessionEndTime ?? addHours(session.sessionDate, 1.5),
                    timeZone,
                    "h:mm a",
                  )}`;
                  const completed = session.occurred;
                  const cancelled = session.status === SessionStatus.Cancelled;
                  const rescheduled =
                    session.status === SessionStatus.Rescheduled && !completed && !cancelled;
                  const sessionLabel = sessionDisplayName(
                    session.session?.sessionName ?? session.sessionType ?? "",
                  );
                  const schoolName = session.school?.schoolName ?? session.venue ?? "School";

                  return (
                    <tr
                      key={session.id}
                      className={cn(
                        rowIndex > 0 && "border-t border-grey-border",
                        "transition-colors hover:bg-background-secondary/70",
                      )}
                    >
                      <td className="w-full px-4 py-3 align-middle">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex shrink-0 items-center rounded-md border border-grey-border bg-background-secondary px-1.5 py-0.5 text-xs font-semibold text-shamiri-black">
                              {sessionLabel}
                            </span>
                            <span className="min-w-0 text-sm font-semibold text-shamiri-black">
                              {schoolName}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                            <span className="inline-flex items-center gap-1 font-medium tabular-nums text-shamiri-text-dark-grey">
                              <Clock aria-hidden className="size-3.5 text-shamiri-text-grey" />
                              {time}
                            </span>
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.6875rem] font-semibold",
                                cancelled
                                  ? "border-red-border bg-red-bg text-red-base"
                                  : completed
                                    ? "border-green-border bg-green-bg text-green-base"
                                    : "border-blue-border bg-blue-bg text-blue-base",
                              )}
                            >
                              {cancelled ? (
                                <>
                                  <XCircle aria-hidden className="size-3" />
                                  Cancelled
                                </>
                              ) : completed ? (
                                <>
                                  <CheckCircle2 aria-hidden className="size-3" />
                                  Attended
                                </>
                              ) : (
                                "Not marked"
                              )}
                            </span>
                            {rescheduled && (
                              <span className="inline-flex items-center rounded-full border border-shamiri-text-dark-grey/25 bg-shell px-2 py-0.5 text-[0.6875rem] font-semibold text-shamiri-text-dark-grey">
                                Rescheduled
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="relative w-14 p-0 align-middle">
                        <SessionDropDown
                          state={{ session, openDialog }}
                          role={role}
                          fellowId={fellowId}
                          supervisorId={supervisorId}
                        >
                          <RowActionsTrigger
                            label={`Actions for ${sessionLabel} at ${schoolName}`}
                            className="border-l border-grey-border/70 bg-transparent transition-colors hover:bg-background-secondary"
                          />
                        </SessionDropDown>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}
