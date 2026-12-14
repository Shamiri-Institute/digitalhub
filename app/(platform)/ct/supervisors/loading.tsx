import { TableLoadingSkeleton } from "#/components/common/table-loading-skeleton";
import { Separator } from "#/components/ui/separator";

export default function Loading() {
  return (
    <div className="space-y-3 px-6 py-10">
      <h1 className="text-2xl font-semibold">Supervisors</h1>
      <Separator />
      <TableLoadingSkeleton columns={5} className="space-y-3" />
    </div>
  );
}
