"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm } from "react-hook-form";

import { EmergencySteps } from "#/app/(platform)/teacher/components/emergency-steps";
import { Button } from "#/components/ui/button";
import { buttonVariants } from "#/components/ui/button-variants";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "#/components/ui/form";
import { Textarea } from "#/components/ui/textarea";
import { toast, toastOnError, toastOnFailure } from "#/components/ui/use-toast";
import { flagAsEmergency } from "#/lib/actions/teacher/referrals";
import { type EscalateNote, EscalateNoteSchema } from "#/lib/actions/teacher/referral-schemas";
import { zodResolver } from "#/lib/zod-resolver";

/** An emergency on a referral the clinical team holds: the teacher acts, then tells them. */
export function FlagEmergencyForm({
  referralId,
  numbers,
}: {
  referralId: string;
  numbers: Parameters<typeof EmergencySteps>[0]["numbers"];
}) {
  const router = useRouter();
  const [isSaving, startSaving] = useTransition();
  const form = useForm<EscalateNote>({
    resolver: zodResolver(EscalateNoteSchema),
    defaultValues: { note: "" },
  });
  const referralHref = `/teacher/referrals/${referralId}`;

  const onSubmit = (values: EscalateNote) =>
    startSaving(() =>
      toastOnFailure(async () => {
        const response = await flagAsEmergency(referralId, values);
        toast({
          variant: response.success ? "default" : "destructive",
          description: response.message,
        });
        // The referral keeps the emergency steps up until the clinical team acts.
        if (response.success) router.replace(referralHref);
      }),
    );

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <EmergencySteps numbers={numbers} />
      <Form {...form}>
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={toastOnError(form.handleSubmit(onSubmit))}
        >
          <FormField
            control={form.control}
            name="note"
            render={({ field }) => (
              <FormItem required>
                <FormLabel>What is happening now?</FormLabel>
                <FormControl>
                  <Textarea {...field} rows={3} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="destructive" disabled={isSaving} loading={isSaving}>
              Tell the clinical team
            </Button>
            <Link href={referralHref} className={buttonVariants({ variant: "outline" })}>
              Cancel
            </Link>
          </div>
        </form>
      </Form>
    </div>
  );
}
