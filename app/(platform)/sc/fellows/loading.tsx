import { TableLoadingSkeleton } from "#/components/common/table-loading-skeleton";

export default function TableSkeleton() {
  return (
    <div className="px-6 py-5">
      <TableLoadingSkeleton className="space-y-3" />
    </div>
  );
}
