"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";

import { Button } from "#/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "#/components/ui/form";
import { Textarea } from "#/components/ui/textarea";
import { toast, toastOnError } from "#/components/ui/use-toast";
import { addCoordinationNote } from "#/lib/actions/clinical-team/referrals";
import {
  type CoordinationNote,
  CoordinationNoteSchema,
} from "#/lib/actions/clinical-team/referral-schemas";
import { zodResolver } from "#/lib/zod-resolver";

export function CoordinationNoteForm({ referralId }: { referralId: string }) {
  const [isSaving, startSaving] = useTransition();
  const form = useForm<CoordinationNote>({
    resolver: zodResolver(CoordinationNoteSchema),
    defaultValues: { text: "" },
  });

  const onSubmit = (values: CoordinationNote) => {
    startSaving(async () => {
      const response = await addCoordinationNote(referralId, values);
      toast({
        variant: response.success ? "default" : "destructive",
        description: response.message,
      });
      if (response.success) form.reset();
    });
  };

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={toastOnError(form.handleSubmit(onSubmit))}
        className="flex flex-col gap-2"
      >
        <FormField
          control={form.control}
          name="text"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="sr-only">New coordination note</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={2}
                  placeholder="e.g. Called the facility at 10:15, spoke to Nurse Grace"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          variant="outline"
          className="self-end"
          disabled={isSaving}
          loading={isSaving}
        >
          Add note
        </Button>
      </form>
    </Form>
  );
}
