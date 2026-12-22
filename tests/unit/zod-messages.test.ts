// @vitest-environment node
import { describe, expect, it } from "vitest";
import { z } from "zod";

import "#/lib/zod-messages";

describe("zod messages", () => {
  it("says a missing value is required instead of naming types", () => {
    const result = z.object({ email: z.string(), county: z.enum(["Nairobi"]) }).safeParse({});
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      "This field is required",
      "This field is required",
    ]);
  });

  it("keeps a schema's own message and other type errors", () => {
    const schema = z.object({
      name: z.string({ error: "Please enter a name" }),
      age: z.number(),
    });
    const result = schema.safeParse({ age: "ten" });
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      "Please enter a name",
      "Invalid input: expected number, received string",
    ]);
  });
});
