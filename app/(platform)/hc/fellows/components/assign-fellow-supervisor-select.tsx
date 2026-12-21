"use client";

import { useOptimistic, useTransition } from "react";
import { assignFellowSupervisor } from "#/app/(platform)/hc/schools/[visibleId]/fellows/actions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select";
import { toast, toastOnFailure } from "#/components/ui/use-toast";
import { cn } from "#/lib/utils";
import type { supervisor } from "#/db/schema";

export default function AssignFellowSupervisorSelect({
  fellowId,
  supervisorId,
  supervisors,
  disabled = false,
}: {
  fellowId: string;
  supervisorId: string | null;
  supervisors: Pick<typeof supervisor.$inferSelect, "id" | "supervisorName">[];
  disabled?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [shownSupervisorId, setShownSupervisorId] = useOptimistic(supervisorId);

  function assignSupervisor(newSupervisorId: string, { undoable = true } = {}) {
    // The assignment saves on pick, so the confirmation offers the way back to who it was before.
    const previousSupervisorId = supervisorId;
    startTransition(async () => {
      setShownSupervisorId(newSupervisorId);
      await toastOnFailure(async () => {
        const result = await assignFellowSupervisor({ fellowId, supervisorId: newSupervisorId });
        toast(
          result.success
            ? {
                description: result.message,
                action:
                  undoable && previousSupervisorId && previousSupervisorId !== newSupervisorId
                    ? {
                        label: "Undo",
                        onClick: () => assignSupervisor(previousSupervisorId, { undoable: false }),
                      }
                    : undefined,
              }
            : { variant: "destructive", description: result.error },
        );
      });
    });
  }

  return (
    <div className="flex">
      {disabled ? (
        supervisors.find((supervisor) => supervisor.id === shownSupervisorId)?.supervisorName
      ) : (
        <Select
          onValueChange={(value) => value && assignSupervisor(value)}
          value={shownSupervisorId ?? undefined}
        >
          <SelectTrigger
            aria-label="Supervisor"
            className={cn(
              "h-8 min-w-40 gap-1 px-2.5",
              supervisorId !== null
                ? "bg-white text-shamiri-text-dark-grey"
                : "border-shamiri-red bg-red-bg text-shamiri-light-red",
              isPending
                ? "pointer-events-none border-shamiri-light-grey bg-background-secondary text-shamiri-text-dark-grey focus:ring-shamiri-light-grey"
                : "pointer-events-auto",
            )}
          >
            <SelectValue placeholder="Select a supervisor" />
          </SelectTrigger>
          <SelectContent>
            {supervisors.map((supervisor) => {
              return (
                <SelectItem key={supervisor.id} value={supervisor.id}>
                  {supervisor.supervisorName}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
