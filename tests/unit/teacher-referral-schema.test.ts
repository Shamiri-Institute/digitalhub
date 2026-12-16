// @vitest-environment node
import { and, eq, isNotNull, ne, sql, TransactionRollbackError } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

import { db, type Transaction } from "#/db/client";
import {
  clinicalLead,
  clinicalScreeningInfo,
  referralFacility,
  student,
  teacherReferral,
  teacherReferralBrief,
  teacherReferralClinicalNote,
  teacherReferralEvent,
} from "#/db/schema";

type Fixture = {
  studentId: string;
  schoolId: string;
  caseId: string;
  otherSchoolStudentId: string;
  otherStudentCaseId: string;
  clinicalLeadId: string;
  facilityId: string;
};
let f: Fixture;

beforeAll(async () => {
  const [kase] = await db
    .select({ caseId: clinicalScreeningInfo.id, studentId: student.id, schoolId: student.schoolId })
    .from(clinicalScreeningInfo)
    .innerJoin(student, eq(student.id, clinicalScreeningInfo.studentId))
    .where(isNotNull(student.schoolId))
    .limit(1);
  if (!kase?.schoolId) throw new Error("The seed has no clinical case with a school");
  const [otherStudent] = await db
    .select({ id: student.id })
    .from(student)
    .where(and(isNotNull(student.schoolId), ne(student.schoolId, kase.schoolId)))
    .limit(1);
  const [otherCase] = await db
    .select({ id: clinicalScreeningInfo.id })
    .from(clinicalScreeningInfo)
    .where(ne(clinicalScreeningInfo.studentId, kase.studentId))
    .limit(1);
  const [lead] = await db.select({ id: clinicalLead.id }).from(clinicalLead).limit(1);
  const [facility] = await db.select({ id: referralFacility.id }).from(referralFacility).limit(1);
  if (!otherStudent || !otherCase || !lead || !facility)
    throw new Error("The seed is missing rows");
  f = {
    studentId: kase.studentId,
    schoolId: kase.schoolId,
    caseId: kase.caseId,
    otherSchoolStudentId: otherStudent.id,
    otherStudentCaseId: otherCase.id,
    clinicalLeadId: lead.id,
    facilityId: facility.id,
  };
});

function referral(values: Partial<typeof teacherReferral.$inferInsert> = {}) {
  return {
    origin: "TEACHER",
    schoolId: f.schoolId,
    studentId: f.studentId,
    urgency: "URGENT",
    service: "COUNSELLING",
    status: "CONSENT_PENDING",
    ...values,
  } satisfies typeof teacherReferral.$inferInsert;
}

// Runs the writes and rolls them back. Returns what they returned, or the database error's message.
async function inRollback<T>(write: (tx: Transaction) => Promise<T>) {
  let result: T | undefined;
  try {
    await db.transaction(async (tx) => {
      result = await write(tx);
      tx.rollback();
    });
  } catch (error) {
    if (error instanceof TransactionRollbackError) return { result };
    return {
      error: error instanceof Error && error.cause instanceof Error ? error.cause.message : error,
    };
  }
  throw new Error("unreachable");
}

async function schoolOf(studentId: string) {
  const [row] = await db
    .select({ schoolId: student.schoolId })
    .from(student)
    .where(eq(student.id, studentId));
  if (!row?.schoolId) throw new Error(`Student ${studentId} has no school`);
  return row.schoolId;
}

async function insertReferral(tx: Transaction, values: Parameters<typeof referral>[0] = {}) {
  const [row] = await tx.insert(teacherReferral).values(referral(values)).returning();
  if (!row) throw new Error("The insert returned no row");
  return row;
}

