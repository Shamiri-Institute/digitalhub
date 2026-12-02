// @vitest-environment node
import { expect, it } from "vitest";
import fc from "fast-check";

import {
  AddNewSupervisorSchema,
  EditSupervisorSchema,
  FellowDetailsSchema,
  SubmitComplaintSchema,
} from "#/app/(platform)/hc/schemas";
import { COMPLAINT_TYPES } from "#/lib/app-constants/constants";

// fix(supervisors): complaint types, dead drop-out items, lowercase login emails (#959)
export const commits = ["1b54a3ef266823382339d44716bda44744abb393"] as const;

const email = fc
  .tuple(
    fc.stringMatching(/^[a-z][a-z0-9]{0,10}$/),
    fc.stringMatching(/^[a-z][a-z0-9]{0,10}$/),
    fc.constantFrom("com", "org", "ke"),
  )
  .map(([local, domain, tld]) => `${local}@${domain}.${tld}`);

const emailFields = [
  AddNewSupervisorSchema.shape.personalEmail,
  EditSupervisorSchema.shape.personalEmail,
  FellowDetailsSchema.shape.fellowEmail,
];

it("stores a login email trimmed and in lowercase, and rejects a value that is not an email", () => {
  fc.assert(
    fc.property(email, fc.boolean(), fc.stringMatching(/^[ \t]{0,2}$/), (address, upper, space) => {
      const typed = `${space}${upper ? address.toUpperCase() : address}${space}`;
      for (const field of emailFields) {
        expect(field.parse(typed)).toBe(address);
      }
    }),
  );
  fc.assert(
    fc.property(
      fc.string().filter((value) => !value.includes("@")),
      (value) => {
        expect(emailFields[0]?.safeParse(value).success).toBe(false);
      },
    ),
  );
});

it("accepts only the complaint types, not a dropout reason or any other string", () => {
  const complaint = SubmitComplaintSchema.shape.complaint;
  fc.assert(
    fc.property(fc.oneof(fc.string(), fc.constantFrom(...COMPLAINT_TYPES)), (value) => {
      const allowed = (COMPLAINT_TYPES as readonly string[]).includes(value);
      expect(complaint.safeParse(value).success).toBe(allowed);
    }),
  );
});
