import { type ComponentProps, Suspense } from "react";
import type ClinicalStats from "#/components/common/clinical/clinical-stats";
import ClinicalStatsLoader from "#/components/common/clinical/clinical-stats-loader";
import { LazyClinicalStats } from "#/components/common/clinical/lazy-clinical-charts";

export default async function ClinicalStatsWrapper({
  getData,
}: {
  getData: () => Promise<ComponentProps<typeof ClinicalStats>["clinicalData"]>;
}) {
  const clinicalData = await getData();
  return (
    <Suspense fallback={<ClinicalStatsLoader />}>
      <LazyClinicalStats clinicalData={clinicalData} />
    </Suspense>
  );
}
