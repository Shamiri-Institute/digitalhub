import Link from "next/link";

import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import { fetchHubName } from "#/app/(platform)/teacher/referrals/queries";
import { PhoneLink } from "#/components/referrals/phone-link";
import { buttonVariants } from "#/components/ui/button-variants";
import PageHeading from "#/components/ui/page-heading";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#/components/ui/table";
import { FACILITY_SERVICE_LABELS } from "#/db/enums";
import { hubFacilities } from "#/lib/teacher-referrals/hub-facilities";
import { EmergencySteps, emergencyNumbers } from "../components/emergency-steps";

export default async function TeacherResourcesPage() {
  const teacher = await acceptedTeacher();
  if (!teacher) return <ConfidentialityStatement />;
  const { school } = teacher.profile;
  const [facilities, hubName] = await Promise.all([
    school.hubId ? hubFacilities(school.hubId) : [],
    fetchHubName(school.hubId),
  ]);
  const label = hubName ? `Facilities in ${hubName}` : "Facilities";

  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Resources" />
      <section aria-label="Emergency card" className="flex flex-col gap-3">
        <EmergencySteps numbers={emergencyNumbers(facilities)} />
        <Link
          href="/teacher/referrals/new"
          className={buttonVariants({ variant: "outline", className: "self-start" })}
        >
          Record an emergency referral
        </Link>
      </section>
      {facilities.length > 0 ? (
        <div className="rounded-lg border">
          <Table aria-label={label} className="min-w-[56rem]">
            <TableHeader>
              <TableRow>
                <TableHead>{label}</TableHead>
                <TableHead>Services</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Mental health contact</TableHead>
                <TableHead>Emergency number</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {facilities.map((f) => (
                <TableRow key={f.id} className="align-top">
                  <TableCell>
                    <p className="font-medium text-shamiri-black">{f.name}</p>
                    {f.address && <p className="text-shamiri-text-dark-grey">{f.address}</p>}
                  </TableCell>
                  <TableCell>
                    {f.services.map((s) => FACILITY_SERVICE_LABELS[s]).join(", ") || "Not recorded"}
                  </TableCell>
                  <TableCell>{f.hours ?? "Not recorded"}</TableCell>
                  <TableCell>
                    <p>{f.mentalHealthContactName}</p>
                    <PhoneLink phone={f.mentalHealthContactPhone} />
                  </TableCell>
                  <TableCell>
                    {f.handlesEmergencies && f.emergencyPhone ? (
                      <PhoneLink phone={f.emergencyPhone} />
                    ) : (
                      <span className="text-shamiri-text-dark-grey">No emergencies</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed px-4 py-3 text-sm text-shamiri-text-dark-grey">
          No facilities on file yet. Ask the clinical team which facility to use.
        </p>
      )}
    </div>
  );
}
