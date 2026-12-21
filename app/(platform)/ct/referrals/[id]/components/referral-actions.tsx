"use client";

import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Alert } from "#/components/ui/alert";
import { Button } from "#/components/ui/button";
import { DialogFormFooter, optionClass, useSubmit } from "#/components/referrals/dialog-form";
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select";
import { Textarea } from "#/components/ui/textarea";
import { toast, toastOnError } from "#/components/ui/use-toast";
import {
  REFERRAL_CLOSURE_OUTCOME_LABELS,
  type ReferralClosureOutcome,
  type ReferralUrgency,
  TEACHER_REFERRAL_STATUS_LABELS,
  type TeacherReferralStatus,
} from "#/db/enums";
import {
  acceptReferral,
  askSchoolForInformation,
  assignFacility,
  closeReferral,
  setAppointment,
  updateStage,
} from "#/lib/actions/clinical-team/referrals";
import {
  type AskForInformation,
  AskForInformationSchema,
  type AssignFacility,
  AssignFacilitySchema,
  type CloseReferral,
  CloseReferralSchema,
  FACILITY_CHANGE_REASONS,
  FACILITY_HOW,
  STAGES,
  type Stage,
  StageSchema,
} from "#/lib/actions/clinical-team/referral-schemas";
import { closingOutcomes } from "#/lib/teacher-referrals/follow-through";
import { suggestedAppointment } from "#/lib/teacher-referrals/queue";
import { canTransition } from "#/lib/teacher-referrals/transitions";
import { cn } from "#/lib/utils";
import { zodResolver } from "#/lib/zod-resolver";
import type { FacilityOption } from "#/lib/teacher-referrals/clinical-queries";

type Referral = {
  id: string;
  reference: string;
  status: TeacherReferralStatus;
  urgency: ReferralUrgency;
  facilityId: string | null;
  appointmentWith: string | null;
  appointmentBring: string | null;
  /** Reopened by an emergency after care, with no visit since. */
  waitingAfterReopen: boolean;
};

type DialogKind = "ask" | "facility" | "appointment" | "stage" | "close" | null;

const can = (status: TeacherReferralStatus, to: TeacherReferralStatus) =>
  status === to || canTransition(status, to, "CLINICAL_TEAM");

