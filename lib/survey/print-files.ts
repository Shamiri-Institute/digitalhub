// The print job: issues each print file's copies, renders the file and puts it in S3. The files
// table is the queue. Workers claim a file with a lease, so any number of them can drain it at once
// and one that dies mid-file is replaced when its lease runs out. A drain starts after a run is
// made or retried, when a run's page is viewed while it is unfinished, and every minute from the
// cron route, so a file is picked up wherever the app runs, without a queue service.

import { readFile } from "node:fs/promises";
import path from "node:path";

import * as Sentry from "@sentry/nextjs";
import { and, asc, eq, isNull, lt, or, sql } from "drizzle-orm";
import { after } from "next/server";

import { db, isIntegrityViolation, type Transaction } from "#/db/client";
import { SurveyPrintStatus, SurveyQuestionnaireStatus } from "#/db/enums";
import { surveyPrintFile } from "#/db/schema";
import { captureHandledError } from "#/lib/capture-error";
import type { SurveyViewer } from "#/lib/auth/survey-access";
import { objectId } from "#/lib/crypto";
import { getPresignedUrl, putObject } from "#/lib/s3/s3.service";
import { requireBucket } from "#/lib/s3/utils/require-bucket";
import type { Layout } from "#/lib/survey/layout";
import { PRINT_FONT_FILES, type PrintFonts } from "#/lib/survey/print-fonts";
import { type PrintedCopy, renderCopiesPdf } from "#/lib/survey/print-pdf";
import { pageQrText } from "#/lib/survey/print-qr";
import { issuePrintFile } from "#/lib/survey/print-run";
import { fetchPrintRun } from "#/lib/survey/print-run-queries";
import { serialRangeOf } from "#/lib/survey/serial";

/**
 * How long a claimed file is a worker's. Longer than the 300 s a function that drains may run
 * (`maxDuration`), so a worker still running never loses its file to another.
 */
const LEASE_SECONDS = 330;
const DRAIN_BUDGET_MS = 240_000;
/** No file is claimed with less of the budget left than a large file may take to render. */
const FILE_RESERVE_MS = 150_000;
const MAX_ATTEMPTS = 3;
/** A failed attempt waits this long times its number, so a short outage can't use up every try. */
const RETRY_DELAY_SECONDS = 60;
/** The advisory lock claims take turns on. */
const CLAIM_LOCK = 2389;
/** Files rendering at once across all workers, each holding up to about 850 MB while it renders. */
const MAX_LIVE_LEASES = 6;

export type DrainResult = { ready: number; failed: number; retrying: number };

type Lease = { fileId: string; leaseToken: string; attempts: number };

let draining: Promise<DrainResult> | null = null;
/** Set by a drain that joins the running one, so a file queued as it finds none is not missed. */
let kickedWhileDraining = false;

/**
 * Renders unfinished files until none can be claimed or the budget runs out, then returns how many
 * it finished. A drain already running in this instance is joined, not doubled: instances serve
 * requests side by side, and two large files at once would not fit in memory. `printRunId`
 * restricts it to one run's files, for tests.
 */
export function drainPrintQueue({ printRunId }: { printRunId?: string } = {}) {
  if (draining) {
    kickedWhileDraining = true;
    return draining;
  }
  draining = drain(printRunId, Date.now() + DRAIN_BUDGET_MS).finally(() => {
    draining = null;
  });
  return draining;
}

/**
 * Drains the queue after the response is sent. Safe to call any number of times. In production the
 * cron route drains every minute, in a function of its own, so pages and actions never render: a
 * large file would hold their instance's event loop and memory while other people's requests wait.
 */
export function kickPrintQueue() {
  if (process.env.VERCEL_ENV === "production") {
    return;
  }
  after(async () => {
    try {
      await drainPrintQueue();
    } catch (error) {
      console.error("Print queue drain failed", error);
      captureHandledError(error, "survey-print-files");
    }
  });
}

