import { type CalendarDate, getWeeksInMonth, isSameDay, isWeekend } from "@internationalized/date";
import type { ImplementerRole } from "#/db/enums";
import { useRef } from "react";
import { useCalendarCell, useCalendarGrid, useLocale } from "react-aria";
import type { CalendarGridProps } from "react-aria-components";
import type { CalendarState } from "react-stately";
import { cn } from "#/lib/utils";
import { SessionList, type SessionDialogOpener } from "./session-list";
import type { Session } from "#/lib/actions/fetch-sessions";
import { sessionsAt } from "#/lib/schedule-view";
import { syncScrollLeft } from "./sync-scroll";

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

  const headerScrollRef = useRef<HTMLDivElement>(null);
  const bodyScrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[0.4375rem] shadow-inner-2 lg:hidden" />
      <div className="w-full rounded-t-[0.4375rem] border">
        <div
          ref={headerScrollRef}
          onScroll={(e) => syncScrollLeft(e.currentTarget, bodyScrollRef.current)}
          className="no-scrollbar overflow-x-scroll rounded-t-[0.4375rem] sticky top-0 z-20"
        >
          <table className="schedule-table rounded-t-[0.4375rem] bg-white">
            <thead {...headerProps}>
              <tr>
                {weekDays.map((day, index) => (
                  <th
                    key={day}
                    className={cn({
                      "bg-background-secondary": index === 0 || index === 6,
                    })}
                  >
                    {day}
                  </th>
                ))}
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
            <tbody>
              {Array.from({ length: weeksInMonth }, (_, index) => index).map((weekIndex) => (
                <tr key={weekIndex}>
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

  return (
    <td
      {...cellProps}
      className={cn({
        "bg-background-secondary": weekend,
      })}
    >
      {/* The date button sits behind the chips rather than around them: a chip is its own
          button, and buttons cannot nest. */}
      <div className="relative h-full lg:h-[120px] xl:h-[144px]">
        <button
          type="button"
          {...buttonProps}
          // react-aria leaves tabIndex undefined on days outside the month, which a native
          // button reads as tabbable; Tab onto one hands focus back to the focused date.
          tabIndex={buttonProps.tabIndex ?? -1}
          ref={ref}
          className={cn("absolute inset-0 transition ease-in-out", {
            "outline-solid outline-2 outline-shamiri-new-blue": isSameDay(date, state.focusedDate),
            selected: isSelected,
            disabled: isDisabled,
            unavailable: isUnavailable,
          })}
          onClick={() => {
            state.setFocusedDate(date);
          }}
        />
        <div
          className={cn(
            "pointer-events-none relative flex h-full flex-col gap-[8px]",
            "px-[10px] py-[4px] xl:px-[16px] xl:py-[8px]",
          )}
        >
          <div
            aria-hidden
            className={cn("flex", {
              "text-grey-c3": isOutsideVisibleRange,
            })}
          >
            <div
              className={cn(
                "flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-sm font-medium tabular-nums",
                {
                  "bg-shamiri-new-blue text-white": isSameDay(date, state.focusedDate),
                },
              )}
            >
              {formattedDate}
            </div>
          </div>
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
