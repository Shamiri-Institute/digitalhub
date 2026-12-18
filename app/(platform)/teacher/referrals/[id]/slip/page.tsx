import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import RenderParsedPhoneNumber from "#/components/common/render-parsed-phone-number";
import { buttonVariants } from "#/components/ui/button-variants";
import PageHeading from "#/components/ui/page-heading";
import { db } from "#/db/client";
import { REFERRAL_SERVICE_LABELS, TeacherReferralStatus } from "#/db/enums";
import { teacherReferral } from "#/db/schema";
import { facilitiesOffering, hubFacilities } from "#/lib/teacher-referrals/hub-facilities";
import { PrintButton } from "#/components/referrals/print-button";

// What a student who goes on their own takes away. No clinical detail.
export default async function ReferralSlipPage({ params }: { params: Promise<{ id: string }> }) {
  const teacher = await acceptedTeacher();
  if (!teacher) return <ConfidentialityStatement />;
  const { id } = await params;

  const [referral] = await db
    .select({ reference: teacherReferral.reference, service: teacherReferral.service })
    .from(teacherReferral)
    .where(
      and(
        eq(teacherReferral.id, id),
        eq(teacherReferral.schoolId, teacher.profile.schoolId),
        // Only a student going on their own takes a slip; anything else goes through the clinical team.
        eq(teacherReferral.status, TeacherReferralStatus.SELF_NAVIGATING),
      ),
    );
  if (!referral) notFound();
  const { hubId } = teacher.profile.school;
  const inHub = hubId ? await hubFacilities(hubId) : [];
  const offering = facilitiesOffering(referral.service, inHub);
  // None in the hub lists the service: the student is still better off with somewhere to phone.
  const facilities = offering.length > 0 ? offering : inHub;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="print:hidden">
        <PageHeading title="Referral details for the student" />
      </div>
      <article className="flex flex-col gap-6 rounded-xl border border-grey-border bg-white p-6 print:border-0 print:p-0">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 border-b border-grey-border pb-4">
          <h2 className="text-xl font-semibold text-shamiri-black">
            Service: {REFERRAL_SERVICE_LABELS[referral.service]}
          </h2>
          <p className="text-sm tabular-nums text-shamiri-text-dark-grey">
            Reference: {referral.reference}
          </p>
        </div>
        {offering.length === 0 && inHub.length > 0 && (
          <p className="text-sm">
            None of these facilities lists this service yet. Phone first to check they can help.
          </p>
        )}
        {facilities.length > 0 ? (
          <ul className="flex flex-col divide-y divide-grey-border">
            {facilities.map((f) => (
              <li key={f.id} className="flex flex-col gap-0.5 py-3 first:pt-0 last:pb-0">
                <p className="font-semibold text-shamiri-black">{f.name}</p>
                <p className="text-sm text-shamiri-text-dark-grey">
                  {[f.address, f.hours].filter(Boolean).join(" · ")}
                </p>
                <p className="text-sm">
                  {f.mentalHealthContactName}:{" "}
                  <a
                    href={`tel:${f.mentalHealthContactPhone.replace(/\s/g, "")}`}
                    className="tabular-nums underline underline-offset-2"
                  >
                    {RenderParsedPhoneNumber(f.mentalHealthContactPhone)}
                  </a>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p>Ask your G&amp;C teacher which facility to go to.</p>
        )}
        <p className="rounded-lg bg-grey-bg p-3 text-sm print:border print:border-grey-border">
          <span className="font-semibold">What to bring:</span> SHA details or ID or birth
          certificate, and this slip.
        </p>
        <p className="text-sm text-shamiri-text-grey">
          You can come back to your G&amp;C teacher at any time for help with the visit.
        </p>
      </article>
      <div className="flex gap-3 print:hidden">
        <PrintButton />
        <Link href="/teacher/referrals" className={buttonVariants({ variant: "outline" })}>
          Done
        </Link>
      </div>
    </div>
  );
}
