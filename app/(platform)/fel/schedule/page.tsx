import { redirect } from "next/navigation";
import { Suspense } from "react";
import CountWidget from "#/app/(platform)/hc/components/count-widget";
import { currentFellow } from "#/app/auth";
import { FellowToday, FellowTodaySkeleton } from "#/components/common/session/fellow-today";
import { ScheduleCalendar } from "#/components/common/session/schedule-calendar";
import PageFooter from "#/components/ui/page-footer";
import PageHeading from "#/components/ui/page-heading";
import { Separator } from "#/components/ui/separator";
import { getFellowGroupStats } from "#/lib/actions/fellow";
import { loadScheduleSessions, type ScheduleSearchParams } from "#/lib/schedule-sessions";

export default async function FellowSchedulePage({
  searchParams,
}: {
  searchParams: ScheduleSearchParams;
}) {
  const fellow = await currentFellow();
  if (fellow === null) {
    redirect("/login");
  }

  const role = fellow?.session.user.activeMembership?.role ?? "FELLOW";
  const [stats, schedule] = await Promise.all([
    getFellowGroupStats(),
    loadScheduleSessions(searchParams, role),
  ]);

  return (
    <div className="flex h-full w-full flex-col bg-white">
      <div className="container w-full grow space-y-5 py-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <PageHeading title="Schedule" />
          <CountWidget
            stats={[
              { title: "Sessions", count: stats?.total_sessions ?? 0 },
              { title: "Groups", count: stats?.group_count ?? 0 },
              { title: "Students", count: stats?.total_students ?? 0 },
            ]}
          />
        </div>
        {fellow.profile.hubId && (
          <Suspense fallback={<FellowTodaySkeleton />}>
            <FellowToday
              fellowId={fellow.profile.id}
              hubId={fellow.profile.hubId}
              loadedSessions={schedule.sessions}
              loadedRange={schedule.range}
              loadedTimeZone={schedule.timeZone}
            />
          </Suspense>
        )}
        <Separator className="bg-shamiri-light-grey" />
        <ScheduleCalendar
          aria-label="Session schedule"
          sessions={schedule.sessions}
          timeZone={schedule.timeZone}
          defaultMode={schedule.defaultMode}
          role={role}
          fellowId={fellow?.profile.id}
        />
      </div>
      <PageFooter />
    </div>
  );
}
