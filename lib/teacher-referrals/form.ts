import { isValid, parseISO, subYears } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { z } from "zod";

import {
  enumValues,
  ParentConsent,
  ReferralService,
  ReferralUrgency,
  ShaStatus,
  TeacherReferralStatus,
} from "#/db/enums";
import { SCHOOL_TIME_ZONE } from "#/lib/schedule-view";

// What a teacher can tick under "What you noticed". The codes are stored in teacher_referrals.signs.
export const REFERRAL_SIGN_GROUPS = [
  {
    label: "Behaviour",
    danger: false,
    signs: {
      WITHDRAWING: "Withdrawing from friends",
      FALLING_MARKS: "Falling marks",
      MISSING_CLASS: "Missing class or prep",
      OUTBURSTS: "Outbursts or fights",
      SLEEPING_IN_CLASS: "Sleeping in class",
      SUBSTANCE_USE: "Alcohol or drug use",
    },
  },
  {
    label: "Feelings",
    danger: false,
    signs: {
      CONSTANT_SADNESS: "Constant sadness or crying",
      HOPELESSNESS: "Hopelessness",
      CONSTANT_WORRY: "Worry that does not stop",
      IRRITABILITY: "Irritability",
      SAYS_A_BURDEN: "Says they are a burden",
    },
  },
  {
    label: "Body",
    danger: false,
    signs: {
      UNEXPLAINED_PAIN: "Headaches or stomach aches, no medical cause",
      TIREDNESS: "Tiredness",
      POOR_HYGIENE: "Poor hygiene",
      NOT_EATING: "Not eating",
    },
  },
  {
    label: "Danger signs (Emergency)",
    danger: true,
    signs: {
      WANTS_TO_DIE: "Talking about wanting to die",
      PLAN_OR_MEANS: "Plan or means (pills, poison, rope)",
      SELF_INJURY: "Fresh or deep self-injury",
      VOICES_OR_CONFUSION: "Hearing voices or severe confusion",
      THREATENING_OTHERS: "Threatening or attacking others",
      UNSAFE_AT_HOME: "Abuse happening now or afraid to go home",
      COLLAPSE_OR_INTOXICATION: "Collapse, seizure or heavy intoxication",
    },
  },
] as const;

type SignGroup = (typeof REFERRAL_SIGN_GROUPS)[number];
// Generic so it distributes over the groups: keyof on the union would keep only shared keys.
type SignsOf<G> = G extends { signs: infer Signs } ? keyof Signs : never;
export type ReferralSign = SignsOf<SignGroup>;

const ALL_SIGNS = REFERRAL_SIGN_GROUPS.flatMap((g) => Object.keys(g.signs)) as [
  ReferralSign,
  ...ReferralSign[],
];
export const isReferralSign = (code: string): code is ReferralSign =>
  (ALL_SIGNS as readonly string[]).includes(code);
const DANGER_SIGNS = new Set<string>(
  REFERRAL_SIGN_GROUPS.filter((g) => g.danger).flatMap((g) => Object.keys(g.signs)),
);

/** Any danger sign, or a sexual assault in the last 72 hours, makes a referral an Emergency. */
export function mustBeEmergency(values: { signs: readonly string[]; sexualAssault72h: boolean }) {
  return values.sexualAssault72h || values.signs.some((sign) => DANGER_SIGNS.has(sign));
}

/** How soon each urgency must be seen, and when to choose it. */
export const URGENCY_GUIDE: Record<ReferralUrgency, { due: string; hint: string }> = {
  EMERGENCY: {
    due: "Seen within the hour",
    hint: "Any danger sign: suicide attempt or plan, recent sexual assault, severe confusion, violence, collapse",
  },
  URGENT: {
    due: "Seen within 72 hours",
    hint: "Thoughts of suicide without a plan, repeated self-harm, abuse disclosed but the student is safe today",
  },
  PRIORITY: {
    due: "Seen within 7 days",
    hint: "Low mood, worry or behaviour change for two weeks or more, affecting school work",
  },
  ROUTINE: {
    due: "Seen within 30 days",
    hint: "A long-standing difficulty that needs a specialist check but is not getting worse",
  },
};

/** Days from today to the follow-up date the form suggests for each urgency. */
export const FOLLOW_UP_DAYS: Record<ReferralUrgency, number> = {
  EMERGENCY: 1,
  URGENT: 3,
  PRIORITY: 7,
  ROUTINE: 14,
};

/** A real calendar date written as yyyy-MM-dd: "2026-02-30" and a five-digit year are not. */
export function isCalendarDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && isValid(parseISO(value));
}

export const kenyaDate = (date: Date) => formatInTimeZone(date, SCHOOL_TIME_ZONE, "yyyy-MM-dd");
const dateOnly = z.string().refine(isCalendarDate, { error: "Choose a date.", abort: true });
// Accepts null too: the form submits the parsed values, and the server parses them again.
const optionalText = z
  .string()
  .trim()
  .nullable()
  .transform((v) => v || null);

