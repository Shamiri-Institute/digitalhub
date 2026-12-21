"use client";

import {
  type CalendarDate,
  createCalendar,
  type DateValue,
  toCalendarDate,
  today,
} from "@internationalized/date";
import type { ScheduleSupervisor } from "#/lib/actions/schedule-data";
import { ImplementerRole } from "#/db/enums";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import {
  type Dispatch,
  type SetStateAction,
  Suspense,
  use,
  useOptimistic,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import {
  type AriaButtonProps,
  mergeProps,
  useButton,
  useCalendar,
  useFocusRing,
  useLocale,
} from "react-aria";
import type { CalendarGridProps, CalendarProps } from "react-aria-components";
import { type CalendarState, useCalendarState } from "react-stately";
import {
  SessionDetail,
  type SessionDialogKind,
  type SessionDialogOpener,
} from "#/components/common/session/session-list";
import {
  startStudentAttendanceOpening,
  type StudentAttendanceOpening,
} from "#/components/common/student/student-attendance-opening";

const MarkSessionOccurrence = dynamic(
  () =>
    import("#/app/(platform)/sc/schedule/components/mark-session-occurrence").then(
      (mod) => mod.MarkSessionOccurrence,
    ),
  { ssr: false },
);
const FellowAttendance = dynamic(() => import("#/components/common/fellow/fellow-attendance"), {
  ssr: false,
});
const CancelSession = dynamic(() => import("#/components/common/session/cancel-session"), {
  ssr: false,
});
const RescheduleSession = dynamic(() => import("#/components/common/session/reschedule-session"), {
  ssr: false,
});
const ScheduleNewSession = dynamic(
  () =>
    import("#/components/common/session/schedule-new-session-form").then(
      (mod) => mod.ScheduleNewSession,
    ),
  { ssr: false },
);
const SessionRatings = dynamic(() => import("#/components/common/session/session-ratings"), {
  ssr: false,
});
const AttendanceDocumentDialog = dynamic(
  () => import("#/components/common/student/student-attendance-files/attendance-document-dialog"),
  { ssr: false },
);
const StudentAttendance = dynamic(() => import("#/components/common/student/student-attendance"), {
  ssr: false,
});
const SupervisorAttendance = dynamic(
  () => import("#/components/common/supervisor/supervisor-attendance"),
  { ssr: false },
);
import { Icons } from "#/components/icons";
import { Button } from "#/components/ui/button";
import { Dialog, DialogContent, DialogPortal, DialogTrigger } from "#/components/ui/dialog";
import { toast } from "#/components/ui/use-toast";
import type { Session } from "#/lib/actions/fetch-sessions";
import { fetchSessionSupervisors } from "#/lib/actions/session/session";
import {
  type Mode,
  parseScheduleView,
  type AttendanceRole,
  sameRange,
  type ScheduleView,
  scheduleSearch,
} from "#/lib/schedule-view";
import { useViewerTimeZoneCookie } from "#/components/common/viewer-time-zone";
import { cn } from "#/lib/utils";
import { DayView } from "./day-view";
import { ListView } from "./list-view";
import { MonthView } from "./month-view";
import { ScheduleModeToggle } from "./schedule-mode-toggle";
import { TableView } from "./table-view";
import { WeekView } from "./week-view";
import type { school, sessionName } from "#/db/schema";

type School = Pick<typeof school.$inferSelect, "id" | "schoolName">;
type SessionName = Pick<typeof sessionName.$inferSelect, "id" | "sessionType" | "sessionLabel">;

type OpenSessionDialog =
  | { kind: Exclude<SessionDialogKind, "studentAttendance">; sessionId: string }
  | { kind: "studentAttendance"; sessionId: string; opening: StudentAttendanceOpening };

type ScheduleCalendarProps = CalendarProps<DateValue> & {
  /** Sessions in the range the URL names; null until the server knows the viewer's time zone. */
  sessions: Promise<Session[]> | null;
  timeZone: string | null;
  /** The view when the URL names none; the server picks it from the device. */
  defaultMode: Mode;
  /** Schools and session types for "Schedule a session" (hub coordinators and supervisors). */
  schools?: School[];
  supervisors?: ScheduleSupervisor[];
  fellowRatings?: {
    id: string;
    averageRating: number;
  }[];
  role: ImplementerRole;
  supervisorId?: string;
  fellowId?: string;
  hubSessionTypes?: SessionName[];
};

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function monthName(date: CalendarDate) {
  return MONTH_NAMES[date.month - 1] ?? "";
}

function formatMonthTitle(date: CalendarDate) {
  return `${monthName(date)} ${date.year}`;
}

function formatDayTitle(date: CalendarDate) {
  return `${date.day} ${monthName(date)}`;
}

// Formatted from CalendarDate fields instead of Intl.DateTimeFormat.prototype.formatRange, whose
// en-dash spacing for en-KE differs across Node and browser ICU releases (hydration mismatch).
function formatRangeTitle(start: CalendarDate, end: CalendarDate) {
  if (start.compare(end) === 0) {
    return `${start.day} ${monthName(start)} ${start.year}`;
  }
  if (start.year === end.year && start.month === end.month) {
    return `${start.day} – ${end.day} ${monthName(start)} ${start.year}`;
  }
  if (start.year === end.year) {
    return `${start.day} ${monthName(start)} – ${end.day} ${monthName(end)} ${start.year}`;
  }
  return `${start.day} ${monthName(start)} ${start.year} – ${end.day} ${monthName(end)} ${end.year}`;
}

export function ScheduleCalendar(props: ScheduleCalendarProps) {
  const { sessions, timeZone: serverTimeZone, defaultMode, schools, ...calendarStateProps } = props;
  const { locale } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const browserTimeZone = useViewerTimeZoneCookie(serverTimeZone);
  const timeZone = serverTimeZone ?? browserTimeZone;
  // On narrow viewports, default to the scannable list view unless the user picked a mode in the URL.
  const isCompactViewport = useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia("(max-width: 47.99rem)");
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(max-width: 47.99rem)").matches,
    () => false,
  );
  const effectiveDefaultMode: Mode = isCompactViewport ? "list" : defaultMode;
  const urlView = parseScheduleView(
    (name) => searchParams.get(name),
    props.role,
    timeZone,
    effectiveDefaultMode,
  );
  const [view, setOptimisticView] = useOptimistic(urlView);
  const [navigating, startNavigation] = useTransition();
  const [newScheduleDialog, setNewScheduleDialog] = useState<boolean>(false);
  const loading = navigating || sessions === null;

  function navigate(next: Partial<ScheduleView>, history: "push" | "replace") {
    const search = scheduleSearch({ ...view, ...next });
    const params = new URLSearchParams(search);
    const target = parseScheduleView(
      (name) => params.get(name),
      props.role,
      timeZone,
      effectiveDefaultMode,
    );
    if (history === "replace" && !navigating && sameRange(target, view)) {
      window.history.replaceState(null, "", search);
      return;
    }
    startNavigation(() => {
      setOptimisticView(target);
      router[history](search, { scroll: false });
    });
  }

  const calendarState = (visibleDuration?: { days?: number; weeks?: number; months?: number }) => ({
    value: today(timeZone),
    focusedValue: view.date,
    onFocusChange: (date: DateValue) => navigate({ date: toCalendarDate(date) }, "replace"),
    visibleDuration,
    locale,
    createCalendar,
  });

  const monthState = useCalendarState({ ...calendarStateProps, ...calendarState() });
  const weekState = useCalendarState(calendarState({ weeks: 1 }));
  const listState = useCalendarState(
    calendarState(
      view.span === "day" ? { days: 1 } : view.span === "week" ? { weeks: 1 } : { months: 1 },
    ),
  );
  const dayState = useCalendarState(calendarState({ days: 1 }));
  const tableState = useCalendarState(calendarState({ weeks: 1 }));

  const month = useCalendar(calendarStateProps, monthState);

  const week = useCalendar(calendarStateProps, weekState);

  const day = useCalendar(calendarStateProps, dayState);

  const list = useCalendar(calendarStateProps, listState);

  const table = useCalendar(calendarStateProps, tableState);

  const rangeTitle = (state: CalendarState) =>
    formatRangeTitle(state.visibleRange.start, state.visibleRange.end);

  const mode = view.mode;
  let title = "";
  let prevButtonProps: AriaButtonProps = {};
  let nextButtonProps: AriaButtonProps = {};
  switch (mode) {
    case "month":
      title = formatMonthTitle(monthState.visibleRange.start);
      prevButtonProps = month.prevButtonProps;
      nextButtonProps = month.nextButtonProps;
      break;
    case "week":
      title = rangeTitle(weekState);
      prevButtonProps = week.prevButtonProps;
      nextButtonProps = week.nextButtonProps;
      break;
    case "day":
      title = formatDayTitle(dayState.visibleRange.start);
      prevButtonProps = day.prevButtonProps;
      nextButtonProps = day.nextButtonProps;
      break;
    case "table":
      title = rangeTitle(tableState);
      prevButtonProps = table.prevButtonProps;
      nextButtonProps = table.nextButtonProps;
      break;
    case "list":
      title = rangeTitle(listState);
      prevButtonProps = list.prevButtonProps;
      nextButtonProps = list.nextButtonProps;
      break;
    default:
      throw new Error(`Invalid mode: ${mode}`);
  }

  const calendarView = {
    monthProps: { state: monthState, weekdayStyle: "long" as const, timeZone },
    weekProps: { state: weekState, timeZone },
    dayProps: { state: dayState, timeZone },
    listProps: { state: listState, timeZone },
    tableProps: {
      state: tableState,
      timeZone,
      selectedDay: view.date,
      onSelectedDayChange: (date: CalendarDate) => navigate({ date }, "replace"),
      attendanceRole: view.attendanceRole,
      onAttendanceRoleChange: (attendanceRole: AttendanceRole) =>
        navigate({ attendanceRole }, "replace"),
    },
    supervisors: props.supervisors,
    fellowRatings: props.fellowRatings,
    role: props.role,
    supervisorId: props.supervisorId,
    fellowId: props.fellowId,
    mode,
    loading,
  };

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <NavigationButtons
            prevProps={prevButtonProps}
            nextProps={nextButtonProps}
            onToday={() => navigate({ date: today(timeZone) }, "replace")}
            mode={mode}
          />
          <h2 className="text-xl font-semibold leading-8 sm:text-2xl">{title}</h2>
        </div>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex">
            <ScheduleModeToggle
              role={props.role}
              mode={mode}
              onModeChange={(nextMode) => navigate({ mode: nextMode }, "push")}
            />
          </div>
          {props.role === "HUB_COORDINATOR" || props.role === "SUPERVISOR" ? (
            <div className="flex items-center gap-4">
              <SessionsLoader loading={loading} />
              <CreateSessionButton
                open={newScheduleDialog}
                setDialogOpen={setNewScheduleDialog}
                schools={schools ?? []}
                hubSessionTypes={props.hubSessionTypes}
                role={props.role}
                loading={loading}
              />
            </div>
          ) : props.role === "ADMIN" ? (
            <SessionsLoader loading={loading} />
          ) : null}
        </div>
      </div>
      <div className="mt-4 w-full">
        {sessions ? (
          <Suspense fallback={<CalendarView {...calendarView} sessions={[]} loading />}>
            <LoadedCalendarView {...calendarView} sessions={sessions} />
          </Suspense>
        ) : (
          <CalendarView {...calendarView} sessions={[]} />
        )}
      </div>
    </>
  );
}

