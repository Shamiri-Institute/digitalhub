import { z } from "zod";

import { enumValues, ReferralClosureOutcome, SchoolAttendance, ShaStatus } from "#/db/enums";
import { SUPPORT_REASONS, type SupportReason } from "#/lib/teacher-referrals/follow-through";
import { isCalendarDate, kenyaDate } from "#/lib/teacher-referrals/form";

// The form submits the parsed values and the server parses them again, so every schema accepts
// its own output.

const MAX_TEXT = 2000;
const text = (error: string) =>
  z
    .string({ error })
    .trim()
    .min(1, { error })
    .max(MAX_TEXT, { error: "Keep it under 2,000 characters." });
const optionalText = z
  .string()
  .trim()
  .max(MAX_TEXT, { error: "Keep it under 2,000 characters." })
  .nullable()
  .transform((value) => value || null);
const dateOnly = z.string().refine(isCalendarDate, { error: "Choose a date.", abort: true });

// A parent who refused or could not be reached keeps the referral pending: it is not consent.
export const CONSENT_GIVEN = ["WRITTEN", "PHONE_WITNESSED", "PARENT_MAY_HARM"] as const;

export const RecordConsentSchema = z
  .object({
    parentConsent: z.enum(CONSENT_GIVEN, { error: "Record the parent or guardian consent." }),
    consentWitness: optionalText,
    studentAssent: z.boolean(),
    reportedToPrincipal: z.boolean(),
    shaStatus: z.enum(enumValues(ShaStatus), { error: "Record the SHA registration status." }),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (v.parentConsent === "PHONE_WITNESSED" && !v.consentWitness) {
      issue("consentWitness", "Add the name of the witness to the phone consent.");
    }
    if (!v.studentAssent) {
      issue("studentAssent", "Explain the referral to the student and record their agreement.");
    }
    if (v.parentConsent === "PARENT_MAY_HARM" && !v.reportedToPrincipal) {
      issue(
        "reportedToPrincipal",
        "Tell the principal or the Children's Officer today, then tick this.",
      );
    }
  })
  .transform((v) => ({
    ...v,
    consentWitness: v.parentConsent === "PHONE_WITNESSED" ? v.consentWitness : null,
    reportedToPrincipal: v.parentConsent === "PARENT_MAY_HARM" && v.reportedToPrincipal,
  }));

export const ReplySchema = z.object({ reply: text("Write your reply.") });

export const RebookSchema = z.object({
  reason: text("Say why the visit was missed and what has been solved."),
});

/** A student who went on their own has nobody else following them up. */
export const NEXT_DATE_NEEDED =
  "Set the next follow-up date. You follow this student until you close the referral.";

export const FOLLOW_UP_TYPES = ["CHECK_IN", "VISIT_DAY", "DAY_30", "DAY_90"] as const;
export const YES_NO_UNSURE = ["YES", "NO", "NOT_SURE"] as const;
export const RATINGS = ["1", "2", "3", "4", "5"] as const;

// What the teacher sees at school. Every answer but the type and date can be left out.
const schoolCheck = {
  schoolAttendance: z.enum(enumValues(SchoolAttendance)).nullable(),
  studentRating: z.enum(RATINGS).nullable(),
  note: optionalText,
};

export const LogFollowUpSchema = z
  .object({
    type: z.enum(FOLLOW_UP_TYPES, { error: "Choose the kind of follow-up." }),
    date: dateOnly,
    // In care, for a referral the clinical team arranged; seen, for a student who went alone.
    stillInCare: z.enum(YES_NO_UNSURE).nullable(),
    seenAtFacility: z.enum(["YES", "NOT_YET"]).nullable(),
    ...schoolCheck,
    worried: z.boolean(),
    nextFollowUpDate: dateOnly.nullable(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    const today = kenyaDate(new Date());
    if (v.date > today) issue("date", "The follow-up date is in the future.");
    if (v.nextFollowUpDate !== null && v.nextFollowUpDate <= today) {
      issue("nextFollowUpDate", "Choose a date after today, or leave it empty.");
    }
    if (v.worried && !v.note) issue("note", "Say what worries you, so the clinical team can act.");
  });

export const CloseReferralSchema = z.object({
  outcome: z.enum(enumValues(ReferralClosureOutcome), { error: "Choose the outcome." }),
  ...schoolCheck,
  confirmed: z.boolean().refine(Boolean, {
    error: "Confirm the outcome is recorded and the student knows they can come back.",
  }),
});

export const RequestSupportSchema = z.object({
  reason: z.enum(Object.keys(SUPPORT_REASONS) as [SupportReason, ...SupportReason[]], {
    error: "Choose why you need Shamiri's help.",
  }),
  note: text("Say what is happening."),
});

export type RecordConsentInput = z.input<typeof RecordConsentSchema>;
export type RecordConsent = z.output<typeof RecordConsentSchema>;
export type Reply = z.infer<typeof ReplySchema>;
export type Rebook = z.infer<typeof RebookSchema>;
export type LogFollowUp = z.infer<typeof LogFollowUpSchema>;
export type CloseReferral = z.infer<typeof CloseReferralSchema>;
export type RequestSupport = z.infer<typeof RequestSupportSchema>;

export const EscalateNoteSchema = z.object({
  note: text("Say what is happening now."),
});
export type EscalateNote = z.infer<typeof EscalateNoteSchema>;
