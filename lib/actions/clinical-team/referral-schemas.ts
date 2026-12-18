import { z } from "zod";

import { enumValues, ReferralClosureOutcome } from "#/db/enums";

const text = (error: string) => z.string({ error }).trim().min(1, { error });
const optionalText = z
  .string()
  .trim()
  .nullable()
  .transform((value) => value || null);

export const FACILITY_HOW = [
  "Called the facility",
  "Called and sent the referral form",
  "Health worker or CHP to escort",
  "Other",
] as const;

export const FACILITY_CHANGE_REASONS = [
  "The facility could not see the student in time",
  "The service is not offered",
  "Closer to the student's home",
  "Other",
] as const;

export const AskForInformationSchema = z.object({
  request: text("Write what you need from the school."),
});

export const AssignFacilitySchema = z.object({
  facilityId: text("Choose a facility."),
  how: z.enum(FACILITY_HOW, { error: "Choose how you referred." }),
  contactPerson: text("Write who you spoke to at the facility."),
  reason: z.enum(FACILITY_CHANGE_REASONS).nullable(),
});

// The browser turns the datetime-local value into an instant in the viewer's own time zone.
export const AppointmentSchema = z.object({
  at: z.iso.datetime({ offset: true, error: "Set the date and time." }),
  with: optionalText,
  bring: optionalText,
});

export const STAGES = [
  "SEEN",
  "DID_NOT_ATTEND",
  "IN_CARE",
  "REFERRED_ONWARD",
  "CARE_COMPLETED",
] as const;

export const StageSchema = z
  .object({
    stage: z.enum(STAGES, { error: "Choose a stage." }),
    referredOnwardTo: optionalText,
    nextStep: optionalText,
    schoolSupport: optionalText,
  })
  .superRefine((value, ctx) => {
    if (value.stage === "REFERRED_ONWARD" && !value.referredOnwardTo) {
      ctx.addIssue({
        code: "custom",
        path: ["referredOnwardTo"],
        message: "Write where the student was referred.",
      });
    }
    if (value.stage === "CARE_COMPLETED" && !value.nextStep) {
      ctx.addIssue({
        code: "custom",
        path: ["nextStep"],
        message: "Write the next step for the school.",
      });
    }
  });

export const CoordinationNoteSchema = z.object({
  text: text("Write the note.").max(2000, { error: "Keep the note under 2,000 characters." }),
});

export type AskForInformation = z.infer<typeof AskForInformationSchema>;
export type AssignFacility = z.infer<typeof AssignFacilitySchema>;
export type Appointment = z.infer<typeof AppointmentSchema>;
export type Stage = z.infer<typeof StageSchema>;
export type CoordinationNote = z.infer<typeof CoordinationNoteSchema>;

export const CloseReferralSchema = z.object({
  outcome: z.enum(enumValues(ReferralClosureOutcome), { error: "Choose the outcome." }),
});

export type CloseReferral = z.infer<typeof CloseReferralSchema>;
