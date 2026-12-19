import { z } from "zod";

import { enumValues, ReferralService } from "#/db/enums";

// The form submits the parsed values and the server parses them again, so the schema accepts its
// own output.

const MAX_TEXT = 2000;
const tooLong = { error: "Keep it under 2,000 characters." };
const text = (error: string) => z.string({ error }).trim().min(1, { error }).max(MAX_TEXT, tooLong);
const optionalText = z
  .string()
  .trim()
  .max(MAX_TEXT, tooLong)
  .nullable()
  .transform((value) => value || null);

/**
 * A brief waits for the teacher to confirm it, so it is never an emergency: the lead acts on an
 * emergency directly.
 */
export const BRIEF_URGENCIES = ["URGENT", "PRIORITY", "ROUTINE"] as const;

export const ReferralBriefSchema = z.object({
  caseId: z.string().min(1),
  service: z.enum(enumValues(ReferralService), { error: "Choose the service." }),
  urgency: z.enum(BRIEF_URGENCIES, { error: "Choose how urgent it is." }),
  guardianContact: optionalText,
  parentScript: text("Say what to tell the parent."),
  studentScript: text("Say what to tell the student."),
  warningSigns: text("List the warning signs to watch for."),
  doNotDisclose: optionalText,
  practicalNotes: optionalText,
  clinicalNote: optionalText,
});

export type ReferralBriefInput = z.input<typeof ReferralBriefSchema>;
export type ReferralBrief = z.output<typeof ReferralBriefSchema>;
