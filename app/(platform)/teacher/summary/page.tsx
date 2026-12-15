import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import PageHeading from "#/components/ui/page-heading";

export default async function TeacherSummaryPage() {
  if (!(await acceptedTeacher())) return <ConfidentialityStatement />;
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="School summary" />
      <p>A summary of your school's referrals will appear here.</p>
    </div>
  );
}
