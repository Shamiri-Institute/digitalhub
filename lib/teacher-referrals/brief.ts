import { TEACHER_REFERRAL_STATUS_LABELS, type TeacherReferralStatus } from "#/db/enums";

// A clinical lead escalates one of their cases to the school's teacher with a handoff brief. The
// case keeps its status and holder: the referral linked to it shows on the case as a tag.

export const openReferralError = (reference: string) =>
  `This student already has an open referral, ${reference}.`;

export const NO_ACTIVE_TEACHER = "The school has no teacher on the platform. Add one first.";

/**
 * Why the lead cannot escalate the case now, or null when they can. The button and the action ask
 * the same: a terminated case, a school archived or dropped out (its teacher cannot sign in), a
 * student off the register, an open referral, or no teacher on the platform.
 */
export function briefBlocker(facts: {
  caseTerminated: boolean;
  onRegister: boolean;
  schoolActive: boolean;
  openReferral: string | null;
  schoolHasTeacher: boolean;
}): string | null {
  if (facts.caseTerminated) return "This case is terminated.";
  if (!facts.schoolActive) return "This school is no longer on the programme.";
  if (!facts.onRegister) return "This student is no longer on the school's register.";
  if (facts.openReferral) return openReferralError(facts.openReferral);
  if (!facts.schoolHasTeacher) return NO_ACTIVE_TEACHER;
  return null;
}

/**
 * Why the teacher can no longer confirm a brief, or null. What the lead checked when sending it
 * may have changed: the lead then withdraws it, as the teacher may not be able to sign in.
 */
export function confirmBlocker(facts: {
  caseTerminated: boolean;
  onRegister: boolean;
  schoolActive: boolean;
}): string | null {
  const reason = facts.caseTerminated
    ? "Shamiri has closed this case"
    : !facts.schoolActive
      ? "The school is no longer on the programme"
      : !facts.onRegister
        ? "This student is no longer on the school's register"
        : null;
  return (
    reason &&
    `${reason}, so the brief can no longer be confirmed. Shamiri's clinical lead will withdraw it.`
  );
}

/** The tag a case shows for the referral linked to it: the open one, else the latest closed. */
export function referralTag(status: TeacherReferralStatus) {
  return status === "CLOSED"
    ? "Referral closed"
    : `Referral: ${TEACHER_REFERRAL_STATUS_LABELS[status]}`;
}
