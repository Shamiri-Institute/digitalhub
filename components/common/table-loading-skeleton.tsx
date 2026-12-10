import { Skeleton } from "#/components/ui/skeleton";

const ROW_KEYS = ["r0", "r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8", "r9"] as const;

export function TableLoadingSkeleton({
  columns = 6,
  className = "space-y-3 px-6 py-10",
}: {
  columns?: number;
  className?: string;
}) {
  const columnKeys = Array.from({ length: columns }, (_, i) => `c${i}`);

  return (
    <div className={className}>
      <div className="flex items-center justify-end gap-3">
        <Skeleton className="h-10 w-64 rounded-md" />
        <Skeleton className="h-10 w-32 rounded-md" />
      </div>
      <div className="overflow-hidden rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40">
            <tr>
              {columnKeys.map((colKey) => (
                <th key={colKey} className="px-4 py-3 text-left">
                  <Skeleton className="h-4 w-24" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {ROW_KEYS.map((rowKey) => (
              <tr key={rowKey}>
                {columnKeys.map((colKey) => (
                  <td key={colKey} className="px-4 py-3.5">
                    <Skeleton className="h-4 w-full max-w-[140px]" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
