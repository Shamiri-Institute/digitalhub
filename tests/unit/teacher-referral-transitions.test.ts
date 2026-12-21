// @vitest-environment node
import { describe, expect, it } from "vitest";

import { TeacherReferralStatus } from "#/db/enums";
import { ActionError } from "#/lib/errors";
import {
  assertTransition,
  canTransition,
  type ReferralActor,
} from "#/lib/teacher-referrals/transitions";

const ALLOWED = new Set([
  "NEW > BRIEF_SENT by CLINICAL_LEAD",
  "NEW > SUBMITTED by TEACHER",
  "NEW > CONSENT_PENDING by TEACHER",
  "NEW > SELF_NAVIGATING by TEACHER",
  "BRIEF_SENT > SUBMITTED by TEACHER",
  "BRIEF_SENT > CONSENT_PENDING by TEACHER",
  "BRIEF_SENT > SELF_NAVIGATING by TEACHER",
  "BRIEF_SENT > CLOSED by TEACHER",
  "BRIEF_SENT > CLOSED by CLINICAL_LEAD",
  "BRIEF_SENT > CLOSED by CLINICAL_TEAM",
  "CONSENT_PENDING > SUBMITTED by TEACHER",
  "CONSENT_PENDING > CLOSED by TEACHER",
  "CONSENT_PENDING > CLOSED by CLINICAL_TEAM",
  "SELF_NAVIGATING > SUBMITTED by TEACHER",
  "SELF_NAVIGATING > CLOSED by TEACHER",
  "SELF_NAVIGATING > CLOSED by CLINICAL_TEAM",
  "SUBMITTED > ACCEPTED by CLINICAL_TEAM",
  "SUBMITTED > INFO_NEEDED by CLINICAL_TEAM",
  "SUBMITTED > CLOSED by CLINICAL_TEAM",
  "INFO_NEEDED > SUBMITTED by TEACHER",
  "INFO_NEEDED > CLOSED by TEACHER",
  "INFO_NEEDED > CLOSED by CLINICAL_TEAM",
  "ACCEPTED > FACILITY_ASSIGNED by CLINICAL_TEAM",
  "ACCEPTED > CLOSED by CLINICAL_TEAM",
  "FACILITY_ASSIGNED > APPOINTMENT_SET by CLINICAL_TEAM",
  "FACILITY_ASSIGNED > CLOSED by CLINICAL_TEAM",
  "APPOINTMENT_SET > SEEN by CLINICAL_TEAM",
  "APPOINTMENT_SET > DID_NOT_ATTEND by CLINICAL_TEAM",
  "APPOINTMENT_SET > IN_CARE by CLINICAL_TEAM",
  "APPOINTMENT_SET > REFERRED_ONWARD by CLINICAL_TEAM",
  "APPOINTMENT_SET > CARE_COMPLETED by CLINICAL_TEAM",
  "APPOINTMENT_SET > FACILITY_ASSIGNED by CLINICAL_TEAM",
  "APPOINTMENT_SET > CLOSED by CLINICAL_TEAM",
  "DID_NOT_ATTEND > ACCEPTED by TEACHER",
  "DID_NOT_ATTEND > CLOSED by TEACHER",
  "SEEN > DID_NOT_ATTEND by CLINICAL_TEAM",
  "SEEN > IN_CARE by CLINICAL_TEAM",
  "SEEN > REFERRED_ONWARD by CLINICAL_TEAM",
  "SEEN > CARE_COMPLETED by CLINICAL_TEAM",
  "SEEN > APPOINTMENT_SET by CLINICAL_TEAM",
  "SEEN > FACILITY_ASSIGNED by CLINICAL_TEAM",
  "SEEN > CLOSED by CLINICAL_TEAM",
  "DID_NOT_ATTEND > SEEN by CLINICAL_TEAM",
  "DID_NOT_ATTEND > IN_CARE by CLINICAL_TEAM",
  "DID_NOT_ATTEND > REFERRED_ONWARD by CLINICAL_TEAM",
  "DID_NOT_ATTEND > CARE_COMPLETED by CLINICAL_TEAM",
  "DID_NOT_ATTEND > APPOINTMENT_SET by CLINICAL_TEAM",
  "DID_NOT_ATTEND > FACILITY_ASSIGNED by CLINICAL_TEAM",
  "DID_NOT_ATTEND > CLOSED by CLINICAL_TEAM",
  "IN_CARE > SEEN by CLINICAL_TEAM",
  "IN_CARE > DID_NOT_ATTEND by CLINICAL_TEAM",
  "IN_CARE > REFERRED_ONWARD by CLINICAL_TEAM",
  "IN_CARE > CARE_COMPLETED by CLINICAL_TEAM",
  "IN_CARE > APPOINTMENT_SET by CLINICAL_TEAM",
  "IN_CARE > FACILITY_ASSIGNED by CLINICAL_TEAM",
  "IN_CARE > CLOSED by CLINICAL_TEAM",
  "REFERRED_ONWARD > SEEN by CLINICAL_TEAM",
  "REFERRED_ONWARD > DID_NOT_ATTEND by CLINICAL_TEAM",
  "REFERRED_ONWARD > IN_CARE by CLINICAL_TEAM",
  "REFERRED_ONWARD > CARE_COMPLETED by CLINICAL_TEAM",
  "REFERRED_ONWARD > APPOINTMENT_SET by CLINICAL_TEAM",
  "REFERRED_ONWARD > FACILITY_ASSIGNED by CLINICAL_TEAM",
  "REFERRED_ONWARD > CLOSED by CLINICAL_TEAM",
  "CARE_COMPLETED > SUBMITTED by TEACHER",
  "CARE_COMPLETED > CLOSED by TEACHER",
  "CARE_COMPLETED > CLOSED by CLINICAL_TEAM",
]);

const statuses = Object.values(TeacherReferralStatus);
const actors: ReferralActor[] = ["TEACHER", "CLINICAL_LEAD", "CLINICAL_TEAM"];
const moves = [null, ...statuses].flatMap((from) =>
  statuses.flatMap((to) =>
    actors.map((actor) => ({ from, to, actor, name: `${from ?? "NEW"} > ${to} by ${actor}` })),
  ),
);

describe("teacher referral transitions", () => {
  it.each(moves.filter((m) => ALLOWED.has(m.name)))("allows $name", ({ from, to, actor }) => {
    expect(canTransition(from, to, actor)).toBe(true);
    expect(() => assertTransition(from, to, actor)).not.toThrow();
  });

  it.each(moves.filter((m) => !ALLOWED.has(m.name)))("refuses $name", ({ from, to, actor }) => {
    expect(canTransition(from, to, actor)).toBe(false);
    expect(() => assertTransition(from, to, actor)).toThrow(ActionError);
  });

  it("lists only moves that exist", () => {
    const names = new Set(moves.map((m) => m.name));
    expect([...ALLOWED].filter((name) => !names.has(name))).toEqual([]);
  });
});