export const NewReferralSchema = z
  .object({
    studentId: z.string().min(1, "Choose the student."),
    boarding: z.boolean().nullable(),
    guardianContact: optionalText,
    signs: z.array(z.enum(ALL_SIGNS)),
    concernNote: optionalText,
    askedAboutSuicide: z.boolean(),
    urgency: z.enum(enumValues(ReferralUrgency), { error: "Choose how urgent it is." }),
    abuseConcern: z.boolean(),
    reportedToPrincipal: z.boolean(),
    sexualAssault72h: z.boolean(),
    service: z.enum(enumValues(ReferralService)),
    principalApproved: z.boolean(),
    studentAssent: z.boolean(),
    parentConsent: z.enum(enumValues(ParentConsent), {
      error: "Record the parent or guardian consent.",
    }),
    consentWitness: optionalText,
    shaStatus: z.enum(enumValues(ShaStatus), { error: "Record the SHA registration status." }),
    followUpDate: dateOnly,
    escort: optionalText,
    selfNavigating: z.boolean(),
    selfNavReason: optionalText,
    selfNavAgreed: z.boolean(),
    enteredFromPaper: z.boolean(),
    paperDate: dateOnly.nullable(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    const emergency = v.urgency === "EMERGENCY";
    const now = new Date();
    const today = kenyaDate(now);
    if (v.signs.length === 0 && !v.concernNote) {
      issue("concernNote", "Tick what you noticed or describe it in your own words.");
    }
    if (mustBeEmergency(v) && !emergency) {
      issue("urgency", "A danger sign or a recent sexual assault makes this an Emergency.");
    }
    if (v.sexualAssault72h && v.service !== "GBV_POST_RAPE_CARE") {
      issue("service", "After a sexual assault, the service is GBV and post-rape care.");
    }
    if (v.sexualAssault72h && !v.abuseConcern) {
      issue("abuseConcern", "Tick the child protection box for a sexual assault.");
    }
    if (v.parentConsent === "PARENT_MAY_HARM" && !v.abuseConcern) {
      issue(
        "abuseConcern",
        "Tick the child protection box when the parent may be the cause of harm.",
      );
    }
    if (v.abuseConcern && !v.reportedToPrincipal && !emergency) {
      issue(
        "reportedToPrincipal",
        "Tell the principal or the Children's Officer today, then tick this.",
      );
    }
    // When the principal is the concern, the Children's Officer is told in their place.
    const childrensOfficerTold = v.abuseConcern && v.reportedToPrincipal;
    if (!v.principalApproved && !emergency && !childrensOfficerTold) {
      issue("principalApproved", "Confirm the principal has approved, or will be told today.");
    }
    if (v.parentConsent !== "NOT_YET" && !v.studentAssent && !emergency) {
      issue("studentAssent", "Explain the referral to the student and record their agreement.");
    }
    if (v.parentConsent === "PHONE_WITNESSED" && !v.consentWitness) {
      issue("consentWitness", "Add the name of the witness to the phone consent.");
    }
    if (v.selfNavigating && emergency) {
      issue(
        "selfNavigating",
        "An emergency cannot be left to the student. Send it to the clinical team.",
      );
    }
    if (v.selfNavigating && v.abuseConcern && !emergency) {
      issue(
        "selfNavigating",
        "A child protection case cannot be left to the student. Send it to the clinical team.",
      );
    }
    if (v.selfNavigating && v.parentConsent === "NOT_YET" && !emergency && !v.abuseConcern) {
      issue(
        "selfNavigating",
        "Record the parent's consent first. Without it, the referral waits as consent pending.",
      );
    }
    if (v.signs.includes("UNSAFE_AT_HOME") && !v.abuseConcern) {
      issue("abuseConcern", "Tick the child protection box when abuse is happening now.");
    }
    if (v.selfNavigating && !v.selfNavAgreed) {
      issue("selfNavAgreed", "Agree it with the student first.");
    }
    if (v.followUpDate < today) {
      issue("followUpDate", "Choose a follow-up date from today on.");
    }
    if (v.enteredFromPaper) {
      if (!v.paperDate) {
        issue("paperDate", "Add the date on the paper form.");
      } else if (v.paperDate > today) {
        issue("paperDate", "The date on the paper form is in the future.");
      } else if (v.paperDate < kenyaDate(subYears(now, 1))) {
        issue("paperDate", "Check the date: a paper form over a year old cannot be entered.");
      }
    }
  })
  // An answer to a question that no longer applies is not kept.
  .transform((v) => ({
    ...v,
    reportedToPrincipal: v.abuseConcern && v.reportedToPrincipal,
    consentWitness: v.parentConsent === "PHONE_WITNESSED" ? v.consentWitness : null,
    selfNavReason: v.selfNavigating ? v.selfNavReason : null,
  }));

export type NewReferralInput = z.input<typeof NewReferralSchema>;
export type NewReferral = z.output<typeof NewReferralSchema>;

/**
 * The status a teacher's new referral starts in. Missing parent consent holds a referral back,
 * but never an emergency or a child protection case.
 */
export function initialStatus(
  v: Pick<NewReferral, "selfNavigating" | "parentConsent" | "urgency" | "abuseConcern">,
) {
  if (v.selfNavigating) return TeacherReferralStatus.SELF_NAVIGATING;
  if (v.parentConsent === "NOT_YET" && v.urgency !== "EMERGENCY" && !v.abuseConcern) {
    return TeacherReferralStatus.CONSENT_PENDING;
  }
  return TeacherReferralStatus.SUBMITTED;
}

/**
 * When a referral copied from a paper form happened. The form carries a date but no time: it is
 * taken as 08:00 in Kenya on that day, or now if that is still to come today.
 */
export function paperFormTime(date: string, now: Date) {
  const at = new Date(`${date}T08:00:00+03:00`);
  return at < now ? at : now;
}
