import { and, asc, eq, isNull } from "drizzle-orm";

import { db } from "#/db/client";
import type { FacilityService, ReferralService } from "#/db/enums";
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

const FACILITY_SERVICE: Record<ReferralService, FacilityService | null> = {
  COUNSELLING: "COUNSELLING",
  PSYCHIATRY_REVIEW: "PSYCHIATRY",
  ADOLESCENT_CLINIC: "ADOLESCENT_CLINIC",
  GBV_POST_RAPE_CARE: "GBV_POST_RAPE_CARE",
  SUBSTANCE_USE: "SUBSTANCE_USE",
  NOT_SURE: null,
};

/** The facilities that offer a referral's service. Every facility when the teacher was not sure. */
export function facilitiesOffering(service: ReferralService, facilities: HubFacility[]) {
  const wanted = FACILITY_SERVICE[service];
  return wanted ? facilities.filter((f) => f.services.includes(wanted)) : facilities;
}
