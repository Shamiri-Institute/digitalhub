"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { refresh } from "next/cache";
import type { z } from "zod";

import {
  ArchiveStudentSchema,
  DropoutStudentSchema,
  MarkAttendanceSchema,
  StudentReportingNotesSchema,
} from "#/app/(platform)/hc/schemas";
import { currentHubCoordinator } from "#/app/auth";
import {
  MoveStudentToSchoolSchema,
  StudentDetailsSchema,
} from "#/components/common/student/schemas";
import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { nextStudentVisibleId } from "#/db/sql";
import {
  interventionGroup,
  school,
  student,
  studentAttendance,
  studentGroupTransferTrail,
  studentReportingNotes,
  teacherReferral,
} from "#/db/schema";
import { actionFailure, ActionError, reportUnexpected } from "#/lib/actions/action-error";
import { fetchSessionAttendances } from "#/lib/actions/session/session";
import { requireHubRole, requireSchoolInHub } from "#/lib/auth/require-hub-role";
import { objectId } from "#/lib/crypto";

type StudentRole =
  | typeof ImplementerRole.FELLOW
  | typeof ImplementerRole.SUPERVISOR
  | typeof ImplementerRole.HUB_COORDINATOR;

/**
 * The caller and the student, after checking the caller may change the student: a fellow only the
 * students of the groups they lead, a supervisor or hub coordinator the students of their hub's
 * schools. These are the students each role's pages list.
 */
async function requireStudentAccess(studentId: string, ...roles: StudentRole[]) {
  const caller = await requireHubRole(...roles);
  const targetStudent = await db.query.student.findFirst({
    where: (s, { eq }) => eq(s.id, studentId),
    columns: { id: true, schoolId: true, admissionNumber: true },
    with: {
      school: { columns: { hubId: true } },
      assignedGroup: { columns: { leaderId: true } },
    },
  });
  const callerMayChangeStudent =
    caller.role === ImplementerRole.FELLOW
      ? targetStudent?.assignedGroup?.leaderId === caller.profileId
      : targetStudent?.school?.hubId === caller.hubId;
  if (!targetStudent || !callerMayChangeStudent) {
    throw new ActionError("Student not found");
  }
  return { caller, student: targetStudent };
}

const STUDENT_WRITE_ROLES = [
  ImplementerRole.FELLOW,
  ImplementerRole.SUPERVISOR,
  ImplementerRole.HUB_COORDINATOR,
] as const;

async function requireCallerAtSchool(
  caller: Awaited<ReturnType<typeof requireHubRole>>,
  schoolId: string,
) {
  if (caller.role !== ImplementerRole.FELLOW) {
    await requireSchoolInHub(schoolId, caller.hubId);
    return;
  }
  const ledGroup = await db.query.interventionGroup.findFirst({
    where: (g, { and, eq }) => and(eq(g.schoolId, schoolId), eq(g.leaderId, caller.profileId)),
    columns: { id: true },
  });
  if (!ledGroup) {
    throw new ActionError("School not found");
  }
}

const attendedFlag = (attended: string | undefined) =>
  attended === "attended" ? true : attended === "missed" ? false : null;

async function requireSession(sessionId: string) {
  const session = await db.query.interventionSession.findFirst({
    where: (s, { eq }) => eq(s.id, sessionId),
  });
  if (!session) {
    throw new ActionError(`Intervention session ${sessionId} not found`);
  }
  return session;
}

