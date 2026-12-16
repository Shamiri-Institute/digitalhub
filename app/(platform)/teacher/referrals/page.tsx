import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import Link from "next/link";

import { buttonVariants } from "#/components/ui/button-variants";
import PageHeading from "#/components/ui/page-heading";

export default async function TeacherReferralsPage() {
  if (!(await acceptedTeacher())) return <ConfidentialityStatement />;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <PageHeading title="My referrals" />
        <Link href="/teacher/referrals/new" className={buttonVariants({ variant: "brand" })}>
          Start a referral
        </Link>
      </div>
      <p>Students you refer will appear here.</p>
    </div>
  );
}
