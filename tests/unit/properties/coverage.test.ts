// @vitest-environment node
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

import { exclusions } from "./exclusions";

const root = path.resolve(import.meta.dirname, "../../..");
const here = import.meta.dirname;

function fixCommits() {
  const log = execFileSync("git", ["log", "--format=%H\t%s"], { cwd: root, encoding: "utf8" });
  return log.split("\n").flatMap((line) => {
    if (!line) return [];
    const tab = line.indexOf("\t");
    const sha = line.slice(0, tab);
    const subject = line.slice(tab + 1);
    return /^fix/i.test(subject) ? [sha] : [];
  });
}

function citedCommits() {
  const cited = new Map<string, string>();
  for (const file of readdirSync(here)) {
    if (!file.endsWith(".property.test.ts")) continue;
    const source = readFileSync(path.join(here, file), "utf8");
    const match = source.match(/export const commits = \[([\s\S]*?)\] as const;/);
    if (!match?.[1]) throw new Error(`${file} must export its fix commits`);
    const shas = [...match[1].matchAll(/[0-9a-f]{40}/g)].map((found) => found[0]);
    if (shas.length === 0) throw new Error(`${file} cites no fix commit`);
    for (const sha of shas) {
      const previous = cited.get(sha);
      if (previous) throw new Error(`${sha} is cited by ${previous} and ${file}`);
      cited.set(sha, file);
    }
  }
  return cited;
}

it("accounts for every fix commit with a property or a recorded exclusion", () => {
  const fixes = new Set(fixCommits());
  const cited = citedCommits();
  const excluded = new Set(Object.keys(exclusions));

  const missing = [...fixes].filter((sha) => !cited.has(sha) && !excluded.has(sha));
  const both = [...fixes].filter((sha) => cited.has(sha) && excluded.has(sha));
  const unknownCited = [...cited.keys()].filter((sha) => !fixes.has(sha));
  const unknownExcluded = [...excluded].filter((sha) => !fixes.has(sha));
  const blank = Object.entries(exclusions).filter(([, reason]) => reason.trim().length === 0);

  expect(missing).toEqual([]);
  expect(both).toEqual([]);
  expect(unknownCited).toEqual([]);
  expect(unknownExcluded).toEqual([]);
  expect(blank).toEqual([]);
});