export async function submitStudentDetails(data: z.infer<typeof StudentDetailsSchema>) {
  try {
    const caller = await requireHubRole(...STUDENT_WRITE_ROLES);

    const {
      id,
      studentName,
      form,
      stream,
      gender,
      yearOfBirth,
      admissionNumber,
      phoneNumber,
      questionnaireType,
      mode,
      assignedGroupId,
      schoolId,
    } = StudentDetailsSchema.parse(data);

    if (mode === "edit") {
      if (!id) {
        throw new ActionError("Student id is required to edit a student");
      }
      const { student: studentToEdit } = await requireStudentAccess(id, ...STUDENT_WRITE_ROLES);
      if (
        caller.role !== ImplementerRole.HUB_COORDINATOR &&
        studentToEdit.admissionNumber &&
        admissionNumber !== studentToEdit.admissionNumber
      ) {
        throw new ActionError("Only a hub coordinator can change a student's admission number.");
      }
      const updated = await db
        .update(student)
        .set({
          studentName,
          gender,
          yearOfBirth: Number(yearOfBirth),
          form: Number(form),
          stream,
          phoneNumber,
          admissionNumber,
          questionnaireType:
            questionnaireType === "none" || questionnaireType == null ? null : questionnaireType,
        })
        .where(eq(student.id, id))
        .returning({ id: student.id });
      if (updated.length === 0) {
        throw new ActionError(`Student ${id} not found`);
      }
      refresh();
      return {
        success: true,
        message: `Successfully updated details for ${studentName}`,
      };
    }
    if (!assignedGroupId || !schoolId) {
      throw new ActionError("A group and a school are required to add a student");
    }
    await requireCallerAtSchool(caller, schoolId);
    const [group, schoolRow] = await Promise.all([
      db.query.interventionGroup.findFirst({
        where: (g, { eq }) => eq(g.id, assignedGroupId),
      }),
      db.query.school.findFirst({
        where: (s, { eq }) => eq(s.id, schoolId),
      }),
    ]);
    const callerMayUseGroup =
      group?.schoolId === schoolId &&
      (caller.role !== ImplementerRole.FELLOW || group.leaderId === caller.profileId);
    if (!group || !callerMayUseGroup) {
      throw new ActionError(`Group ${assignedGroupId} not found`);
    }
    if (!schoolRow) {
      throw new ActionError(`School ${schoolId} not found`);
    }

    const [created] = await db
      .insert(student)
      .values({
        id: objectId("stu"),
        visibleId: nextStudentVisibleId(group.groupName ?? "NA"),
        studentName,
        schoolId: schoolRow.id,
        admissionNumber,
        yearOfBirth: Number(yearOfBirth),
        gender,
        form: Number(form),
        stream,
        questionnaireType:
          questionnaireType === "none" || questionnaireType == null ? null : questionnaireType,
        assignedGroupId,
      })
      .returning({ id: student.id, studentName: student.studentName });
    if (!created) {
      throw new Error("Could not create the student");
    }
    refresh();

    return {
      success: true,
      message: `Successfully added ${created.studentName} to group ${group.groupName}`,
    };
  } catch (err) {
    return actionFailure(err, "Sorry, could not update student information.");
  }
}

export async function markStudentAttendance(
  data: z.infer<typeof MarkAttendanceSchema>,
  { refreshPage = true }: { refreshPage?: boolean } = {},
) {
  try {
    const { userId } = await requireHubRole(...STUDENT_WRITE_ROLES);

    const { id, sessionId, absenceReason, attended, comments } = MarkAttendanceSchema.parse(data);

    const session = await requireSession(sessionId);

    if (!session.occurred) {
      return {
        success: false,
        message: "This session has not occurred yet.",
      };
    }

    if (!id) {
      throw new ActionError("Student id is required");
    }
    await requireStudentAccess(id, ...STUDENT_WRITE_ROLES);
    const studentRow = await db.query.student.findFirst({
      where: (s, { eq }) => eq(s.id, id),
      with: { assignedGroup: true },
    });
    if (!studentRow || studentRow.schoolId !== session.schoolId) {
      throw new ActionError(`Student ${id} not found`);
    }

    if (!studentRow.assignedGroup) {
      return {
        success: false,
        message: `${studentRow.studentName} has not been assigned to a group.`,
      };
    }

    const status = attendedFlag(attended);
    await db
      .insert(studentAttendance)
      .values({
        studentId: studentRow.id,
        absenceReason,
        comments,
        sessionId,
        groupId: studentRow.assignedGroup.id,
        fellowId: studentRow.assignedGroup.leaderId,
        markedBy: userId,
        attended: status,
      })
      .onConflictDoUpdate({
        target: [studentAttendance.studentId, studentAttendance.sessionId],
        set: {
          markedBy: userId,
          studentId: studentRow.id,
          absenceReason,
          comments,
          attended: status,
        },
      });
    if (refreshPage) {
      refresh();
    }
    return {
      success: true,
      message: `Successfully marked attendance for ${studentRow.studentName}`,
      attendances: await fetchSessionAttendances(sessionId),
    };
  } catch (err) {
    return actionFailure(err, "Sorry, an error occurred while marking student attendance.");
  }
}

