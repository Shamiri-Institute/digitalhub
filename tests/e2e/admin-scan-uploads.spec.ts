import { createHash } from "node:crypto";

import { and, asc, eq, isNull } from "drizzle-orm";

import { db } from "#/db/client";
import { SurveyUploadStatus } from "#/db/enums";
import { hub, project, surveyUpload } from "#/db/schema";
import { researchAdminEmail } from "#/db/seed/fixtures";
import { objectId } from "#/lib/crypto";
import { expect, test } from "#/tests/fixtures";
import { required, signInWithEmail } from "#/tests/helpers";
import { getUrl } from "#/tests/pages/helpers";
import { removeScanUploads, uniqueScanPdf } from "#/tests/survey-fixtures";

test("R-SURV-UPLOAD: a Research admin uploads a scan for a hub they choose, and sees it under that hub", async ({
  page,
  context,
  undo,
}) => {
  await signInWithEmail(context, researchAdminEmail);
  const scan = await uniqueScanPdf("Admin scan upload spec");
  const fileName = `admin-scan-${scan.sha256.slice(0, 8)}.pdf`;
  undo(() => removeScanUploads([scan.sha256]));

  await page.goto(getUrl("/admin/surveys"));
  await page.getByRole("button", { name: "Select Scans" }).click();
  await expect(page.getByText("Choose a hub to upload its scans")).toBeVisible();
  await expect(page.getByLabel("Scanned files")).toBeDisabled();

  await page.getByLabel("Hub").click();
  const firstHub = page.getByRole("option").first();
  const hubName = (await firstHub.textContent()) ?? "";
  await firstHub.click();
  await page.getByLabel("Scanned files").setInputFiles({
    name: fileName,
    mimeType: "application/pdf",
    buffer: Buffer.from(scan.bytes),
  });
  const addedFiles = page.getByRole("list", { name: "Files added" });
  await expect(addedFiles.getByText("Uploaded", { exact: true })).toBeVisible();

  await page.reload();
  const row = page.getByRole("row", { name: new RegExp(fileName) });
  await expect(row).toContainText(hubName);
  await expect(row).toContainText("Uploaded");
});

test("a Research admin sees an interrupted upload restarted automatically", async ({
  page,
  context,
  undo,
}) => {
  const admin = await db.query.adminUser.findFirst({
    where: (a, { eq }) => eq(a.email, researchAdminEmail),
  });
  const user = await db.query.user.findFirst({
    where: (u, { eq }) => eq(u.email, researchAdminEmail),
  });
  required(admin, "a Research team admin profile");
  required(user, "a Research team admin");
  const [researchHub] = await db
    .select({ hubId: hub.id })
    .from(hub)
    .innerJoin(project, eq(project.id, hub.projectId))
    .where(
      and(
        eq(project.isDefault, true),
        eq(hub.implementerId, admin.implementerId),
        isNull(hub.archivedAt),
      ),
    )
    .orderBy(asc(hub.id))
    .limit(1);
  required(researchHub, "a hub of the admin's implementer in the default project");
  const uploadId = objectId("surveyupload");
  const sha256 = createHash("sha256").update(uploadId).digest("hex");
  const fileName = `stopped-${sha256.slice(0, 8)}.pdf`;
  undo(() => removeScanUploads([sha256]));
  await db.insert(surveyUpload).values({
    id: uploadId,
    hubId: researchHub.hubId,
    uploadedBy: user.id,
    s3Key: `scans/${uploadId}`,
    fileName,
    sha256,
    contentType: "application/pdf",
    byteSize: 1000,
    // Where reportUploadStatus leaves an upload the pipeline stopped (tests/unit/
    // survey-pipeline-api.test.ts): a spec can't import server-only code to report the stop.
    status: SurveyUploadStatus.UPLOADED,
    attempt: 2,
    rerunAutomatically: true,
    uploadedAt: new Date(),
  });

  await signInWithEmail(context, researchAdminEmail);
  await page.goto(getUrl("/admin/surveys/scans"));

  const row = page.getByRole("row").filter({ hasText: fileName });
  await expect(row).toContainText("Uploaded");
  await expect(row).toContainText("Attempt 2 · restarted automatically after an interruption");
});
