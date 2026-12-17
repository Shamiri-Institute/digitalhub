import { ReferralQueue, type QueueSearchParams } from "#/components/referrals/referral-queue";
import { fetchReferralQueue } from "#/lib/teacher-referrals/clinical-queries";
import { viewerTimeZone } from "#/lib/viewer-time-zone";

export default async function ReferralsPage(props: { searchParams: Promise<QueueSearchParams> }) {
  const [searchParams, timeZone, all] = await Promise.all([
    props.searchParams,
    viewerTimeZone(),
    fetchReferralQueue("CLINICAL_TEAM"),
  ]);
  return (
    <ReferralQueue
      all={all}
      searchParams={searchParams}
      basePath="/ct/referrals"
      timeZone={timeZone}
    />
  );
}