// no-refresh: the attendance dialog updates its marks from the result
export async function markManyStudentsAttendance(
  ids: string[],
  data: z.infer<typeof MarkAttendanceSchema>,
) {
  try {
    const caller = await requireHubRole(...STUDENT_WRITE_ROLES);

    const { sessionId, absenceReason, attended, comments } = MarkAttendanceSchema.parse(data);

    const session = await requireSession(sessionId);

    if (!session.occurred) {
      return {
        success: false,
        message: "This session has not occurred yet.",
      };
    }

    const uniqueIds = [...new Set(ids)];
    const studentsInCallerScope =
      session.schoolId === null || uniqueIds.length === 0
        ? []
        : await db
            .select({ id: student.id })
            .from(student)
            .innerJoin(school, eq(school.id, student.schoolId))
            .leftJoin(interventionGroup, eq(interventionGroup.id, student.assignedGroupId))
            .where(
              and(
                inArray(student.id, uniqueIds),
                eq(student.schoolId, session.schoolId),
                caller.role === ImplementerRole.FELLOW
                  ? eq(interventionGroup.leaderId, caller.profileId)
                  : eq(school.hubId, caller.hubId),
              ),
            );
    if (studentsInCallerScope.length !== uniqueIds.length) {
      throw new ActionError("Student not found");
    }

    const status = attendedFlag(attended);

    await db.transaction(async (tx) => {
      const attendances = await tx.query.studentAttendance.findMany({
        where: (a, { and, eq, inArray }) =>
          and(inArray(a.studentId, ids), eq(a.sessionId, sessionId)),
        columns: { studentId: true },
      });

      const studentIds = ids.filter((id) => {
        return !attendances.map((x) => x.studentId).includes(id);
      });

      const students = await tx.query.student.findMany({
        where: (s, { and, inArray, isNull }) =>
          and(isNull(s.archivedAt), inArray(s.id, studentIds)),
        with: { assignedGroup: true },
      });

      const createRecords: (typeof studentAttendance.$inferInsert)[] = [];

      students.forEach((row) => {
        if (!row.assignedGroup) {
          throw new ActionError(`${row.studentName} has not been assigned to a group.`);
        }

        createRecords.push({
          studentId: row.id,
          absenceReason,
          comments,
          sessionId,
          groupId: row.assignedGroup.id,
          fellowId: row.assignedGroup.leaderId,
          markedBy: caller.userId,
          attended: status,
        });
      });

      if (createRecords.length > 0) {
        await tx.insert(studentAttendance).values(createRecords);
      }

      await tx
        .update(studentAttendance)
        .set({
          markedBy: caller.userId,
          absenceReason: status === null || status ? null : absenceReason,
          comments: status === null || status ? null : comments,
          attended: status,
        })
        .where(
          and(
            inArray(studentAttendance.studentId, ids),
            eq(studentAttendance.sessionId, sessionId),
          ),
        );
    });
    return {
      success: true,
      message: `Successfully marked attendance for ${ids.length} students`,
      attendances: await fetchSessionAttendances(sessionId),
    };
  } catch (err) {
    return actionFailure(err, "Sorry, an error occurred while marking student attendance.");
  }
}

export async function dropoutStudent(data: z.infer<typeof DropoutStudentSchema>) {
  try {
    const { studentId, mode, dropoutReason } = DropoutStudentSchema.parse(data);
    await requireStudentAccess(
      studentId,
      ImplementerRole.FELLOW,
      ImplementerRole.SUPERVISOR,
      ImplementerRole.HUB_COORDINATOR,
    );
    const [result] = await db
      .update(student)
      .set({
        droppedOut: mode === "dropout",
        dropOutReason: mode === "dropout" ? dropoutReason : null,
        droppedOutAt: mode === "dropout" ? new Date() : null,
      })
      .where(eq(student.id, studentId))
      .returning({ studentName: student.studentName });
    if (!result) {
      throw new ActionError(`Student ${studentId} not found`);
    }
    refresh();

    return {
      success: true,
      message:
        mode === "dropout"
          ? `${result.studentName} successfully dropped out.`
          : `${result.studentName} successfully un-dropped.`,
    };
  } catch (e) {
    reportUnexpected(e);
    return {
      success: false,
      message: `Something went wrong while trying to ${data.mode === "dropout" ? "drop out student" : "undo drop out"}`,
    };
  }
}

export async function archiveStudent(data: z.infer<typeof ArchiveStudentSchema>) {
  try {
    const { studentId } = ArchiveStudentSchema.parse(data);
    await requireStudentAccess(studentId, ImplementerRole.HUB_COORDINATOR);
    const [result] = await db
      .update(student)
      .set({ archivedAt: new Date() })
      .where(eq(student.id, studentId))
      .returning({ studentName: student.studentName });
    if (!result) {
      throw new ActionError(`Student ${studentId} not found`);
    }
    refresh();

    return {
      success: true,
      message: `${result.studentName} has been archived.`,
    };
  } catch (e) {
    reportUnexpected(e);
    return {
      success: false,
      message: "Something went wrong while trying to archive student.",
    };
  }
}

