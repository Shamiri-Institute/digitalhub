"use server";

import { and, asc, eq, ilike, inArray, isNull, type SQL } from "drizzle-orm";

import {
  currentAdminUser,
  currentFellow,
  currentHubCoordinator,
  currentSupervisor,
  getCurrentUserSession,
} from "#/app/auth";
import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { fellow, hub, school, student, supervisor } from "#/db/schema";
import { getActiveProjectId } from "#/lib/active-project-id";

export type WorkspaceHit = {
  kind: "hub" | "school" | "fellow" | "supervisor" | "student";
  id: string;
  label: string;
  detail: string | null;
  href: string;
};

const PER_KIND = 5;

/** `%term%` for ILIKE, with the user's own % and _ matched literally. */
function containing(term: string) {
  return `%${term.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

/** Where people found by name open: the role's list, filtered to them (the table reads `?q=`). */
const listHref = (area: string, list: string, name: string) =>
  `/${area}/${list}?q=${encodeURIComponent(name)}`;

async function schoolsIn(where: SQL | undefined, term: string, area: string) {
  const rows = await db
    .select({
      id: school.id,
      label: school.schoolName,
      visibleId: school.visibleId,
      subCounty: school.schoolSubCounty,
      county: school.schoolCounty,
    })
    .from(school)
    .where(and(where, isNull(school.archivedAt), ilike(school.schoolName, containing(term))))
    .orderBy(asc(school.schoolName))
    .limit(PER_KIND);
  return rows.map((row): WorkspaceHit => ({
    kind: "school",
    id: row.id,
    label: row.label,
    // Where it is, to tell apart schools of the same name; the visible id is not for people.
    detail: [row.subCounty, row.county].filter(Boolean).join(", ") || null,
    href: `/${area}/schools/${row.visibleId}`,
  }));
}

async function hubPeople(hubId: string, term: string, area: "hc" | "sc") {
  const pattern = containing(term);
  const [fellows, supervisors, students] = await Promise.all([
    db
      .select({ id: fellow.id, label: fellow.fellowName })
      .from(fellow)
      .where(
        and(eq(fellow.hubId, hubId), isNull(fellow.archivedAt), ilike(fellow.fellowName, pattern)),
      )
      .orderBy(asc(fellow.fellowName))
      .limit(PER_KIND),
    // A supervisor's own list has no supervisors in it.
    area === "hc"
      ? db
          .select({ id: supervisor.id, label: supervisor.supervisorName })
          .from(supervisor)
          .where(
            and(
              eq(supervisor.hubId, hubId),
              isNull(supervisor.archivedAt),
              ilike(supervisor.supervisorName, pattern),
            ),
          )
          .orderBy(asc(supervisor.supervisorName))
          .limit(PER_KIND)
      : [],
    db
      .select({ id: student.id, label: student.studentName, schoolName: school.schoolName })
      .from(student)
      .innerJoin(school, eq(school.id, student.schoolId))
      .where(
        and(
          eq(school.hubId, hubId),
          isNull(student.archivedAt),
          ilike(student.studentName, pattern),
        ),
      )
      .orderBy(asc(student.studentName))
      .limit(PER_KIND),
  ]);
  const named = <T extends { label: string | null }>(rows: T[]) =>
    rows.filter((row): row is T & { label: string } => Boolean(row.label));
  return [
    ...named(fellows).map((row): WorkspaceHit => ({
      kind: "fellow",
      id: row.id,
      label: row.label,
      detail: null,
      href: listHref(area, "fellows", row.label),
    })),
    ...named(supervisors).map((row): WorkspaceHit => ({
      kind: "supervisor",
      id: row.id,
      label: row.label,
      detail: null,
      href: listHref(area, "supervisors", row.label),
    })),
    ...named(students).map((row): WorkspaceHit => ({
      kind: "student",
      id: row.id,
      label: row.label,
      detail: row.schoolName,
      href: listHref(area, "students", row.label),
    })),
  ];
}

/**
 * The records behind ⌘K: the schools, fellows, supervisors and students of the user's own hub (an
 * admin's: the hubs and schools of the active project), by name. Each role sees only what its own
 * pages list, and every result opens one of them. Read-only.
 */
export async function searchWorkspace(query: string): Promise<WorkspaceHit[]> {
  const term = query.trim().slice(0, 80);
  if (term.length < 2) return [];
  const role = (await getCurrentUserSession())?.user.activeMembership?.role;

  switch (role) {
    case ImplementerRole.HUB_COORDINATOR: {
      const hubId = (await currentHubCoordinator())?.profile.assignedHubId;
      if (!hubId) return [];
      const [schools, people] = await Promise.all([
        schoolsIn(eq(school.hubId, hubId), term, "hc"),
        hubPeople(hubId, term, "hc"),
      ]);
      return [...schools, ...people];
    }
    case ImplementerRole.SUPERVISOR: {
      const hubId = (await currentSupervisor())?.profile.hubId;
      if (!hubId) return [];
      const [schools, people] = await Promise.all([
        schoolsIn(eq(school.hubId, hubId), term, "sc"),
        hubPeople(hubId, term, "sc"),
      ]);
      return [...schools, ...people];
    }
    case ImplementerRole.FELLOW: {
      const hubId = (await currentFellow())?.profile.hubId;
      return hubId ? schoolsIn(eq(school.hubId, hubId), term, "fel") : [];
    }
    case ImplementerRole.ADMIN: {
      const admin = await currentAdminUser();
      const implementerId = admin?.session?.user.activeMembership?.implementerId;
      if (!implementerId) return [];
      const projectId = await getActiveProjectId();
      const projectHubs = and(eq(hub.implementerId, implementerId), eq(hub.projectId, projectId));
      const [hubs, schools] = await Promise.all([
        db
          .select({ id: hub.id, label: hub.hubName })
          .from(hub)
          .where(and(projectHubs, isNull(hub.archivedAt), ilike(hub.hubName, containing(term))))
          .orderBy(asc(hub.hubName))
          .limit(PER_KIND),
        schoolsIn(
          inArray(school.hubId, db.select({ id: hub.id }).from(hub).where(projectHubs)),
          term,
          "admin",
        ),
      ]);
      return [
        ...hubs.map((row): WorkspaceHit => ({
          kind: "hub",
          id: row.id,
          label: row.label,
          detail: null,
          href: `/admin/hubs/${row.id}`,
        })),
        ...schools,
      ];
    }
    default:
      return [];
  }
}
