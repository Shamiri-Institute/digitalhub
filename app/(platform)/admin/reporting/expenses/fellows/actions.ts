"use server";

import { asc, eq, inArray, type SQL, sql } from "drizzle-orm";
import { db } from "#/db/client";
import {
  fellow,
  fellowAttendance,
  hub,
  interventionGroup,
  interventionSession,
  payoutStatements,
  school,
  sessionName,
  supervisor,
} from "#/db/schema";
import { requirePayoutScope } from "#/lib/auth/admin-access";
import { implementerHubsInProject } from "#/lib/auth/require-hub-role";

export type HubFellowsAttendancesType = Awaited<
  ReturnType<typeof loadHubsFellowAttendance>
>[number];

export async function loadHubsFellowAttendance() {
  const { implementerId: adminImplementerId, projectId: adminProjectId } =
    await requirePayoutScope();
  const implementerHubIds = implementerHubsInProject(adminImplementerId, adminProjectId);

  const [fellows, payouts] = await Promise.all([
    db
      .select({
        id: fellow.id,
        fellowName: fellow.fellowName,
        mpesaNumber: fellow.mpesaNumber,
        hubName: hub.hubName,
        supervisorName: supervisor.supervisorName,
        specialSession: attendancesWhere(sql`${sessionName.sessionType} = 'SPECIAL'`),
        preCount: attendancesWhere(sql`${sessionName.sessionLabel} = 'Pre-session'`),
        mainCount: attendancesWhere(
          sql`${sessionName.sessionLabel} in ('Session 1', 'Session 2', 'Session 3', 'Session 4')`,
        ),
        trainingCount: attendancesWhere(sql`${sessionName.sessionType} = 'TRAINING'`),
        supervisionCount: attendancesWhere(sql`${sessionName.sessionType} = 'SUPERVISION'`),
        paidAmount: sql<number>`coalesce(sum(${payoutStatements.amount}) filter (where ${payoutStatements.confirmedAt} is not null), 0)::int`,
        totalAmount: sql<number>`coalesce(sum(${payoutStatements.amount}), 0)::int`,
      })
      .from(fellow)
      .leftJoin(hub, eq(hub.id, fellow.hubId))
      .leftJoin(supervisor, eq(supervisor.id, fellow.supervisorId))
      .leftJoin(fellowAttendance, eq(fellowAttendance.fellowId, fellow.id))
      .leftJoin(interventionSession, eq(interventionSession.id, fellowAttendance.sessionId))
      .leftJoin(sessionName, eq(sessionName.id, interventionSession.sessionId))
      .leftJoin(payoutStatements, eq(payoutStatements.fellowAttendanceId, fellowAttendance.id))
      .where(inArray(fellow.hubId, implementerHubIds))
      .groupBy(fellow.id, hub.hubName, supervisor.supervisorName)
      .orderBy(asc(fellow.fellowName), asc(fellow.id)),
    db
      .select({
        fellowId: fellowAttendance.fellowId,
        attended: fellowAttendance.attended,
        payout: {
          session: sessionName.sessionLabel,
          schoolVenue: school.schoolName,
          dateOfAttendance: interventionSession.sessionDate,
          dateMarked: fellowAttendance.updatedAt,
          group: interventionGroup.groupName,
          amount: payoutStatements.amount,
          payoutReason: payoutStatements.reason,
          payoutNotes: payoutStatements.notes,
          executedAt: payoutStatements.executedAt,
          confirmedAt: payoutStatements.confirmedAt,
        },
      })
      .from(payoutStatements)
      .innerJoin(fellowAttendance, eq(fellowAttendance.id, payoutStatements.fellowAttendanceId))
      .innerJoin(fellow, eq(fellow.id, fellowAttendance.fellowId))
      .leftJoin(interventionSession, eq(interventionSession.id, fellowAttendance.sessionId))
      .leftJoin(sessionName, eq(sessionName.id, interventionSession.sessionId))
      .leftJoin(school, eq(school.id, interventionSession.schoolId))
      .leftJoin(interventionGroup, eq(interventionGroup.id, fellowAttendance.groupId))
      .where(inArray(fellow.hubId, implementerHubIds))
      .orderBy(
        asc(interventionSession.sessionDate),
        asc(payoutStatements.createdAt),
        asc(payoutStatements.id),
      ),
  ]);
  const payoutsByFellow = Map.groupBy(payouts, (row) => row.fellowId);

  return fellows.map((hubFellow) => ({
    id: hubFellow.id,
    fellowName: hubFellow.fellowName,
    hub: hubFellow.hubName ?? undefined,
    supervisorName: hubFellow.supervisorName,
    specialSession: hubFellow.specialSession,
    preVsMain: `${hubFellow.preCount} - pre | ${hubFellow.mainCount} - main`,
    trainingSupervision: `${hubFellow.trainingCount} - T | ${hubFellow.supervisionCount} - SV`,
    paidAmount: hubFellow.paidAmount,
    totalAmount: hubFellow.totalAmount,
    attendances: (payoutsByFellow.get(hubFellow.id) ?? []).map(({ attended, payout }) => ({
      ...payout,
      fellowName: hubFellow.fellowName,
      mpesaNo: hubFellow.mpesaNumber,
      status: attended ? "Attended" : "Absent",
    })),
  }));
}

/** Attendances of the grouped fellow that match `condition`; the payout join repeats them. */
function attendancesWhere(condition: SQL) {
  return sql<number>`(count(distinct ${fellowAttendance.id}) filter (where ${condition}))::int`;
}