export async function submitStudentReportingNotes(
  data: z.infer<typeof StudentReportingNotesSchema>,
) {
  try {
    const { studentId, notes } = StudentReportingNotesSchema.parse(data);
    const { caller } = await requireStudentAccess(
      studentId,
      ImplementerRole.FELLOW,
      ImplementerRole.SUPERVISOR,
      ImplementerRole.HUB_COORDINATOR,
    );

    await db.insert(studentReportingNotes).values({ studentId, notes, addedBy: caller.userId });
    refresh();
    return {
      success: true,
      message: "Successfully submitted reporting notes",
    };
  } catch (err) {
    return actionFailure(err, "Sorry, could not submit reporting notes.");
  }
}

export async function checkExistingStudents(admissionNumber: string, schoolId: string) {
  const caller = await requireHubRole(...STUDENT_WRITE_ROLES);
  await requireCallerAtSchool(caller, schoolId);
  return db.query.student.findMany({
    where: (s, { and, eq, isNull }) =>
      and(isNull(s.archivedAt), eq(s.admissionNumber, admissionNumber), eq(s.schoolId, schoolId)),
    columns: {
      id: true,
      studentName: true,
      admissionNumber: true,
      form: true,
      stream: true,
    },
    with: {
      assignedGroup: {
        columns: { groupName: true },
        with: { leader: { columns: { fellowName: true } } },
      },
    },
  });
}

export async function transferStudentToGroup(id: string, groupId: string) {
  try {
    // The student usually sits in someone else's group (a fellow pulls a matched student into
    // their own), so the check is on the target group: it must be in the student's school and,
    // for a fellow, be one they lead.
    const caller = await requireHubRole(
      ImplementerRole.FELLOW,
      ImplementerRole.SUPERVISOR,
      ImplementerRole.HUB_COORDINATOR,
    );
    const [targetGroup, studentToMove] = await Promise.all([
      db.query.interventionGroup.findFirst({
        where: (g, { eq }) => eq(g.id, groupId),
        columns: { groupName: true, schoolId: true, leaderId: true, archivedAt: true },
        with: { school: { columns: { hubId: true } } },
      }),
      db.query.student.findFirst({
        where: (s, { eq }) => eq(s.id, id),
        columns: { schoolId: true },
      }),
    ]);
    const callerMayUseGroup =
      targetGroup !== undefined &&
      studentToMove?.schoolId === targetGroup.schoolId &&
      (caller.role === ImplementerRole.FELLOW
        ? targetGroup.leaderId === caller.profileId
        : targetGroup.school.hubId === caller.hubId);
    if (!callerMayUseGroup) {
      throw new ActionError("Student or group not found");
    }
    if (targetGroup.archivedAt) {
      throw new ActionError(`Group ${targetGroup.groupName} is archived.`);
    }

    const updated = await db.transaction(async (tx) => {
      // A move to another school or an archive that committed since the checks above would put the
      // student in a group at another school or an archived group, so both are read again here,
      // locked: the student, then the group, as moveStudentToSchool locks them.
      const [previous] = await tx
        .select({ assignedGroupId: student.assignedGroupId, schoolId: student.schoolId })
        .from(student)
        .where(eq(student.id, id))
        .for("update");
      const [lockedGroup] = await tx
        .select({
          schoolId: interventionGroup.schoolId,
          archivedAt: interventionGroup.archivedAt,
        })
        .from(interventionGroup)
        .where(eq(interventionGroup.id, groupId))
        .for("share");
      if (!previous || !lockedGroup || previous.schoolId !== lockedGroup.schoolId) {
        throw new ActionError("Student or group not found");
      }
      if (lockedGroup.archivedAt) {
        throw new ActionError(`Group ${targetGroup.groupName} is archived.`);
      }
      const [moved] = await tx
        .update(student)
        .set({ assignedGroupId: groupId })
        .where(eq(student.id, id))
        .returning({ studentName: student.studentName });
      if (!previous || !moved) {
        throw new ActionError(`Student ${id} not found`);
      }
      // The group transfer history is built from this trail, as moveStudentToSchool records it.
      if (previous.assignedGroupId !== groupId) {
        await tx.insert(studentGroupTransferTrail).values({
          studentId: id,
          currentGroupId: groupId,
          fromGroupId: previous.assignedGroupId,
        });
      }
      return moved;
    });
    refresh();

    return {
      success: true,
      message: `Successfully transferred ${updated.studentName} to group ${targetGroup.groupName}`,
    };
  } catch (error) {
    return actionFailure(error, "Something went wrong while adding student to the group.");
  }
}

