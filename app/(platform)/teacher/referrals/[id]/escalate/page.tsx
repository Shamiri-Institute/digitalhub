import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import { emergencyNumbers } from "#/app/(platform)/teacher/components/emergency-steps";
import PageHeading from "#/components/ui/page-heading";
import { db } from "#/db/client";
import { school } from "#/db/schema";
import { escalation } from "#/lib/teacher-referrals/follow-through";
import { isReferralSign } from "#/lib/teacher-referrals/form";
import { hubFacilities } from "#/lib/teacher-referrals/hub-facilities";
import { NewReferralForm } from "../../new/components/new-referral-form";
import { fetchTeacherReferral } from "../../queries";
import { FlagEmergencyForm } from "./components/flag-emergency-form";

export default async function ReportEmergencyPage(props: { params: Promise<{ id: string }> }) {
  const teacher = await acceptedTeacher();
  if (!teacher) return <ConfidentialityStatement />;
  const { id } = await props.params;
  const { school: ownSchool } = teacher.profile;
  const [detail, facilities, [boarding]] = await Promise.all([
    fetchTeacherReferral(ownSchool.id, id),
    ownSchool.hubId ? hubFacilities(ownSchool.hubId) : [],
    db.select({ boardingDay: school.boardingDay }).from(school).where(eq(school.id, ownSchool.id)),
  ]);
  if (!detail) notFound();
  const { referral: r, student } = detail;
  const kind = escalation(r.status);
  if (!kind) redirect(`/teacher/referrals/${r.id}`);

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/teacher/referrals/${r.id}`}
        className="self-start text-sm text-shamiri-new-blue"
      >
        {r.reference}
      </Link>
      <PageHeading title={`Report an emergency for ${student.name ?? "this student"}`} />
      {kind === "SEND" ? (
        <NewReferralForm
          students={[{ ...student, openReferral: null }]}
          boardingDay={boarding?.boardingDay ?? null}
          facilities={facilities}
          escalating={{
            referralId: r.id,
            reference: r.reference,
            locked: {
              abuseConcern: r.abuseConcern === true,
              reportedToPrincipal: r.reportedToPrincipal === true,
              sexualAssault72h: r.sexualAssault72h === true,
              principalApproved: r.principalApproved === true,
              studentAssent: r.studentAssent === true,
              parentConsent: r.parentMayHarm === true || r.parentConsent !== null,
              shaStatus: r.shaStatus !== null,
            },
            followUpDate: r.followUpDate?.toISOString().slice(0, 10) ?? null,
            infoRequest: r.status === "INFO_NEEDED" ? r.infoRequest : null,
            values: {
              studentId: student.id,
              boarding: r.boarding,
              guardianContact: r.guardianContact,
              signs: r.signs.filter(isReferralSign),
              concernNote: r.concernNote,
              askedAboutSuicide: r.askedAboutSuicide ?? false,
              urgency: "EMERGENCY",
              abuseConcern: r.abuseConcern ?? false,
              reportedToPrincipal: r.reportedToPrincipal ?? false,
              sexualAssault72h: r.sexualAssault72h ?? false,
              service: r.service,
              principalApproved: r.principalApproved ?? false,
              studentAssent: r.studentAssent ?? false,
              parentConsent: r.parentMayHarm ? "PARENT_MAY_HARM" : (r.parentConsent ?? undefined),
              consentWitness: r.consentWitness,
              shaStatus: r.shaStatus ?? undefined,
              escort: r.escort,
              selfNavigating: false,
              selfNavReason: null,
              selfNavAgreed: false,
              enteredFromPaper: false,
              paperDate: null,
            },
          }}
        />
      ) : (
        <FlagEmergencyForm referralId={r.id} numbers={emergencyNumbers(facilities)} />
      )}
    </div>
  );
}
