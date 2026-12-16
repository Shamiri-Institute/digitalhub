import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import PageHeading from "#/components/ui/page-heading";

export default async function TeacherHomePage() {
  const teacher = await acceptedTeacher();
  if (!teacher) return <ConfidentialityStatement />;
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Home" />
      <p>You refer students at {teacher.profile.school.schoolName}.</p>
    </div>
  );
}
