import "server-only";

import { cache } from "react";
import { getCurrentUserSession } from "#/app/auth";
import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { constants } from "#/lib/constants";
import type { Personnel } from "#/lib/types/personnel";

// Development-only impersonation list for the RoleSwitcher.
export async function fetchImplementerPersonnel() {
  if (constants.NEXT_PUBLIC_ENV !== "development") {
    return null;
  }
  const session = await getCurrentUserSession();
  const activeMembership = session?.user.activeMembership;
  if (!activeMembership) {
    return null;
  }

  const implementerMembers = await db.query.implementerMember.findMany({
    where: (m, { eq }) => eq(m.implementerId, activeMembership.implementerId),
    columns: { identifier: true },
  });
  const memberIds = implementerMembers.map((member) => member.identifier || "");

  const [
    adminRows,
    supervisorRows,
    hubCoordinatorRows,
    fellowRows,
    clinicalLeadRows,
    clinicalTeamRows,
    teacherRows,
  ] = await Promise.all([
    db.query.adminUser.findMany({
      where: (a, { inArray }) => inArray(a.id, memberIds),
      columns: { id: true, adminName: true },
      orderBy: (a, { asc }) => asc(a.adminName),
    }),
    db.query.supervisor.findMany({
      where: (s, { inArray }) => inArray(s.id, memberIds),
      columns: { id: true, supervisorName: true },
      orderBy: (s, { asc }) => asc(s.supervisorName),
      with: {
        hub: { columns: { hubName: true }, with: { project: { columns: { name: true } } } },
      },
    }),
    db.query.hubCoordinator.findMany({
      where: (hc, { inArray }) => inArray(hc.id, memberIds),
      columns: { id: true, coordinatorName: true },
      orderBy: (hc, { asc }) => asc(hc.coordinatorName),
      with: {
        assignedHub: { columns: { hubName: true }, with: { project: { columns: { name: true } } } },
      },
    }),
    db.query.fellow.findMany({
      where: (f, { inArray }) => inArray(f.id, memberIds),
      columns: { id: true, fellowName: true },
      orderBy: (f, { desc }) => desc(f.fellowName),
      with: {
        hub: { columns: { hubName: true }, with: { project: { columns: { name: true } } } },
      },
    }),
    db.query.clinicalLead.findMany({
      where: (cl, { inArray }) => inArray(cl.id, memberIds),
      columns: { id: true, clinicalLeadName: true },
      orderBy: (cl, { asc }) => asc(cl.clinicalLeadName),
      with: {
        assignedHub: { columns: { hubName: true }, with: { project: { columns: { name: true } } } },
      },
    }),
    db.query.clinicalTeam.findMany({
      where: (ct, { inArray }) => inArray(ct.id, memberIds),
      columns: { id: true, name: true },
      orderBy: (ct, { asc }) => asc(ct.name),
      with: {
        assignedHub: { columns: { hubName: true }, with: { project: { columns: { name: true } } } },
      },
    }),
    db.query.teacher.findMany({
      where: (t, { inArray }) => inArray(t.id, memberIds),
      columns: { id: true, teacherName: true },
      orderBy: (t, { asc }) => asc(t.teacherName),
      with: {
        school: {
          columns: {},
          with: {
            hub: { columns: { hubName: true }, with: { project: { columns: { name: true } } } },
          },
        },
      },
    }),
  ]);

  const admins: Personnel[] = adminRows.map((admin) => ({
    id: admin.id,
    role: ImplementerRole.ADMIN,
    label: `${admin.adminName}`,
  }));

  const supervisors: Personnel[] = supervisorRows.map((sup) => ({
    id: sup.id,
    role: ImplementerRole.SUPERVISOR,
    label: `${sup.supervisorName}`,
    hub: sup.hub?.hubName,
    project: sup.hub?.project?.name,
  }));

  const hubCoordinators: Personnel[] = hubCoordinatorRows.map((hc) => ({
    id: hc.id,
    role: ImplementerRole.HUB_COORDINATOR,
    label: `${hc.coordinatorName}`,
    hub: hc.assignedHub?.hubName,
    project: hc.assignedHub?.project?.name,
  }));

  const fellows: Personnel[] = fellowRows.map((fellow) => ({
    id: fellow.id,
    role: ImplementerRole.FELLOW,
    label: `${fellow.fellowName}`,
    hub: fellow.hub?.hubName,
    project: fellow.hub?.project?.name,
  }));

  const clinicalLeads: Personnel[] = clinicalLeadRows.map((cl) => ({
    id: cl.id,
    role: ImplementerRole.CLINICAL_LEAD,
    label: `${cl.clinicalLeadName}`,
    hub: cl.assignedHub?.hubName,
    project: cl.assignedHub?.project?.name,
  }));

  const clinicalTeams: Personnel[] = clinicalTeamRows.map((ct) => ({
    id: ct.id,
    role: ImplementerRole.CLINICAL_TEAM,
    label: `${ct.name}`,
    hub: ct.assignedHub?.hubName,
    project: ct.assignedHub?.project?.name,
  }));

  const teachers: Personnel[] = teacherRows.map((t) => ({
    id: t.id,
    role: ImplementerRole.TEACHER,
    label: t.teacherName,
    hub: t.school.hub?.hubName,
    project: t.school.hub?.project?.name,
  }));

  const personnel = [
    ...admins,
    ...hubCoordinators,
    ...supervisors,
    ...fellows,
    ...clinicalLeads,
    ...clinicalTeams,
    ...teachers,
  ];

  const activePersonnelId = activeMembership.identifier || "";

  return { personnel, activePersonnelId };
}

export type ImplementerPersonnel = NonNullable<
  Awaited<ReturnType<typeof fetchImplementerPersonnel>>
>;

export const isCurrentUserAdmin = cache(async () => {
  // Derive the email from the session; never accept it from the caller. Otherwise any
  // caller could probe whether an arbitrary email is an admin.
  const session = await getCurrentUserSession();
  const email = session?.user.email;
  if (!email) {
    return false;
  }
  const adminUser = await db.query.adminUser.findFirst({
    where: (a, { eq }) => eq(a.email, email),
    columns: { id: true },
  });
  return adminUser !== undefined;
});
