// @vitest-environment node
import { randomUUID } from "node:crypto";

import { Client } from "pg";
import { afterAll, expect, it } from "vitest";

import { databaseUrl, previewDatabaseName } from "#/db/url";
import { recreatePreviewDatabase } from "#/scripts/db/preview-database";

const suffix = randomUUID().slice(0, 8);
// Two branches whose preview databases share a name.
const branch = `e2e/preview-owner-${suffix}`;
const lookalikeBranch = `e2e-preview-owner-${suffix}`;
const name = previewDatabaseName(branch);
const serverUrl = new URL(databaseUrl());

async function onServer<T>(database: string, run: (client: Client) => Promise<T>) {
  const url = new URL(serverUrl);
  url.pathname = `/${database}`;
  const client = new Client({ connectionString: url.toString() });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

const markPreview = () => onServer(name, (client) => client.query("create table marker (id int)"));
const previewIsMarked = () =>
  onServer(name, async (client) => {
    const { rows } = await client.query("select to_regclass('marker') is not null as marked");
    return rows[0]?.marked as boolean;
  });

afterAll(() =>
  onServer("postgres", (client) =>
    client.query(`drop database if exists ${client.escapeIdentifier(name)} with (force)`),
  ),
);

it("refuses to reset a preview database another branch owns, and resets its own", async () => {
  expect(previewDatabaseName(lookalikeBranch)).toBe(name);
  await recreatePreviewDatabase(serverUrl, branch);
  await markPreview();

  await expect(recreatePreviewDatabase(serverUrl, lookalikeBranch)).rejects.toThrow(
    `The preview database ${name} is the preview of branch ${branch}, which shares its name with ${lookalikeBranch}. Rename this branch.`,
  );
  expect(await previewIsMarked()).toBe(true);

  await recreatePreviewDatabase(serverUrl, branch);
  expect(await previewIsMarked()).toBe(false);
});

it("takes over a preview database made before databases named their branch", async () => {
  await onServer("postgres", async (client) => {
    await client.query(`drop database if exists ${client.escapeIdentifier(name)} with (force)`);
    await client.query(`create database ${client.escapeIdentifier(name)}`);
  });

  await recreatePreviewDatabase(serverUrl, lookalikeBranch);
  await markPreview();
  await expect(recreatePreviewDatabase(serverUrl, branch)).rejects.toThrow("Rename this branch.");
  expect(await previewIsMarked()).toBe(true);
});
