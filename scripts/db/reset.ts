import { pool } from "#/db/client";
import { databaseUrl } from "#/db/url";
import { recreatePreviewDatabase } from "./preview-database";

async function main() {
  const url = new URL(databaseUrl());
  console.log(`reset: ${url.hostname}${url.pathname}`);
  if (process.env.PREVIEW_DATABASE_URL) {
    // databaseUrl() has already required the branch for a preview.
    return recreatePreviewDatabase(url, process.env.VERCEL_GIT_COMMIT_REF ?? "");
  }
  if (
    url.hostname !== "localhost" &&
    url.hostname !== "127.0.0.1" &&
    process.env.VERCEL_ENV === "production"
  ) {
    throw new Error("refusing to reset a production database");
  }
  try {
    await pool.query("drop schema if exists public cascade");
    await pool.query("create schema public");
    await pool.query("drop schema if exists drizzle cascade");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
