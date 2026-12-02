// @vitest-environment node
import { pgTable } from "drizzle-orm/pg-core";
import { expect, it } from "vitest";
import fc from "fast-check";

import { json, jsonb } from "#/db/json";

// fix(db): read json and jsonb columns back as they were stored (#1087)
export const commits = ["2f186f714509be102d8266650c12eec4127a268a"] as const;

// A column built for the test only. Nothing is created in the database.
const probe = pgTable("json_column_probe", {
  asJson: json("as_json"),
  asJsonb: jsonb("as_jsonb"),
});

it("returns a json value unchanged after the driver has already parsed it", () => {
  fc.assert(
    fc.property(fc.jsonValue(), fc.constantFrom("json", "jsonb"), (value, kind) => {
      const column = kind === "json" ? probe.asJson : probe.asJsonb;
      const encoded = column.mapToDriverValue(value);
      expect(encoded).toBe(JSON.stringify(value));
      if (typeof encoded !== "string") throw new Error("The driver value is not JSON text");
      // node-postgres parses json and jsonb before Drizzle sees the value. Parsing again
      // turned the stored string "1" into the number 1.
      const parsed: unknown = JSON.parse(encoded);
      expect(column.mapFromDriverValue(parsed)).toEqual(parsed);
    }),
  );
});
