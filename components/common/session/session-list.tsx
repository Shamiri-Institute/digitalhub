import { type CalendarDate, isToday } from "@internationalized/date";
import { ImplementerRole, SessionStatus } from "#/db/enums";
import { addHours, addMinutes, format } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { CalendarClock, CheckCircle2, Clock, XCircle } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type * as React from "react";
import { RowActionsTrigger } from "#/components/common/row-actions-menu";
import { Icons } from "#/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover";
import { toast } from "#/components/ui/use-toast";
import { countSessionGroupAttendance } from "#/lib/actions/session/session";
import { cn, sessionDisplayName } from "#/lib/utils";
import type { Session } from "#/lib/actions/fetch-sessions";

export type SessionDialogKind =
  | "ratings"
  | "fellowAttendance"
  | "supervisorAttendance"
  | "studentAttendance"
  | "sessionOccurrence"
  | "reschedule"
  | "cancel"
  | "attendanceDocument";

export type SessionDialogOpener = (kind: SessionDialogKind, session: Session) => void;

// The chips sit inside react-aria's calendar grid. When a focus event reaches the grid, its focused
// date takes focus back, which traps Tab; arrow keys would move the date instead of the chip menu.
function keepOutOfCalendarGrid(event: React.SyntheticEvent) {
  event.stopPropagation();
}

