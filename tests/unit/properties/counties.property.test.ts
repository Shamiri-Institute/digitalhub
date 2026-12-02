// @vitest-environment node
import { expect, it } from "vitest";
import fc from "fast-check";

import { KENYAN_COUNTIES } from "#/lib/app-constants/constants";

// fix(data): trim stray spaces from counties and sub-counties (#964)
export const commits = ["e8b347aebb814940d44cc5b00bc13e9c02f8c557"] as const;

const county = fc.constantFrom(...KENYAN_COUNTIES);

it("keeps every county and sub-county trimmed, non-empty and unique within its county", () => {
  fc.assert(
    fc.property(county, (row) => {
      expect(row.name).toBe(row.name.trim());
      expect(row.name.length).toBeGreaterThan(0);
      const subCounties = row.sub_counties.map((name) => name.trim().toLowerCase());
      expect(new Set(subCounties).size).toBe(subCounties.length);
      for (const name of row.sub_counties) {
        expect(name).toBe(name.trim());
        expect(name.length).toBeGreaterThan(0);
      }
    }),
  );
});
