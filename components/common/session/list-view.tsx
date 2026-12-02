"use client";

import { type ImplementerRole, SessionStatus } from "#/db/enums";
import { addHours, format, parseISO } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import type { CalendarState } from "react-stately";
import {
  SessionDropDown,
  type SessionDialogOpener,
} from "#/components/common/session/session-list";
import type { Session } from "#/lib/actions/fetch-sessions";
import { RowActionsTrigger } from "#/components/common/row-actions-menu";
import { Icons } from "#/components/icons";
import { Checkbox } from "#/components/ui/checkbox";
import { cn, sessionDisplayName } from "#/lib/utils";
import { useSessionTimeZone } from "#/components/common/session/schedule-time-zone";

export function ListView({
  state,
  role,
  openDialog,
  supervisorId,
  fellowId,
  sessions,
}: {
  state: CalendarState;
  role: ImplementerRole;
  openDialog: SessionDialogOpener;
  supervisorId?: string;
  fellowId?: string;
  sessions: Session[];
}) {
  const timeZone = useSessionTimeZone();
  const dayOf = (instant: Date) => formatInTimeZone(instant, timeZone, "yyyy-MM-dd");
  const today = dayOf(new Date());
  const firstDay = state.visibleRange.start.toString();
  const lastDay = state.visibleRange.end.toString();
  const inRange = (day: string) => day >= firstDay && day <= lastDay;
  const sessionDays = new Set(
    sessions.map((session) => dayOf(session.sessionDate)).filter(inRange),
  );
  if (inRange(today)) {
    sessionDays.add(today);
  }
  const sessionGroups = [...sessionDays].toSorted();

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden rounded-[0.4375rem] shadow-inner-2 lg:hidden" />
      <div className="no-scrollbar w-full overflow-x-scroll rounded-t-[0.4375rem] border">
        <table
          className={cn(
            "z-10 table-auto bg-white",
            sessionGroups.length !== 0 ? "schedule-table padded rounded-t-[0.4375rem]" : null,
          )}
        >
          {sessionGroups.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={3}>
                  <div className="px-4 py-3 opacity-80">No sessions within this period.</div>
                </td>
              </tr>
            </tbody>
          ) : null}
          {sessionGroups.map((groupDate) => {
            return (
              <tbody key={groupDate}>
                <tr className="bg-background-secondary">
                  <td
                    className={cn(
                      "h-auto!",
                      groupDate === today ? "border-b border-b-shamiri-new-blue!" : "",
                    )}
                    colSpan={3}
                  >
                    <div
                      className={cn(
                        "flex items-center gap-2 text-xl",
                        groupDate === today ? "text-shamiri-new-blue" : "",
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-full p-2",
                          groupDate === today ? "bg-shamiri-new-blue text-white" : "bg-transparent",
                        )}
                      >
                        <span>{format(parseISO(groupDate), "dd")}</span>
                      </div>
                      <span className={cn(groupDate !== today ? "opacity-50" : "")}>
                        {format(parseISO(groupDate), "EEEE")}
                      </span>
                      <span className={cn(groupDate !== today ? "opacity-50" : "")}>
                        {format(parseISO(groupDate), "LLLL")}
                      </span>
                    </div>
                  </td>
                </tr>
                {sessions.filter((session) => {
                  return dayOf(session.sessionDate) === groupDate;
                }).length === 0 ? (
                  <tr>
                    <td colSpan={3} className="action-cell">
                      <span className="opacity-50">No sessions today.</span>
                    </td>
                  </tr>
                ) : null}
                {sessions
                  .filter((session) => {
                    return dayOf(session.sessionDate) === groupDate;
                  })
                  .map((session) => {
                    const time = `${formatInTimeZone(session.sessionDate, timeZone, "h:mm")} - ${formatInTimeZone(
                      session.sessionEndTime ?? addHours(session.sessionDate, 1.5),
                      timeZone,
                      "h:mm a",
                    )}`;
                    const completed = session.occurred;
                    const cancelled = session.status === SessionStatus.Cancelled;

                    return (
                      <tr key={session.id}>
                        <td className="action-cell h-auto!">
                          <div className="flex items-center justify-center">
                            <Checkbox
                              checked={undefined}
                              onCheckedChange={() => {}}
                              aria-label="Select row"
                              className={
                                "h-5 w-5 border-shamiri-light-grey bg-white data-checked:bg-shamiri-new-blue"
                              }
                            />
                          </div>
                        </td>
                        <td className="h-auto!">
                          <div className="flex items-center gap-5">
                            <span className="whitespace-nowrap opacity-70">{time}</span>
                            <span className="">
                              {sessionDisplayName(session.sessionType ?? "")}
                            </span>
                            <span className="whitespace-nowrap opacity-50">
                              {session.school?.schoolName}
                            </span>
                            <div
                              className={cn(
                                "shrink-0 select-none rounded-lg border px-1.5 py-0.5",
                                {
                                  "border-green-border": completed,
                                  "border-blue-border": !completed,
                                  "border-red-border": cancelled,
                                },
                                {
                                  "bg-green-bg": completed,
                                  "bg-blue-bg": !completed,
                                  "bg-red-bg": cancelled,
                                },
                              )}
                            >
                              <div
                                className={cn("text-sm font-semibold", {
                                  "text-green-base": completed,
                                  "text-blue-base": !completed,
                                  "text-red-base": cancelled,
                                })}
                              >
                                <div className="flex items-center gap-1">
                                  {completed && !cancelled && (
                                    <div className="flex items-center gap-1">
                                      <Icons.checkCircle
                                        className="h-3.5 w-3.5"
                                        strokeWidth={2.5}
                                      />
                                      <span className="hidden lg:block">Attended</span>
                                    </div>
                                  )}
                                  {!completed && !cancelled && (
                                    <div className="flex items-center gap-1">
                                      <Icons.helpCircle className="h-3.5 w-3.5" strokeWidth={2.5} />
                                      <span className="hidden lg:block">Not marked</span>
                                    </div>
                                  )}
                                  {cancelled && (
                                    <div className="flex items-center gap-1">
                                      <Icons.crossCircleFilled
                                        className="h-3.5 w-3.5"
                                        strokeWidth={2.5}
                                      />
                                      <span className="hidden lg:block">Cancelled</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="action-cell relative h-auto! cursor-pointer">
                          <SessionDropDown
                            state={{ session, openDialog }}
                            role={role}
                            fellowId={fellowId}
                            supervisorId={supervisorId}
                          >
                            <RowActionsTrigger
                              label={`Actions for ${sessionDisplayName(session.sessionType ?? "")} at ${session.school?.schoolName ?? session.venue}`}
                              className="border-l-0 bg-white"
                            />
                          </SessionDropDown>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            );
          })}
        </table>
      </div>
    </div>
  );
}
