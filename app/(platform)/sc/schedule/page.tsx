import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentSupervisor } from "#/app/auth";
import { ScheduleCalendar } from "#/components/common/session/schedule-calendar";
import { ScheduleHeader } from "#/components/common/session/schedule-header";
import {
  SupervisorToday,
  SupervisorTodaySkeleton,
} from "#/components/common/session/supervisor-today";
import PageFooter from "#/components/ui/page-footer";
import { Separator } from "#/components/ui/separator";
import { getHubScheduleStats } from "#/lib/actions/hub";
import {
  fetchHubFellowRatings,
  fetchScheduleSchools,
  fetchScheduleSessionTypes,
  fetchScheduleSupervisors,
} from "#/lib/actions/schedule-data";
import { loadScheduleSessions, type ScheduleSearchParams } from "#/lib/schedule-sessions";

export default async function SupervisorSchedulePage({
  searchParams,
}: {
  searchParams: ScheduleSearchParams;
}) {
  const supervisor = await currentSupervisor();
  if (supervisor === null) {
    redirect("/login");
  }

  const hubId = supervisor?.profile.hubId as string;
  const role = supervisor?.session.user.activeMembership?.role ?? "SUPERVISOR";

  const schedulePromise = loadScheduleSessions(searchParams, role);
  const [schedule, schools, stats, supervisors, fellowRatings, hubSessionTypes] = await Promise.all(
    [
      schedulePromise,
      fetchScheduleSchools(hubId),
      getHubScheduleStats(hubId),
      schedulePromise.then((s) => fetchScheduleSupervisors(s.hubIds, s.sessionsWhere)),
      fetchHubFellowRatings(hubId),
      fetchScheduleSessionTypes(hubId),
    ],
  );

  return (
    <div className="flex h-full w-full flex-col bg-white">
      <div className="container w-full grow space-y-5 py-7">
        <ScheduleHeader
          stats={[
            { title: "Sessions", count: stats.sessionCount },
            { title: "Fellows", count: stats.fellowCount },
            { title: "Cases", count: stats.clinicalCaseCount },
          ]}
        />
        <Suspense fallback={<SupervisorTodaySkeleton />}>
          <SupervisorToday
            loadedSessions={schedule.sessions}
            loadedRange={schedule.range}
            loadedTimeZone={schedule.timeZone}
          />
        </Suspense>
        <Separator className="bg-shamiri-light-grey" />
        <ScheduleCalendar
          aria-label="Session schedule"
          sessions={schedule.sessions}
          timeZone={schedule.timeZone}
          defaultMode={schedule.defaultMode}
          schools={schools}
          supervisors={supervisors}
          fellowRatings={fellowRatings.map((rating) => ({
            ...rating,
            averageRating: Number(rating.averageRating),
          }))}
          role={role}
          supervisorId={supervisor?.profile.id}
          hubSessionTypes={hubSessionTypes}
        />
      </div>
      <PageFooter />
    </div>
  );
}
