import { currentClinicalTeam } from "#/app/auth";
import { db } from "#/db/client";
import { getActiveProjectId } from "#/lib/active-project-id";

/** The active project's hubs of the clinical team's implementer, each with its active facilities. */
export async function fetchFacilityHubs() {
  const clinicalTeam = await currentClinicalTeam();
  if (!clinicalTeam) {
    throw new Error("Unauthorized");
  }
  const projectId = await getActiveProjectId();
  return db.query.hub.findMany({
    where: (h, { and, eq, isNull }) =>
      and(
        eq(h.implementerId, clinicalTeam.profile.implementerId),
        eq(h.projectId, projectId),
        isNull(h.archivedAt),
      ),
    columns: { id: true, hubName: true },
    with: {
      referralFacilities: {
        where: (f, { isNull }) => isNull(f.archivedAt),
        columns: { createdAt: false, updatedAt: false, archivedAt: false },
        orderBy: (f, { asc }) => [asc(f.name), asc(f.id)],
      },
    },
    orderBy: (h, { asc }) => [asc(h.hubName), asc(h.id)],
  });
}

type FacilityHub = Awaited<ReturnType<typeof fetchFacilityHubs>>[number];
export type HubOption = Pick<FacilityHub, "id" | "hubName">;
export type Facility = FacilityHub["referralFacilities"][number] & { hubName: string };
