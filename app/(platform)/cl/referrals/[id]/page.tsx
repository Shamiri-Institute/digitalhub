import { redirect } from "next/navigation";

import { currentClinicalLead } from "#/app/auth";
import { ClinicalReferralDetail } from "#/components/referrals/clinical-referral-detail";
import { fetchReferral } from "#/lib/teacher-referrals/clinical-queries";
import { viewerTimeZone } from "#/lib/viewer-time-zone";

export default async function ClinicalLeadReferralPage(props: { params: Promise<{ id: string }> }) {
  if (!(await currentClinicalLead())) redirect("/login");
  const { id } = await props.params;
  const [detail, timeZone] = await Promise.all([
    fetchReferral(id, "CLINICAL_LEAD"),
    viewerTimeZone(),
  ]);
  return <ClinicalReferralDetail detail={detail} timeZone={timeZone} basePath="/cl/referrals" />;
}