function AskForm({ referral, onDone }: { referral: Referral; onDone: () => void }) {
  const { isSaving, submit } = useSubmit(onDone);
  const form = useForm<AskForInformation>({
    resolver: zodResolver(AskForInformationSchema),
    defaultValues: { request: "" },
  });
  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={toastOnError(
          form.handleSubmit((values) => submit(() => askSchoolForInformation(referral.id, values))),
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Ask the school for information</DialogTitle>
        </DialogHeader>
        <FormField
          control={form.control}
          name="request"
          render={({ field }) => (
            <FormItem required>
              <FormLabel>What do you need?</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={3}
                  placeholder="e.g. Please confirm the parent's consent and a phone number for the escort."
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFormFooter isSaving={isSaving} label="Send to the school" />
      </form>
    </Form>
  );
}

function FacilityForm({
  referral,
  hubId,
  facilities,
  onDone,
}: {
  referral: Referral;
  hubId: string;
  facilities: FacilityOption[];
  onDone: () => void;
}) {
  const { isSaving, submit } = useSubmit(onDone);
  const changing = referral.facilityId !== null;
  const form = useForm<AssignFacility>({
    resolver: zodResolver(AssignFacilitySchema),
    defaultValues: {
      facilityId: "",
      how: "Called and sent the referral form",
      contactPerson: "",
      reason: null,
    },
  });
  const local = facilities.filter((f) => f.hubId === hubId);
  const others = facilities.filter((f) => f.hubId !== hubId);
  const facilityId = useWatch({ control: form.control, name: "facilityId" });
  const chosen = facilities.find((f) => f.id === facilityId);

  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={toastOnError(
          form.handleSubmit((values) => submit(() => assignFacility(referral.id, values))),
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">
            {changing ? "Change the facility" : "Assign a facility"}
          </DialogTitle>
        </DialogHeader>
        {facilities.length === 0 ? (
          <Alert variant="default" className="font-normal">
            There are no facilities on file. Add one in Facilities first.
          </Alert>
        ) : (
          <FormField
            control={form.control}
            name="facilityId"
            render={({ field }) => (
              <FormItem required>
                <FormLabel>Facility</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={(id) => {
                    field.onChange(id);
                    const facility = facilities.find((f) => f.id === id);
                    if (facility) form.setValue("contactPerson", facility.contactName);
                  }}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a facility" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="max-h-72">
                    {[
                      { label: "The school's hub", items: local },
                      { label: "Other hubs", items: others },
                    ]
                      .filter((group) => group.items.length > 0)
                      .map((group) => (
                        <SelectGroup key={group.label}>
                          <SelectLabel>{group.label}</SelectLabel>
                          {group.items.map((f) => (
                            <SelectItem
                              key={f.id}
                              value={f.id}
                              disabled={f.id === referral.facilityId}
                            >
                              {group.label === "Other hubs" ? `${f.name} · ${f.hubName}` : f.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      ))}
                  </SelectContent>
                </Select>
                {chosen && (
                  <p className="text-sm text-shamiri-text-dark-grey">
                    {[chosen.address, chosen.hours].filter(Boolean).join(" · ")}
                  </p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <FormField
          control={form.control}
          name="how"
          render={({ field }) => (
            <FormItem required>
              <FormLabel>How you referred</FormLabel>
              <RadioGroup
                value={field.value}
                onValueChange={field.onChange}
                className="grid gap-2 sm:grid-cols-2"
              >
                {FACILITY_HOW.map((how) => (
                  <label key={how} htmlFor={`how-${how}`} className={optionClass}>
                    <RadioGroupItem id={`how-${how}`} value={how} />
                    {how}
                  </label>
                ))}
              </RadioGroup>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="contactPerson"
          render={({ field }) => (
            <FormItem required>
              <FormLabel>Who you spoke to at the facility</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g. Nurse Grace Mwangi" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {changing && (
          <FormField
            control={form.control}
            name="reason"
            render={({ field }) => (
              <FormItem required>
                <FormLabel>Why it changes</FormLabel>
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a reason" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {FACILITY_CHANGE_REASONS.map((reason) => (
                      <SelectItem key={reason} value={reason}>
                        {reason}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <DialogFormFooter isSaving={isSaving} label="Save facility" />
      </form>
    </Form>
  );
}

const AppointmentFormSchema = z.object({
  at: z.string().min(1, { error: "Set the date and time." }),
  with: z.string(),
  bring: z.string(),
});
type AppointmentForm = z.infer<typeof AppointmentFormSchema>;

const APPOINTMENT_ACTIONS: Partial<Record<TeacherReferralStatus, string>> = {
  APPOINTMENT_SET: "Change the appointment",
  DID_NOT_ATTEND: "Rebook the appointment",
  SEEN: "Book the next visit",
  IN_CARE: "Book the next visit",
  REFERRED_ONWARD: "Book the next visit",
};
const appointmentAction = (status: TeacherReferralStatus) =>
  APPOINTMENT_ACTIONS[status] ?? "Record the appointment";

function AppointmentFormContent({ referral, onDone }: { referral: Referral; onDone: () => void }) {
  const { isSaving, submit } = useSubmit(onDone);
  const form = useForm<AppointmentForm>({
    resolver: zodResolver(AppointmentFormSchema),
    defaultValues: {
      at: suggestedAppointment(referral.urgency, new Date()),
      with: referral.appointmentWith ?? "",
      bring:
        referral.appointmentBring ??
        "SHA number or birth certificate, school ID and the referral slip",
    },
  });

  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={toastOnError(
          form.handleSubmit((values) =>
            submit(() =>
              setAppointment(referral.id, {
                at: new Date(values.at).toISOString(),
                with: values.with,
                bring: values.bring,
              }),
            ),
          ),
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">{appointmentAction(referral.status)}</DialogTitle>
        </DialogHeader>
        <FormField
          control={form.control}
          name="at"
          render={({ field }) => (
            <FormItem required>
              <FormLabel>Date and time</FormLabel>
              <FormControl>
                <Input {...field} type="datetime-local" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="with"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Clinician or desk</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="bring"
          render={({ field }) => (
            <FormItem>
              <FormLabel>What to bring</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
            </FormItem>
          )}
        />
        <DialogFormFooter isSaving={isSaving} label="Save appointment" />
      </form>
    </Form>
  );
}

const STAGE_LABELS: Record<(typeof STAGES)[number], string> = {
  SEEN: "Seen: first visit done",
  DID_NOT_ATTEND: "Did not attend",
  IN_CARE: "In care: continuing visits",
  REFERRED_ONWARD: "Referred onward",
  CARE_COMPLETED: "Care completed",
};

function StageForm({ referral, onDone }: { referral: Referral; onDone: () => void }) {
  const { isSaving, submit } = useSubmit(onDone);
  const stages = STAGES.filter((s) => canTransition(referral.status, s, "CLINICAL_TEAM"));
  const form = useForm<Stage>({
    resolver: zodResolver(StageSchema),
    defaultValues: { referredOnwardTo: null, nextStep: null, schoolSupport: null },
  });
  const stage = useWatch({ control: form.control, name: "stage" });
  const text = (
    name: "referredOnwardTo" | "nextStep" | "schoolSupport",
    label: string,
    placeholder: string,
    required = false,
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem required={required}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input {...field} value={field.value ?? ""} placeholder={placeholder} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={toastOnError(
          form.handleSubmit((values) => submit(() => updateStage(referral.id, values))),
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Update the stage</DialogTitle>
        </DialogHeader>
        <FormField
          control={form.control}
          name="stage"
          render={({ field }) => (
            <FormItem required>
              <FormLabel>Stage</FormLabel>
              <RadioGroup
                value={field.value ?? ""}
                onValueChange={field.onChange}
                className="grid gap-2"
              >
                {stages.map((s) => (
                  <label key={s} htmlFor={`stage-${s}`} className={optionClass}>
                    <RadioGroupItem id={`stage-${s}`} value={s} />
                    {STAGE_LABELS[s]}
                  </label>
                ))}
              </RadioGroup>
              <FormMessage />
            </FormItem>
          )}
        />
        {stage === "REFERRED_ONWARD" &&
          text(
            "referredOnwardTo",
            "Referred to",
            "e.g. Mathari National Teaching and Referral Hospital",
            true,
          )}
        {stage === "CARE_COMPLETED" && (
          <>
            {text(
              "nextStep",
              "Next step for the school (no clinical detail)",
              "e.g. Four sessions completed. No further visits needed.",
              true,
            )}
            {text(
              "schoolSupport",
              "Support the school can give",
              "e.g. Extra time in exams; check in every two weeks",
            )}
          </>
        )}
        <DialogFormFooter isSaving={isSaving} label="Save stage" />
      </form>
    </Form>
  );
}

function CloseForm({ referral, onDone }: { referral: Referral; onDone: () => void }) {
  const { isSaving, submit } = useSubmit(onDone);
  const form = useForm<CloseReferral>({ resolver: zodResolver(CloseReferralSchema) });
  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={toastOnError(
          form.handleSubmit((values) => submit(() => closeReferral(referral.id, values))),
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Close the referral</DialogTitle>
        </DialogHeader>
        <FormField
          control={form.control}
          name="outcome"
          render={({ field }) => (
            <FormItem required>
              <FormLabel>Outcome</FormLabel>
              <RadioGroup
                value={field.value ?? ""}
                onValueChange={field.onChange}
                className="grid gap-2"
              >
                {closingOutcomes(referral.status, "CLINICAL_TEAM", referral.waitingAfterReopen).map(
                  (outcome) => (
                    <label key={outcome} htmlFor={`outcome-${outcome}`} className={optionClass}>
                      <RadioGroupItem id={`outcome-${outcome}`} value={outcome} />
                      {REFERRAL_CLOSURE_OUTCOME_LABELS[outcome]}
                    </label>
                  ),
                )}
              </RadioGroup>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFormFooter isSaving={isSaving} label="Close referral" />
      </form>
    </Form>
  );
}

const WAITING: Partial<Record<TeacherReferralStatus, string>> = {
  CONSENT_PENDING: "Waiting for the parent's consent. The school sends the referral once it is in.",
  SELF_NAVIGATING:
    "The student is going to a facility on their own with the referral slip. The school follows up.",
  INFO_NEEDED: "Waiting for the school to reply.",
  CARE_COMPLETED: "Care completed. The school follows up and closes the referral.",
};

export function ReferralActions({
  referral,
  hubId,
  facilities,
  closureOutcome,
}: {
  referral: Referral;
  hubId: string;
  facilities: FacilityOption[];
  closureOutcome: ReferralClosureOutcome | null;
}) {
  const [open, setOpen] = useState<DialogKind>(null);
  const [isAccepting, startAccepting] = useTransition();
  const { status } = referral;
  const close = () => setOpen(null);

  const accept = () =>
    startAccepting(async () => {
      const response = await acceptReferral(referral.id);
      toast({
        variant: response.success ? "default" : "destructive",
        description: response.message,
      });
    });

  // Every button is a move the transition table allows the clinical team from this status.
  const buttons: { key: string; label: string; primary?: boolean; onClick: () => void }[] = [];
  if (canTransition(status, "ACCEPTED", "CLINICAL_TEAM")) {
    buttons.push({
      key: "accept",
      label: "Accept and start coordinating",
      primary: true,
      onClick: accept,
    });
  }
  if (canTransition(status, "INFO_NEEDED", "CLINICAL_TEAM")) {
    buttons.push({
      key: "ask",
      label: "Ask the school for information",
      onClick: () => setOpen("ask"),
    });
  }
  if (can(status, "FACILITY_ASSIGNED") && status !== "SUBMITTED") {
    buttons.push({
      key: "facility",
      label: referral.facilityId ? "Change the facility" : "Assign a facility",
      primary: status === "ACCEPTED",
      onClick: () => setOpen("facility"),
    });
  }
  if (can(status, "APPOINTMENT_SET") && referral.facilityId) {
    buttons.push({
      key: "appointment",
      label: appointmentAction(status),
      primary: status === "FACILITY_ASSIGNED" || status === "DID_NOT_ATTEND",
      onClick: () => setOpen("appointment"),
    });
  }
  if (STAGES.some((s) => canTransition(status, s, "CLINICAL_TEAM"))) {
    buttons.push({
      key: "stage",
      label: "Update the stage",
      primary: ["APPOINTMENT_SET", "SEEN", "IN_CARE", "REFERRED_ONWARD"].includes(status),
      onClick: () => setOpen("stage"),
    });
  }
  if (closingOutcomes(status, "CLINICAL_TEAM", referral.waitingAfterReopen).length > 0) {
    buttons.push({ key: "close", label: "Close the referral", onClick: () => setOpen("close") });
  }
  buttons.sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)));

  const message =
    status === "CLOSED"
      ? `Closed${closureOutcome ? `: ${REFERRAL_CLOSURE_OUTCOME_LABELS[closureOutcome]}` : ""}.`
      : WAITING[status];

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-grey-border bg-white p-4">
      <h2 className="text-base font-semibold text-shamiri-black">
        Next step · {TEACHER_REFERRAL_STATUS_LABELS[status]}
      </h2>
      {message && <p className="text-sm text-shamiri-text-dark-grey">{message}</p>}
      {buttons.length > 0 && (
        <div className="flex flex-col gap-2">
          {buttons.map((button, index) => (
            <Button
              key={button.key}
              type="button"
              variant={index === 0 && button.primary ? "brand" : "outline"}
              className={cn("w-full")}
              disabled={isAccepting}
              loading={button.key === "accept" && isAccepting}
              onClick={button.onClick}
            >
              {button.label}
            </Button>
          ))}
        </div>
      )}
      <Dialog open={open !== null} onOpenChange={(next) => !next && close()}>
        <DialogContent className="lg:max-w-lg" aria-describedby={undefined}>
          {open === "ask" && <AskForm referral={referral} onDone={close} />}
          {open === "facility" && (
            <FacilityForm
              referral={referral}
              hubId={hubId}
              facilities={facilities}
              onDone={close}
            />
          )}
          {open === "appointment" && <AppointmentFormContent referral={referral} onDone={close} />}
          {open === "stage" && <StageForm referral={referral} onDone={close} />}
          {open === "close" && <CloseForm referral={referral} onDone={close} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}
