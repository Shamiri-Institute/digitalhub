import { and, eq, inArray, isNotNull, or } from "drizzle-orm";

import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { fellow, school, supervisor, teacher } from "#/db/schema";
import { getDefaultProjectId } from "#/lib/default-project-id";

export interface JWTMembership {
  id: number;
  implementerId: string;
  implementerName: string;
  role: ImplementerRole;
  identifier: string | null;
  updatedAt?: Date;
}

export type SessionUser = {
  id: string | null;
  email: string | null;
  name: string | null;
  image: string | null;
  activeMembership?: JWTMembership;
  memberships?: JWTMembership[];
  activeProjectId?: string | null;
};

export async function loadSessionUser(userId: string): Promise<SessionUser | null> {
  const user = await db.query.user.findFirst({
    where: (u, { and, eq, isNull }) => and(eq(u.id, userId), isNull(u.archivedAt)),
    columns: { id: true, email: true, name: true, image: true, activeProjectId: true },
    with: {
      memberships: {
        columns: { id: true, role: true, identifier: true, updatedAt: true },
        orderBy: (m, { sql }) => sql`${m.updatedAt} desc nulls last`,
        with: {
          implementer: {
            columns: { id: true, implementerName: true },
            with: { hubs: { columns: { projectId: true } } },
          },
        },
      },
    },
  });
  if (!user) {
    return null;
  }

  const [activeProjectId, inactiveIds] = await Promise.all([
    user.activeProjectId ? Promise.resolve(user.activeProjectId) : getDefaultProjectId(),
    inactiveProfileIds(user.memberships),
  ]);
  const inProject = user.memberships.filter(
    (m) =>
      m.implementer.hubs.some((h) => h.projectId === activeProjectId) &&
      !(m.identifier && inactiveIds.has(m.identifier)),
  );

  // Ordered by updatedAt desc; setActiveMembership bumps updatedAt, so the first row is active.
  const memberships = inProject.map((m) => ({
    id: m.id,
    implementerId: m.implementer.id,
    implementerName: m.implementer.implementerName,
    role: m.role,
    identifier: m.identifier,
    updatedAt: m.updatedAt ?? undefined,
  }));

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    image: user.image,
    activeMembership: memberships[0],
    memberships,
    activeProjectId,
  };
}

// A fellow or supervisor who drops out or is archived, or a teacher who is archived or whose school
// is archived or dropped out, keeps their membership, so undoing it gives their access back, but
// cannot act through it meanwhile. Profile ids differ by prefix across roles.
async function inactiveProfileIds(
  memberships: { role: ImplementerRole; identifier: string | null }[],
) {
  const profileIdsOf = (role: ImplementerRole) =>
    memberships.flatMap((m) => (m.role === role && m.identifier ? [m.identifier] : []));
  const fellowIds = profileIdsOf(ImplementerRole.FELLOW);
  const supervisorIds = profileIdsOf(ImplementerRole.SUPERVISOR);
  const teacherIds = profileIdsOf(ImplementerRole.TEACHER);
  const [inactiveFellows, inactiveSupervisors, inactiveTeachers] = await Promise.all([
    fellowIds.length === 0
      ? []
      : db
          .select({ id: fellow.id })
          .from(fellow)
          .where(
            and(
              inArray(fellow.id, fellowIds),
              or(eq(fellow.droppedOut, true), isNotNull(fellow.archivedAt)),
            ),
          ),
    supervisorIds.length === 0
      ? []
      : db
          .select({ id: supervisor.id })
          .from(supervisor)
          .where(
            and(
              inArray(supervisor.id, supervisorIds),
              or(eq(supervisor.droppedOut, true), isNotNull(supervisor.archivedAt)),
            ),
          ),
    teacherIds.length === 0
      ? []
      : db
          .select({ id: teacher.id })
          .from(teacher)
          .innerJoin(school, eq(school.id, teacher.schoolId))
          .where(
            and(
              inArray(teacher.id, teacherIds),
              or(
                isNotNull(teacher.archivedAt),
                isNotNull(school.archivedAt),
                eq(school.droppedOut, true),
              ),
            ),
          ),
  ]);
  return new Set(
    [...inactiveFellows, ...inactiveSupervisors, ...inactiveTeachers].map((profile) => profile.id),
  );
}