async function drain(printRunId: string | undefined, deadline: number): Promise<DrainResult> {
  // Throws while the bucket isn't configured, before any file's copies are issued and rendered for
  // nothing; the cron's monitor reports it.
  requireBucket("survey-print-files");
  const result: DrainResult = { ready: 0, failed: 0, retrying: 0 };
  await failAbandonedFiles();
  /* oxlint-disable eslint/no-await-in-loop -- a worker renders one file at a time */
  while (deadline - Date.now() > FILE_RESERVE_MS) {
    kickedWhileDraining = false;
    const lease = await claim(printRunId);
    if (!lease) {
      if (kickedWhileDraining) {
        continue;
      }
      break;
    }
    const outcome = await produce(lease);
    if (outcome !== "lost-lease") {
      result[outcome] += 1;
    }
  }
  /* oxlint-enable eslint/no-await-in-loop */
  return result;
}

/** Files whose last attempt's worker died: their lease ran out with no attempts left. */
async function failAbandonedFiles() {
  const abandoned = await db
    .update(surveyPrintFile)
    .set({
      status: SurveyPrintStatus.FAILED,
      leaseToken: null,
      leasedUntil: null,
      error: "Rendering stopped before the file was finished",
    })
    .where(
      and(
        eq(surveyPrintFile.status, SurveyPrintStatus.RENDERING),
        lt(surveyPrintFile.leasedUntil, sql`now()`),
        sql`${surveyPrintFile.attempts} >= ${MAX_ATTEMPTS}`,
      ),
    )
    .returning({ id: surveyPrintFile.id, printRunId: surveyPrintFile.printRunId });
  if (abandoned.length > 0) {
    Sentry.captureMessage(
      `Abandoned ${abandoned.length} print file(s) after ${MAX_ATTEMPTS} attempts`,
      {
        level: "error",
        fingerprint: ["survey-print-files", "abandoned"],
        extra: {
          fileIds: abandoned.map((file) => file.id),
          printRunIds: [...new Set(abandoned.map((file) => file.printRunId))],
        },
      },
    );
  }
}

/**
 * The next file to render, or one whose worker's lease ran out, as this worker's for a while. Runs
 * take turns: the next file is from the run with the fewest files started, so a small run made
 * after a large one is printed within a file or two, not after all of the large one's.
 */
async function claim(printRunId: string | undefined): Promise<Lease | null> {
  return Sentry.startSpan({ name: "survey.print.claim", op: "queue.process" }, () => {
    const leaseToken = objectId("printlease");
    return db.transaction(async (tx) => {
      // Claims take turns, so the cap on files rendering at once holds when workers claim together.
      await tx.execute(sql`select pg_advisory_xact_lock(${CLAIM_LOCK})`);
      const liveLeases = await tx.$count(
        surveyPrintFile,
        and(
          eq(surveyPrintFile.status, SurveyPrintStatus.RENDERING),
          sql`${surveyPrintFile.leasedUntil} > now()`,
        ),
      );
      if (liveLeases >= MAX_LIVE_LEASES) {
        return null;
      }
      const startedFilesOfRun = sql`(
      select count(*) from ${surveyPrintFile} as started
      where started.print_run_id = ${surveyPrintFile.printRunId} and started.status <> 'QUEUED'
    )`;
      // Locked first, then updated by id: inside `IN (subquery)` Postgres may run the subquery more
      // than once and claim a second file.
      const [claimable] = await tx
        .select({ id: surveyPrintFile.id })
        .from(surveyPrintFile)
        .where(
          and(
            or(
              and(
                eq(surveyPrintFile.status, SurveyPrintStatus.QUEUED),
                or(isNull(surveyPrintFile.retryAfter), lt(surveyPrintFile.retryAfter, sql`now()`)),
              ),
              and(
                eq(surveyPrintFile.status, SurveyPrintStatus.RENDERING),
                lt(surveyPrintFile.leasedUntil, sql`now()`),
              ),
            ),
            lt(surveyPrintFile.attempts, MAX_ATTEMPTS),
            printRunId === undefined ? undefined : eq(surveyPrintFile.printRunId, printRunId),
          ),
        )
        // A file being retried waits behind files not yet tried, so one that keeps failing can't
        // hold up the rest.
        .orderBy(
          asc(surveyPrintFile.attempts),
          asc(startedFilesOfRun),
          asc(surveyPrintFile.createdAt),
          asc(surveyPrintFile.firstSerialNumber),
        )
        .limit(1)
        .for("update", { skipLocked: true });
      if (!claimable) {
        return null;
      }
      const [claimed] = await tx
        .update(surveyPrintFile)
        .set({
          status: SurveyPrintStatus.RENDERING,
          leaseToken,
          leasedUntil: sql`now() + make_interval(secs => ${LEASE_SECONDS})`,
          attempts: sql`${surveyPrintFile.attempts} + 1`,
          retryAfter: null,
        })
        .where(eq(surveyPrintFile.id, claimable.id))
        .returning({ fileId: surveyPrintFile.id, attempts: surveyPrintFile.attempts });
      return claimed ? { ...claimed, leaseToken } : null;
    });
  });
}

