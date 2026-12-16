"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import type { z } from "zod";

import { currentClinicalLead } from "#/app/auth";
import { db, isUniqueViolation, type Transaction } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { hub, implementerMember, school, teacher, user } from "#/db/schema";
import { actionFailure, ActionError } from "#/lib/actions/action-error";
import { moveProfileLoginEmail } from "#/lib/actions/admin/members";
import { ForbiddenRoleError, NotFoundError } from "#/lib/auth/require-auth-role";
import { objectId } from "#/lib/crypto";
import type { ActionResponse } from "#/types/actions.types";
import { TeacherDetailsSchema } from "./manage-teacher-schemas";

type TeacherDetails = z.infer<typeof TeacherDetailsSchema>;

async function requireHubClinicalLead() {
  const clinicalLead = await currentClinicalLead();
  if (!clinicalLead) {
    throw new ForbiddenRoleError("Forbidden: this action requires a clinical lead");
  }
  const { id, assignedHubId } = clinicalLead.profile;
  if (!assignedHubId) {
    throw new ActionError("You are not assigned to a hub");
  }
  return { clinicalLeadId: id, hubId: assignedHubId };
}

// A teacher at an archived or dropped-out school is signed out, so neither can get one. The share
// lock holds the school in the lead's hub until the transaction ends.
async function findHubSchool(tx: Transaction, schoolId: string, hubId: string) {
  const [found] = await tx
    .select({ id: school.id, implementerId: hub.implementerId })
    .from(school)
    .innerJoin(hub, eq(hub.id, school.hubId))
    .where(
      and(
        eq(school.id, schoolId),
        eq(school.hubId, hubId),
        isNull(school.archivedAt),
        sql`${school.droppedOut} is not true`,
      ),
    )
    .for("share", { of: school });
  if (!found) {
    throw new NotFoundError("School");
  }
  return found;
}

async function lockHubTeacher(tx: Transaction, teacherId: string, hubId: string) {
  const [found] = await tx
    .select({ id: teacher.id, schoolId: teacher.schoolId, teacherEmail: teacher.teacherEmail })
    .from(teacher)
    .innerJoin(school, eq(school.id, teacher.schoolId))
    .where(and(eq(teacher.id, teacherId), eq(school.hubId, hubId), isNull(teacher.archivedAt)))
    .for("update", { of: teacher });
  if (!found) {
    throw new NotFoundError("Teacher");
  }
  return found;
}

// Google sign-in links to the user whose email matches, so a teacher never takes over a login
// someone else already has. This names the clash; insertTeacher's user insert catches races.
async function assertEmailIsFree(tx: Transaction, email: string) {
  const owner = await tx.query.user.findFirst({
    where: (u) => sql`lower(${u.email}) = ${email}`,
    columns: { id: true },
  });
  if (owner) {
    throw new ActionError("This email is already in use");
  }
}

async function insertTeacher(
  tx: Transaction,
  details: TeacherDetails,
  placement: { schoolId: string; implementerId: string; clinicalLeadId: string },
) {
  await assertEmailIsFree(tx, details.teacherEmail);
  const teacherId = objectId("tch");
  await tx.insert(teacher).values({
    ...details,
    id: teacherId,
    schoolId: placement.schoolId,
    implementerId: placement.implementerId,
    addedByClinicalLeadId: placement.clinicalLeadId,
  });
  // Always a new user: addImplementerMember would reuse one created since the check above.
  const [createdUser] = await tx
    .insert(user)
    .values({ email: details.teacherEmail, name: details.teacherName })
    .returning({ id: user.id });
  if (!createdUser) {
    throw new Error("Could not create the teacher's user");
  }
  await tx.insert(implementerMember).values({
    implementerId: placement.implementerId,
    userId: createdUser.id,
    role: ImplementerRole.TEACHER,
    identifier: teacherId,
  });
}

function teacherFailure(error: unknown, fallback: string) {
  if (isUniqueViolation(error, "teachers_school_id_active_key")) {
    return { success: false, message: "This school already has a teacher" } as const;
  }
  if (
    isUniqueViolation(error, "users_email_key") ||
    isUniqueViolation(error, "users_lower_email_key")
  ) {
    return { success: false, message: "This email is already in use" } as const;
  }
  return actionFailure(error, fallback);
}

export async function addTeacher(
  schoolId: string,
  data: z.input<typeof TeacherDetailsSchema>,
): Promise<ActionResponse> {
  try {
    const { clinicalLeadId, hubId } = await requireHubClinicalLead();
    const parsed = TeacherDetailsSchema.parse(data);

    await db.transaction(async (tx) => {
      const hubSchool = await findHubSchool(tx, schoolId, hubId);
      await insertTeacher(tx, parsed, {
        schoolId: hubSchool.id,
        implementerId: hubSchool.implementerId,
        clinicalLeadId,
      });
    });

    refresh();
    return { success: true, message: `Added ${parsed.teacherName}` };
  } catch (error) {
    return teacherFailure(error, "Sorry, could not add the teacher.");
  }
}

export async function updateTeacher(
  teacherId: string,
  data: z.input<typeof TeacherDetailsSchema>,
): Promise<ActionResponse> {
  try {
    const { hubId } = await requireHubClinicalLead();
    const parsed = TeacherDetailsSchema.parse(data);

    await db.transaction(async (tx) => {
      const previous = await lockHubTeacher(tx, teacherId, hubId);
      await findHubSchool(tx, previous.schoolId, hubId);
      await tx.update(teacher).set(parsed).where(eq(teacher.id, previous.id));
      if (previous.teacherEmail !== parsed.teacherEmail) {
        await assertEmailIsFree(tx, parsed.teacherEmail);
        await moveProfileLoginEmail(
          tx,
          { identifier: previous.id, role: ImplementerRole.TEACHER, name: parsed.teacherName },
          parsed.teacherEmail,
        );
      }
    });

    refresh();
    return { success: true, message: `Updated ${parsed.teacherName}` };
  } catch (error) {
    return teacherFailure(error, "Sorry, could not update the teacher.");
  }
}

/** The replaced teacher keeps their membership, which their archive date makes inactive. */
export async function replaceTeacher(
  teacherId: string,
  data: z.input<typeof TeacherDetailsSchema>,
): Promise<ActionResponse> {
  try {
    const { clinicalLeadId, hubId } = await requireHubClinicalLead();
    const parsed = TeacherDetailsSchema.parse(data);

    await db.transaction(async (tx) => {
      const previous = await lockHubTeacher(tx, teacherId, hubId);
      const hubSchool = await findHubSchool(tx, previous.schoolId, hubId);
      await tx.update(teacher).set({ archivedAt: new Date() }).where(eq(teacher.id, previous.id));
      await insertTeacher(tx, parsed, {
        schoolId: hubSchool.id,
        implementerId: hubSchool.implementerId,
        clinicalLeadId,
      });
    });

    refresh();
    return { success: true, message: `${parsed.teacherName} replaced the school's teacher` };
  } catch (error) {
    return teacherFailure(error, "Sorry, could not replace the teacher.");
  }
}
