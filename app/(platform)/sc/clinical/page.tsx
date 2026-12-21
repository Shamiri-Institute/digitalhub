import { Suspense } from "react";
import ClinicalCasesStats from "#/app/(platform)/sc/clinical/components/cases-stats";
import ClinicalStatsLoader from "#/app/(platform)/sc/clinical/components/clinical-stats-loader";
import ClinicalTableLoader from "#/app/(platform)/sc/clinical/components/clinical-table-loader";
import ClinicalTableSection from "#/app/(platform)/sc/clinical/components/clinical-table-section";
import ReferredCasesLoader from "#/app/(platform)/sc/clinical/components/referred-cases-loader";
import ReferredCasesSection from "#/app/(platform)/sc/clinical/components/referred-cases-section";
import PageHeading from "#/components/ui/page-heading";
import PageFooter from "#/components/ui/page-footer";
import { Separator } from "#/components/ui/separator";

export default function ClinicalPage() {
  return (
    <div className="flex h-full w-full flex-col bg-white">
      <div className="container w-full grow space-y-5 py-7">
        <PageHeading title="Clinical cases" />
        <div className="flex flex-col items-stretch justify-between space-y-4">
          <Suspense fallback={<ClinicalStatsLoader />}>
            <ClinicalCasesStats />
          </Suspense>
          <Separator />
          <Suspense fallback={<ReferredCasesLoader />}>
            <ReferredCasesSection />
          </Suspense>
          <Suspense fallback={<ClinicalTableLoader />}>
            <ClinicalTableSection />
          </Suspense>
        </div>
      </div>
      <PageFooter />
    </div>
  );
}
