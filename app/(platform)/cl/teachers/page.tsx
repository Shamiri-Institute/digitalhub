import { redirect } from "next/navigation";

import { currentClinicalLead } from "#/app/auth";
import PageHeading from "#/components/ui/page-heading";
import { Separator } from "#/components/ui/separator";
import TeachersTable from "./components/teachers-table";
import { fetchHubSchoolTeachers } from "./queries";

export default async function TeachersPage() {
  const clinicalLead = await currentClinicalLead();
  if (!clinicalLead) {
    redirect("/login");
  }
  const schools = await fetchHubSchoolTeachers(clinicalLead.profile.assignedHubId);

  return (
    <div className="flex h-full flex-col">
      <div className="container w-full grow space-y-3">
        <PageHeading title="Teachers" />
        <Separator />
        <TeachersTable schools={schools} />
      </div>
    </div>
  );
}