function CreateSessionButton({
  open,
  setDialogOpen,
  schools,
  hubSessionTypes,
  role,
  loading,
}: {
  open: boolean;
  setDialogOpen: Dispatch<SetStateAction<boolean>>;
  schools: School[];
  hubSessionTypes?: SessionName[];
  role: ImplementerRole;
  loading: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={setDialogOpen}>
      <DialogTrigger
        render={
          <Button variant="brand" disabled={loading} className="flex items-center gap-2 text-sm" />
        }
      >
        <Icons.plusCircle className="h-4 w-4" />
        <span>Schedule a session</span>
      </DialogTrigger>
      <DialogPortal>
        <DialogContent>
          {open && (
            <ScheduleNewSession
              toggleDialog={setDialogOpen}
              role={role}
              schools={schools}
              hubSessionTypes={hubSessionTypes ?? []}
            />
          )}
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}

function SessionsLoader({ loading }: { loading: boolean }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 px-4 text-shamiri-new-blue">
        <svg
          className="-ml-1 h-4 w-4 animate-spin"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
        <span>Loading sessions</span>
      </div>
    );
  }

  return null;
}

function CalendarView({
  monthProps,
  weekProps,
  dayProps,
  listProps,
  tableProps,
  supervisors,
  fellowRatings,
  role,
  supervisorId,
  fellowId,
  mode,
  loading,
  sessions,
}: {
  monthProps: {
    state: CalendarState;
    weekdayStyle: CalendarGridProps["weekdayStyle"];
    timeZone: string;
  };
  weekProps: {
    state: CalendarState;
    timeZone: string;
  };
  dayProps: {
    state: CalendarState;
    timeZone: string;
  };
  listProps: {
    state: CalendarState;
    timeZone: string;
  };
  tableProps: Omit<
    React.ComponentProps<typeof TableView>,
    "supervisors" | "role" | "supervisorId" | "sessions"
  >;
  supervisors?: ScheduleSupervisor[];
  fellowRatings?: {
    id: string;
    averageRating: number;
  }[];
  role: ImplementerRole;
  supervisorId?: string;
  fellowId?: string;
  mode: Mode;
  loading: boolean;
  sessions: Session[];
}) {
  const [dialog, setDialog] = useState<OpenSessionDialog | null>(null);
  const [sessionSupervisors, setSessionSupervisors] = useState<{
    sessionId: string;
    supervisors: ScheduleSupervisor[];
  } | null>(null);
  // The latest supervisors load. Server actions run one at a time, so an older load of the same
  // session can settle after a newer one starts; only the latest may keep or fail the result.
  const supervisorsRequest = useRef<{ sessionId: string } | null>(null);
  const session = (dialog && sessions.find((s) => s.id === dialog.sessionId)) ?? null;

  const openDialog: SessionDialogOpener = (kind, { id: sessionId }) => {
    setDialog(
      kind === "studentAttendance"
        ? { kind, sessionId, opening: startStudentAttendanceOpening(sessionId, role) }
        : { kind, sessionId },
    );
    if (role !== ImplementerRole.ADMIN || supervisorsRequest.current?.sessionId === sessionId) {
      return;
    }
    const request = { sessionId };
    supervisorsRequest.current = request;
    fetchSessionSupervisors(sessionId)
      .then((supervisors) => {
        if (supervisorsRequest.current === request) {
          setSessionSupervisors({ sessionId, supervisors });
        }
      })
      .catch(() => {
        if (supervisorsRequest.current !== request) return;
        // Not an empty list: the dialogs would read it as a session with no supervisors or
        // fellows. Forgetting the request lets the next open try again.
        supervisorsRequest.current = null;
        setDialog((current) => (current?.sessionId === sessionId ? null : current));
        toast({
          variant: "destructive",
          description: "Could not load this session's supervisors and fellows. Please try again.",
        });
      });
  };

  const onDialogOpenChange = (open: SetStateAction<boolean>) => {
    if (!open) setDialog(null);
  };

  const supervisorDialogs = (supervisors?: ScheduleSupervisor[]) => {
    const leaderIds = new Set(session?.school?.interventionGroups?.map((g) => g.leaderId) ?? []);
    const allFellows = supervisors?.flatMap((s) => s.fellows) ?? [];
    const fellowsForStudentAttendance =
      role === ImplementerRole.SUPERVISOR && supervisorId
        ? (supervisors?.find((s) => s.id === supervisorId)?.fellows ?? [])
        : allFellows.filter((f) => leaderIds.has(f.id));
    return (
      <>
        {dialog?.kind === "fellowAttendance" && (
          <FellowAttendance
            supervisors={supervisors?.filter((supervisor) => supervisor.hubId === session?.hubId)}
            supervisorId={role === ImplementerRole.SUPERVISOR ? supervisorId : undefined}
            fellowRatings={fellowRatings ?? []}
            role={role}
            session={session}
            isOpen
            setIsOpen={onDialogOpenChange}
          />
        )}
        {dialog?.kind === "supervisorAttendance" && (
          <SupervisorAttendance
            isOpen
            setIsOpen={onDialogOpenChange}
            supervisors={supervisors?.filter((supervisor) => supervisor.hubId === session?.hubId)}
            role={role}
            session={session}
          />
        )}
        {dialog?.kind === "studentAttendance" && (
          <StudentAttendance
            isOpen
            setIsOpen={onDialogOpenChange}
            role={role}
            session={session}
            opening={dialog.opening}
            fellows={fellowsForStudentAttendance}
            fellowId={fellowId}
          />
        )}
        {dialog?.kind === "ratings" &&
          session?.session?.sessionType === "INTERVENTION" &&
          session?.schoolId && (
            <SessionRatings
              selectedSession={session}
              supervisorId={supervisorId}
              supervisors={supervisors}
              open
              onOpenChange={onDialogOpenChange}
              mode={
                role === "HUB_COORDINATOR" || role === "ADMIN"
                  ? "view"
                  : role === "SUPERVISOR"
                    ? "add"
                    : undefined
              }
              role={role}
            >
              {session && (
                <SessionDetail
                  state={{ session }}
                  layout={"compact"}
                  withDropdown={false}
                  role={role}
                />
              )}
            </SessionRatings>
          )}
      </>
    );
  };

  const activeMode = () => {
    switch (mode) {
      case "month":
        return (
          <MonthView
            {...monthProps}
            role={role}
            supervisorId={supervisorId}
            openDialog={openDialog}
            fellowId={fellowId}
            sessions={sessions}
          />
        );
      case "week":
        return weekProps.state.value ? (
          <WeekView
            {...weekProps}
            role={role}
            supervisorId={supervisorId}
            openDialog={openDialog}
            fellowId={fellowId}
            sessions={sessions}
          />
        ) : (
          <div>Loading...</div>
        );
      case "day":
        return dayProps.state.value ? (
          <DayView
            {...dayProps}
            role={role}
            openDialog={openDialog}
            supervisorId={supervisorId}
            fellowId={fellowId}
            sessions={sessions}
          />
        ) : (
          <div>Loading...</div>
        );
      case "list":
        return (
          <ListView
            {...listProps}
            role={role}
            supervisorId={supervisorId}
            openDialog={openDialog}
            fellowId={fellowId}
            sessions={sessions}
          />
        );
      case "table":
        if (role === ImplementerRole.HUB_COORDINATOR) {
          return (
            <TableView
              {...tableProps}
              supervisors={supervisors}
              role={role}
              supervisorId={supervisorId}
              sessions={sessions}
            />
          );
        }
        throw new Error(`User not authenticated: ${role}`);
      default:
        throw new Error(`Invalid mode: ${mode}`);
    }
  };

  return (
    <div className={cn(loading && "pointer-events-none opacity-50 grayscale")}>
      {activeMode()}
      {session && (
        <>
          {dialog?.kind === "reschedule" && (
            <RescheduleSession session={session} open onOpenChange={onDialogOpenChange}>
              <SessionDetail
                state={{ session }}
                layout={"compact"}
                withDropdown={false}
                role={role}
              />
            </RescheduleSession>
          )}
          {dialog?.kind === "cancel" && (
            <CancelSession sessionId={session.id} open onOpenChange={onDialogOpenChange}>
              <SessionDetail
                state={{ session }}
                layout={"compact"}
                withDropdown={false}
                role={role}
              />
            </CancelSession>
          )}
          {role === ImplementerRole.ADMIN
            ? sessionSupervisors?.sessionId === session.id &&
              supervisorDialogs(sessionSupervisors.supervisors)
            : supervisorDialogs(supervisors)}
          {dialog?.kind === "sessionOccurrence" && (
            <MarkSessionOccurrence
              id={session.id}
              defaultOccurrence={session.occurred}
              isOpen
              setIsOpen={onDialogOpenChange}
              sessions={sessions}
            >
              <SessionDetail
                state={{ session }}
                layout={"compact"}
                withDropdown={false}
                role={role}
              />
            </MarkSessionOccurrence>
          )}
          {dialog?.kind === "attendanceDocument" && (
            <AttendanceDocumentDialog
              session={session}
              fellowId={fellowId}
              role={role}
              open
              onOpenChange={onDialogOpenChange}
            />
          )}
        </>
      )}
    </div>
  );
}

