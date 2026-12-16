import { and, asc, eq, isNull } from "drizzle-orm";

import { db } from "#/db/client";
import { referralFacility } from "#/db/schema";

/**
 * The active facilities of a hub, for a teacher: where to send a student and whom to phone. A
 * school's facilities are its hub's, never matched on county text.
 */
export function hubFacilities(hubId: string) {
  return db
    .select({
      id: referralFacility.id,
      name: referralFacility.name,
      address: referralFacility.address,
      hours: referralFacility.hours,
      services: referralFacility.services,
      mentalHealthContactName: referralFacility.mentalHealthContactName,
      mentalHealthContactPhone: referralFacility.mentalHealthContactPhone,
      handlesEmergencies: referralFacility.handlesEmergencies,
      emergencyPhone: referralFacility.emergencyPhone,
    })
    .from(referralFacility)
    .where(and(eq(referralFacility.hubId, hubId), isNull(referralFacility.archivedAt)))
    .orderBy(asc(referralFacility.name));
}

export type HubFacility = Awaited<ReturnType<typeof hubFacilities>>[number];
