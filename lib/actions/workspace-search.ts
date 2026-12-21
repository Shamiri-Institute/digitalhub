"use server";

import { and, asc, eq, ilike, inArray, isNull, type SQL } from "drizzle-orm";

import {
  currentAdminUser,
  currentClinicalLead,
  currentClinicalTeam,
  currentFellow,
  currentHubCoordinator,
  currentSupervisor,
  currentTeacher,
  getCurrentUserSession,
} from "#/app/auth";
import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { fellow, hub, school, student, supervisor, teacherReferral } from "#/db/schema";
import { getActiveProjectId } from "#/lib/active-project-id";

export type RecordPreview = {
  roleLabel: string;
  status?: string | null;
  phone?: string | null;
  email?: string | null;
  secondary?: string | null;
  tertiary?: string | null;
  listLabel: string;
};

export type WorkspaceHit = {
  kind: "hub" | "school" | "fellow" | "supervisor" | "student" | "referral";
  id: string;
  label: string;
  detail: string | null;
  href: string;
  preview?: RecordPreview;
};

const PER_KIND = 5;

function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** `%term%` for ILIKE, with `%` and `_` matched literally. */
function containing(term: string) {
  return `%${escapeLike(term)}%`;
}

/** Prefix matches rank ahead of mid-word matches so typing a name surfaces it first. */
function rankPrefixFirst<T extends { label: string }>(rows: T[], term: string): T[] {
  const lower = term.toLowerCase();
  return rows.toSorted((a, b) => {
    const aStarts = a.label.toLowerCase().startsWith(lower) ? 0 : 1;
    const bStarts = b.label.toLowerCase().startsWith(lower) ? 0 : 1;
    return aStarts - bStarts || a.label.localeCompare(b.label);
  });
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
  return rankPrefixFirst(rows, term).map((row): WorkspaceHit => ({
    kind: "school",
    id: row.id,
    label: row.label,
    detail: [row.subCounty, row.county].filter(Boolean).join(", ") || null,
    href: `/${area}/schools/${row.visibleId}`,
  }));
}

