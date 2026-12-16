"use server";

import { and, eq, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import type { z } from "zod";

import { currentClinicalTeam } from "#/app/auth";
import { db, type Transaction } from "#/db/client";
import { hub, referralFacility } from "#/db/schema";
import { actionFailure } from "#/lib/actions/action-error";
import { getActiveProjectId } from "#/lib/active-project-id";
import { ForbiddenRoleError, NotFoundError } from "#/lib/auth/require-auth-role";
import type { ActionResponse } from "#/types/actions.types";
import { type FacilityDetails, FacilityDetailsSchema } from "./facility-schemas";

type Scope = { implementerId: string; projectId: string };

async function requireClinicalTeamScope(): Promise<Scope> {
  const clinicalTeam = await currentClinicalTeam();
  if (!clinicalTeam) {
    throw new ForbiddenRoleError("Forbidden: this action requires the clinical team");
  }
  return {
    implementerId: clinicalTeam.profile.implementerId,
    projectId: await getActiveProjectId(),
  };
}

const inScope = (scope: Scope) =>
  and(
    eq(hub.implementerId, scope.implementerId),
    eq(hub.projectId, scope.projectId),
    isNull(hub.archivedAt),
  );

async function assertHubInScope(tx: Transaction, hubId: string, scope: Scope) {
  const [found] = await tx
    .select({ id: hub.id })
    .from(hub)
    .where(and(eq(hub.id, hubId), inScope(scope)));
  if (!found) {
    throw new NotFoundError("Hub");
  }
}

async function lockActiveFacility(tx: Transaction, facilityId: string, scope: Scope) {
  const [found] = await tx
    .select({ id: referralFacility.id, name: referralFacility.name })
    .from(referralFacility)
    .innerJoin(hub, eq(hub.id, referralFacility.hubId))
    .where(
      and(eq(referralFacility.id, facilityId), isNull(referralFacility.archivedAt), inScope(scope)),
    )
    .for("update", { of: referralFacility });
  if (!found) {
    throw new NotFoundError("Facility");
  }
  return found;
}

const blankToNull = (value: string) => (value === "" ? null : value);

function facilityRow(details: FacilityDetails) {
  return {
    ...details,
    county: blankToNull(details.county),
    subCounty: details.county === "" ? null : blankToNull(details.subCounty),
    address: blankToNull(details.address),
    hours: blankToNull(details.hours),
    mentalHealthContactEmail: blankToNull(details.mentalHealthContactEmail),
    emergencyPhone: details.handlesEmergencies ? details.emergencyPhone : null,
  };
}

export async function createFacility(
  data: z.input<typeof FacilityDetailsSchema>,
): Promise<ActionResponse> {
  try {
    const scope = await requireClinicalTeamScope();
    const parsed = FacilityDetailsSchema.parse(data);

    await db.transaction(async (tx) => {
      await assertHubInScope(tx, parsed.hubId, scope);
      await tx.insert(referralFacility).values(facilityRow(parsed));
    });

    refresh();
    return { success: true, message: `Added ${parsed.name}` };
  } catch (error) {
    return actionFailure(error, "Sorry, could not add the facility.");
  }
}

export async function updateFacility(
  facilityId: string,
  data: z.input<typeof FacilityDetailsSchema>,
): Promise<ActionResponse> {
  try {
    const scope = await requireClinicalTeamScope();
    const parsed = FacilityDetailsSchema.parse(data);

    await db.transaction(async (tx) => {
      const facility = await lockActiveFacility(tx, facilityId, scope);
      await assertHubInScope(tx, parsed.hubId, scope);
      await tx
        .update(referralFacility)
        .set(facilityRow(parsed))
        .where(eq(referralFacility.id, facility.id));
    });

    refresh();
    return { success: true, message: `Updated ${parsed.name}` };
  } catch (error) {
    return actionFailure(error, "Sorry, could not update the facility.");
  }
}

export async function archiveFacility(facilityId: string): Promise<ActionResponse> {
  try {
    const scope = await requireClinicalTeamScope();

    const archived = await db.transaction(async (tx) => {
      const facility = await lockActiveFacility(tx, facilityId, scope);
      await tx
        .update(referralFacility)
        .set({ archivedAt: new Date() })
        .where(eq(referralFacility.id, facility.id));
      return facility;
    });

    refresh();
    return { success: true, message: `Archived ${archived.name}` };
  } catch (error) {
    return actionFailure(error, "Sorry, could not archive the facility.");
  }
}