/** Issues, renders and uploads one claimed file, and records how it went. */
async function produce(lease: Lease): Promise<"ready" | "failed" | "retrying" | "lost-lease"> {
  return Sentry.startSpan(
    {
      name: "survey.print.produce",
      op: "queue.process",
      attributes: { "print.file_id": lease.fileId, "print.attempt": lease.attempts },
    },
    async (span) => {
      try {
        await Sentry.startSpan({ name: "survey.print.issue", op: "db.transaction" }, () =>
          db.transaction((tx) => issuePrintFile(tx, lease.fileId)),
        );
        const file = await Sentry.startSpan({ name: "survey.print.load", op: "db.query" }, () =>
          loadPrintFile(lease.fileId),
        );
        span.setAttribute("print.copy_count", file.copies.length);
        const bytes = await Sentry.startSpan(
          {
            name: "survey.print.render_pdf",
            op: "function",
            attributes: { "print.copy_count": file.copies.length },
          },
          async () => renderCopiesPdf(file.layout, file.copies, await printFonts()),
        );
        span.setAttribute("print.byte_size", bytes.length);
        await Sentry.startSpan(
          {
            name: "survey.print.upload",
            op: "http.client",
            attributes: { "print.byte_size": bytes.length },
          },
          () => putObject(printFileKey(file), "survey-print-files", bytes, "application/pdf"),
        );
        return await finish(lease, "ready", {
          status: SurveyPrintStatus.READY,
          byteSize: bytes.length,
          renderedAt: new Date(),
          error: null,
        });
      } catch (error) {
        console.error(`Print file ${lease.fileId} failed`, error);
        // A copy the database refuses is refused again on a retry, so it fails the file at once.
        const failed = isIntegrityViolation(error) || lease.attempts >= MAX_ATTEMPTS;
        if (failed) {
          Sentry.captureException(error, {
            tags: { print_file_id: lease.fileId },
            extra: { attempt: lease.attempts },
          });
        }
        return finish(lease, failed ? "failed" : "retrying", {
          status: failed ? SurveyPrintStatus.FAILED : SurveyPrintStatus.QUEUED,
          retryAfter: failed
            ? null
            : new Date(Date.now() + RETRY_DELAY_SECONDS * lease.attempts * 1000),
          error: failureReason(error),
        });
      }
    },
  );
}

/**
 * Why an attempt failed, for operators reading the row. A query error's message is the whole
 * statement and its parameters, up to thousands of values, so the reason is taken from its cause.
 */
function failureReason(error: unknown) {
  let reason = error;
  while (reason instanceof Error && reason.cause instanceof Error) {
    reason = reason.cause;
  }
  const message = reason instanceof Error ? reason.message : String(reason);
  return message.slice(0, 1_000);
}

/** Records a file's outcome, if this worker still holds its lease; another worker's wins otherwise. */
async function finish<O extends "ready" | "failed" | "retrying">(
  lease: Lease,
  outcome: O,
  values: Partial<typeof surveyPrintFile.$inferInsert>,
): Promise<O | "lost-lease"> {
  const [finished] = await db
    .update(surveyPrintFile)
    .set({ ...values, leaseToken: null, leasedUntil: null })
    .where(
      and(eq(surveyPrintFile.id, lease.fileId), eq(surveyPrintFile.leaseToken, lease.leaseToken)),
    )
    .returning({ id: surveyPrintFile.id });
  return finished ? outcome : "lost-lease";
}

