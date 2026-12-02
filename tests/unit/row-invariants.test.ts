// @vitest-environment node
// The row-link triggers (drizzle/0073) and the checks in 0072 refuse writes the app must never
// make: a student marked at another school's session, a group led from another hub, a supervisor
// in another implementer's hub, a clinical session with two runners or none, a second default
// project, a second unterminated reopening. No screen can attempt these writes, so these tests
// attempt them against the database and expect the refusal. Same approach as survey-schema.test.ts.
import { TransactionRollbackError, sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { db, type Transaction } from "#/db/client";
import {
  clinicalCaseReopening,
  clinicalSessionAttendance,
  fellow,
  hub,
  implementer,
  interventionGroup,
  interventionSession,
  project,
  school,
  student,
  studentAttendance,
  supervisor,
} from "#/db/schema";
import { objectId } from "#/lib/crypto";

function only<T>(row: T | undefined, label: string): T {
  if (!row) throw new Error(`The seed has no ${label}`);
  return row;
}

// The write runs in a transaction that is always rolled back. Returns the database error it
// raised, or null. The school-hub trigger waits until commit, so a test that wants its answer
// forces that one constraint before the rollback.
async function refusal(write: (tx: Transaction) => Promise<unknown>) {
  try {
    await db.transaction(async (tx) => {
      await write(tx);
      tx.rollback();
    });
  } catch (error) {
    if (error instanceof TransactionRollbackError) return null;
    return error instanceof Error && error.cause instanceof Error ? error.cause.message : error;
  }
  return null;
}

async function forceSchoolHubCheck(tx: Transaction) {
  await tx.execute(sql`set constraints schools_keep_group_leader_hub immediate`);
}

/** Two hubs of one implementer, a third of another, and a school, fellow, group, student and session. */
async function linkedRows(tx: Transaction) {
  const home = only(
    await tx.query.implementer.findFirst({ orderBy: (i, { asc }) => asc(i.id) }),
    "implementer",
  );
  const homeProject = only(
    await tx.query.project.findFirst({
      where: (p, { eq }) => eq(p.isDefault, true),
      orderBy: (p, { asc }) => asc(p.id),
    }),
    "default project",
  );
  const otherImplementerId = objectId("imp");
  const hubA = objectId("hub");
  const hubB = objectId("hub");
  const hubOther = objectId("hub");
  const schoolA = objectId("sch");
  const schoolB = objectId("sch");
  const fellowA = objectId("fellow");
  const supervisorA = objectId("sup");
  const groupA = objectId("group");
  const studentA = objectId("stu");
  const sessionA = objectId("isess");

  await tx.insert(implementer).values({
    id: otherImplementerId,
    visibleId: otherImplementerId,
    implementerName: "Row invariant implementer",
    implementerType: "probe",
  });
  await tx.insert(hub).values([
    { id: hubA, hubName: `Probe A ${hubA}`, implementerId: home.id, projectId: homeProject.id },
    { id: hubB, hubName: `Probe B ${hubB}`, implementerId: home.id, projectId: homeProject.id },
    {
      id: hubOther,
      hubName: `Probe other ${hubOther}`,
      implementerId: otherImplementerId,
      projectId: homeProject.id,
    },
  ]);
  await tx.insert(supervisor).values({
    id: supervisorA,
    supervisorName: "Probe supervisor",
    hubId: hubA,
    implementerId: home.id,
  });
  await tx.insert(fellow).values({
    id: fellowA,
    fellowName: "Probe fellow",
    hubId: hubA,
    implementerId: home.id,
    supervisorId: supervisorA,
  });
  await tx.insert(school).values([
    { id: schoolA, visibleId: schoolA, schoolName: "Probe school A", hubId: hubA },
    { id: schoolB, visibleId: schoolB, schoolName: "Probe school B", hubId: hubA },
  ]);
  await tx.insert(interventionGroup).values({
    id: groupA,
    groupName: "Probe group",
    schoolId: schoolA,
    leaderId: fellowA,
    projectId: homeProject.id,
  });
  await tx.insert(student).values({
    id: studentA,
    visibleId: studentA,
    studentName: "Probe student",
    schoolId: schoolA,
    assignedGroupId: groupA,
  });
  await tx.insert(interventionSession).values({
    id: sessionA,
    hubId: hubA,
    schoolId: schoolA,
    occurred: true,
    yearOfImplementation: 2026,
    sessionDate: new Date("2026-06-01T06:00:00Z"),
  });

  return {
    home,
    otherImplementerId,
    hubA,
    hubB,
    hubOther,
    schoolA,
    schoolB,
    fellowA,
    supervisorA,
    groupA,
    studentA,
    sessionA,
  };
}

describe("row links", () => {
  it("rejects attendance at a session in another school, and keeps one in the same school", async () => {
    const rejected = await refusal(async (tx) => {
      const rows = await linkedRows(tx);
      await tx.insert(studentAttendance).values({
        studentId: rows.studentA,
        sessionId: rows.sessionA,
        attended: true,
      });
      const [otherSession] = await tx
        .insert(interventionSession)
        .values({
          id: objectId("isess"),
          hubId: rows.hubA,
          schoolId: rows.schoolB,
          occurred: false,
          yearOfImplementation: 2026,
          sessionDate: new Date("2026-06-03T06:00:00Z"),
        })
        .returning({ id: interventionSession.id });
      if (!otherSession) throw new Error("the other session was not inserted");
      await tx.insert(studentAttendance).values({
        studentId: rows.studentA,
        sessionId: otherSession.id,
        attended: true,
      });
    });
    expect(rejected).toMatch(/different school/);

    const allowed = await refusal(async (tx) => {
      const rows = await linkedRows(tx);
      await tx.insert(studentAttendance).values({
        studentId: rows.studentA,
        sessionId: rows.sessionA,
        attended: true,
      });
    });
    expect(allowed).toBeNull();
  });

  it("rejects a student assigned to a group at another school", async () => {
    const rejected = await refusal(async (tx) => {
      const rows = await linkedRows(tx);
      const [otherGroup] = await tx
        .insert(interventionGroup)
        .values({
          id: objectId("group"),
          groupName: "Probe other group",
          schoolId: rows.schoolB,
          leaderId: rows.fellowA,
          projectId: only(
            await tx.query.project.findFirst({ where: (p, { eq }) => eq(p.isDefault, true) }),
            "default project",
          ).id,
        })
        .returning({ id: interventionGroup.id });
      if (!otherGroup) throw new Error("the other group was not inserted");
      await tx
        .update(student)
        .set({ assignedGroupId: otherGroup.id })
        .where(sql`${student.id} = ${rows.studentA}`);
    });
    expect(rejected).toMatch(/group at another school/);
  });

  it("rejects moving a student who has attendance to another school", async () => {
    const rejected = await refusal(async (tx) => {
      const rows = await linkedRows(tx);
      await tx.insert(studentAttendance).values({
        studentId: rows.studentA,
        sessionId: rows.sessionA,
        attended: true,
      });
      await tx
        .update(student)
        .set({ schoolId: rows.schoolB, assignedGroupId: null })
        .where(sql`${student.id} = ${rows.studentA}`);
    });
    expect(rejected).toMatch(/attendance at a session in another school/);
  });

  it("rejects a session moving to a school its marked students are not at", async () => {
    const rejected = await refusal(async (tx) => {
      const rows = await linkedRows(tx);
      await tx.insert(studentAttendance).values({
        studentId: rows.studentA,
        sessionId: rows.sessionA,
        attended: true,
      });
      await tx
        .update(interventionSession)
        .set({ schoolId: rows.schoolB })
        .where(sql`${interventionSession.id} = ${rows.sessionA}`);
    });
    expect(rejected).toMatch(/attendance for a student at another school/);
  });

  it("rejects a group led from another hub", async () => {
    const rejected = await refusal(async (tx) => {
      const rows = await linkedRows(tx);
      await tx
        .update(fellow)
        .set({ hubId: rows.hubB })
        .where(sql`${fellow.id} = ${rows.fellowA}`);
    });
    expect(rejected).toMatch(/leads a group in another hub/);
  });

  it("rejects a school leaving the hub of a fellow who still leads its group, and allows both to move", async () => {
    const rejected = await refusal(async (tx) => {
      const rows = await linkedRows(tx);
      // A session's school and hub reference the school row, so the session goes before the hub does.
      await tx.delete(interventionSession).where(sql`${interventionSession.id} = ${rows.sessionA}`);
      await tx
        .update(school)
        .set({ hubId: rows.hubB })
        .where(sql`${school.id} = ${rows.schoolA}`);
      await forceSchoolHubCheck(tx);
    });
    expect(rejected).toMatch(/group led from another hub/);

    const allowed = await refusal(async (tx) => {
      const rows = await linkedRows(tx);
      await tx.delete(interventionSession).where(sql`${interventionSession.id} = ${rows.sessionA}`);
      await tx
        .update(school)
        .set({ hubId: rows.hubB })
        .where(sql`${school.id} = ${rows.schoolA}`);
      await tx
        .update(fellow)
        .set({ hubId: rows.hubB })
        .where(sql`${fellow.id} = ${rows.fellowA}`);
      await forceSchoolHubCheck(tx);
    });
    expect(allowed).toBeNull();
  });

  it("rejects a supervisor in a hub of another implementer", async () => {
    const rejected = await refusal(async (tx) => {
      const rows = await linkedRows(tx);
      await tx
        .update(supervisor)
        .set({ hubId: rows.hubOther })
        .where(sql`${supervisor.id} = ${rows.supervisorA}`);
    });
    expect(rejected).toMatch(/hub of another implementer/);
  });

  it("rejects a fellow whose supervisor belongs to another implementer", async () => {
    const rejected = await refusal(async (tx) => {
      const rows = await linkedRows(tx);
      await tx
        .update(fellow)
        .set({ implementerId: rows.otherImplementerId })
        .where(sql`${fellow.id} = ${rows.fellowA}`);
    });
    expect(rejected).toMatch(/supervisor from another implementer/);
  });
});

describe("single-table invariants", () => {
  it("rejects a clinical session with no runner and one with two", async () => {
    const clinicalCase = only(
      await db.query.clinicalScreeningInfo.findFirst({
        columns: { id: true },
        orderBy: (c, { asc }) => asc(c.id),
      }),
      "clinical case",
    );
    const runner = only(
      await db.query.supervisor.findFirst({
        columns: { id: true },
        orderBy: (s, { asc }) => asc(s.id),
      }),
      "supervisor",
    );
    const lead = only(
      await db.query.clinicalLead.findFirst({
        columns: { id: true },
        orderBy: (c, { asc }) => asc(c.id),
      }),
      "clinical lead",
    );

    const neither = await refusal(async (tx) => {
      await tx.insert(clinicalSessionAttendance).values({
        caseId: clinicalCase.id,
        session: "S1",
      });
    });
    expect(neither).toMatch(/clinical_session_attendance_runner_check/);

    const both = await refusal(async (tx) => {
      await tx.insert(clinicalSessionAttendance).values({
        caseId: clinicalCase.id,
        session: "S1",
        supervisorId: runner.id,
        clinicalLeadId: lead.id,
      });
    });
    expect(both).toMatch(/clinical_session_attendance_runner_check/);

    const one = await refusal(async (tx) => {
      await tx.insert(clinicalSessionAttendance).values({
        caseId: clinicalCase.id,
        session: "S1",
        supervisorId: runner.id,
      });
    });
    expect(one).toBeNull();
  });

  it("rejects a second reopening of a case that has no termination", async () => {
    const clinicalCase = only(
      await db.query.clinicalScreeningInfo.findFirst({
        columns: { id: true },
        orderBy: (c, { asc }) => asc(c.id),
      }),
      "clinical case",
    );
    const actor = only(
      await db.query.user.findFirst({ columns: { id: true }, orderBy: (u, { asc }) => asc(u.id) }),
      "user",
    );

    const rejected = await refusal(async (tx) => {
      await tx.insert(clinicalCaseReopening).values([
        { caseId: clinicalCase.id, reason: "First", createdBy: actor.id },
        { caseId: clinicalCase.id, reason: "Second", createdBy: actor.id },
      ]);
    });
    expect(rejected).toMatch(/clinical_case_reopenings_one_unterminated_key/);

    const allowed = await refusal(async (tx) => {
      await tx.insert(clinicalCaseReopening).values({
        caseId: clinicalCase.id,
        reason: "Only",
        createdBy: actor.id,
      });
    });
    expect(allowed).toBeNull();
  });

  it("rejects a second default project", async () => {
    const rejected = await refusal(async (tx) => {
      const visibleId = objectId("proj");
      await tx.insert(project).values({
        visibleId,
        name: "Second default",
        isDefault: true,
      });
    });
    expect(rejected).toMatch(/projects_one_default_key/);
  });
});
