import { expect, type Page, test } from "@playwright/test";
import { eq, sql } from "drizzle-orm";

import { db } from "#/db/client";
import { student } from "#/db/schema";
import { required, signableMember, signInWithEmail } from "#/tests/helpers";
import { getUrl } from "#/tests/pages/helpers";

type StudentFixture = {
  studentId: string;
  studentName: string;
  schoolVisibleId: string;
  hcEmail: string;
  fellowEmail: string;
  supervisorEmail: string;
};

type ClinicalStudentFixture = {
  studentId: string;
  pseudonym: string;
  supervisorEmail: string;
};

const CANARIES = {
  tribe: "CANARY_TRIBE_9481",
  religion: "CANARY_RELIGION_9482",
  financialStatus: "CANARY_FINANCIAL_9483",
  mpesaNumber: "CANARY_MPESA_9484",
  survivingParents: "CANARY_PARENTS_9485",
  dropOutReason: "CANARY_DROPOUT_9486",
};

async function withSensitiveStudentCanaries<T>(
  studentId: string,
  fn: () => Promise<T>,
): Promise<T> {
  const [original] = await db
    .select({
      tribe: student.tribe,
      religion: student.religion,
      financialStatus: student.financialStatus,
      mpesaNumber: student.mpesaNumber,
      survivingParents: student.survivingParents,
      dropOutReason: student.dropOutReason,
    })
    .from(student)
    .where(eq(student.id, studentId));
  required(original, `student ${studentId} not found`);

  await db.update(student).set(CANARIES).where(eq(student.id, studentId));
  try {
    return await fn();
  } finally {
    await db.update(student).set(original).where(eq(student.id, studentId));
  }
}

async function expectNoCanariesInHtml(page: Page, path: string, expectedText: string) {
  const response = await page.goto(getUrl(path), { waitUntil: "networkidle" });
  const html = (await response?.text()) ?? "";
  expect(html).toContain(expectedText);
  for (const canary of Object.values(CANARIES)) {
    expect(html).not.toContain(canary);
  }
}

async function pickStudentFixture(): Promise<StudentFixture> {
  const {
    rows: [row],
  } = await db.execute<StudentFixture>(sql`
    select
      st.id as "studentId",
      st.student_name as "studentName",
      sc.visible_id as "schoolVisibleId",
      u_hc.email as "hcEmail",
      u_fel.email as "fellowEmail",
      u_sv.email as "supervisorEmail"
    from students st
    join schools sc on sc.id = st.school_id and sc.archived_at is null
    join intervention_groups ig on ig.id = st.assigned_group_id and ig.archived_at is null
    join fellows f on f.id = ig.leader_id
    join implementer_members m_fel on m_fel.identifier = f.id and m_fel.role = 'FELLOW'
    join users u_fel on u_fel.id = m_fel.user_id
    join supervisors sv on sv.id = f.supervisor_id
    join implementer_members m_sv on m_sv.identifier = sv.id and m_sv.role = 'SUPERVISOR'
    join users u_sv on u_sv.id = m_sv.user_id
    join hub_coordinators hc on hc.assigned_hub_id = sc.hub_id
    join implementer_members m_hc on m_hc.identifier = hc.id and m_hc.role = 'HUB_COORDINATOR'
    join users u_hc on u_hc.id = m_hc.user_id
    where st.archived_at is null
      and st.student_name is not null
      and ${signableMember("m_fel")}
      and ${signableMember("m_sv")}
      and ${signableMember("m_hc")}
    order by st.id
    limit 1`);
  required(row, "no student with signable HC, supervisor, and fellow");
  return row;
}

async function pickClinicalStudentFixture(): Promise<ClinicalStudentFixture> {
  const {
    rows: [row],
  } = await db.execute<ClinicalStudentFixture>(sql`
    select
      csi.student_id as "studentId",
      coalesce(csi.pseudonym, 'Anonymous') as "pseudonym",
      u.email as "supervisorEmail"
    from clinical_screening_info csi
    join students st on st.id = csi.student_id
    join supervisors sv on sv.id = csi.current_supervisor_id
    join implementer_members m on m.identifier = sv.id and m.role = 'SUPERVISOR'
    join users u on u.id = m.user_id
    where ${signableMember()}
      and csi.pseudonym is not null
    order by csi.id
    limit 1`);
  required(row, "no clinical case with a signable supervisor");
  return row;
}

test("student tables and fellow views do not serialize unused sensitive student fields", async ({
  page,
  context,
}) => {
  const fixture = await pickStudentFixture();

  await withSensitiveStudentCanaries(fixture.studentId, async () => {
    await signInWithEmail(context, fixture.hcEmail);
    await expectNoCanariesInHtml(
      page,
      `/hc/schools/${fixture.schoolVisibleId}/students`,
      fixture.studentName,
    );

    await signInWithEmail(context, fixture.fellowEmail);
    await expectNoCanariesInHtml(
      page,
      `/fel/schools/${fixture.schoolVisibleId}/students`,
      fixture.studentName,
    );
    await expectNoCanariesInHtml(
      page,
      `/fel/schools/${fixture.schoolVisibleId}/group`,
      fixture.studentName,
    );
    await expectNoCanariesInHtml(page, "/fel/portal", fixture.studentName);

    await signInWithEmail(context, fixture.supervisorEmail);
    await expectNoCanariesInHtml(page, "/sc/fellows", fixture.studentName);
  });
});

test("supervisor clinical cases page does not serialize unused sensitive student fields", async ({
  page,
  context,
}) => {
  const fixture = await pickClinicalStudentFixture();

  await withSensitiveStudentCanaries(fixture.studentId, async () => {
    await signInWithEmail(context, fixture.supervisorEmail);
    await expectNoCanariesInHtml(page, "/sc/clinical", fixture.pseudonym);
  });
});
