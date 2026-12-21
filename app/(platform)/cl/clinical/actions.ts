"use server";

import { eq } from "drizzle-orm";
import { currentClinicalLead } from "#/app/auth";
import { db } from "#/db/client";
import { latestRisk } from "#/lib/actions/clinical/cases";
import { hub } from "#/db/schema";
import {
  type CaseNotesResult,
  fetchClinicalCasesChartData,
  fetchClinicalCasesList,
  type HubClinicalCases,
} from "#/lib/actions/clinical/cases";
import { DISPLAY_DATE } from "#/lib/date-utils";
import { caseEscalations } from "#/lib/teacher-referrals/case-referral";
import { format } from "date-fns";

export type { CaseNotesResult, HubClinicalCases };

export async function getClinicalCasesData() {
  const clinicalLead = await currentClinicalLead();
  if (!clinicalLead) throw new Error("Unauthorized");

  return fetchClinicalCasesChartData({
    hubId: clinicalLead.profile.assignedHubId,
    clinicalLeadId: clinicalLead.profile.id,
  });
}

export async function getClinicalCasesInHub(): Promise<HubClinicalCases[]> {
  const clinicalLead = await currentClinicalLead();
  if (!clinicalLead) throw new Error("Unauthorized");

  return fetchClinicalCasesList(
    { hubId: clinicalLead.profile.assignedHubId, clinicalLeadId: clinicalLead.profile.id },
    clinicalLead.profile.id,
  );
}

export async function getSchoolsInClinicalLeadHub() {
  const clinicalLead = await currentClinicalLead();
  const projectId = clinicalLead?.profile.assignedHub?.projectId;
  if (!clinicalLead || !projectId) {
    throw new Error("Hub has no project");
  }
  const hubId = clinicalLead.profile.assignedHubId;
  const projectHubIds = db.select({ id: hub.id }).from(hub).where(eq(hub.projectId, projectId));

  const [schools, supervisorsInHub, fellowsInProject, hubs] = await Promise.all([
    db.query.school.findMany({
      where: (s, { eq }) => eq(s.hubId, hubId),
      with: {
        students: { columns: { id: true, studentName: true } },
        interventionSessions: {
          columns: { id: true },
          with: { session: { columns: { sessionName: true, sessionLabel: true } } },
        },
      },
    }),
    db.query.supervisor.findMany({
      where: (s, { eq }) => eq(s.hubId, hubId),
      columns: { id: true, supervisorName: true },
    }),
    db.query.fellow.findMany({
      where: (f, { inArray }) => inArray(f.hubId, projectHubIds),
      columns: { id: true, fellowName: true, hubId: true },
    }),
    db.query.hub.findMany({
      where: (h, { eq }) => eq(h.projectId, projectId),
      columns: { id: true, hubName: true },
    }),
  ]);

  return {
    schools,
    supervisorsInHub,
    fellowsInProject,
    currentClinicalLeadId: clinicalLead.profile.id,
    hubs,
  };
}

export type ClinicalLeadCasesType = Awaited<
  ReturnType<typeof getClinicalCasesCreatedByClinicalLead>
>[number];

export async function getClinicalCasesCreatedByClinicalLead() {
  const clinicalLead = await currentClinicalLead();
  if (!clinicalLead) throw new Error("Unauthorized");
  const clinicalLeadId = clinicalLead.profile.id;

  const cases = await db.query.clinicalScreeningInfo.findMany({
    where: (c, { eq }) => eq(c.clinicalLeadId, clinicalLeadId),
    orderBy: (c, { desc }) => [desc(c.createdAt), desc(c.id)],
    with: {
      student: {
        columns: {
          id: true,
          studentName: true,
          visibleId: true,
          admissionNumber: true,
          age: true,
          gender: true,
          form: true,
          stream: true,
        },
        with: {
          school: { columns: { schoolName: true } },
          assignedGroup: { columns: { groupName: true } },
        },
      },
      sessions: {
        with: { clinicalCaseNotes: { columns: { riskLevel: true, createdAt: true } } },
      },
      followUptreatmentPlan: true,
      referredFromSupervisor: { columns: { supervisorName: true } },
    },
  });
  const escalations = await caseEscalations(cases.map((c) => c.id));

  return cases.map((caseInfo) => {
    const age = caseInfo.student?.age ? `${caseInfo.student.age} yrs` : "N/A";

    const formattedSessions = caseInfo.sessions.map((session) => ({
      sessionId: session.id,
      session: session.session,
      sessionDate: format(session.date, DISPLAY_DATE),
      attendanceStatus: session.attendanceStatus,
    }));

    return {
      id: caseInfo.id,
      school: caseInfo.student?.school?.schoolName,
      pseudonym: caseInfo.pseudonym || "Anonymous",
      dateAdded: format(caseInfo.createdAt, DISPLAY_DATE),
      caseStatus: caseInfo.caseStatus,
      ...latestRisk(caseInfo.sessions, caseInfo),
      age,
      referralFrom:
        caseInfo.referredFromSupervisor?.supervisorName ||
        caseInfo.referredFromSpecified ||
        caseInfo.initialReferredFromSpecified ||
        "Unknown",
      hubId: clinicalLead.profile.assignedHubId,
      flagged: caseInfo.flagged,
      flaggedReason: caseInfo.flaggedReason,
      sessionAttendanceHistory: formattedSessions,
      student: caseInfo.student,
      emergencyPresentingIssuesBaseline: caseInfo.emergencyPresentingIssuesBaseline,
      generalPresentingIssuesBaseline: caseInfo.generalPresentingIssuesBaseline,
      emergencyPresentingIssuesEndpoint: caseInfo.emergencyPresentingIssuesEndpoint,
      generalPresentingIssuesEndpoint: caseInfo.generalPresentingIssuesEndpoint,
      generalPresentingIssuesOtherSpecifiedBaseline:
        caseInfo.generalPresentingIssuesOtherSpecifiedBaseline,
      generalPresentingIssuesOtherSpecifiedEndpoint:
        caseInfo.generalPresentingIssuesOtherSpecifiedEndpoint,
      clinicalSessionAttendance: caseInfo.sessions,
      currentSupervisorId: caseInfo.currentSupervisorId,
      clinicalLeadId: caseInfo.clinicalLeadId,
      role: "CLINICAL_LEAD",
      treatmentPlanUploaded: !!caseInfo.followUptreatmentPlan,
      referralStatus: escalations.get(caseInfo.id)?.referralStatus ?? null,
      briefBlocker: escalations.get(caseInfo.id)?.briefBlocker ?? null,
      pendingBrief: escalations.get(caseInfo.id)?.pendingBrief ?? null,
    };
  });
}
