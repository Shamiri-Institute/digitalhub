import { and, asc, eq, isNull, ne, sql } from "drizzle-orm";

import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import PageHeading from "#/components/ui/page-heading";
import { db } from "#/db/client";
import { TeacherReferralStatus } from "#/db/enums";
import { school, student, teacherReferral } from "#/db/schema";
import { hubFacilities } from "#/lib/teacher-referrals/hub-facilities";
import { NewReferralForm } from "./components/new-referral-form";

export default async function NewReferralPage() {
  const teacher = await acceptedTeacher();
  if (!teacher) return <ConfidentialityStatement />;
  const { schoolId } = teacher.profile;

  // Only what the picker shows: nothing here says whether a student is a clinical case.
  const [students, [ownSchool], facilities, openReferrals] = await Promise.all([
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
    db
      .select({
        studentId: teacherReferral.studentId,
        id: teacherReferral.id,
        reference: teacherReferral.reference,
      })
      .from(teacherReferral)
      .where(
        and(
          eq(teacherReferral.schoolId, schoolId),
          ne(teacherReferral.status, TeacherReferralStatus.CLOSED),
        ),
      ),
  ]);
  const openReferral = new Map(
    openReferrals.map((r) => [r.studentId, { id: r.id, reference: r.reference }]),
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Start a referral" />
      <NewReferralForm
        students={students.map((s) => ({ ...s, openReferral: openReferral.get(s.id) ?? null }))}
        boardingDay={ownSchool?.boardingDay ?? null}
        facilities={facilities}
      />
    </div>
  );
}