async function hubPeople(hubId: string, term: string, area: "hc" | "sc") {
  const pattern = containing(term);
  const [fellows, supervisors, students] = await Promise.all([
    db
      .select({
        id: fellow.id,
        label: fellow.fellowName,
        phone: fellow.cellNumber,
        email: fellow.fellowEmail,
        county: fellow.county,
        subCounty: fellow.subCounty,
        droppedOut: fellow.droppedOut,
      })
      .from(fellow)
      .where(
        and(eq(fellow.hubId, hubId), isNull(fellow.archivedAt), ilike(fellow.fellowName, pattern)),
      )
      .orderBy(asc(fellow.fellowName))
      .limit(PER_KIND),
    // A supervisor's own list has no supervisors in it.
    area === "hc"
      ? db
          .select({
            id: supervisor.id,
            label: supervisor.supervisorName,
            phone: supervisor.cellNumber,
            email: supervisor.supervisorEmail,
            county: supervisor.county,
            subCounty: supervisor.subCounty,
            droppedOut: supervisor.droppedOut,
          })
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
      .select({
        id: student.id,
        label: student.studentName,
        schoolName: school.schoolName,
        form: student.form,
        stream: student.stream,
        admissionNumber: student.admissionNumber,
      })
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
    ...rankPrefixFirst(named(fellows), term).map((row): WorkspaceHit => ({
      kind: "fellow",
      id: row.id,
      label: row.label,
      detail: [row.subCounty, row.county].filter(Boolean).join(", ") || null,
      href: listHref(area, "fellows", row.label),
      preview: {
        roleLabel: "Fellow",
        status: row.droppedOut ? "Dropped out" : "Active",
        phone: row.phone,
        email: row.email,
        secondary: [row.subCounty, row.county].filter(Boolean).join(", ") || null,
        listLabel: "Fellows",
      },
    })),
    ...rankPrefixFirst(named(supervisors), term).map((row): WorkspaceHit => ({
      kind: "supervisor",
      id: row.id,
      label: row.label,
      detail: [row.subCounty, row.county].filter(Boolean).join(", ") || null,
      href: listHref(area, "supervisors", row.label),
      preview: {
        roleLabel: "Supervisor",
        status: row.droppedOut ? "Dropped out" : "Active",
        phone: row.phone,
        email: row.email,
        secondary: [row.subCounty, row.county].filter(Boolean).join(", ") || null,
        listLabel: "Supervisors",
      },
    })),
    ...rankPrefixFirst(named(students), term).map((row): WorkspaceHit => {
      const classLabel = [row.form ? `Form ${row.form}` : null, row.stream]
        .filter(Boolean)
        .join(" ");
      return {
        kind: "student",
        id: row.id,
        label: row.label,
        detail: row.schoolName,
        href: listHref(area, "students", row.label),
        preview: {
          roleLabel: "Student",
          secondary: row.schoolName,
          tertiary:
            [classLabel || null, row.admissionNumber ? `Adm. ${row.admissionNumber}` : null]
              .filter(Boolean)
              .join(" · ") || null,
          listLabel: "Students",
        },
      };
    }),
  ];
}

async function clinicalStudents(hubId: string, term: string, area: "cl" | "ct") {
  const pattern = containing(term);
  const rows = await db
    .select({
      id: student.id,
      label: student.studentName,
      schoolName: school.schoolName,
      form: student.form,
      stream: student.stream,
      admissionNumber: student.admissionNumber,
    })
    .from(student)
    .innerJoin(school, eq(school.id, student.schoolId))
    .where(
      and(eq(school.hubId, hubId), isNull(student.archivedAt), ilike(student.studentName, pattern)),
    )
    .orderBy(asc(student.studentName))
    .limit(PER_KIND);

  return rankPrefixFirst(
    rows.filter((row): row is typeof row & { label: string } => Boolean(row.label)),
    term,
  ).map((row): WorkspaceHit => {
    const classLabel = [row.form ? `Form ${row.form}` : null, row.stream].filter(Boolean).join(" ");
    return {
      kind: "student",
      id: row.id,
      label: row.label,
      detail: row.schoolName,
      href: listHref(area, "students", row.label),
      preview: {
        roleLabel: "Student",
        secondary: row.schoolName,
        tertiary:
          [classLabel || null, row.admissionNumber ? `Adm. ${row.admissionNumber}` : null]
            .filter(Boolean)
            .join(" · ") || null,
        listLabel: "Students",
      },
    };
  });
}

/**
 * The records behind ⌘K: schools, hubs, fellows, supervisors, students and referrals scoped to the
 * active role. Read-only.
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
    case ImplementerRole.CLINICAL_LEAD: {
      const hubId = (await currentClinicalLead())?.profile.assignedHubId;
      return hubId ? clinicalStudents(hubId, term, "cl") : [];
    }
    case ImplementerRole.CLINICAL_TEAM: {
      const hubId = (await currentClinicalTeam())?.profile.assignedHubId;
      return hubId ? clinicalStudents(hubId, term, "ct") : [];
    }
    case ImplementerRole.TEACHER: {
      const teacher = await currentTeacher();
      const schoolId = teacher?.profile.schoolId;
      if (!schoolId) return [];
      const rows = await db
        .select({
          id: teacherReferral.id,
          label: student.studentName,
          status: teacherReferral.status,
          reference: teacherReferral.reference,
        })
        .from(teacherReferral)
        .innerJoin(student, eq(student.id, teacherReferral.studentId))
        .where(
          and(eq(teacherReferral.schoolId, schoolId), ilike(student.studentName, containing(term))),
        )
        .orderBy(asc(student.studentName))
        .limit(PER_KIND);
      return rankPrefixFirst(
        rows.filter((row): row is typeof row & { label: string } => Boolean(row.label)),
        term,
      ).map((row): WorkspaceHit => ({
        kind: "referral",
        id: row.id,
        label: row.label,
        detail:
          [row.reference, row.status.replaceAll("_", " ")].filter(Boolean).join(" · ") || null,
        href: `/teacher/referrals/${row.id}`,
      }));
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
        ...rankPrefixFirst(hubs, term).map((row): WorkspaceHit => ({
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
