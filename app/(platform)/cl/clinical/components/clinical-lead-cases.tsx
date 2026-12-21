"use client";

import type { ColumnDef } from "@tanstack/react-table";

import type { ClinicalLeadCasesType } from "#/app/(platform)/cl/clinical/actions";
import { clinicalCaseColumns } from "#/app/(platform)/sc/clinical/columns";
import {
  ClinicalDiagnosingBoard,
  presentingIssuesPhase,
} from "#/app/(platform)/sc/clinical/components/clinical-diagnosing-board";
import ViewMarkClinicalSessions from "#/app/(platform)/sc/clinical/components/view-mark-clinical-sessions";
import DataTable from "#/components/data-table";
import { ReferralTag } from "#/components/referrals/referral-tag";
import { EscalateToTeacher } from "./escalate-to-teacher";

const referralColumn: ColumnDef<ClinicalLeadCasesType> = {
  accessorKey: "referralStatus",
  header: "Referral",
  cell: ({ row }) => <ReferralTag status={row.original.referralStatus} />,
};

export default function ClinicalLeadCases({
  clinicalLeadCases,
}: {
  clinicalLeadCases: ClinicalLeadCasesType[];
}) {
  return (
    <div className="mt-4">
      <h2 className="text-xl font-semibold">My Cases ({clinicalLeadCases.length})</h2>
      <DataTable
        urlState={{ prefix: "myCases" }}
        data={clinicalLeadCases}
        getRowId={(clinicalCase) => clinicalCase.id}
        columns={clinicalCaseColumns(undefined, [referralColumn])}
        className="data-table data-table-action bg-white lg:mt-4"
        renderSubComponent={({ row }) => (
          <div className="space-y-6 p-4">
            <EscalateToTeacher
              caseId={row.original.id}
              referralStatus={row.original.referralStatus}
              briefBlocker={row.original.briefBlocker}
              pendingBrief={row.original.pendingBrief}
            />
            <ClinicalDiagnosingBoard
              key={`${row.original.id}-${presentingIssuesPhase(row.original)}`}
              currentcase={row.original}
            />
            <ViewMarkClinicalSessions currentcase={row.original} />
          </div>
        )}
        emptyStateMessage="No clinical cases created by you"
      />
    </div>
  );
}
