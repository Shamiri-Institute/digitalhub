import { ImplementerRole } from "#/db/enums";
import { redirect } from "next/navigation";
import CountWidget from "#/app/(platform)/hc/components/count-widget";
import { fetchHubSupervisors, fetchSchoolData } from "#/app/(platform)/hc/schools/actions";
import { currentSupervisor } from "#/app/auth";
import SchoolsDatatable from "#/components/common/schools/schools-datatable";
import PageFooter from "#/components/ui/page-footer";
import PageHeading from "#/components/ui/page-heading";
import { Separator } from "#/components/ui/separator";
import { getHubScheduleStats } from "#/lib/actions/hub";

export default async function SchoolsPage() {
  const supervisor = await currentSupervisor();

  if (!supervisor) {
    redirect("/login");
  }
  const hubId = supervisor?.profile?.hubId;
  if (!hubId) {
    redirect("/login");
  }

  const [data, supervisors, schoolsStats] = await Promise.all([
    fetchSchoolData(),
    fetchHubSupervisors(),
    getHubScheduleStats(hubId),
  ]);

  return (
    <div className="flex h-full w-full flex-col bg-white">
      <div className="container w-full grow space-y-4 py-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <PageHeading title="Schools" />
          <CountWidget
            stats={[
              {
                title: "Schools",
                count: data.length,
              },
              {
                title: "Sessions",
                count: schoolsStats.sessionCount,
              },
              {
                title: "Fellows",
                count: schoolsStats.fellowCount,
              },
            ]}
          />
        </div>
        <Separator />
        <SchoolsDatatable
          role={supervisor?.session?.user.activeMembership?.role ?? ImplementerRole.SUPERVISOR}
          schools={data}
          supervisors={supervisors}
        />
      </div>
      <PageFooter />
    </div>
  );
}
