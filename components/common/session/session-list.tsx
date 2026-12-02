import { ImplementerRole, SessionStatus } from "#/db/enums";
import { addHours, addMinutes } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { useSessionTimeZone } from "#/components/common/session/schedule-time-zone";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type * as React from "react";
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
}: {
  sessions: Session[];
  role: ImplementerRole;
  openDialog: SessionDialogOpener;
  supervisorId?: string;
  fellowId?: string;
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
        />
      ) : null}
      {sessions.length > 1 && firstSession && (
        <SessionDetail
          layout="compact"
          state={{ session: firstSession, openDialog }}
          role={role}
          fellowId={fellowId}
          supervisorId={supervisorId}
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
          onHover={true}
        />
      )}
      {moreSessions.length > 0 && (
        // A popover, not a menu: Tab moves between the chips inside it, and each chip opens its
        // own menu.
        <Popover>
          <PopoverTrigger className="pointer-events-auto w-full rounded-sm text-left text-sm font-semibold text-grey-c3 hover:underline focus-visible:outline-2 focus-visible:outline-shamiri-new-blue">
            + {moreSessions.length} more
          </PopoverTrigger>
          <PopoverContent className="max-h-[250px] min-w-72 overflow-auto p-2" align="start">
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
}) {
  const { session } = state;
  const timeZone = useSessionTimeZone();
  const startTimeLabel = formatInTimeZone(session.sessionDate, timeZone, "h:mma");
  const durationLabel = `${formatInTimeZone(session.sessionDate, timeZone, "h:mm")} - ${formatInTimeZone(
    session.sessionEndTime ?? addHours(addMinutes(session.sessionDate, 30), 1),
    timeZone,
    "h:mma",
  )}`;

  const schoolName = session.school?.schoolName ?? session.venue;
  const completed = session.occurred;
  const cancelled = session.status === SessionStatus.Cancelled;
  const rescheduled = session.status === SessionStatus.Rescheduled;

  const isCompact = layout === "compact";
  const isExpanded = layout === "expanded";

  const chipBoxClassName = cn("relative", {
    "h-[30px]": isCompact,
    "h-full": isExpanded,
  });
  const chipFace = (
    <div
      className={cn(
        "w-full select-none rounded-lg border transition-all duration-75 ease-in-out",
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
          "text-sm": withDropdown,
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
            <div className="flex gap-1 truncate">
              {sessionDisplayName(session.session?.sessionName)} - {startTimeLabel}
              <div className="truncate group-hover:text-foreground group-focus-visible/chip:text-foreground">
                - {schoolName}
              </div>
            </div>
          )}
        </div>
        {isExpanded && (
          <div className="text-left">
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
            "group/chip pointer-events-auto block w-full rounded-lg text-left focus-visible:outline-2 focus-visible:outline-shamiri-new-blue",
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

  return (
    <DropdownMenu>
      {children}
      <DropdownMenuContent align={"end"}>
        <DropdownMenuLabel>
          <span className="text-xs font-medium uppercase text-shamiri-text-grey">Actions</span>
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
