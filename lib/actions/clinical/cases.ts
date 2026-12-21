import { sql } from "drizzle-orm";
import { db } from "#/db/client";
import type { TeacherReferralStatus } from "#/db/enums";
import { caseReferralStatus } from "#/lib/teacher-referrals/case-referral";
import { hubScope } from "./scope";

const INTAKE_RISK_SOURCE = "Intake/triage";

/** The risk level of a case's newest note; before the first note, the case's risk at intake or triage. */
export function latestRisk(
  sessions: {
    session: string;
    clinicalCaseNotes: { riskLevel: string; createdAt: Date }[];
  }[],
  clinicalCase: { riskStatus: string; createdAt: Date },
) {
  const [newestNote] = sessions
    .flatMap((session) =>
      session.clinicalCaseNotes.map((note) => ({ ...note, session: session.session })),
    )
    .toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  if (newestNote?.riskLevel) {
    return {
      risk: newestNote.riskLevel,
      riskSource: `${newestNote.session} note`,
      riskDate: newestNote.createdAt,
    };
  }
  return {
    risk: clinicalCase.riskStatus,
    riskSource: INTAKE_RISK_SOURCE,
    riskDate: clinicalCase.createdAt,
  };
}

/**
 * Case queries take their own scope union: the hub variant also matches
 * cases the clinical lead created themselves (clinicalLeadId), which can
 * have no student and therefore no hub.
 */
export type CasesScope = { hubId: string | null; clinicalLeadId: string } | { projectId: string };

function caseScope(scope: CasesScope) {
  if ("projectId" in scope) {
    return {
      joins: sql`
      JOIN "students" st ON csi."student_id" = st.id
      JOIN "schools" sch ON st."school_id" = sch.id
      JOIN "hubs" h ON sch."hub_id" = h.id`,
      where: sql`h."project_id" = ${scope.projectId}`,
    };
  }
  return {
    joins: sql.empty(),
    where: sql`(s."hub_id" = ${scope.hubId} OR csi."clinical_lead_id" = ${scope.clinicalLeadId})`,
  };
}

export type CaseNotesResult = Array<{
  id: string;
  createdAt: Date;
  presentingIssues: string;
  orsAssessment: number;
  riskLevel: string;
  necessaryConditions: string;
  treatmentInterventions: string[];
  otherIntervention: string;
  interventionExplanation: string;
  emotionalResponse: string;
  behavioralResponse: string;
  overallFeedback: string;
  studentResponseExplanations: string;
  followUpPlan: string;
  followUpPlanExplanation: string;
  sessionId: string;
}>;

