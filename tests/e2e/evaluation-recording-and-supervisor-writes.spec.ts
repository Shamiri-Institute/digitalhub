import { expect, test } from "#/tests/fixtures";
import { eq, sql } from "drizzle-orm";

import { db } from "#/db/client";
import {
  fellow,
  interventionGroupReport,
  interventionSession,
  sessionRecording,
  studentAttendance,
} from "#/db/schema";
import { sessionDisplayName } from "#/lib/utils";
import {
  signableMember,
  signInWithEmail,
  uniqueFellowName,
  required,
  uniqueSuffix,
} from "#/tests/helpers";
import { getUrl, chooseRowAction, rowWithCell } from "#/tests/pages/helpers";

test.describe.configure({ mode: "serial" });

type EvaluationFixture = {
  email: string;
  visibleId: string;
  groupId: string;
  groupName: string;
  sessionId: string;
  sessionLabel: string;
};
type RecordingFixture = {
  email: string;
  recordingId: string;
  groupName: string;
  sessionName: string;
  originalFileName: string;
};
type ReassignFixture = {
  email: string;
  fellowId: string;
  fellowName: string;
  originalSupervisorId: string;
  newSupervisorName: string;
};

let evaluation: EvaluationFixture;
let recording: RecordingFixture;
let reassign: ReassignFixture;

async function pickUnevaluatedGroupWithUniquelyNamedOccurredSession() {
  const {
    rows: [ledGroup],
  } = await db.execute<EvaluationFixture>(sql`
    select u.email, s.visible_id as "visibleId", g.id as "groupId", g.group_name as "groupName",
      i.id as "sessionId", sn.session_name as "sessionLabel"
    from intervention_groups g
    join implementer_members m on m.identifier = g.leader_id and m.role = 'FELLOW'
    join users u on u.id = m.user_id
    join schools s on s.id = g.school_id
    join intervention_sessions i on i.school_id = s.id and i.occurred
    join session_names sn on sn.id = i.session_id
    where ${signableMember()} and g.archived_at is null
      and not exists (select 1 from intervention_group_reports r where r.group_id = g.id)
      and (select count(*) from intervention_groups o
        where o.school_id = g.school_id and o.group_name = g.group_name) = 1
      and (select count(*) from intervention_sessions o
        where o.school_id = s.id and o.occurred and o.session_id = i.session_id) = 1
    order by u.email desc, g.id, i.session_date
    limit 1`);
  required(ledGroup, "no fellow group without evaluations");
  return ledGroup;
}

test.beforeAll(async () => {
  const ledGroup = await pickUnevaluatedGroupWithUniquelyNamedOccurredSession();
  evaluation = {
    ...ledGroup,
    sessionLabel: sessionDisplayName(ledGroup.sessionLabel) ?? ledGroup.sessionLabel,
  };

  const {
    rows: [supervisedRecording],
  } = await db.execute<RecordingFixture>(sql`
    select u.email, r.id as "recordingId", g.group_name as "groupName",
      sn.session_name as "sessionName", r.original_file_name as "originalFileName"
    from session_recordings r
    join fellows f on f.id = r.fellow_id and f.supervisor_id = r.supervisor_id
    join intervention_groups g on g.id = r.group_id and g.leader_id = r.fellow_id
      and g.school_id = r.school_id
    join intervention_sessions i on i.id = r.intervention_session_id and i.school_id = g.school_id
      and i.occurred
    join session_names sn on sn.id = i.session_id
    join implementer_members m on m.identifier = r.supervisor_id and m.role = 'SUPERVISOR'
    join users u on u.id = m.user_id
    where ${signableMember()} and r.archived_at is null
    order by r.id desc
    limit 1`);
  if (!supervisedRecording) {
    throw new Error("seed the database first: no recording at an occurred session");
  }
  recording = supervisedRecording;

  const {
    rows: [hubFellow],
  } = await db.execute<ReassignFixture>(sql`
    select u.email, f.id as "fellowId", f.fellow_name as "fellowName",
      f.supervisor_id as "originalSupervisorId", sv.supervisor_name as "newSupervisorName"
    from hub_coordinators hc
    join hubs h on h.id = hc.assigned_hub_id
    join implementer_members m on m.identifier = hc.id and m.role = 'HUB_COORDINATOR'
    join users u on u.id = m.user_id
    join fellows f on f.hub_id = h.id and f.implementer_id = h.implementer_id
      and f.supervisor_id is not null and f.fellow_name is not null
    join supervisors sv on sv.hub_id = h.id and sv.id <> f.supervisor_id
      and sv.supervisor_name is not null
    where ${signableMember()}
      and ${uniqueFellowName()}
      and (select count(*) from supervisors o
        where o.hub_id = sv.hub_id and o.supervisor_name = sv.supervisor_name) = 1
    order by u.email desc, f.id desc, sv.id
    limit 1`);
  required(hubFellow, "no fellow with another supervisor");
  reassign = hubFellow;
});

