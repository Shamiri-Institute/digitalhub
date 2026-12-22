import { type CalendarDate, isSameDay, isToday } from "@internationalized/date";
import type { ImplementerRole } from "#/db/enums";
import { formatInTimeZone } from "date-fns-tz";
import { useRef } from "react";
import { useCalendarCell, useCalendarGrid } from "react-aria";
import type { CalendarState } from "react-stately";
import type { Session } from "#/lib/actions/fetch-sessions";
import { sessionsAt } from "#/lib/schedule-view";
import { cn } from "#/lib/utils";
import {
  DayAgendaPanel,
  SessionList,
  SessionStatusDots,
  type SessionDialogOpener,
} from "./session-list";

// 6 AM - 6 PM session scheduling window
const HOURS = Array.from({ length: 13 }, (_, i) => 6 + i);

function formatHour(hour: number) {
  const hourIn12HourFormat = hour % 12 === 0 ? 12 : hour % 12;
  const period = hour < 12 ? "AM" : "PM";
  return `${hourIn12HourFormat}:00 ${period}`;
}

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
  const { gridProps, headerProps } = useCalendarGrid({ weekdayStyle: "long" }, state);
  const weekSlots = state.getDatesInWeek(0);
  const weekDates = weekSlots.filter((date): date is CalendarDate => date !== null);
  const selectedDate =
    weekDates.find((date) => isSameDay(date, state.focusedDate)) ??
    weekDates[0] ??
    state.visibleRange.start;

  return (
    <div>
      {/* Mobile & Portrait Tablet (<1024px): 7-day strip picker + Selected-Day Agenda */}
      <div className="space-y-3 lg:hidden">
        <div
          role="tablist"
          aria-label="Days of the week"
          className="grid grid-cols-7 gap-1 rounded-xl border border-grey-border bg-white p-1.5"
        >
          {weekDates.map((date) => {
            const daySessions = sessionsAt(sessions, date, undefined, timeZone);
            const isSelected = isSameDay(date, selectedDate);
            const isTodayCell = isToday(date, timeZone);
            const dayInstant = date.toDate(timeZone);
            const shortDay = formatInTimeZone(dayInstant, timeZone, "EEE");
            const fullLabel = formatInTimeZone(dayInstant, timeZone, "EEEE, d MMMM");

            return (
              <button
                key={date.toString()}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={fullLabel}
                onClick={() => state.setFocusedDate(date)}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-shamiri-new-blue",
                  isSelected
                    ? "bg-shamiri-new-blue text-white shadow-xs"
                    : isTodayCell
                      ? "bg-shamiri-lime-subtle text-shamiri-new-blue ring-1 ring-shamiri-new-blue/20 hover:bg-shamiri-lime-soft/70"
                      : "text-shamiri-text-dark-grey hover:bg-background-secondary",
                )}
              >
                <span
                  className={cn(
                    "text-[0.6875rem] font-medium leading-none",
                    isSelected
                      ? "text-white/80"
                      : isTodayCell
                        ? "text-shamiri-new-blue"
                        : "text-shamiri-text-grey",
                  )}
                >
                  {shortDay}
                </span>
                <span className="text-sm font-semibold leading-none tabular-nums">{date.day}</span>
                <span className="flex h-2 items-center justify-center">
                  <SessionStatusDots sessions={daySessions} inverted={isSelected} />
                </span>
              </button>
            );
          })}
        </div>

        <DayAgendaPanel
          date={selectedDate}
          timeZone={timeZone}
          sessions={sessionsAt(sessions, selectedDate, undefined, timeZone)}
          role={role}
          openDialog={openDialog}
          fellowId={fellowId}
          supervisorId={supervisorId}
        />
      </div>

      {/* Landscape Tablet & Desktop (1024px+): full 7-column hourly week grid */}
      <div className="hidden overflow-hidden rounded-xl border border-grey-border bg-white lg:block">
        <table {...gridProps} className="w-full table-fixed border-collapse bg-white">
          <thead {...headerProps} className="sticky top-0 z-10 bg-white">
            <tr className="divide-x divide-grey-border border-b border-grey-border">
              <th className="w-20 bg-background-secondary px-3 py-2.5 text-left text-xs font-medium text-shamiri-text-grey">
                <span className="sr-only">Time</span>
              </th>
              {weekSlots.map((date, i) =>
                date ? (
                  <WeekCalendarHeaderCell
                    key={date.toString()}
                    colIdx={i}
                    date={date}
                    timeZone={timeZone}
                    sessions={sessionsAt(sessions, date, undefined, timeZone)}
                  />
                ) : (
                  // oxlint-disable-next-line react/no-array-index-key -- fixed 7-column calendar grid; column index is the stable position
                  <td key={`empty-header-${state.visibleRange.start.toString()}-${i}`} />
                ),
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-grey-border">
            {HOURS.map((hour) => (
              <tr key={`hour-${hour}`} className="divide-x divide-grey-border">
                <td className="w-20 bg-background-secondary/70 px-3 py-2.5 align-top text-xs font-medium tabular-nums text-shamiri-text-grey">
                  {formatHour(hour)}
                </td>
                {weekSlots.map((date, colIdx) =>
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
  );
}

function WeekCalendarHeaderCell({
  date,
  timeZone,
  colIdx,
  sessions,
}: {
  date: CalendarDate;
  timeZone: string;
  colIdx: number;
  sessions: Session[];
}) {
  const isTodayCell = isToday(date, timeZone);
  const dayInstant = date.toDate(timeZone);
  const shortDay = formatInTimeZone(dayInstant, timeZone, "EEE");
  const fullDay = formatInTimeZone(dayInstant, timeZone, "EEEE");

  return (
    <th
      className={cn(
        "px-2.5 py-2.5 text-left text-[0.8125rem] font-medium xl:px-3.5",
        isTodayCell
          ? "bg-shamiri-lime-subtle font-semibold text-shamiri-new-blue"
          : colIdx === 0 || colIdx === 6
            ? "bg-shell/55 text-shamiri-text-grey"
            : "bg-background-secondary text-shamiri-text-grey",
      )}
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="min-w-0 truncate tabular-nums">
          <span className="xl:hidden">
            {shortDay} {date.day}
          </span>
          <span className="hidden xl:inline">
            {date.day} · {fullDay}
          </span>
        </span>
        {sessions.length > 0 && (
          <span
            title={`${sessions.length} ${sessions.length === 1 ? "session" : "sessions"} on this day`}
            className={cn(
              "inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[0.6875rem] font-semibold tabular-nums",
              isTodayCell
                ? "bg-shamiri-lime-soft text-shamiri-new-blue ring-1 ring-shamiri-new-blue/15"
                : "bg-shamiri-new-light-blue text-shamiri-new-blue",
            )}
          >
            {sessions.length}
          </span>
        )}
      </div>
    </th>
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
    <td
      {...cellProps}
      className={cn("p-0 align-top", {
        "bg-background-secondary/70": colIdx === 0 || colIdx === 6,
      })}
    >
      <div className="relative min-h-[84px] xl:min-h-[104px]">
        {/* Behind the chips, not around them: buttons cannot nest. */}
        <div
          {...buttonProps}
          ref={ref}
          className={cn("absolute inset-0 transition-colors", {
            selected: isSelected,
            disabled: isDisabled,
            unavailable: isUnavailable,
          })}
        />
        <div className="pointer-events-none relative flex h-full flex-col gap-1.5 px-2 py-1.5 xl:px-2.5 xl:py-2">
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