export async function fetchClinicalCasesChartData(scope: CasesScope) {
  const cs = caseScope(scope);
  const sup = hubScope("projectId" in scope ? scope : { hubId: scope.hubId }, `"supervisors"`);

  type StatusResult = { name: string; value: number };
  type SupervisorResult = { id: string; value: number };
  type SupervisorInfo = { id: string; supervisorName: string };

  const [
    casesByStatusResult,
    casesByRiskStatusResult,
    casesBySessionResult,
    casesBySupervisorResult,
    supervisorsResult,
  ] = await Promise.all([
    db
      .execute<StatusResult>(sql`
      SELECT
        "case_status" as name,
        COUNT(*)::int as value
      FROM "clinical_screening_info" csi
      LEFT JOIN "supervisors" s ON csi."current_supervisor_id" = s.id
      ${cs.joins}
      WHERE ${cs.where}
      GROUP BY "case_status"
    `)
      .then((r) => r.rows),

    db
      .execute<StatusResult>(sql`
      SELECT
        COALESCE(latest_note.risk_level, csi."risk_status"::text) as name,
        COUNT(*)::int as value
      FROM "clinical_screening_info" csi
      LEFT JOIN "supervisors" s ON csi."current_supervisor_id" = s.id
      ${cs.joins}
      LEFT JOIN LATERAL (
        SELECT ccn.risk_level
        FROM "clinical_case_notes" ccn
        JOIN "clinical_session_attendance" ccs ON ccs.id = ccn."session_id"
        WHERE ccs."case_id" = csi.id
        ORDER BY ccn.created_at DESC
        LIMIT 1
      ) latest_note ON true
      WHERE ${cs.where}
      GROUP BY COALESCE(latest_note.risk_level, csi."risk_status"::text)
    `)
      .then((r) => r.rows),

    db
      .execute<StatusResult>(sql`
      SELECT
        session as name,
        COUNT(*)::int as value
      FROM "clinical_session_attendance" csa
      JOIN "clinical_screening_info" csi ON csa."case_id" = csi.id
      LEFT JOIN "supervisors" s ON csi."current_supervisor_id" = s.id
      ${cs.joins}
      WHERE ${cs.where}
      GROUP BY session
    `)
      .then((r) => r.rows),

    db
      .execute<SupervisorResult>(sql`
      SELECT
        COALESCE(csi."current_supervisor_id", 'CLINICAL_LEAD') as id,
        COUNT(*)::int as value
      FROM "clinical_screening_info" csi
      LEFT JOIN "supervisors" s ON csi."current_supervisor_id" = s.id
      ${cs.joins}
      WHERE ${cs.where}
      GROUP BY COALESCE(csi."current_supervisor_id", 'CLINICAL_LEAD')
    `)
      .then((r) => r.rows),

    db
      .execute<SupervisorInfo>(sql`
      SELECT
        "supervisors".id,
        "supervisor_name"
      FROM "supervisors"
      ${sup.join}
      WHERE ${sup.where}
      UNION ALL
      SELECT
        'CLINICAL_LEAD' as id,
        'Clinical Lead' as "supervisor_name"
    `)
      .then((r) => r.rows),
  ]);

  const sessionTypes = ["Pre", "S1", "S2", "S3", "S4", "F1", "F2"];

  const casesBySession = sessionTypes.map((session) => {
    const sessionData = casesBySessionResult.find((s) => s.name === session);
    return {
      name: session,
      total: sessionData ? Number(sessionData.value) : 0,
    };
  });

  const casesBySupervisor = casesBySupervisorResult.map((supervisor) => {
    if (supervisor.id === "CLINICAL_LEAD") {
      return {
        name: "CL",
        total: Number(supervisor.value),
      };
    }
    const sup = supervisorsResult.find((s) => s.id === supervisor.id);
    const names = sup?.supervisorName?.split(" ") ?? ["", ""];
    return {
      name: `${names[0]?.[0] ?? ""}${names[1]?.[0] ?? ""}`,
      total: Number(supervisor.value),
    };
  });

  return {
    casesByStatus: casesByStatusResult.map((status) => ({
      name: status.name,
      value: Number(status.value),
    })),
    casesByRiskStatus: casesByRiskStatusResult.map((status) => ({
      name: status.name.charAt(0).toUpperCase() + status.name.slice(1),
      value: Number(status.value),
    })),
    casesBySession,
    casesBySupervisor,
  };
}

export type HubClinicalCases = {
  id: string;
  pseudonym: string;
  flagged: boolean;
  studentHasMultipleOpenCases: boolean;
  riskStatus: string;
  riskSource: string;
  riskDate: Date;
  caseReport: string;
  treatmentPlan: boolean;
  hasNotes: boolean;
  supervisor: string;
  hub: string;
  school: string;
  noOfClinicalSessions: number;
  upcomingSession: string | null;
  initialContact: string | null;
  caseStatus: string;
  emergencyPresentingIssuesBaseline: Record<string, unknown> | null;
  emergencyPresentingIssuesEndpoint: Record<string, unknown> | null;
  generalPresentingIssuesBaseline: Record<string, boolean> | null;
  generalPresentingIssuesEndpoint: Record<string, boolean> | null;
  generalPresentingIssuesOtherSpecifiedBaseline: string | null;
  generalPresentingIssuesOtherSpecifiedEndpoint: string | null;
  clinicalLeadId: string;
  isClinicalLeadCase: boolean;
  referralStatus: TeacherReferralStatus | null;
  caseNotes: CaseNotesResult;
  termination: {
    id: string;
    createdAt: Date;
    terminationDate: Date;
    terminationReason: string;
    terminationReasonExplanation: string;
    sessionId: string;
  } | null;
  followUpTreatmentPlan: {
    id: string;
    createdAt: Date;
    currentORSScore: number | null;
    plannedSessions: number;
    sessionFrequency: string;
    plannedTreatmentIntervention: string[];
    otherTreatmentIntervention: string | null;
    plannedTreatmentInterventionExplanation: string;
  } | null;
};

