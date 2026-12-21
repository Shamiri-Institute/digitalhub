import { type CalendarDate, isToday } from "@internationalized/date";
import type { ImplementerRole } from "#/db/enums";
import { useRef } from "react";
import { useCalendarCell, useCalendarGrid, useDateFormatter } from "react-aria";
import type { CalendarState } from "react-stately";
import { Tooltip, TooltipContent, TooltipTrigger } from "#/components/ui/tooltip";
import { cn } from "#/lib/utils";
import { SessionList, type SessionDialogOpener } from "./session-list";
import type { Session } from "#/lib/actions/fetch-sessions";
import { sessionsAt } from "#/lib/schedule-view";
import { syncScrollLeft } from "./sync-scroll";

export function WeekView({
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
  const headerScrollRef = useRef<HTMLDivElement>(null);
  const bodyScrollRef = useRef<HTMLDivElement>(null);
  const { gridProps, headerProps } = useCalendarGrid({ weekdayStyle: "long" }, state);

  const dayFormatter = useDateFormatter({
    weekday: "long",
    timeZone,
  });

  // 6 AM - 6 PM session scheduling window
  const hours = Array.from({ length: 13 }, (_, i) => 6 + i);

  function formatHour(hour: number) {
    const hourIn12HourFormat = hour % 12 === 0 ? 12 : hour % 12;
    const period = hour < 12 ? "AM" : "PM";
    return `${hourIn12HourFormat}:00 ${period}`;
  }

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[0.4375rem] shadow-inner-2 lg:hidden" />
      <div className="w-full rounded-t-[0.4375rem] border">
        <div
          ref={headerScrollRef}
          onScroll={(e) => syncScrollLeft(e.currentTarget, bodyScrollRef.current)}
          className="no-scrollbar overflow-x-scroll rounded-t-[0.4375rem] sticky top-0 z-10"
        >
          <table className="schedule-table rounded-t-[0.4375rem]">
            <thead {...headerProps}>
              <tr className="border-b border-grey-border">
                <th className="time-cell" />
                {state.getDatesInWeek(0).map((date, i) =>
                  date ? (
                    <WeekCalendarHeaderCell
                      key={date.toString()}
                      colIdx={i}
                      date={date}
                      timeZone={timeZone}
                      dayFormatter={dayFormatter}
                      sessions={sessionsAt(sessions, date, undefined, timeZone)}
                    />
                  ) : (
                    // oxlint-disable-next-line react/no-array-index-key -- fixed 7-column calendar grid; column index is the stable position
                    <td key={`empty-header-${state.visibleRange.start.toString()}-${i}`} />
                  ),
                )}
              </tr>
            </thead>
          </table>
        </div>
        <div
          ref={bodyScrollRef}
          onScroll={(e) => syncScrollLeft(e.currentTarget, headerScrollRef.current)}
          className="no-scrollbar overflow-x-scroll"
        >
          <table {...gridProps} className="schedule-table rounded-b-[0.4375rem]">
            <tbody className="w-full">
              {hours.map((hour) => (
                <tr key={`hour-${hour}`} className="table-row w-full divide-x divide-grey-border">
                  <td
                    className={cn(
                      "time-cell truncate",
                      "h-[85px] xl:h-[112px]",
                      "w-[103px]",
                      "bg-background-secondary text-sm",
                    )}
                  >
                    <div className="flex">{formatHour(hour)}</div>
                  </td>
                  {state.getDatesInWeek(0).map((date, colIdx) =>
                    date ? (
                      <WeekCalendarCell
                        key={`${date.toString()}-${hour}`}
                        colIdx={colIdx}
                        date={date}
                        state={state}
                        timeZone={timeZone}
                        role={role}
                        openDialog={openDialog}
                        fellowId={fellowId}
                        supervisorId={supervisorId}
                        sessions={sessionsAt(sessions, date, hour, timeZone)}
                      />
                    ) : (
                      // oxlint-disable-next-line react/no-array-index-key -- fixed 7-column calendar grid; column index is the stable position
                      <td key={`empty-${state.visibleRange.start.toString()}-${colIdx}-${hour}`} />
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function WeekCalendarHeaderCell({
  date,
  timeZone,
  dayFormatter,
  colIdx,
  sessions,
}: {
  date: CalendarDate;
  timeZone: string;
  dayFormatter: Intl.DateTimeFormat;
  colIdx: number;
  sessions: Session[];
}) {
  const hasSessions = sessions.length > 0;
  return date ? (
    <th
      className={cn("relative px-4 py-3 text-left", {
        "text-blue-base": isToday(date, timeZone),
        "bg-background-secondary": colIdx === 0 || colIdx === 6,
      })}
    >
      {date.day} - {dayFormatter.format(date.toDate(timeZone))}
      {hasSessions && (
        <Tooltip>
          <TooltipTrigger render={<span className="h-1.5 w-1.5 rounded-full bg-blue-base" />} />
          <TooltipContent side="top">{sessions.length} sessions on this day</TooltipContent>
        </Tooltip>
      )}
    </th>
  ) : (
    <td />
  );
}

function WeekCalendarCell({
  colIdx,
  date,
  state,
  timeZone,
  role,
  openDialog,
  fellowId,
  supervisorId,
  sessions,
}: {
  colIdx: number;
  date: CalendarDate;
  state: CalendarState;
  timeZone: string;
  role: ImplementerRole;
  openDialog: SessionDialogOpener;
  fellowId?: string;
  supervisorId?: string;
  sessions: Session[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { cellProps, buttonProps, isSelected, isDisabled, isUnavailable } = useCalendarCell(
    { date },
    state,
    ref,
  );

  return (
    <td {...cellProps}>
      <div
        className={cn("relative h-full lg:h-[85px] xl:h-[112px]", "border-t border-grey-border", {
          "bg-background-secondary": colIdx === 0 || colIdx === 6,
        })}
      >
        {/* Behind the chips, not around them: buttons cannot nest. */}
        <div
          {...buttonProps}
          ref={ref}
          className={cn("absolute inset-0 transition ease-in-out", {
            selected: isSelected,
            disabled: isDisabled,
            unavailable: isUnavailable,
          })}
        />
        <div className="pointer-events-none relative flex h-full flex-col gap-[8px] px-[10px] py-[4px] xl:px-[16px] xl:py-[8px]">
          <SessionList
            sessions={sessions}
            role={role}
            openDialog={openDialog}
            fellowId={fellowId}
            supervisorId={supervisorId}
            timeZone={timeZone}
          />
        </div>
      </div>
    </td>
  );
}
