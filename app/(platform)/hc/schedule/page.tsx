import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentHubCoordinator } from "#/app/auth";
import { ScheduleCalendar } from "#/components/common/session/schedule-calendar";
import { ScheduleHeader } from "#/components/common/session/schedule-header";
import {
  SupervisorToday,
  SupervisorTodaySkeleton,
} from "#/components/common/session/supervisor-today";
import PageFooter from "#/components/ui/page-footer";
import { getHubScheduleStats } from "#/lib/actions/hub";
import {
  fetchHubFellowRatings,
  fetchScheduleSchools,
  fetchScheduleSessionTypes,
  fetchScheduleSupervisors,
} from "#/lib/actions/schedule-data";
import { loadScheduleSessions, type ScheduleSearchParams } from "#/lib/schedule-sessions";

export default async function HubCoordinatorSchedulePage({
  searchParams,
}: {
  searchParams: ScheduleSearchParams;
}) {
  const coordinator = await currentHubCoordinator();
  if (coordinator === null) {
    redirect("/login");
  }
  if (!coordinator?.profile?.assignedHubId) {
    return <div>Hub coordinator has no assigned hub</div>;
  }
  const hubId = coordinator.profile.assignedHubId;
  const role = coordinator.session.user.activeMembership?.role ?? "HUB_COORDINATOR";

  const schedulePromise = loadScheduleSessions(searchParams, role);
  const [schedule, schools, schoolStats, supervisors, fellowRatings, hubSessionTypes] =
    await Promise.all([
      schedulePromise,
      fetchScheduleSchools(hubId),
      getHubScheduleStats(hubId),
      schedulePromise.then((s) => fetchScheduleSupervisors(s.hubIds, s.sessionsWhere)),
      fetchHubFellowRatings(hubId),
      fetchScheduleSessionTypes(hubId),
    ]);

  return (
    <div className="flex h-full w-full flex-col bg-white">
      <div className="container w-full grow space-y-5 py-7">
        <ScheduleHeader
          stats={[
            {
              title: "Sessions",
              count: schoolStats.sessionCount,
            },
            {
              title: "Fellows",
              count: schoolStats.fellowCount,
            },
            {
              title: "Cases",
              count: schoolStats.clinicalCaseCount,
            },
          ]}
        />
        <Suspense fallback={<SupervisorTodaySkeleton />}>
          <SupervisorToday
            loadedSessions={schedule.sessions}
            loadedRange={schedule.range}
            loadedTimeZone={schedule.timeZone}
            basePath="/hc/schools"
          />
        </Suspense>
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
          hubSessionTypes={hubSessionTypes}
        />
      </div>
      <PageFooter />
    </div>
  );
}
