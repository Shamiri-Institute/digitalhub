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
import { REFERRAL_SERVICE_LABELS } from "#/db/enums";
import { teacherReferral } from "#/db/schema";
import { hubFacilities } from "#/lib/teacher-referrals/hub-facilities";
import { PrintButton } from "./print-button";

// What a student who goes on their own takes away. No clinical detail.
export default async function ReferralSlipPage({ params }: { params: Promise<{ id: string }> }) {
  const teacher = await acceptedTeacher();
  if (!teacher) return <ConfidentialityStatement />;
  const { id } = await params;

  const [referral] = await db
    .select({ reference: teacherReferral.reference, service: teacherReferral.service })
    .from(teacherReferral)
    .where(and(eq(teacherReferral.id, id), eq(teacherReferral.schoolId, teacher.profile.schoolId)));
  if (!referral) notFound();
  const { hubId } = teacher.profile.school;
  const facilities = hubId ? await hubFacilities(hubId) : [];

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="print:hidden">
        <PageHeading title="Referral details for the student" />
      </div>
      <div className="flex flex-col gap-4 rounded-lg border p-6">
        <p className="text-lg font-semibold">
          Service: {REFERRAL_SERVICE_LABELS[referral.service]}
        </p>
        {facilities.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {facilities.map((f) => (
              <li key={f.id}>
                <p className="font-semibold">{f.name}</p>
                {[f.address, f.hours].filter(Boolean).join(" · ")}
                <p>
                  {f.mentalHealthContactName}: {RenderParsedPhoneNumber(f.mentalHealthContactPhone)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p>Ask your G&amp;C teacher which facility to go to.</p>
        )}
        <p>
          <span className="font-semibold">What to bring:</span> SHA details or ID or birth
          certificate, and this slip.
        </p>
        <p>
          <span className="font-semibold">Reference:</span> {referral.reference}
        </p>
        <p className="text-sm text-muted-foreground">
          You can come back to your G&amp;C teacher at any time for help with the visit.
        </p>
      </div>
      <div className="flex gap-3 print:hidden">
        <PrintButton />
        <Link href="/teacher/referrals" className={buttonVariants({ variant: "outline" })}>
          Done
        </Link>
      </div>
    </div>
  );
}