/**
 * The cases list joins students/schools/hubs for every scope (unlike the
 * chart queries), so cases without a student never appear here. profileId
 * marks the caller's own cases via the isClinicalLeadCase flag.
 */
export async function fetchClinicalCasesList(
  scope: CasesScope,
  profileId: string,
): Promise<HubClinicalCases[]> {
  const where =
    "projectId" in scope
      ? sql`h."project_id" = ${scope.projectId}`
      : sql`(s."hub_id" = ${scope.hubId})`;

  const { rows: cases } = await db.execute<HubClinicalCases>(sql`
      WITH scoped_cases AS (
        SELECT
          csi.id,
          csi.student_id,
          csi.pseudonym,
          csi.flagged,
          csi.case_status,
          csi.risk_status,
          csi.created_at,
          csi.case_report,
          csi.initial_referred_from_specified,
          csi.emergency_presenting_issues_baseline,
          csi.emergency_presenting_issues_endpoint,
          csi.general_presenting_issues_baseline,
          csi.general_presenting_issues_endpoint,
          csi.general_presenting_issues_other_specified_baseline,
          csi.general_presenting_issues_other_specified_endpoint,
          csi.clinical_lead_id,
          COALESCE(s.supervisor_name, 'CLINICAL_LEAD') AS supervisor_name,
          h.hub_name,
          sch.school_name
        FROM "clinical_screening_info" csi
        LEFT JOIN "supervisors" s ON csi."current_supervisor_id" = s.id
        JOIN "students" st ON csi."student_id" = st.id
        JOIN "schools" sch ON st."school_id" = sch.id
        JOIN "hubs" h ON sch."hub_id" = h.id
        WHERE ${where}
      ),
      session_summary AS (
        SELECT
          csa.case_id,
          COUNT(*)::int AS session_count,
          (ARRAY_AGG(csa.session ORDER BY csa.date DESC))[1] AS upcoming_session
        FROM "clinical_session_attendance" csa
        JOIN scoped_cases sc ON sc.id = csa."case_id"
        GROUP BY csa.case_id
      ),
      case_notes AS (
        SELECT
          ccs.case_id,
          json_agg(
            json_build_object(
              'id', ccn.id,
              'createdAt', ccn.created_at,
              'presentingIssues', ccn.presenting_issues,
              'orsAssessment', ccn.ors_assessment,
              'riskLevel', ccn.risk_level,
              'necessaryConditions', ccn.necessary_conditions,
              'treatmentInterventions', ccn.treatment_interventions,
              'otherIntervention', ccn.other_intervention,
              'interventionExplanation', ccn.intervention_explanation,
              'studentResponseExplanations', ccn.student_response_explanations,
              'followUpPlan', ccn.follow_up_plan,
              'followUpPlanExplanation', ccn.follow_up_plan_explanation,
              'sessionId', ccn.session_id
            )
          ) AS notes_data
        FROM "clinical_case_notes" ccn
        JOIN "clinical_session_attendance" ccs ON ccs.id = ccn."session_id"
        JOIN scoped_cases sc ON sc.id = ccs."case_id"
        GROUP BY ccs.case_id
      ),
      newest_note AS (
        SELECT DISTINCT ON (ccs.case_id)
          ccs.case_id,
          ccn.risk_level,
          ccn.created_at,
          ccs.session
        FROM "clinical_case_notes" ccn
        JOIN "clinical_session_attendance" ccs ON ccs.id = ccn."session_id"
        JOIN scoped_cases sc ON sc.id = ccs."case_id"
        ORDER BY ccs.case_id, ccn.created_at DESC
      ),
      case_termination AS (
        SELECT DISTINCT ON (cct.case_id)
          cct.case_id,
          json_build_object(
            'id', cct.id,
            'createdAt', cct.created_at,
            'terminationDate', cct.termination_date,
            'terminationReason', cct.termination_reason,
            'terminationReasonExplanation', cct.termination_reason_explanation,
            'sessionId', cct.session_id
          ) AS termination_data
        FROM "clinical_case_termination" cct
        JOIN scoped_cases sc ON sc.id = cct."case_id"
        WHERE NOT EXISTS (
          SELECT 1 FROM "clinical_case_reopenings" ccr WHERE ccr."termination_id" = cct.id
        )
        ORDER BY cct.case_id, cct.created_at DESC, cct.id DESC
      ),
      treatment_plan AS (
        SELECT
          cftp.case_id,
          json_build_object(
            'id', cftp.id,
            'createdAt', cftp.created_at,
            'currentORSScore', cftp.current_ors_score,
            'plannedSessions', cftp.planned_sessions,
            'sessionFrequency', cftp.session_frequency,
            'plannedTreatmentIntervention', cftp.planned_treatment_intervention,
            'otherTreatmentIntervention', cftp.other_treatment_intervention,
            'plannedTreatmentInterventionExplanation', cftp.planned_treatment_intervention_explanation
          ) AS treatment_plan_data
        FROM "clinical_follow_up_treatment_plan" cftp
        JOIN scoped_cases sc ON sc.id = cftp."case_id"
      )
      SELECT
        csi.id,
        csi.pseudonym,
        csi.flagged,
        csi.case_status <> 'Terminated' AND EXISTS (
          SELECT 1 FROM "clinical_screening_info" other_case
          WHERE other_case."student_id" = csi."student_id"
            AND other_case.id <> csi.id
            AND other_case.case_status <> 'Terminated'
        ) as "studentHasMultipleOpenCases",
        COALESCE(nn.risk_level, csi."risk_status"::text) as "riskStatus",
        COALESCE(nn.session || ' note', ${INTAKE_RISK_SOURCE}) as "riskSource",
        COALESCE(nn.created_at, csi."created_at") as "riskDate",
        csi.case_report as "caseReport",
        csi.case_status as "caseStatus",
        csi.initial_referred_from_specified as "initialContact",
        csi.emergency_presenting_issues_baseline as "emergencyPresentingIssuesBaseline",
        csi.emergency_presenting_issues_endpoint as "emergencyPresentingIssuesEndpoint",
        csi.general_presenting_issues_baseline as "generalPresentingIssuesBaseline",
        csi.general_presenting_issues_endpoint as "generalPresentingIssuesEndpoint",
        csi.general_presenting_issues_other_specified_baseline as "generalPresentingIssuesOtherSpecifiedBaseline",
        csi.general_presenting_issues_other_specified_endpoint as "generalPresentingIssuesOtherSpecifiedEndpoint",
        csi."clinical_lead_id" as "clinicalLeadId",
        CASE WHEN csi."clinical_lead_id" = ${profileId} THEN true ELSE false END as "isClinicalLeadCase",
        CASE WHEN tp.case_id IS NOT NULL THEN true ELSE false END as "treatmentPlan",
        CASE WHEN cn.case_id IS NOT NULL THEN true ELSE false END as "hasNotes",
        csi.supervisor_name as "supervisor",
        csi.hub_name as "hub",
        csi.school_name as "school",
        COALESCE(ss.session_count, 0) as "noOfClinicalSessions",
        ss.upcoming_session as "upcomingSession",
        COALESCE(cn.notes_data, '[]'::json) as "caseNotes",
        ct.termination_data as "termination",
        ${caseReferralStatus(sql.raw("csi.id"))} as "referralStatus",
        tp.treatment_plan_data as "followUpTreatmentPlan"
      FROM scoped_cases csi
      LEFT JOIN session_summary ss ON csi.id = ss.case_id
      LEFT JOIN case_notes cn ON csi.id = cn.case_id
      LEFT JOIN newest_note nn ON csi.id = nn.case_id
      LEFT JOIN case_termination ct ON csi.id = ct.case_id
      LEFT JOIN treatment_plan tp ON csi.id = tp.case_id
      ORDER BY
        csi.id DESC
    `);

  return cases;
}