describe("teacher_referrals", () => {
  it("numbers the reference and works out the deadline from the urgency", async () => {
    const submittedAt = new Date("2026-03-02T08:00:00.000Z");
    const { result } = await inRollback(async (tx) => {
      const draft = await insertReferral(tx);
      const urgent = await insertReferral(tx, { status: "SUBMITTED", submittedAt });
      const emergency = await insertReferral(tx, {
        status: "SUBMITTED",
        submittedAt,
        urgency: "EMERGENCY",
      });
      const routine = await insertReferral(tx, {
        status: "SUBMITTED",
        submittedAt,
        urgency: "ROUTINE",
      });
      return { draft, urgent, emergency, routine };
    });
    expect(result?.draft.reference).toMatch(/^SHR-\d{5}$/);
    expect(result?.draft.dueAt).toBeNull();
    expect(result?.urgent.dueAt).toEqual(new Date("2026-03-05T08:00:00.000Z"));
    expect(result?.emergency.dueAt).toEqual(new Date("2026-03-02T09:00:00.000Z"));
    expect(result?.routine.dueAt).toEqual(new Date("2026-04-01T08:00:00.000Z"));
  });

  it("keeps five digits in the reference and grows past SHR-99999", async () => {
    // The column's own default, with nextval swapped for fixed numbers so the sequence is not moved.
    const {
      rows: [column],
    } = await db.execute<{ expr: string }>(sql`
      SELECT pg_get_expr(adbin, adrelid) AS expr FROM pg_attrdef
      WHERE adrelid = 'teacher_referrals'::regclass
        AND adnum = (SELECT attnum FROM pg_attribute
          WHERE attrelid = 'teacher_referrals'::regclass AND attname = 'reference')`);
    if (!column) throw new Error("teacher_referrals.reference has no default");
    const references = [];
    for (const n of [7, 42000, 99999, 100000, 1234567]) {
      const expr = column.expr.replace(
        /nextval\('teacher_referral_reference_seq'::regclass\)/,
        String(n),
      );
      const {
        rows: [row],
      } = await db.execute<{ reference: string }>(sql.raw(`SELECT ${expr} AS reference`));
      references.push(row?.reference);
    }
    expect(references).toEqual([
      "SHR-00007",
      "SHR-42000",
      "SHR-99999",
      "SHR-100000",
      "SHR-1234567",
    ]);
  });

  it("stops the deadline clock while the referral waits on the teacher", async () => {
    const submittedAt = new Date("2026-03-02T08:00:00.000Z");
    const { result } = await inRollback(async (tx) => {
      const waiting = await insertReferral(tx, {
        status: "INFO_NEEDED",
        submittedAt,
        infoRequestedAt: new Date("2026-03-03T08:00:00.000Z"),
      });
      const answered = await insertReferral(tx, {
        status: "SUBMITTED",
        submittedAt,
        pausedFor: "3 days",
      });
      return { waiting, answered };
    });
    expect(result?.waiting.dueAt).toEqual(new Date("2026-03-05T08:00:00.000Z"));
    expect(result?.answered.dueAt).toEqual(new Date("2026-03-08T08:00:00.000Z"));
  });

  it("records when information was asked for exactly while the referral waits on it", async () => {
    const submittedAt = new Date();
    const missing = await inRollback((tx) =>
      insertReferral(tx, { status: "INFO_NEEDED", submittedAt }),
    );
    expect(missing.error).toMatch(/teacher_referrals_info_requested_at_check/);
    const stale = await inRollback((tx) =>
      insertReferral(tx, { status: "SUBMITTED", submittedAt, infoRequestedAt: new Date() }),
    );
    expect(stale.error).toMatch(/teacher_referrals_info_requested_at_check/);
    const negative = await inRollback((tx) =>
      insertReferral(tx, { status: "SUBMITTED", submittedAt, pausedFor: "-1 hour" }),
    );
    expect(negative.error).toMatch(/teacher_referrals_paused_for_check/);
  });

  it("refuses a student from another school", async () => {
    const { error } = await inRollback((tx) =>
      insertReferral(tx, { studentId: f.otherSchoolStudentId }),
    );
    expect(error).toMatch(/the student is not at the referral's school/);
  });

  it("refuses a closed referral for a student from another school", async () => {
    const closed = {
      status: "CLOSED",
      closedAt: new Date(),
      closureOutcome: "FAMILY_DECLINED",
    } as const;
    const inserted = await inRollback((tx) =>
      insertReferral(tx, { ...closed, studentId: f.otherSchoolStudentId }),
    );
    expect(inserted.error).toMatch(/the student is not at the referral's school/);

    const updated = await inRollback(async (tx) => {
      const row = await insertReferral(tx, closed);
      await tx
        .update(teacherReferral)
        .set({ studentId: f.otherSchoolStudentId })
        .where(eq(teacherReferral.id, row.id));
    });
    expect(updated.error).toMatch(/the student is not at the referral's school/);
  });

  it("refuses another student's case", async () => {
    const { error } = await inRollback((tx) =>
      insertReferral(tx, { caseId: f.otherStudentCaseId }),
    );
    expect(error).toMatch(/teacher_referrals_case_id_student_id_fkey/);
  });

  it("keeps a case that has a referral, and follows a change of the student's id", async () => {
    // A new student and case, so no case notes, sessions or survey answers get in the way first.
    async function newCase(tx: Transaction) {
      const [pupil] = await tx
        .insert(student)
        .values({ id: "stu_fk_test", visibleId: "stu_fk_test", schoolId: f.schoolId })
        .returning({ id: student.id });
      if (!pupil) throw new Error("The insert returned no student");
      const [kase] = await tx
        .insert(clinicalScreeningInfo)
        .values({ studentId: pupil.id, caseStatus: "Active", riskStatus: "Low" })
        .returning({ id: clinicalScreeningInfo.id });
      if (!kase) throw new Error("The insert returned no case");
      const row = await insertReferral(tx, { studentId: pupil.id, caseId: kase.id });
      return { caseId: kase.id, referralId: row.id };
    }

    const deleted = await inRollback(async (tx) => {
      const { caseId } = await newCase(tx);
      await tx.delete(clinicalScreeningInfo).where(eq(clinicalScreeningInfo.id, caseId));
    });
    expect(deleted.error).toMatch(/teacher_referrals_case_id_student_id_fkey/);

    const { result, error } = await inRollback(async (tx) => {
      const { caseId, referralId } = await newCase(tx);
      await tx.update(student).set({ id: "stu_fk_renamed" }).where(eq(student.id, "stu_fk_test"));
      const [after] = await tx
        .select({ studentId: teacherReferral.studentId, caseId: teacherReferral.caseId })
        .from(teacherReferral)
        .where(eq(teacherReferral.id, referralId));
      return { after, caseId };
    });
    expect(error).toBeUndefined();
    expect(result?.after).toEqual({ studentId: "stu_fk_renamed", caseId: result?.caseId });
  });

  it("allows one open referral per case", async () => {
    const second = await inRollback(async (tx) => {
      await insertReferral(tx, { caseId: f.caseId });
      return insertReferral(tx, { caseId: f.caseId });
    });
    expect(second.error).toMatch(/teacher_referrals_case_id_open_key/);

    const afterClosing = await inRollback(async (tx) => {
      await insertReferral(tx, {
        caseId: f.caseId,
        status: "CLOSED",
        closedAt: new Date(),
        closureOutcome: "CARE_COMPLETED",
      });
      return insertReferral(tx, { caseId: f.caseId });
    });
    expect(afterClosing.error).toBeUndefined();
  });

  it("refuses to move a student with an open referral to another school", async () => {
    const otherSchoolId = await schoolOf(f.otherSchoolStudentId);
    const { error } = await inRollback(async (tx) => {
      await insertReferral(tx);
      await tx.update(student).set({ schoolId: otherSchoolId }).where(eq(student.id, f.studentId));
    });
    expect(error).toMatch(/a student with an open teacher referral stays at its school/);
  });

  it("moves a student whose referrals are closed, and the referral keeps its school", async () => {
    const otherSchoolId = await schoolOf(f.otherSchoolStudentId);
    const { result, error } = await inRollback(async (tx) => {
      const row = await insertReferral(tx, {
        status: "CLOSED",
        closedAt: new Date(),
        closureOutcome: "STUDENT_LEFT_SCHOOL",
      });
      await tx.update(student).set({ schoolId: otherSchoolId }).where(eq(student.id, f.studentId));
      const [after] = await tx
        .select({ schoolId: teacherReferral.schoolId })
        .from(teacherReferral)
        .where(eq(teacherReferral.id, row.id));
      return after;
    });
    expect(error).toBeUndefined();
    expect(result?.schoolId).toBe(f.schoolId);
  });

  it.each([
    ["a brief without its case", { origin: "CLINICAL_LEAD", status: "BRIEF_SENT" }, "brief_origin"],
    ["phone consent without a witness", { parentConsent: "PHONE_WITNESSED" }, "consent_witness"],
    [
      "a clinical team status before submission",
      { status: "ACCEPTED", submittedAt: null },
      "submitted_at",
    ],
    [
      "an assigned facility status without a facility",
      { status: "FACILITY_ASSIGNED", facilityId: null },
      "facility_id",
    ],
    [
      "an appointment status without a date",
      { status: "APPOINTMENT_SET", appointmentAt: null },
      "appointment_at",
    ],
    [
      "a seen status without the first visit",
      { status: "SEEN", firstSeenAt: null },
      "first_seen_at",
    ],
    ["a closed referral without its date", { status: "CLOSED" }, "closed_at"],
    ["a closing date on an open referral", { closedAt: new Date() }, "closed_at"],
    [
      "a closed referral without an outcome",
      { status: "CLOSED", closedAt: new Date() },
      "closure_outcome",
    ],
  ] as const)("refuses %s", async (_, values, check) => {
    const coordinated = {
      submittedAt: new Date(),
      facilityId: f.facilityId,
      appointmentAt: new Date(),
      firstSeenAt: new Date(),
    };
    const status = "status" in values ? values.status : undefined;
    const base = status && status !== "CLOSED" ? coordinated : {};
    const { error } = await inRollback((tx) => insertReferral(tx, { ...base, ...values }));
    expect(error).toMatch(new RegExp(`teacher_referrals_${check}_check`));
  });

  it("accepts a brief from a clinical lead on the student's case", async () => {
    const { error } = await inRollback((tx) =>
      insertReferral(tx, {
        origin: "CLINICAL_LEAD",
        status: "BRIEF_SENT",
        caseId: f.caseId,
        clinicalLeadId: f.clinicalLeadId,
      }),
    );
    expect(error).toBeUndefined();
  });
});

describe("briefs, clinical notes and events", () => {
  it("are never updated", async () => {
    const brief = await inRollback(async (tx) => {
      const row = await insertReferral(tx);
      await tx.insert(teacherReferralBrief).values({ referralId: row.id, parentScript: "a" });
      await tx.update(teacherReferralBrief).set({ parentScript: "b" });
    });
    expect(brief.error).toMatch(/teacher_referral_briefs rows are never updated/);

    const note = await inRollback(async (tx) => {
      const row = await insertReferral(tx);
      await tx.insert(teacherReferralClinicalNote).values({ referralId: row.id, note: "a" });
      await tx.update(teacherReferralClinicalNote).set({ note: "b" });
    });
    expect(note.error).toMatch(/teacher_referral_clinical_notes rows are never updated/);

    const event = await inRollback(async (tx) => {
      const row = await insertReferral(tx);
      await tx.insert(teacherReferralEvent).values({
        referralId: row.id,
        actorRole: "TEACHER",
        actorId: "tch_x",
        type: "CREATED",
        audience: "ALL",
      });
      await tx.execute(sql`update teacher_referral_events set audience = 'CLINICAL'`);
    });
    expect(event.error).toMatch(/teacher_referral_events rows are never updated/);
  });

  it("keep the clinical note out of a referral loaded with its brief", async () => {
    const { result } = await inRollback(async (tx) => {
      const row = await insertReferral(tx);
      await tx.insert(teacherReferralBrief).values({ referralId: row.id, parentScript: "script" });
      await tx.insert(teacherReferralClinicalNote).values({ referralId: row.id, note: "secret" });
      return tx.query.teacherReferral.findFirst({
        where: (r, { eq }) => eq(r.id, row.id),
        with: { brief: true },
      });
    });
    expect(result?.brief?.parentScript).toBe("script");
    expect(JSON.stringify(result)).not.toContain("secret");
  });

  it("go with their referral when it is deleted", async () => {
    const { result } = await inRollback(async (tx) => {
      const row = await insertReferral(tx);
      await tx.insert(teacherReferralBrief).values({ referralId: row.id });
      await tx.delete(teacherReferral).where(eq(teacherReferral.id, row.id));
      return tx
        .select()
        .from(teacherReferralBrief)
        .where(eq(teacherReferralBrief.referralId, row.id));
    });
    expect(result).toEqual([]);
  });
});
