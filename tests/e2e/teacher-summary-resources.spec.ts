import { eq } from "drizzle-orm";

import { db } from "#/db/client";
import { referralFacility } from "#/db/schema";
import { expect, test } from "#/tests/fixtures";
import { signInWithEmail } from "#/tests/helpers";
import { getUrl } from "#/tests/pages/helpers";
import { hoursAgo, seedReferral, teacherWithSchool } from "#/tests/teacher-referral-setup";

test("the school summary counts the school's referrals with no student names", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const { amina, brian, other } = setup.students;
  // Seen two days after sending, within 72 hours.
  await seedReferral(setup, amina.id, {
    status: "CLOSED",
    closedAt: hoursAgo(100),
    closureOutcome: "CARE_COMPLETED",
    submittedAt: hoursAgo(200),
    firstSeenAt: hoursAgo(152),
  });
  // A priority referral seen after eight days, a day late.
  await seedReferral(setup, amina.id, {
    status: "CLOSED",
    urgency: "PRIORITY",
    closedAt: hoursAgo(100),
    closureOutcome: "CARE_COMPLETED",
    submittedAt: hoursAgo(400),
    firstSeenAt: hoursAgo(208),
  });
  // An emergency never seen, closed after its deadline: late.
  await seedReferral(setup, amina.id, {
    status: "CLOSED",
    urgency: "EMERGENCY",
    closedAt: hoursAgo(2),
    closureOutcome: "FAMILY_DECLINED",
    submittedAt: hoursAgo(72),
  });
  // An emergency sent three hours ago and still not seen: already late.
  await seedReferral(setup, brian.id, { urgency: "EMERGENCY", submittedAt: hoursAgo(3) });
  // Another school's referral is not counted.
  await seedReferral({ ...setup, schoolId: setup.otherSchoolId }, other.id, { urgency: "ROUTINE" });

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl("/teacher/summary"));
  const stats = page.locator("dl").first();
  await expect(stats).toContainText("Referrals4");
  await expect(stats).toContainText("Started by the school4");
  await expect(stats).toContainText("Seen on time25%");
  await expect(stats).toContainText("Average days to first visit5");
  const stage = page.getByRole("table", { name: "Stage" });
  await expect(stage.getByRole("row", { name: /^With the clinical team/ })).toContainText("1");
  await expect(stage.getByRole("row", { name: /^Closed/ })).toContainText("3");
  await expect(stage.getByRole("row", { name: /^Appointment set/ })).toContainText("0");
  const urgency = page.getByRole("table", { name: "Urgency" });
  await expect(urgency.getByRole("row", { name: /^Emergency/ })).toContainText("2");
  await expect(urgency.getByRole("row", { name: /^Urgent/ })).toContainText("1");
  await expect(urgency.getByRole("row", { name: /^Priority/ })).toContainText("1");
  await expect(urgency.getByRole("row", { name: /^Routine/ })).toContainText("0");
  await expect(page.getByRole("button", { name: "Print" })).toBeVisible();
  const text = await page.getByRole("main").innerText();
  for (const s of [amina, brian, other]) expect(text).not.toContain(s.name);
});

test("resources list the hub's facilities and its emergency numbers", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  await db
    .update(referralFacility)
    .set({ hours: "24 hours, every day", address: "Hospital Road" })
    .where(eq(referralFacility.id, setup.facility.id));

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl("/teacher/resources"));
  const card = page.getByRole("region", { name: "Emergency card" });
  await expect(card).toContainText("Stay with the student");
  await expect(card).toContainText(`${setup.facility.name}: +254 712 000999`);
  await expect(card).not.toContainText(setup.counselling.name);

  const facilities = page.getByRole("table", { name: /^Facilities in/ });
  const casualty = facilities.getByRole("row", { name: new RegExp(setup.facility.name) });
  await expect(casualty).toContainText("Hospital Road");
  await expect(casualty).toContainText("Adolescent clinic");
  await expect(casualty).toContainText("24 hours, every day");
  await expect(casualty).toContainText(`${setup.facility.contact}+254 712 000777`);
  await expect(casualty).toContainText("+254 712 000999");
  const counselling = facilities.getByRole("row", { name: new RegExp(setup.counselling.name) });
  await expect(counselling).toContainText("Counselling");
  await expect(counselling).toContainText("Not recorded");
  await expect(counselling).toContainText("Counsellor E2E+254 712 000888");
  await expect(counselling).toContainText("No emergencies");

  await card.getByRole("link", { name: "Record an emergency referral" }).click();
  await expect(page).toHaveURL(/\/teacher\/referrals\/new$/);
});
