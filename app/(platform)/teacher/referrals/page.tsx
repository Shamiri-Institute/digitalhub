import Link from "next/link";

import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import { ViewerTimeZoneCookie } from "#/components/common/viewer-time-zone";
import { LinkTabs } from "#/components/referrals/link-tabs";
import { buttonVariants } from "#/components/ui/button-variants";
import PageHeading from "#/components/ui/page-heading";
import {
  inTeacherTab,
  TEACHER_TABS,
  type TeacherTab,
  teacherTab,
} from "#/lib/teacher-referrals/teacher-view";
import { viewerTimeZone } from "#/lib/viewer-time-zone";
import { listRows, ReferralList } from "../components/referral-list";
import { fetchSchoolReferrals } from "./queries";

const EMPTY: Record<TeacherTab, string> = {
  action: "Nothing needs your action right now.",
  progress: "No referrals in progress.",
  closed: "No closed referrals yet.",
  all: "Students you refer will appear here.",
};

export default async function TeacherReferralsPage(props: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const teacher = await acceptedTeacher();
  if (!teacher) return <ConfidentialityStatement />;
  const [searchParams, referrals, timeZone] = await Promise.all([
    props.searchParams,
    fetchSchoolReferrals(teacher.profile.schoolId),
    viewerTimeZone(),
  ]);
  const tab = teacherTab(searchParams.tab);
  const now = new Date();
  const rows = listRows(
    referrals.filter((r) => inTeacherTab(tab, r, now)),
    now,
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeading title="My referrals" />
        <Link href="/teacher/referrals/new" className={buttonVariants({ variant: "brand" })}>
          Start a referral
        </Link>
      </div>
      <LinkTabs
        label="Referral lists"
        current={tab}
        tabs={(Object.keys(TEACHER_TABS) as TeacherTab[]).map((key) => ({
          key,
          label: TEACHER_TABS[key].label,
          href: key === "action" ? "/teacher/referrals" : `/teacher/referrals?tab=${key}`,
          count:
            key === "all" ? undefined : referrals.filter((r) => inTeacherTab(key, r, now)).length,
        }))}
      />
      <ReferralList rows={rows} timeZone={timeZone} empty={EMPTY[tab]} />
      <ViewerTimeZoneCookie serverTimeZone={timeZone} />
    </div>
  );
}
