// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import fc from "fast-check";

import { EditSchoolSchema } from "#/app/(platform)/hc/schemas";
import { BOARDING_DAY_TYPES } from "#/lib/app-constants/constants";

// fix(db): normalize schools.boarding_day and constrain it (#974)
export const commits = ["0771dff51419b97ca08e09a3651d8cdb6957b620"] as const;

it("allows only Day, Boarding and Both, in the form and in the database check", () => {
  const source = readFileSync(path.resolve(import.meta.dirname, "../../../db/schema.ts"), "utf8");
  const line = source.split("\n").find((row) => row.includes("schools_boarding_day_check"));
  const allowed = [...(line ?? "").matchAll(/'([^']+)'/g)].map((match) => match[1]);
  expect(allowed).toEqual([...BOARDING_DAY_TYPES]);

  const field = EditSchoolSchema.shape.boardingDay;
  expect(EditSchoolSchema.safeParse({ schoolName: "Hill School" }).success).toBe(true);
  fc.assert(
    fc.property(fc.oneof(fc.string(), fc.constantFrom(...BOARDING_DAY_TYPES)), (value) => {
      const listed = (BOARDING_DAY_TYPES as readonly string[]).includes(value);
      expect(field.safeParse(value).success).toBe(listed);
    }),
  );
});
