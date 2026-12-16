import Link from "next/link";

import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import { ViewerTimeZoneCookie } from "#/components/common/viewer-time-zone";
import { StatCards } from "#/components/referrals/stat-cards";
import { Alert } from "#/components/ui/alert";
import { buttonVariants } from "#/components/ui/button-variants";
import PageHeading from "#/components/ui/page-heading";
import { hubFacilities } from "#/lib/teacher-referrals/hub-facilities";
import { needsAction, teacherCounts } from "#/lib/teacher-referrals/teacher-view";
import { viewerTimeZone } from "#/lib/viewer-time-zone";
import { EmergencyNumbersCard, HubFacilitiesCard } from "./components/hub-facilities-card";
import { listRows, ReferralList } from "./components/referral-list";
import { fetchHubName, fetchSchoolReferrals } from "./referrals/queries";

export default async function TeacherHomePage() {
  const teacher = await acceptedTeacher();
  if (!teacher) return <ConfidentialityStatement />;
  const { school } = teacher.profile;
  const [referrals, facilities, hubName, timeZone] = await Promise.all([
    fetchSchoolReferrals(school.id),
    school.hubId ? hubFacilities(school.hubId) : [],
    fetchHubName(school.hubId),
    viewerTimeZone(),
  ]);
  const now = new Date();
  const counts = teacherCounts(referrals, now);
  const action = listRows(
    referrals.filter((r) => needsAction(r, now)),
    now,
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <PageHeading title="Home" />
          <p className="text-shamiri-text-dark-grey">You refer students at {school.schoolName}.</p>
        </div>
        <Link href="/teacher/referrals/new" className={buttonVariants({ variant: "brand" })}>
          Start a referral
        </Link>
      </div>
      <Alert className="font-normal">
        A student in danger right now? <span className="font-semibold">Act first:</span> stay with
        them, phone an emergency number below, then{" "}
        <Link href="/teacher/referrals/new" className="font-semibold underline underline-offset-2">
          record the emergency referral
        </Link>
        .
      </Alert>
      <StatCards
        stats={[
          { label: "Need your action", value: counts.action },
          { label: "Open referrals", value: counts.open },
          { label: "Past the deadline", value: counts.overdue, alarm: true },
          { label: "Closed", value: counts.closed },
        ]}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-label="Needs your action" className="flex min-w-0 flex-col gap-3">
          <h2 className="text-lg font-semibold text-shamiri-black">Needs your action</h2>
          <ReferralList rows={action} timeZone={timeZone} empty="Nothing to do right now." />
        </section>
        <aside className="flex flex-col gap-4">
          <EmergencyNumbersCard facilities={facilities} />
          <HubFacilitiesCard hubName={hubName} facilities={facilities} />
        </aside>
      </div>
      <ViewerTimeZoneCookie serverTimeZone={timeZone} />
    </div>
  );
}
