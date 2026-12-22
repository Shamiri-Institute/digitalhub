"use client";

import type { ColumnDef, VisibilityState } from "@tanstack/react-table";
import type { ReactNode } from "react";
import DataTable from "#/components/data-table";
import { cn } from "#/lib/utils";

export default function ExpandableReportTable<TData, TSub>({
  data,
  columns,
  subColumns,
  getSubRows,
  emptyStateMessage,
  subEmptyStateMessage,
  container = false,
  subDisableSearch = true,
  subDisablePagination = true,
  renderTableActions,
  columnVisibilityState,
}: {
  data: TData[];
  columns: ColumnDef<TData>[];
  subColumns: ColumnDef<TSub>[];
  getSubRows: (row: TData) => TSub[] | undefined;
  emptyStateMessage: string;
  subEmptyStateMessage: string;
  container?: boolean;
  subDisableSearch?: boolean;
  subDisablePagination?: boolean;
  renderTableActions?: ReactNode;
  columnVisibilityState?: VisibilityState;
}) {
  return (
    <div className={cn(container && "container w-full grow space-y-3")}>
      <DataTable
        data={data}
        columns={columns}
        className="data-table data-table-action bg-white"
        emptyStateMessage={emptyStateMessage}
        renderTableActions={renderTableActions}
        columnVisibilityState={columnVisibilityState}
        renderSubComponent={({ row }) => (
          <DataTable
            isSubComponent
            data={getSubRows(row.original) ?? []}
            editColumns={false}
            columns={subColumns}
            className="data-table data-table-action border-0 bg-white"
            emptyStateMessage={subEmptyStateMessage}
            disableSearch={subDisableSearch}
            disablePagination={subDisablePagination}
          />
        )}
      />
    </div>
  );
}
