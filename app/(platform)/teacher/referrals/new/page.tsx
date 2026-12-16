import { and, asc, eq, isNull, sql } from "drizzle-orm";

import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import PageHeading from "#/components/ui/page-heading";
import { db } from "#/db/client";
import { school, student } from "#/db/schema";
import { hubFacilities } from "#/lib/teacher-referrals/hub-facilities";
import { NewReferralForm } from "./components/new-referral-form";

export default async function NewReferralPage() {
  const teacher = await acceptedTeacher();
  if (!teacher) return <ConfidentialityStatement />;
  const { schoolId } = teacher.profile;

  // Only what the picker shows: nothing here says whether a student is a clinical case.
  const [students, [ownSchool], facilities] = await Promise.all([
    db
      .select({
        id: student.id,
        name: student.studentName,
        admissionNumber: student.admissionNumber,
        form: student.form,
        stream: student.stream,
      })
      .from(student)
      .where(
        and(
          eq(student.schoolId, schoolId),
          isNull(student.archivedAt),
          sql`${student.droppedOut} is not true`,
        ),
      )
      .orderBy(asc(student.studentName)),
    db.select({ boardingDay: school.boardingDay }).from(school).where(eq(school.id, schoolId)),
    teacher.profile.school.hubId ? hubFacilities(teacher.profile.school.hubId) : [],
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Start a referral" />
      <NewReferralForm
        students={students}
        boardingDay={ownSchool?.boardingDay ?? null}
        facilities={facilities}
      />
    </div>
  );
}
