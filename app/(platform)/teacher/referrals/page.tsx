import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import PageHeading from "#/components/ui/page-heading";

export default async function TeacherReferralsPage() {
  if (!(await acceptedTeacher())) return <ConfidentialityStatement />;
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="My referrals" />
      <p>Students you refer will appear here.</p>
    </div>
  );
}