export async function getSchoolGroupsForStudentTransfer(schoolId: string) {
  const hubCoordinator = await currentHubCoordinator();
  const hubId = hubCoordinator?.profile?.assignedHubId;
  if (!hubId) {
    return [];
  }

  return db.query.interventionGroup.findMany({
    where: (g, { and, eq, inArray, isNull }) =>
      and(
        eq(g.schoolId, schoolId),
        isNull(g.archivedAt),
        inArray(
          g.schoolId,
          db.select({ id: school.id }).from(school).where(eq(school.hubId, hubId)),
        ),
      ),
    columns: { id: true, groupName: true },
    with: { leader: { columns: { id: true, fellowName: true } } },
    orderBy: (g, { asc }) => asc(g.groupName),
  });
}

export async function moveStudentToSchool(data: z.infer<typeof MoveStudentToSchoolSchema>) {
  try {
    const hubCoordinator = await currentHubCoordinator();
    const hubId = hubCoordinator?.profile?.assignedHubId;
    if (!hubId) {
      throw new ActionError("You are not authorized to move students between schools.");
    }

    const { studentId, schoolId, assignedGroupId } = MoveStudentToSchoolSchema.parse(data);

    const studentRow = await db.query.student.findFirst({
      where: (s, { eq }) => eq(s.id, studentId),
      columns: { id: true, studentName: true, schoolId: true, assignedGroupId: true },
      with: { school: { columns: { hubId: true } } },
    });
    // The target group is checked against the hub below; the student must come from it too.
    if (!studentRow || studentRow.school?.hubId !== hubId) {
      throw new ActionError(`Student ${studentId} not found`);
    }

    if (studentRow.schoolId === schoolId) {
      return {
        success: false,
        message: "This student already belongs to the selected school.",
      };
    }

    const group = await db.query.interventionGroup.findFirst({
      where: (g, { and, eq, inArray }) =>
        and(
          eq(g.id, assignedGroupId),
          eq(g.schoolId, schoolId),
          inArray(
            g.schoolId,
            db.select({ id: school.id }).from(school).where(eq(school.hubId, hubId)),
          ),
        ),
      with: {
        school: { columns: { id: true, schoolName: true } },
        leader: { columns: { fellowName: true } },
      },
    });
    if (!group) {
      throw new ActionError(`Group ${assignedGroupId} not found in the selected school`);
    }

    await db.transaction(async (tx) => {
      // A transfer or an archive that committed since the reads above would leave the trail naming
      // the wrong group or the student in an archived one, so both are read again here, locked: the
      // student, then the group, as transferStudentToGroup locks them.
      const [previous] = await tx
        .select({ assignedGroupId: student.assignedGroupId, schoolId: student.schoolId })
        .from(student)
        .where(eq(student.id, studentRow.id))
        .for("update");
      const [lockedGroup] = await tx
        .select({ archivedAt: interventionGroup.archivedAt })
        .from(interventionGroup)
        .where(eq(interventionGroup.id, group.id))
        .for("share");
      if (!previous || previous.schoolId !== studentRow.schoolId || !lockedGroup) {
        throw new ActionError(`Student ${studentId} not found`);
      }
      if (lockedGroup.archivedAt) {
        throw new ActionError(`Group ${group.groupName} is archived.`);
      }
      // The database refuses this too; checked here, after the student is locked, for a clear message.
      // The message does not say why: a hub coordinator is not told that a student was referred.
      const [openReferral] = await tx
        .select({ id: teacherReferral.id })
        .from(teacherReferral)
        .where(
          and(eq(teacherReferral.studentId, studentRow.id), ne(teacherReferral.status, "CLOSED")),
        )
        .limit(1);
      if (openReferral) {
        throw new ActionError(
          `${studentRow.studentName} cannot move school right now. Contact the clinical team.`,
        );
      }

      await tx.delete(studentAttendance).where(eq(studentAttendance.studentId, studentRow.id));

      await tx
        .update(student)
        .set({
          schoolId: group.school.id,
          assignedGroupId: group.id,
        })
        .where(eq(student.id, studentRow.id));

      await tx.insert(studentGroupTransferTrail).values({
        studentId: studentRow.id,
        currentGroupId: group.id,
        fromGroupId: previous.assignedGroupId,
      });
    });
    refresh();

    return {
      success: true,
      message: `Successfully moved ${studentRow.studentName} to ${group.school.schoolName} (${group.leader.fellowName} · ${group.groupName})`,
    };
  } catch (err) {
    return actionFailure(err, "Sorry, could not move the student to the selected school.");
  }
}