test("a fellow evaluates a group they lead", async ({ page, context, undo }) => {
  const comment = `e2e-scoped-write-${uniqueSuffix()}`;
  undo(() =>
    db
      .delete(interventionGroupReport)
      .where(eq(interventionGroupReport.groupId, evaluation.groupId)),
  );
  await signInWithEmail(context, evaluation.email);
  const main = page.getByRole("main");
  const dialog = page.getByRole("dialog", { name: "Student group evaluation" });
  async function openEvaluation() {
    await page.goto(getUrl(`/fel/schools/${evaluation.visibleId}/group`));
    await chooseRowAction(
      page,
      await rowWithCell(page, main, evaluation.groupName),
      "View student group evaluation",
    );
  }

  await openEvaluation();
  await dialog.getByRole("combobox").click();
  await page
    .getByRole("option")
    .filter({ hasText: `${evaluation.sessionLabel} - ` })
    .click();
  for (const fiveStars of await dialog.getByRole("button", { name: "5 out of 5" }).all()) {
    await fiveStars.click();
  }
  for (const commentBox of await dialog.getByRole("textbox").all()) {
    await commentBox.fill(comment);
  }
  await dialog.getByRole("button", { name: "Submit" }).click();
  await expect(dialog).toBeHidden();

  await openEvaluation();
  await expect(dialog.getByRole("combobox")).toContainText(evaluation.sessionLabel);
  await expect(dialog.getByRole("textbox").first()).toHaveValue(comment);
  // The stars show a saved rating only by their colour.
  const [savedReport] = await db
    .select({ content: interventionGroupReport.content })
    .from(interventionGroupReport)
    .where(eq(interventionGroupReport.groupId, evaluation.groupId));
  expect(savedReport).toEqual({ content: 5 });
});

test("a supervisor renames a recording of their fellow's group", async ({
  page,
  context,
  undo,
}) => {
  const newFileName = `e2e-scoped-write-${uniqueSuffix()}`;
  undo(() =>
    db
      .update(sessionRecording)
      .set({ originalFileName: recording.originalFileName })
      .where(eq(sessionRecording.id, recording.recordingId)),
  );
  await signInWithEmail(context, recording.email);
  const main = page.getByRole("main");
  const dialog = page.getByRole("dialog", { name: "Edit recording" });
  async function openEdit() {
    await page.goto(getUrl("/sc/reporting/recordings"));
    const recordingRow = (await rowWithCell(page, main, recording.groupName)).filter({
      has: page.getByRole("cell", { name: recording.sessionName, exact: true }),
    });
    await chooseRowAction(page, recordingRow, "Edit");
  }

  await openEdit();
  await dialog.getByRole("textbox", { name: /Recording name/ }).fill(newFileName);
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toBeHidden();

  await openEdit();
  await expect(dialog.getByRole("textbox", { name: /Recording name/ })).toHaveValue(newFileName);
});