/** A file's copies in serial order, each with its pages and header values, and the layout. */
async function loadPrintFile(fileId: string) {
  const file = await db.query.surveyPrintFile.findFirst({
    where: (f, { eq }) => eq(f.id, fileId),
    columns: { id: true, printRunId: true, firstSerialNumber: true, copyCount: true },
    with: {
      school: { columns: { schoolName: true } },
      printRun: {
        columns: {},
        with: { version: { columns: { layout: true } } },
      },
    },
  });
  const layout = file?.printRun.version.layout;
  if (!file || !layout) {
    throw new Error(`Print file ${fileId} has no layout to print`);
  }
  const lastSerialNumber = file.firstSerialNumber + file.copyCount - 1;
  const questionnaires = await db.query.surveyQuestionnaire.findMany({
    where: (q, { and, between, eq }) =>
      and(
        eq(q.printRunId, file.printRunId),
        between(q.serialNumber, file.firstSerialNumber, lastSerialNumber),
      ),
    columns: { serial: true, status: true },
    with: {
      student: { columns: { studentName: true, admissionNumber: true } },
      pages: { columns: { id: true, code: true }, orderBy: (p, { asc }) => asc(p.pageNumber) },
    },
    orderBy: (q, { asc }) => asc(q.serialNumber),
  });
  if (questionnaires.length !== file.copyCount) {
    throw new Error(`Print file ${fileId} has ${questionnaires.length} of its copies`);
  }
  // A copy voided before its file printed is left out, so it is never handed out.
  const printed = questionnaires.filter((q) => q.status !== SurveyQuestionnaireStatus.VOID);
  const copies = printed.map((questionnaire): PrintedCopy<Layout> => ({
    // Every header value; the layout prints those its prefill shows.
    values: {
      serial: questionnaire.serial,
      school: file.school.schoolName,
      studentName: questionnaire.student?.studentName ?? "",
      studentId: questionnaire.student?.admissionNumber ?? "",
    },
    pages: questionnaire.pages.map((page) => ({ qr: pageQrText(page.id), code: page.code })),
  }));
  return { id: file.id, printRunId: file.printRunId, layout, copies };
}

let fonts: Promise<PrintFonts> | null = null;

/** The print fonts from public/fonts/figtree, which next.config.js traces into every function. */
function printFonts() {
  const load = async (file: string) =>
    new Uint8Array(await readFile(path.join(process.cwd(), "public/fonts/figtree", file)));
  fonts ??= Promise.all([
    load(PRINT_FONT_FILES[400]),
    load(PRINT_FONT_FILES[600]),
    load(PRINT_FONT_FILES[700]),
  ]).then(
    ([regular, semibold, bold]) => ({ 400: regular, 600: semibold, 700: bold }),
    (error: unknown) => {
      // Not kept, so the next file reads them again instead of failing on this read's error.
      fonts = null;
      throw error;
    },
  );
  return fonts;
}

export function printFileKey(file: { id: string; printRunId: string }) {
  return `print-runs/${file.printRunId}/${file.id}.pdf`;
}

/** Queues a run's failed files again, with fresh attempts. Returns how many it queued. */
export async function retryFailedPrintFiles(tx: Transaction, printRunId: string) {
  const queued = await tx
    .update(surveyPrintFile)
    .set({ status: SurveyPrintStatus.QUEUED, attempts: 0, retryAfter: null, error: null })
    .where(
      and(
        eq(surveyPrintFile.printRunId, printRunId),
        eq(surveyPrintFile.status, SurveyPrintStatus.FAILED),
      ),
    )
    .returning({ id: surveyPrintFile.id });
  return queued.length;
}

/**
 * A short-lived link to download a ready file the viewer may see, named for the person printing
 * it. Undefined for a file that isn't ready or isn't the viewer's to see.
 */
export async function printFileDownloadUrl(viewer: SurveyViewer, fileId: string) {
  const file = await db.query.surveyPrintFile.findFirst({
    where: (f, { and, eq }) => and(eq(f.id, fileId), eq(f.status, SurveyPrintStatus.READY)),
    columns: { id: true, printRunId: true, firstSerialNumber: true, copyCount: true },
    with: { school: { columns: { schoolName: true } } },
  });
  const run = file && (await fetchPrintRun(viewer, file.printRunId));
  if (!file || !run) {
    return;
  }
  const { firstSerial, lastSerial } = serialRangeOf(run.version.survey.code, file);
  const downloadName = `${run.version.survey.code} v${run.version.versionNumber} ${file.school.schoolName} ${firstSerial} to ${lastSerial}.pdf`;
  return getPresignedUrl(printFileKey(file), "survey-print-files", 300, { downloadName });
}