export function SessionList({
  sessions,
  role,
  openDialog,
  supervisorId,
  fellowId,
  timeZone,
}: {
  sessions: Session[];
  role: ImplementerRole;
  openDialog: SessionDialogOpener;
  supervisorId?: string;
  fellowId?: string;
  timeZone?: string;
}) {
  if (sessions.length === 0) {
    return null;
  }

  const [firstSession, secondSession] = sessions;
  const moreSessions = sessions.slice(2);
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- only stops the chips' events from reaching the calendar grid; the chips inside are the buttons
    <div
      className="flex flex-col gap-2"
      onFocus={keepOutOfCalendarGrid}
      onKeyDown={keepOutOfCalendarGrid}
    >
      {sessions.length === 1 && firstSession ? (
        <SessionDetail
          state={{ session: firstSession, openDialog }}
          role={role}
          layout="expanded"
          fellowId={fellowId}
          supervisorId={supervisorId}
          timeZone={timeZone}
        />
      ) : null}
      {sessions.length > 1 && firstSession && (
        <SessionDetail
          layout="compact"
          state={{ session: firstSession, openDialog }}
          role={role}
          fellowId={fellowId}
          supervisorId={supervisorId}
          timeZone={timeZone}
          onHover={true}
        />
      )}
      {secondSession && (
        <SessionDetail
          layout="compact"
          state={{ session: secondSession, openDialog }}
          role={role}
          fellowId={fellowId}
          supervisorId={supervisorId}
          timeZone={timeZone}
          onHover={true}
        />
      )}
      {moreSessions.length > 0 && (
        // A popover, not a menu: Tab moves between the chips inside it, and each chip opens its
        // own menu.
        <Popover>
          <PopoverTrigger className="relative touch-target pointer-events-auto w-full rounded-sm text-left text-sm font-semibold text-grey-c3 hover:underline focus-visible:outline-2 focus-visible:outline-shamiri-new-blue">
            + {moreSessions.length} more
          </PopoverTrigger>
          <PopoverContent
            className="max-h-[260px] w-72 max-w-[calc(100vw-1.5rem)] overflow-auto p-2"
            align="start"
          >
            <div className="flex flex-col gap-2">
              {moreSessions.map((session) => {
                return (
                  <SessionDetail
                    key={session.id}
                    layout="compact"
                    state={{ session, openDialog }}
                    role={role}
                    fellowId={fellowId}
                    supervisorId={supervisorId}
                    timeZone={timeZone}
                  />
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

export function SessionDetail({
  state,
  layout,
  withDropdown = true,
  onHover = false,
  role,
  fellowId,
  supervisorId,
  timeZone,
}: {
  state: {
    session: Session;
    openDialog?: SessionDialogOpener;
  };
  layout: "compact" | "expanded";
  withDropdown?: boolean;
  onHover?: boolean;
  role: ImplementerRole;
  fellowId?: string;
  supervisorId?: string;
  timeZone?: string;
}) {
  const { session } = state;
  const formatTime = (value: Date, pattern: string) =>
    timeZone ? formatInTimeZone(value, timeZone, pattern) : format(value, pattern);
  const startTimeLabel = formatTime(session.sessionDate, "h:mma");
  const durationLabel = `${formatTime(session.sessionDate, "h:mm")} - ${formatTime(
    session.sessionEndTime ?? addHours(addMinutes(session.sessionDate, 30), 1),
    "h:mma",
  )}`;

  const schoolName = session.school?.schoolName ?? session.venue;
  const completed = session.occurred;
  const cancelled = session.status === SessionStatus.Cancelled;
  const rescheduled = session.status === SessionStatus.Rescheduled;

  const isCompact = layout === "compact";
  const isExpanded = layout === "expanded";

  const chipBoxClassName = cn("relative", {
    "min-h-[30px]": isCompact,
    "h-full": isExpanded,
  });
  const chipFace = (
    <div
      className={cn(
        "w-full select-none rounded-md border transition-[box-shadow,width] duration-100 ease-out",
        { "absolute left-0 top-0": isCompact },
        {
          // A compact chip truncates the school; hovering or focusing it shows the full line.
          "group px-2 py-1 hover:z-50 hover:w-auto hover:drop-shadow-md group-focus-visible/chip:z-50 group-focus-visible/chip:w-auto group-focus-visible/chip:drop-shadow-md":
            withDropdown && onHover && isCompact,
          "px-2 py-1": withDropdown && !onHover,
          "px-4 py-2": !withDropdown,
        },
        {
          "border-green-border": completed,
          "border-blue-border": !completed,
          "border-red-border": cancelled,
          "border-shamiri-text-dark-grey/30": rescheduled && !session.occurred,
        },
        {
          "bg-green-bg": completed,
          "bg-blue-bg": !completed,
          "bg-red-bg": cancelled,
          "bg-shamiri-light-grey/60": rescheduled && !session.occurred,
        },
      )}
    >
      <div
        className={cn("font-semibold", {
          "text-[0.8125rem] leading-[1.125rem]": withDropdown,
          "text-base": !withDropdown,
          "text-green-base": completed,
          "text-blue-base": !completed,
          "text-red-base": cancelled,
          "text-shamiri-text-dark-grey": rescheduled && !session.occurred,
        })}
      >
        <div className="flex items-center gap-1">
          {completed && !cancelled && (
            <Icons.checkCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
          )}
          {!completed && !cancelled && !rescheduled && (
            <Icons.helpCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
          )}
          {cancelled && <Icons.crossCircleFilled className="h-3.5 w-3.5 shrink-0" />}
          {rescheduled && (
            <Icons.calendarCheck2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
          )}
          {isExpanded && <div>{sessionDisplayName(session.session?.sessionName)}</div>}
          {isCompact && (
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <span className="shrink-0">{sessionDisplayName(session.session?.sessionName)}</span>
              <span aria-hidden className="opacity-50">
                ·
              </span>
              <span className="min-w-0 flex-1 truncate font-medium group-hover:text-foreground group-focus-visible/chip:text-foreground">
                {schoolName}
              </span>
              <span className="hidden shrink-0 text-[0.6875rem] font-normal tabular-nums opacity-75 2xl:inline">
                {startTimeLabel}
              </span>
            </div>
          )}
        </div>
        {isExpanded && (
          <div className="text-left font-medium opacity-90">
            <div className="truncate">{schoolName}</div>
            <div>
              {durationLabel}
              <span className="invisible">t</span>
            </div>
            {session.status === "Rescheduled" && (
              <span className="font-medium text-shamiri-light-red">RESCHEDULED</span>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return withDropdown ? (
    <div>
      <SessionDropDown state={state} role={role} fellowId={fellowId} supervisorId={supervisorId}>
        <DropdownMenuTrigger
          className={cn(
            chipBoxClassName,
            "relative touch-target group/chip pointer-events-auto block w-full rounded-lg text-left focus-visible:outline-2 focus-visible:outline-shamiri-new-blue",
          )}
        >
          {chipFace}
        </DropdownMenuTrigger>
      </SessionDropDown>
    </div>
  ) : (
    <div className={chipBoxClassName}>{chipFace}</div>
  );
}

export function SessionDropDown({
  children,
  state,
  role,
  fellowId,
  supervisorId,
}: {
  children: React.ReactNode;
  state: {
    session: Session;
    openDialog?: SessionDialogOpener;
  };
  role: ImplementerRole;
  fellowId?: string;
  supervisorId?: string;
}) {
  const { session } = state;
  const opens = (kind: SessionDialogKind) => () => state.openDialog?.(kind, session);
  const pathname = usePathname();
  const isSchedulePage = pathname.includes("/schedule");
  const fellowGroup = session.school?.interventionGroups.find(
    (group) => group.leaderId === fellowId,
  );
  const isSessionActive = session.occurred && session.status !== "Cancelled";
  const canMarkAttendance =
    isSessionActive && fellowGroup && session.session?.sessionType !== "DATA_COLLECTION";
  const canAccessUpload = isSessionActive && fellowGroup;

  const sessionLabel = sessionDisplayName(
    session.session?.sessionName ?? session.sessionType ?? "",
  );
  const schoolName = session.school?.schoolName ?? session.venue ?? "School";

  return (
    <DropdownMenu>
      {children}
      <DropdownMenuContent align={"end"}>
        <DropdownMenuLabel className="max-w-64 space-y-0.5">
          <span className="block truncate text-xs font-semibold text-shamiri-black">
            {sessionLabel ? `${sessionLabel} · ${schoolName}` : schoolName}
          </span>
          <span className="block text-[0.6875rem] font-medium uppercase tracking-caps text-shamiri-text-grey">
            Actions
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {role === ImplementerRole.ADMIN && (
          <>
            {isSchedulePage && session.session?.sessionType === "INTERVENTION" && (
              <Link href={`/admin/schools/${session.school?.visibleId}/sessions`}>
                <DropdownMenuItem>View school</DropdownMenuItem>
              </Link>
            )}
            <DropdownMenuItem
              onClick={opens("supervisorAttendance")}
              disabled={session.status === "Cancelled" || !session.occurred}
            >
              View supervisor attendance
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={opens("fellowAttendance")}
              disabled={session.status === "Cancelled" || !session.occurred}
            >
              View fellow attendance
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={opens("studentAttendance")}
              disabled={session.status === "Cancelled" || !session.occurred}
            >
              View student attendance
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={
                session.status === "Cancelled" ||
                !session.occurred ||
                session.sessionRatings.length === 0
              }
              onClick={opens("ratings")}
            >
              Weekly session report
            </DropdownMenuItem>
          </>
        )}
        {role === ImplementerRole.HUB_COORDINATOR && (
          <DropdownMenuItem
            onClick={opens("supervisorAttendance")}
            disabled={session.status === "Cancelled" || !session.occurred}
          >
            Mark supervisor attendance
          </DropdownMenuItem>
        )}
        {role === ImplementerRole.HUB_COORDINATOR || role === ImplementerRole.SUPERVISOR ? (
          <>
            <DropdownMenuItem
              onClick={opens("fellowAttendance")}
              disabled={
                session.status === "Cancelled" ||
                session.session?.sessionType === "CLINICAL" ||
                !session.occurred
              }
            >
              {role === ImplementerRole.HUB_COORDINATOR
                ? "View fellow attendance"
                : "Mark fellow attendance"}
            </DropdownMenuItem>
            {session.session?.sessionType === "INTERVENTION" && (
              <>
                <DropdownMenuItem
                  onClick={opens("studentAttendance")}
                  disabled={session.status === "Cancelled" || !session.occurred}
                >
                  View student attendance
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={
                    session.status === "Cancelled" ||
                    !session.occurred ||
                    (role === ImplementerRole.HUB_COORDINATOR &&
                      session.sessionRatings.length === 0) ||
                    (role === ImplementerRole.SUPERVISOR &&
                      session.school?.assignedSupervisorId !== supervisorId)
                  }
                  onClick={opens("ratings")}
                >
                  Weekly session report
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuItem
              onClick={opens("sessionOccurrence")}
              disabled={
                session.status === "Cancelled" ||
                session.occurred ||
                (session.school?.assignedSupervisorId !== supervisorId &&
                  role !== "HUB_COORDINATOR")
              }
            >
              Mark session occurrence
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={opens("reschedule")}
              disabled={
                session.occurred ||
                (role === "SUPERVISOR" && session.school?.assignedSupervisorId !== supervisorId)
              }
            >
              Reschedule session
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-shamiri-light-red"
              onClick={opens("cancel")}
              disabled={
                session.status === "Cancelled" ||
                session.occurred ||
                (role === "SUPERVISOR" && session.school?.assignedSupervisorId !== supervisorId)
              }
            >
              Cancel session
            </DropdownMenuItem>
          </>
        ) : null}

        {role === ImplementerRole.FELLOW ? (
          <>
            <DropdownMenuItem onClick={opens("studentAttendance")} disabled={!canMarkAttendance}>
              Mark student attendance
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                if (!fellowId) return;
                void countSessionGroupAttendance(session.id, fellowId)
                  .then((count) => {
                    if (count < 2) {
                      toast({
                        variant: "destructive",
                        description: "Mark attendance for at least 2 students before uploading",
                      });
                      return;
                    }
                    state.openDialog?.("attendanceDocument", session);
                  })
                  .catch(() => {
                    toast({
                      variant: "destructive",
                      description: "Could not verify attendance count. Please try again.",
                    });
                  });
              }}
              disabled={!canAccessUpload}
            >
              Upload attendance
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SessionStatusDots({
  sessions,
  inverted = false,
}: {
  sessions: Session[];
  inverted?: boolean;
}) {
  if (sessions.length === 0) {
    return null;
  }

  const visible = sessions.slice(0, 3);
  const hasMore = sessions.length > 3;

  return (
    <span aria-hidden="true" className="inline-flex items-center gap-0.5">
      {visible.map((session) => {
        const cancelled = session.status === SessionStatus.Cancelled;
        const completed = session.occurred;
        return (
          <span
            key={session.id}
            className={cn(
              "size-1.5 rounded-full",
              inverted
                ? cancelled
                  ? "bg-red-border"
                  : completed
                    ? "bg-shamiri-lime"
                    : "bg-white/90"
                : cancelled
                  ? "bg-red-base"
                  : completed
                    ? "bg-green-base"
                    : "bg-shamiri-new-blue",
            )}
          />
        );
      })}
      {hasMore && (
        <span
          className={cn(
            "text-[0.5625rem] font-bold leading-none",
            inverted ? "text-white/85" : "text-shamiri-text-grey",
          )}
        >
          +
        </span>
      )}
    </span>
  );
}

export function DayAgendaPanel({
  date,
  timeZone,
  sessions,
  role,
  openDialog,
  fellowId,
  supervisorId,
}: {
  date: CalendarDate;
  timeZone: string;
  sessions: Session[];
  role: ImplementerRole;
  openDialog: SessionDialogOpener;
  fellowId?: string;
  supervisorId?: string;
}) {
  const isTodayDate = isToday(date, timeZone);
  const dayInstant = date.toDate(timeZone);
  const sortedSessions = [...sessions].toSorted(
    (a, b) => a.sessionDate.getTime() - b.sessionDate.getTime(),
  );

  return (
    <div className="overflow-hidden rounded-xl border border-grey-border bg-white">
      <div
        className={cn(
          "flex items-center justify-between gap-3 border-b border-grey-border px-4 py-2.5",
          isTodayDate ? "bg-shamiri-lime-subtle" : "bg-background-secondary",
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums",
              isTodayDate
                ? "bg-shamiri-new-blue text-white"
                : "bg-white text-shamiri-black ring-1 ring-black/[0.08]",
            )}
          >
            {date.day}
          </span>
          <span
            className={cn(
              "truncate text-sm font-semibold",
              isTodayDate ? "text-shamiri-new-blue" : "text-shamiri-black",
            )}
          >
            {formatInTimeZone(dayInstant, timeZone, "EEEE, d MMMM")}
          </span>
          {isTodayDate && (
            <span className="shrink-0 rounded-full bg-shamiri-lime-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-shamiri-new-blue ring-1 ring-shamiri-new-blue/15">
              Today
            </span>
          )}
        </div>
        <span className="shrink-0 text-xs font-medium tabular-nums text-shamiri-text-grey">
          {sortedSessions.length === 0
            ? "No sessions"
            : `${sortedSessions.length} ${sortedSessions.length === 1 ? "session" : "sessions"}`}
        </span>
      </div>

      {sortedSessions.length === 0 ? (
        <p className="px-4 py-5 text-sm text-shamiri-text-grey">
          No sessions scheduled for this day.
        </p>
      ) : (
        <ul className="divide-y divide-grey-border">
          {sortedSessions.map((session) => {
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
              <li
                key={session.id}
                className="flex items-stretch transition-colors hover:bg-background-secondary/70"
              >
                <div className="min-w-0 flex-1 space-y-1 px-4 py-3">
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
                            : rescheduled
                              ? "border-shamiri-text-dark-grey/25 bg-shell text-shamiri-text-dark-grey"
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
                          Occurred
                        </>
                      ) : rescheduled ? (
                        <>
                          <CalendarClock aria-hidden className="size-3" />
                          Rescheduled
                        </>
                      ) : (
                        "Scheduled"
                      )}
                    </span>
                  </div>
                </div>

                <div className="relative min-h-14 w-14 shrink-0">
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
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
