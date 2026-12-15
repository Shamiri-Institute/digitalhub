import {
  getAllClinicalCasesData,
  getClinicalCasesInHub,
} from "#/app/(platform)/ct/clinical/actions";
import { LazyCasesBreakdown as CasesBreakdown } from "#/components/common/clinical/lazy-clinical-charts";
import AllHubClinicalCasesTable from "#/components/common/clinical/hub-clinical-cases-table";
import PageHeading from "#/components/ui/page-heading";

export default async function ClinicalPage() {
  const cases = await getClinicalCasesInHub();
  const casesData = await getAllClinicalCasesData();
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Clinical cases" />
      <CasesBreakdown
        casesByStatus={casesData.casesByStatus}
        casesByRiskStatus={casesData.casesByRiskStatus}
        casesBySession={casesData.casesBySession}
        casesBySupervisor={casesData.casesBySupervisor}
      />
      <AllHubClinicalCasesTable
        cases={cases}
        title="All Clinical Cases"
        mayReopen={false}
        emptyStateMessage="No clinical cases created by supervisors or clinical leads yet"
      />
    </div>
  );
}
