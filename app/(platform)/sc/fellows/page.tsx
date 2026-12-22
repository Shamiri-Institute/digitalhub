import { redirect } from "next/navigation";

import { loadFellowsData } from "#/app/(platform)/sc/actions";
import { currentSupervisor } from "#/app/auth";
import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import PageFooter from "#/components/ui/page-footer";
import PageHeading from "#/components/ui/page-heading";
import { Separator } from "#/components/ui/separator";
import FellowSchoolsDatatable from "../../../../components/common/fellow/fellow-schools-datatable";

export default async function FellowsPage() {
  const supervisor = await currentSupervisor();
  if (supervisor === null) {
    redirect("/login");
  }

  if (!supervisor?.profile?.hubId) {
    return <div>Supervisor has no assigned hub</div>;
  }

  const projectId = supervisor?.profile?.hub?.projectId;
  if (!projectId) {
    return <div>Supervisor&apos;s hub has no assigned project</div>;
  }

  const [fellows, project] = await Promise.all([
    loadFellowsData(),
    db.query.project.findFirst({ where: (p, { eq }) => eq(p.id, projectId) }),
  ]);

  return (
    <div className="flex h-full w-full flex-col bg-white">
      <div className="container w-full grow space-y-4 py-7">
        <PageHeading title="Fellows" />
        <Separator />
        <FellowSchoolsDatatable
          fellows={fellows}
          project={project ?? undefined}
          role={supervisor?.session?.user.activeMembership?.role ?? ImplementerRole.SUPERVISOR}
        />
      </div>
      <PageFooter />
    </div>
  );
}
