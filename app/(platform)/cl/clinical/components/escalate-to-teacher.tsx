"use client";

import { useState } from "react";
import { type FieldPath, useForm } from "react-hook-form";

import { DialogFormFooter, optionClass, useSubmit } from "#/components/referrals/dialog-form";
import { ReferralTag } from "#/components/referrals/referral-tag";
import { Button } from "#/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "#/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "#/components/ui/form";
import { Input } from "#/components/ui/input";
import { RadioGroup, RadioGroupItem } from "#/components/ui/radio-group";
import { Textarea } from "#/components/ui/textarea";
import { toastOnError } from "#/components/ui/use-toast";
import {
  enumValues,
  REFERRAL_SERVICE_LABELS,
  REFERRAL_URGENCY_LABELS,
  ReferralService,
  type TeacherReferralStatus,
} from "#/db/enums";
import {
  BRIEF_URGENCIES,
  type ReferralBrief,
  ReferralBriefSchema,
} from "#/lib/actions/clinical-lead/referral-brief-schemas";
import { sendReferralBrief, withdrawBrief } from "#/lib/actions/clinical-lead/referral-briefs";
import { URGENCY_GUIDE } from "#/lib/teacher-referrals/form";
import { zodResolver } from "#/lib/zod-resolver";

const TEXTS: { name: FieldPath<ReferralBrief>; label: string; required?: boolean }[] = [
  { name: "parentScript", label: "What to tell the parent", required: true },
  { name: "studentScript", label: "What to tell the student", required: true },
  { name: "warningSigns", label: "Warning signs to watch for", required: true },
  { name: "doNotDisclose", label: "What not to disclose" },
  { name: "practicalNotes", label: "Practical notes" },
  { name: "clinicalNote", label: "Clinical note (only the clinical team sees it)" },
];

function WithdrawBriefForm({ referralId, onDone }: { referralId: string; onDone: () => void }) {
  const { isSaving, submit } = useSubmit(onDone);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit(() => withdrawBrief(referralId));
      }}
      className="space-y-4"
    >
      <DialogHeader>
        <DialogTitle>Withdraw the brief</DialogTitle>
      </DialogHeader>
      <p className="text-sm">
        The teacher can no longer confirm it, and it closes as withdrawn by Shamiri. You can
        escalate the case again later.
      </p>
      <DialogFormFooter isSaving={isSaving} label="Withdraw brief" />
    </form>
  );
}

function BriefForm({ caseId, onDone }: { caseId: string; onDone: () => void }) {
  const { isSaving, submit } = useSubmit(onDone);
  const form = useForm<ReferralBrief>({
    resolver: zodResolver(ReferralBriefSchema),
    defaultValues: {
      caseId,
      guardianContact: null,
      parentScript: "",
      studentScript: "",
      warningSigns: "",
      doNotDisclose: null,
      practicalNotes: null,
      clinicalNote: null,
    },
  });
  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={toastOnError(
          form.handleSubmit((values) => submit(() => sendReferralBrief(values))),
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Escalate to school teacher</DialogTitle>
        </DialogHeader>
        <FormField
          control={form.control}
          name="service"
          render={({ field }) => (
            <FormItem required>
              <FormLabel>Service needed</FormLabel>
              <RadioGroup
                aria-label="Service needed"
                value={field.value ?? ""}
                onValueChange={field.onChange}
                className="grid gap-2 sm:grid-cols-2"
              >
                {enumValues(ReferralService).map((value) => (
                  <label key={value} htmlFor={`service-${value}`} className={optionClass}>
                    <RadioGroupItem id={`service-${value}`} value={value} />
                    {REFERRAL_SERVICE_LABELS[value]}
                  </label>
                ))}
              </RadioGroup>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="urgency"
          render={({ field }) => (
            <FormItem required>
              <FormLabel>Urgency</FormLabel>
              <RadioGroup
                aria-label="Urgency"
                value={field.value ?? ""}
                onValueChange={field.onChange}
                className="grid gap-2 sm:grid-cols-2"
              >
                {BRIEF_URGENCIES.map((value) => (
                  <label key={value} htmlFor={`urgency-${value}`} className={optionClass}>
                    <RadioGroupItem id={`urgency-${value}`} value={value} />
                    {REFERRAL_URGENCY_LABELS[value]}: {URGENCY_GUIDE[value].due.toLowerCase()}
                  </label>
                ))}
              </RadioGroup>
              <p className="text-sm text-shamiri-text-dark-grey">
                An emergency cannot wait for a brief: phone the school and the nearest facility now.
              </p>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="guardianContact"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Parent or guardian contact</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  value={field.value ?? ""}
                  onChange={(event) => field.onChange(event.target.value || null)}
                  placeholder="e.g. Mother, 0712 345 678"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {TEXTS.map(({ name, label, required }) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem required={required}>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    onChange={(event) =>
                      field.onChange(required ? event.target.value : event.target.value || null)
                    }
                    rows={3}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        <DialogFormFooter isSaving={isSaving} label="Send brief" />
      </form>
    </Form>
  );
}

/** The case's referral, and the lead's handoff to the school's teacher. */
export function EscalateToTeacher({
  caseId,
  referralStatus,
  briefBlocker,
  pendingBrief,
}: {
  caseId: string;
  referralStatus: TeacherReferralStatus | null;
  briefBlocker: string | null;
  pendingBrief: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  return (
    <section
      aria-label="Referral"
      className="flex flex-wrap items-center gap-3 rounded-lg border border-grey-border bg-white p-4"
    >
      <ReferralTag status={referralStatus} />
      <Button
        type="button"
        variant="outline"
        disabled={briefBlocker !== null}
        onClick={() => setOpen(true)}
      >
        Escalate to school teacher
      </Button>
      {pendingBrief && (
        <Button type="button" variant="outline" onClick={() => setWithdrawing(true)}>
          Withdraw the brief
        </Button>
      )}
      {briefBlocker && <p className="text-sm text-shamiri-text-dark-grey">{briefBlocker}</p>}
      {pendingBrief && (
        <Dialog open={withdrawing} onOpenChange={setWithdrawing}>
          <DialogContent aria-describedby={undefined}>
            {withdrawing && (
              <WithdrawBriefForm referralId={pendingBrief} onDone={() => setWithdrawing(false)} />
            )}
          </DialogContent>
        </Dialog>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="lg:max-w-2xl" aria-describedby={undefined}>
          {open && <BriefForm caseId={caseId} onDone={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}