test("a hub coordinator assigns a fellow of their hub to another supervisor", async ({
  page,
  context,
  undo,
}) => {
  undo(() =>
    db
      .update(fellow)
      .set({ supervisorId: reassign.originalSupervisorId })
      .where(eq(fellow.id, reassign.fellowId)),
  );
  await signInWithEmail(context, reassign.email);
  const main = page.getByRole("main");
  await page.goto(getUrl("/hc/fellows"));

  const fellowRow = await rowWithCell(page, main, reassign.fellowName);
  await fellowRow.getByRole("combobox").click();
  await page.getByRole("option", { name: reassign.newSupervisorName, exact: true }).click();
  await expect(
    page.getByText(
      `Successfully assigned ${reassign.fellowName} to ${reassign.newSupervisorName}.`,
      {
        exact: true,
      },
    ),
  ).toBeVisible();

  await page.reload();
  await expect(
    (await rowWithCell(page, main, reassign.fellowName)).getByRole("combobox"),
  ).toHaveText(reassign.newSupervisorName);
});

test("a fellow's group evaluation is refused for a session at another school", async ({
  page,
  context,
  undo,
}) => {
  const {
    rows: [otherSchool],
  } = await db.execute<{ id: string; groupSchoolId: string }>(sql`
    select o.id, s.id as "groupSchoolId" from intervention_sessions i
    join schools s on s.id = i.school_id
    join schools o on o.hub_id = s.hub_id and o.id <> s.id
    where i.id = ${evaluation.sessionId}
    order by o.id
    limit 1`);
  required(otherSchool, "another school in the group's hub");
  let removedAttendances: Array<typeof studentAttendance.$inferSelect> = [];
  undo(async () => {
    await db.transaction(async (tx) => {
      await tx
        .update(interventionSession)
        .set({ schoolId: otherSchool.groupSchoolId })
        .where(eq(interventionSession.id, evaluation.sessionId));
      if (removedAttendances.length > 0) {
        await tx.insert(studentAttendance).values(removedAttendances);
      }
    });
    await db
      .delete(interventionGroupReport)
      .where(eq(interventionGroupReport.groupId, evaluation.groupId));
  });
  await signInWithEmail(context, evaluation.email);

  await page.goto(getUrl(`/fel/schools/${evaluation.visibleId}/group`));
  await chooseRowAction(
    page,
    await rowWithCell(page, page.getByRole("main"), evaluation.groupName),
    "View student group evaluation",
  );
  const dialog = page.getByRole("dialog", { name: "Student group evaluation" });
  await dialog.getByRole("combobox").click();
  await page
    .getByRole("option")
    .filter({ hasText: `${evaluation.sessionLabel} - ` })
    .click();
  for (const fiveStars of await dialog.getByRole("button", { name: "5 out of 5" }).all()) {
    await fiveStars.click();
  }
  for (const commentBox of await dialog.getByRole("textbox").all()) {
    await commentBox.fill("E2E comment");
  }
  // The session moves to another school behind the open dialog. Marks from the old school cannot
  // stay on it, so they come off for the move and go back with the session.
  removedAttendances = await db.transaction(async (tx) => {
    const removed = await tx
      .delete(studentAttendance)
      .where(eq(studentAttendance.sessionId, evaluation.sessionId))
      .returning();
    await tx
      .update(interventionSession)
      .set({ schoolId: otherSchool.id })
      .where(eq(interventionSession.id, evaluation.sessionId));
    return removed;
  });
  await dialog.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText("No InterventionGroup found").first()).toBeVisible();

  // The session left the group's school, so no page lists the evaluation it would have had.
  const savedReports = await db
    .select({ id: interventionGroupReport.id })
    .from(interventionGroupReport)
    .where(eq(interventionGroupReport.groupId, evaluation.groupId));
  expect(savedReports).toEqual([]);
});
