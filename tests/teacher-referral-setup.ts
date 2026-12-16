import { eq, inArray, sql } from "drizzle-orm";

import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import {
  clinicalScreeningInfo,
  implementerMember,
  referralFacility,
  school,
  student,
  teacher,
  teacherReferral,
  user,
} from "#/db/schema";
import { addImplementerMember } from "#/lib/actions/admin/members";
import { objectId } from "#/lib/crypto";
import type { Undo } from "#/tests/fixtures";
import { required, uniqueSuffix } from "#/tests/helpers";

/**
 * A teacher who has accepted the confidentiality statement, at a school of their own with two
 * students, in a hub with an emergency facility that runs an adolescent clinic and a facility that
 * only counsels. Another school in the hub has a third student.
 * Everything is removed in `undo`.
 */
export async function teacherWithSchool(undo: Undo) {
  const {
    rows: [hubRow],
  } = await db.execute<{ hubId: string; implementerId: string }>(sql`
    select h.id as "hubId", h.implementer_id as "implementerId"
    from hubs h
    join projects p on p.id = h.project_id and p.is_default
    order by h.id
    limit 1`);
  required(hubRow, "a hub of the default project");
  const suffix = uniqueSuffix();
  const schoolId = objectId("sch");
  const otherSchoolId = objectId("sch");
  const students = {
    amina: { id: objectId("stu"), name: `Amina Wanjiru ${suffix}` },
    brian: { id: objectId("stu"), name: `Brian Otieno ${suffix}` },
    other: { id: objectId("stu"), name: `Carol Other School ${suffix}` },
  };
  const facility = {
    id: objectId("fac"),
    name: `E2E Casualty ${suffix}`,
    contact: `Nurse E2E ${suffix}`,
  };
  const counselling = { id: objectId("fac"), name: `E2E Counselling Only ${suffix}` };
  const teacherId = objectId("tch");
  const email = `teacher-${suffix}@test.com`;

  await db.transaction(async (tx) => {
    await tx.insert(school).values([
      {
        id: schoolId,
        visibleId: schoolId,
        schoolName: `E2E Referral School ${suffix}`,
        hubId: hubRow.hubId,
        boardingDay: "Both",
      },
      {
        id: otherSchoolId,
        visibleId: otherSchoolId,
        schoolName: `E2E Other School ${suffix}`,
        hubId: hubRow.hubId,
      },
    ]);
    await tx.insert(student).values([
      {
        id: students.amina.id,
        visibleId: students.amina.id,
        studentName: students.amina.name,
        schoolId,
        admissionNumber: "A101",
        form: 2,
        stream: "East",
      },
      {
        id: students.brian.id,
        visibleId: students.brian.id,
        studentName: students.brian.name,
        schoolId,
        admissionNumber: "B202",
        form: 3,
      },
      {
        id: students.other.id,
        visibleId: students.other.id,
        studentName: students.other.name,
        schoolId: otherSchoolId,
      },
    ]);
    await tx.insert(referralFacility).values([
      {
        id: facility.id,
        hubId: hubRow.hubId,
        name: facility.name,
        ownership: "PUBLIC",
        services: ["ADOLESCENT_CLINIC"],
        mentalHealthContactName: facility.contact,
        mentalHealthContactPhone: "0712000777",
        handlesEmergencies: true,
        emergencyPhone: "0712000999",
      },
      {
        id: counselling.id,
        hubId: hubRow.hubId,
        name: counselling.name,
        ownership: "PRIVATE",
        services: ["COUNSELLING"],
        mentalHealthContactName: "Counsellor E2E",
        mentalHealthContactPhone: "0712000888",
      },
    ]);
    await tx.insert(teacher).values({
      id: teacherId,
      implementerId: hubRow.implementerId,
      schoolId,
      teacherName: "Referring Teacher",
      teacherEmail: email,
      confidentialityAcceptedAt: new Date(),
    });
    await addImplementerMember(tx, {
      implementerId: hubRow.implementerId,
      email,
      name: "Referring Teacher",
      role: ImplementerRole.TEACHER,
      identifier: teacherId,
    });
  });
  const studentIds = Object.values(students).map((s) => s.id);
  undo(async () => {
    await db.transaction(async (tx) => {
      await tx.delete(teacherReferral).where(inArray(teacherReferral.studentId, studentIds));
      await tx
        .delete(clinicalScreeningInfo)
        .where(inArray(clinicalScreeningInfo.studentId, studentIds));
      await tx.delete(student).where(inArray(student.id, studentIds));
      await tx
        .delete(referralFacility)
        .where(inArray(referralFacility.id, [facility.id, counselling.id]));
      await tx.delete(implementerMember).where(eq(implementerMember.identifier, teacherId));
      await tx.delete(teacher).where(eq(teacher.id, teacherId));
      await tx.delete(user).where(eq(user.email, email));
      await tx.delete(school).where(inArray(school.id, [schoolId, otherSchoolId]));
    });
  });
  return { email, teacherId, schoolId, otherSchoolId, students, facility, counselling };
}
