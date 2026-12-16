import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import PageHeading from "#/components/ui/page-heading";

export default async function TeacherResourcesPage() {
  if (!(await acceptedTeacher())) return <ConfidentialityStatement />;
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Resources" />
      <p>Guides for supporting students will appear here.</p>
    </div>
  );
}
