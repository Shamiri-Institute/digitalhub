import { format } from "date-fns";
import { eq } from "drizzle-orm";

import { db } from "#/db/client";
import { operationsAdminEmail } from "#/db/seed/fixtures";
import { fellow, fellowAttendance, payoutStatements } from "#/db/schema";
import { objectId } from "#/lib/crypto";
import { createSupervisedSession } from "#/tests/delivery-helpers";
import { expect, test } from "#/tests/fixtures";
import { required, signInWithEmail } from "#/tests/helpers";
import { getUrl } from "#/tests/pages/helpers";

// A fellow a hub coordinator adds has no supervisor until one is assigned, and is still paid.
for (const [viewerIndex, viewer] of (["hub coordinator", "operations admin"] as const).entries()) {
  test(`a payout's ${viewer} breakdown lists a fellow with no supervisor`, async ({
    page,
    context,
    undo,
  }) => {
    const supervised = await createSupervisedSession(undo);
    const fellowId = objectId("fellow");
    const fellowName = `${supervised.supervisorName} unsupervised fellow`;
    await db.insert(fellow).values({
      id: fellowId,
      fellowName,
      hubId: supervised.hubId,
      implementerId: supervised.implementerId,
    });
    undo(() => db.delete(fellow).where(eq(fellow.id, fellowId)));
    const [attendance] = await db
      .insert(fellowAttendance)
      .values({ fellowId, sessionId: supervised.sessionId, attended: true })
      .returning({ id: fellowAttendance.id });
    required(attendance, "the fellow's attendance");
    undo(() => db.delete(fellowAttendance).where(eq(fellowAttendance.id, attendance.id)));
    const creator = await db.query.user.findFirst({
      where: (u, { eq }) => eq(u.email, supervised.coordinatorEmail),
      columns: { id: true },
    });
    required(creator, "the coordinator's user");
    // Later than any other payout, so it is the first row of the history, and a minute apart from
    // the other viewer's, which runs in parallel in the same hub.
    const executedAt = new Date(
      Date.UTC(2099, 0, 1, 9, viewerIndex, Math.floor(Math.random() * 60)),
    );
    const [statement] = await db
      .insert(payoutStatements)
      .values({
        fellowAttendanceId: attendance.id,
        amount: 1500,
        reason: "MARK_SESSION_ATTENDANCE",
        createdBy: creator.id,
        executedAt,
      })
      .returning({ id: payoutStatements.id });
    required(statement, "the executed payout statement");
    undo(() => db.delete(payoutStatements).where(eq(payoutStatements.id, statement.id)));

    if (viewer === "hub coordinator") {
      await signInWithEmail(context, supervised.coordinatorEmail);
      await page.goto(getUrl("/hc/reporting/expenses/payout-history"));
    } else {
      await signInWithEmail(context, operationsAdminEmail);
      await page.goto(getUrl("/admin/reporting/expenses/payout-history"));
    }
    const payoutRow = page
      .getByRole("row")
      .filter({ hasText: format(executedAt, "dd-MM-yyyy HH:mm:ss") });
    await expect(payoutRow).toContainText("1500");
    // The admin table's expand button is named by its icon.
    await payoutRow.getByRole("button", { name: /Show details|Arrow Down Icon/ }).click();
    // The breakdown is a table inside the payout's expanded row, so its own row comes last.
    const fellowRow = page
      .getByRole("row")
      .filter({ has: page.getByRole("cell", { name: fellowName, exact: true }) })
      .last();
    await expect(fellowRow).toContainText("1500");
  });
}
