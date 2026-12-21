import { describe, expect, it } from "vitest";

import type { ExportReferral } from "#/lib/teacher-referrals/clinical-queries";
import { referralCsv } from "#/lib/teacher-referrals/export";

const NOW = new Date("2026-12-18T12:00:00Z");

const referral: ExportReferral = {
  id: "ref_1",
  reference: "SHR-00001",
  studentId: "stu_1",
  schoolName: "Kisumu Girls, Upper",
  hubName: "Arsenal Hub",
  origin: "CLINICAL_LEAD",
  urgency: "EMERGENCY",
  service: "NOT_SURE",
  parentConsent: null,
  shaStatus: null,
  facilityName: '=HYPERLINK("x")',
  status: "CLOSED",
  closureOutcome: "FAMILY_DECLINED",
  enteredFromPaper: true,
  createdAt: new Date("2026-12-10T05:30:00Z"),
  submittedAt: new Date("2026-12-10T06:00:00Z"),
  acceptedAt: null,
  facilityAssignedAt: null,
  appointmentSetAt: null,
  firstSeenAt: null,
  careCompletedAt: null,
  closedAt: new Date("2026-12-12T06:00:00Z"),
  dueAt: new Date("2026-12-10T07:00:00Z"),
  infoRequestedAt: null,
  missedVisits: 0,
  rebooks: 0,
  reopenedAfterCare: false,
  facilityChanges: 0,
  selfNavigation: 0,
  supportRequests: 2,
  followUpDate: null,
  followUpAttendance: null,
  followUpRating: null,
};

describe("referralCsv", () => {
  it("writes one row per referral, in Kenya time, with empty cells for steps not reached", () => {
    const [header, row, end] = referralCsv([referral], NOW).split("\r\n");
    expect(end).toBe("");
    expect(header?.split(",").slice(0, 3)).toEqual(["Reference", "Referral ID", "Student ID"]);
    expect(row).toBe(
      [
        "SHR-00001",
        "ref_1",
        "stu_1",
        // A comma is quoted, and a cell that starts like a formula is made inert.
        '"Kisumu Girls, Upper"',
        "Arsenal Hub",
        "Clinical lead",
        "Emergency",
        "Not sure: the clinical team will advise",
        "",
        "",
        `"'=HYPERLINK(""x"")"`,
        "Closed",
        "Family declined",
        "2026-12-10 08:30",
        "Yes",
        "No",
        "2026-12-10 09:00",
        "",
        "",
        "",
        "",
        "",
        "2026-12-12 09:00",
        // Closed without a visit after its one-hour deadline.
        "No",
        "",
        "0",
        "0",
        "0",
        "No",
        "2",
        "",
        "",
        "",
      ].join(","),
    );
  });

  it("leaves deadline met blank while it can still be met", () => {
    const open = {
      ...referral,
      status: "ACCEPTED" as const,
      closedAt: null,
      dueAt: new Date("2026-12-19T00:00:00Z"),
    };
    const [header, row] = referralCsv([open], NOW).split("\r\n");
    const at = header?.split(",").indexOf("Deadline met") ?? -1;
    expect(row?.split(",")[at + 1]).toBe("");
  });
});
