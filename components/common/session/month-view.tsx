import {
  type CalendarDate,
  getWeeksInMonth,
  isSameDay,
  isToday,
  isWeekend,
} from "@internationalized/date";
import type { ImplementerRole } from "#/db/enums";
import { useRef } from "react";
import { useCalendarCell, useCalendarGrid, useLocale } from "react-aria";
import type { CalendarGridProps } from "react-aria-components";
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

export function MonthView({
  state,
  timeZone,
  ...props
}: {
  state: CalendarState;
  timeZone: string;
  weekdayStyle: CalendarGridProps["weekdayStyle"];
  role: ImplementerRole;
  openDialog: SessionDialogOpener;
  supervisorId?: string;
  fellowId?: string;
  sessions: Session[];
}) {
  const { locale } = useLocale();
  const { gridProps, headerProps, weekDays } = useCalendarGrid(props, state);
  const weeksInMonth = getWeeksInMonth(state.visibleRange.start, locale);

  return (
    <div>
      <div className="overflow-hidden rounded-xl border border-grey-border bg-white">
        <table {...gridProps} className="w-full table-fixed border-collapse bg-white">
          <thead {...headerProps}>
            <tr className="divide-x divide-grey-border border-b border-grey-border bg-background-secondary">
              {weekDays.map((day, index) => (
                <th
                  key={day}
                  className={cn(
                    "w-[calc(100%/7)] px-1 py-2.5 text-center text-xs font-medium text-shamiri-text-grey lg:px-3 lg:text-left lg:text-[0.8125rem] xl:px-4",
                    (index === 0 || index === 6) && "bg-shell/55",
                  )}
                >
                  <span aria-hidden="true" className="md:hidden">
                    {day.slice(0, 1)}
                  </span>
                  <span aria-hidden="true" className="hidden md:inline lg:hidden">
                    {day.slice(0, 3)}
                  </span>
                  <span className="hidden lg:inline">{day}</span>
                  <span className="sr-only lg:hidden">{day}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-grey-border">
            {Array.from({ length: weeksInMonth }, (_, index) => index).map((weekIndex) => (
              <tr key={weekIndex} className="divide-x divide-grey-border">
                {state.getDatesInWeek(weekIndex).map((date, i) =>
                  date ? (
                    <MonthCalendarCell
                      key={date.toString()}
                      state={state}
                      timeZone={timeZone}
                      date={date}
                      weekend={isWeekend(date, "en-US")}
                      role={props.role}
                      openDialog={props.openDialog}
                      fellowId={props.fellowId}
                      supervisorId={props.supervisorId}
                      sessions={sessionsAt(props.sessions, date, undefined, timeZone)}
                    />
                  ) : (
                    // oxlint-disable-next-line react/no-array-index-key -- empty calendar cell
                    <td key={i.toString()} />
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 lg:hidden">
        <DayAgendaPanel
          date={state.focusedDate}
          timeZone={timeZone}
          sessions={sessionsAt(props.sessions, state.focusedDate, undefined, timeZone)}
          role={props.role}
          openDialog={props.openDialog}
          fellowId={props.fellowId}
          supervisorId={props.supervisorId}
        />
      </div>
    </div>
  );
}

export function MonthCalendarCell({
  state,
  timeZone,
  date,
  weekend,
  role,
  openDialog,
  fellowId,
  supervisorId,
  sessions,
}: {
  state: CalendarState;
  timeZone: string;
  date: CalendarDate;
  weekend: boolean;
  role: ImplementerRole;
  openDialog: SessionDialogOpener;
  fellowId?: string;
  supervisorId?: string;
  sessions: Session[];
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const {
    cellProps,
    buttonProps,
    isSelected,
    isOutsideVisibleRange,
    isDisabled,
    isUnavailable,
    formattedDate,
  } = useCalendarCell({ date }, state, ref);

  const isFocused = isSameDay(date, state.focusedDate);
  const isTodayCell = isToday(date, timeZone);

  return (
    <td
      {...cellProps}
      className={cn("p-0 align-top", {
        "bg-background-secondary/70": weekend,
      })}
    >
      {/* The date button sits behind the chips rather than around them: a chip is its own
          button, and buttons cannot nest. */}
      <div className="relative min-h-[3.25rem] md:min-h-[4rem] lg:h-[124px] xl:h-[144px]">
        <button
          type="button"
          {...buttonProps}
          // react-aria leaves tabIndex undefined on days outside the month, which a native
          // button reads as tabbable; Tab onto one hands focus back to the focused date.
          tabIndex={buttonProps.tabIndex ?? -1}
          ref={ref}
          className={cn(
            "absolute inset-0 transition-colors hover:bg-shamiri-new-light-blue/35 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-shamiri-new-blue",
            {
              "bg-shamiri-new-light-blue/30 lg:outline-2 lg:-outline-offset-2 lg:outline-solid lg:outline-shamiri-new-blue":
                isFocused,
              "bg-shamiri-lime-subtle/60": isTodayCell && !isFocused,
              selected: isSelected,
              disabled: isDisabled,
              unavailable: isUnavailable,
            },
          )}
          onClick={() => {
            state.setFocusedDate(date);
          }}
        />
        <div className="pointer-events-none relative flex h-full flex-col items-center justify-center gap-1 py-1.5 lg:items-stretch lg:justify-start lg:gap-1.5 lg:px-2 lg:py-1.5 xl:px-3 xl:py-2">
          <div
            aria-hidden
            className={cn("flex justify-center lg:justify-start", {
              "text-shamiri-text-grey/50": isOutsideVisibleRange,
            })}
          >
            <div
              className={cn(
                "flex size-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums md:size-8 md:text-sm lg:h-6 lg:w-auto lg:min-w-6 lg:px-1.5 lg:font-medium",
                isFocused
                  ? "bg-shamiri-new-blue text-white"
                  : isTodayCell
                    ? "bg-shamiri-lime-soft text-shamiri-new-blue ring-1 ring-shamiri-new-blue/25"
                    : !isOutsideVisibleRange && "text-shamiri-black",
              )}
            >
              {formattedDate}
            </div>
          </div>

          <div className="flex h-2 items-center justify-center lg:hidden">
            <SessionStatusDots sessions={sessions} />
          </div>

          <div className="hidden min-w-0 flex-1 lg:block">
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
      </div>
    </td>
  );
}
