import { redirect } from "next/navigation";

import { currentClinicalLead } from "#/app/auth";
import { type QueueSearchParams, ReferralQueue } from "#/components/referrals/referral-queue";
import {
  fetchOpenSupportRequests,
  fetchReferralQueue,
} from "#/lib/teacher-referrals/clinical-queries";
import { viewerTimeZone } from "#/lib/viewer-time-zone";
import { SupportRequestsTable } from "./components/support-requests-table";

export default async function ClinicalLeadReferralsPage(props: {
  searchParams: Promise<QueueSearchParams>;
}) {
  if (!(await currentClinicalLead())) redirect("/login");
  const [searchParams, timeZone, all, requests] = await Promise.all([
    props.searchParams,
    viewerTimeZone(),
    fetchReferralQueue("CLINICAL_LEAD"),
    fetchOpenSupportRequests("CLINICAL_LEAD"),
  ]);
  const support = requests.filter(
    (r) =>
      (!searchParams.hub || r.hubId === searchParams.hub) &&
      (!searchParams.school || r.schoolId === searchParams.school),
  );
  return (
    <ReferralQueue
      all={all}
      searchParams={searchParams}
      basePath="/cl/referrals"
      timeZone={timeZone}
      extraTabs={[
        {
          key: "support",
          label: "Support requests",
          count: support.length,
          content: <SupportRequestsTable rows={support} timeZone={timeZone} />,
        },
      ]}
    />
  );
}
