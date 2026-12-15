import { isValidPhoneNumber } from "libphonenumber-js";
import { z } from "zod";

import { enumValues, FacilityOwnership, FacilityService } from "#/db/enums";
import { KENYAN_COUNTIES } from "#/lib/app-constants/constants";
import { stringValidation } from "#/lib/utils";

const counties = new Set<string>(KENYAN_COUNTIES.map((county) => county.name));

const kenyanPhone = (value: string) => isValidPhoneNumber(value, "KE");

const optionalText = z.string().trim().max(255, { error: "This is too long" });

// The two emergency fields are read only once both parsed, whatever else on the form is wrong.
const emergencyFieldsParsed = ({ issues }: { issues: { path?: PropertyKey[] }[] }) =>
  !issues.some(({ path }) => path?.[0] === "handlesEmergencies" || path?.[0] === "emergencyPhone");

/** Empty strings stand for a blank optional field; the action stores them as null. */
export const FacilityDetailsSchema = z
  .object({
    hubId: stringValidation("Please pick a hub"),
    name: stringValidation("Please enter the facility's name").max(255, {
      error: "The name is too long",
    }),
    county: z.string().refine((county) => county === "" || counties.has(county), {
      error: "Please pick a county",
    }),
    subCounty: optionalText,
    level: z.number().int().min(2).max(6).nullable(),
    ownership: z.enum(enumValues(FacilityOwnership), { error: "Please pick the ownership" }),
    address: optionalText,
    hours: optionalText,
    services: z.array(z.enum(enumValues(FacilityService))),
    mentalHealthContactName: stringValidation("Please enter the contact's name").max(255, {
      error: "The name is too long",
    }),
    mentalHealthContactPhone: z.string().trim().refine(kenyanPhone, {
      error: "Please enter a valid Kenyan phone number",
    }),
    mentalHealthContactEmail: z
      .string()
      .trim()
      .toLowerCase()
      .refine((email) => email === "" || z.email().safeParse(email).success, {
        error: "Please enter a valid email.",
      }),
    handlesEmergencies: z.boolean(),
    emergencyPhone: z.string().trim(),
  })
  .refine((facility) => !facility.handlesEmergencies || facility.emergencyPhone !== "", {
    path: ["emergencyPhone"],
    error: "Please enter the emergency phone number",
    when: emergencyFieldsParsed,
  })
  .refine(
    (facility) =>
      !facility.handlesEmergencies ||
      facility.emergencyPhone === "" ||
      kenyanPhone(facility.emergencyPhone),
    {
      path: ["emergencyPhone"],
      error: "Please enter a valid Kenyan phone number",
      when: emergencyFieldsParsed,
    },
  );

export type FacilityDetails = z.infer<typeof FacilityDetailsSchema>;
