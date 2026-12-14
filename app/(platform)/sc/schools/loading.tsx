import { TableLoadingSkeleton } from "#/components/common/table-loading-skeleton";

export default function Loading() {
  return (
    <div className="container w-full grow space-y-3 py-10">
      <TableLoadingSkeleton className="space-y-3" />
    </div>
  );
}
