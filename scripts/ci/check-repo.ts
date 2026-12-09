// Repository conventions a linter cannot see, because they are about files rather than code.
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

import { getTableColumns, is } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";

import * as schema from "#/db/schema";

const root = path.join(__dirname, "../..");
const tracked = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
  cwd: root,
  encoding: "utf8",
})
  .split("\n")
  .filter((file) => file && existsSync(path.join(root, file)));

// An ablation (2026-12) found no task where a longer AGENTS.md beat this one; grow it only with
// evidence that the new text changes outcomes, and put what a check can catch in a check.
const AGENTS_MD_BUDGET_BYTES = 1024;

function stylesheets() {
  return tracked
    .filter((file) => file.endsWith(".css") && file !== "app/globals.css")
    .map((file) => `${file}: style with Tailwind classes and the @theme tokens in app/globals.css`);
}

function foreignLockfiles() {
  return ["package-lock.json", "yarn.lock", "bun.lock", "bun.lockb", "npm-shrinkwrap.json"]
    .filter((file) => tracked.includes(file))
    .map((file) => `${file}: this repository uses pnpm only (pnpm install, pnpm run, pnpm exec)`);
}

function pulledSchema() {
  return ["drizzle/schema.ts", "drizzle/relations.ts"]
    .filter((file) => tracked.includes(file))
    .map((file) => `${file}: db/schema.ts is hand-maintained; never run drizzle-kit pull`);
}

function schemaNames() {
  const lowerCamel = /^[a-z][a-zA-Z0-9]*$/;
  return Object.entries(schema).flatMap(([name, value]) => {
    if (!is(value, PgTable)) return [];
    const columns = Object.keys(getTableColumns(value));
    return [name, ...columns.map((column) => `${name}.${column}`)]
      .filter((key) => !lowerCamel.test(key.split(".").at(-1) ?? ""))
      .map((key) => `db/schema.ts ${key}: tables are lowerCamel model names, columns camelCase`);
  });
}

function agentInstructions() {
  const text = readFileSync(path.join(root, "AGENTS.md"), "utf8");
  const problems: string[] = [];
  const bytes = Buffer.byteLength(text);
  if (bytes > AGENTS_MD_BUDGET_BYTES) {
    problems.push(
      `AGENTS.md is ${bytes} bytes, over its ${AGENTS_MD_BUDGET_BYTES}: turn a rule into a lint, test, type or hook instead of adding prose`,
    );
  }
  // A path the instructions name must exist, so they cannot drift from the tree.
  const topLevel = new Set(tracked.map((file) => file.split("/")[0]));
  for (const [, reference] of text.matchAll(/`([\w.@()[\]-]+(?:\/[\w.@()[\]-]+)+)`/g)) {
    const file = reference?.replace(/:\d+$/, "") ?? "";
    if (!topLevel.has(file.split("/")[0]) || file.includes("*")) continue;
    if (!existsSync(path.join(root, file)))
      problems.push(`AGENTS.md names ${file}, which does not exist`);
  }
  return problems;
}

const problems = [
  ...stylesheets(),
  ...foreignLockfiles(),
  ...pulledSchema(),
  ...schemaNames(),
  ...agentInstructions(),
];
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("check-repo: ok");
