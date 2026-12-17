"use client";

import { Button } from "#/components/ui/button";
import { DialogClose, DialogFooter, useDialogSave } from "#/components/ui/dialog";
import { toast } from "#/components/ui/use-toast";
import type { ActionResponse } from "#/types/actions.types";

// The pieces every referral action dialog shares: run the action, toast its message, close.

/** A radio or checkbox option drawn as a bordered card that turns blue when chosen. */
export const optionClass =
  "flex cursor-pointer items-center gap-3 rounded-lg border border-grey-border p-3 text-sm transition-colors hover:bg-grey-bg has-[[data-checked]]:border-blue-base has-[[data-checked]]:bg-blue-bg";

export function useSubmit(onDone: () => void) {
  const { isSaving, save } = useDialogSave();
  const submit = (work: () => Promise<ActionResponse>) =>
    save(async () => {
      const response = await work();
      if (!response.success) {
        toast({ variant: "destructive", description: response.message });
        return;
      }
      toast({ description: response.message });
      onDone();
    });
  return { isSaving, submit };
}

export function DialogFormFooter({ isSaving, label }: { isSaving: boolean; label: string }) {
  return (
    <DialogFooter className="flex justify-end gap-2 pt-2">
      <DialogClose render={<Button variant="ghost" type="button" />}>Cancel</DialogClose>
      <Button variant="brand" type="submit" disabled={isSaving} loading={isSaving}>
        {label}
      </Button>
    </DialogFooter>
  );
}
