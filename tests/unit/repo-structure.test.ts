// @vitest-environment node
import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(__dirname, "../..");

function findCssFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findCssFiles(full));
    } else if (entry.name.endsWith(".css")) {
      results.push(path.relative(repoRoot, full));
    }
  }
  return results;
}

describe("repo structure invariants", () => {
  it("keeps all CSS in app/globals.css with no extra CSS files", () => {
    const cssFiles = [
      ...findCssFiles(path.join(repoRoot, "app")),
      ...findCssFiles(path.join(repoRoot, "components")),
    ].toSorted();
    expect(cssFiles).toEqual(["app/globals.css"]);
  });
});