function NavigationButtons({
  prevProps,
  nextProps,
  onToday,
  mode,
}: {
  prevProps: AriaButtonProps;
  nextProps: AriaButtonProps;
  onToday: () => void;
  mode: Mode;
}) {
  const unit = mode === "day" ? "day" : mode === "week" || mode === "table" ? "week" : "month";
  return (
    <div className="inline-flex shrink-0 items-center gap-2">
      <div className="inline-flex shrink-0 divide-x divide-grey-border overflow-hidden rounded-lg border border-grey-border shadow-xs">
        <NavigationButton aria-label={`Previous ${unit}`} {...prevProps}>
          <Icons.chevronLeft className="h-5 w-5" />
        </NavigationButton>

        <NavigationButton aria-label={`Next ${unit}`} {...nextProps}>
          <Icons.chevronRight className="h-5 w-5" />
        </NavigationButton>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onToday}
        className="h-9 bg-white text-sm font-medium"
      >
        Today
      </Button>
    </div>
  );
}

function NavigationButton({ children, ...props }: { children: React.ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null);
  const { buttonProps } = useButton(props, ref);
  const { focusProps, isFocusVisible } = useFocusRing();

  return (
    // oxlint-disable-next-line react/button-has-type -- react-aria useButton supplies type
    <button
      {...mergeProps(buttonProps, focusProps)}
      ref={ref}
      className={`relative touch-target inline-flex h-9 items-center bg-white px-2.5 py-1.5 text-sm font-medium text-shamiri-text-grey hover:bg-background-secondary focus:outline-0 ${
        isFocusVisible ? "ring-2 ring-blue-base ring-offset-2" : ""
      }`}
    >
      {children}
    </button>
  );
}

function LoadedCalendarView({
  sessions,
  ...props
}: Omit<React.ComponentProps<typeof CalendarView>, "sessions"> & { sessions: Promise<Session[]> }) {
  return <CalendarView {...props} sessions={use(sessions)} />;
}
