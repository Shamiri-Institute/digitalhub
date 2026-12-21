"use client";

import { addDays } from "date-fns";
import Link from "next/link";
import { useState } from "react";
import { type Control, type FieldPath, type FieldValues, useForm, useWatch } from "react-hook-form";

import { DialogFormFooter, optionClass, useSubmit } from "#/components/referrals/dialog-form";
import { Alert } from "#/components/ui/alert";
import { Button } from "#/components/ui/button";
import { buttonVariants } from "#/components/ui/button-variants";
import { Checkbox } from "#/components/ui/checkbox";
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
  ParentConsent,
  PARENT_CONSENT_LABELS,
  REFERRAL_CLOSURE_OUTCOME_LABELS,
  REFERRAL_FOLLOW_UP_TYPE_LABELS,
  SCHOOL_ATTENDANCE_LABELS,
  SHA_STATUS_LABELS,
  type ReferralUrgency,
  type ShaStatus,
  type TeacherReferralStatus,
} from "#/db/enums";
import {
  askToRebook,
  closeReferral,
  confirmBrief,
  logFollowUp,
  recordConsent,
  replyToClinicalTeam,
  requestShamiriSupport,
} from "#/lib/actions/teacher/referrals";
import {
  type CloseReferral,
  CloseReferralSchema,
  type ConfirmBrief,
  ConfirmBriefSchema,
  CONSENT_GIVEN,
  FOLLOW_UP_TYPES,
  type LogFollowUp,
  LogFollowUpSchema,
  NEXT_DATE_NEEDED,
  RATINGS,
  type Rebook,
  RebookSchema,
  type RecordConsent,
  RecordConsentSchema,
  type Reply,
  ReplySchema,
  type RequestSupport,
  RequestSupportSchema,
} from "#/lib/actions/teacher/referral-schemas";
import {
  closingOutcomes,
  SUPPORT_REASONS,
  type TeacherAction,
  teacherActions,
} from "#/lib/teacher-referrals/follow-through";
import { FOLLOW_UP_DAYS, kenyaDate } from "#/lib/teacher-referrals/form";
import { cn } from "#/lib/utils";
import { zodResolver } from "#/lib/zod-resolver";

type Referral = {
  id: string;
  status: TeacherReferralStatus;
  urgency: ReferralUrgency;
  shaStatus: ShaStatus | null;
  infoRequest: string | null;
  /** The follow-up date as yyyy-MM-dd, if one is set. */
  followUpDate: string | null;
  /** The clinical team receives the referral, so a concern can go to them. */
  sentToClinicalTeam: boolean;
  /** Why a brief can no longer be confirmed, if so. */
  confirmBlocker: string | null;
};

type Option = { value: string; label: string };
const options = <K extends string>(values: readonly K[], labels: Record<K, string>): Option[] =>
  values.map((value) => ({ value, label: labels[value] }));

const SHA_OPTIONS = options(
  ["REGISTERED", "NOT_REGISTERED", "UNKNOWN"] as const,
  SHA_STATUS_LABELS,
);
const ATTENDANCE = options(["YES", "PARTLY", "NO"] as const, SCHOOL_ATTENDANCE_LABELS);
const RATING_OPTIONS = RATINGS.map((value) => ({ value, label: value }));

type FieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  required?: boolean;
};

function RadioField<T extends FieldValues>({
  control,
  name,
  label,
  required,
  choices,
  className,
  onChange,
}: FieldProps<T> & { choices: Option[]; className?: string; onChange?: (value: string) => void }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem required={required}>
          <FormLabel>{label}</FormLabel>
          <RadioGroup
            aria-label={label}
            value={field.value ?? ""}
            onValueChange={(value) => {
              field.onChange(value);
              onChange?.(value);
            }}
            className={cn("grid gap-2", className)}
          >
            {choices.map((choice) => (
              <label key={choice.value} htmlFor={`${name}-${choice.value}`} className={optionClass}>
                <RadioGroupItem id={`${name}-${choice.value}`} value={choice.value} />
                {choice.label}
              </label>
            ))}
          </RadioGroup>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function CheckField<T extends FieldValues>({
  control,
  name,
  label,
  onChecked,
}: FieldProps<T> & { onChecked?: (checked: boolean) => void }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <div className="flex items-start gap-2">
            <FormControl>
              <Checkbox
                checked={field.value === true}
                onCheckedChange={(checked) => {
                  field.onChange(checked === true);
                  onChecked?.(checked === true);
                }}
              />
            </FormControl>
            <FormLabel className="leading-5 font-normal">{label}</FormLabel>
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function TextField<T extends FieldValues>({
  control,
  name,
  label,
  required,
  placeholder,
}: FieldProps<T> & { placeholder?: string }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem required={required}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Textarea
              {...field}
              value={field.value ?? ""}
              onChange={(event) => field.onChange(event.target.value || null)}
              rows={3}
              placeholder={placeholder}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function DateField<T extends FieldValues>({ control, name, label, required }: FieldProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem required={required}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input
              {...field}
              type="date"
              value={field.value ?? ""}
              onChange={(event) => field.onChange(event.target.value || null)}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** The teacher's notes on the student at school, asked again when closing. */
function SchoolCheck<T extends FieldValues>({ control }: { control: Control<T> }) {
  return (
    <>
      <RadioField
        control={control}
        name={"schoolAttendance" as FieldPath<T>}
        label="Attending school normally?"
        choices={ATTENDANCE}
        className="grid-cols-3"
      />
      <RadioField
        control={control}
        name={"studentRating" as FieldPath<T>}
        label="The student's own rating: how are you doing? (1 very hard, 5 very well)"
        choices={RATING_OPTIONS}
        className="grid-cols-5"
      />
      <TextField
        control={control}
        name={"note" as FieldPath<T>}
        label="Note (what you see at school, no clinical detail)"
        placeholder="e.g. More settled in class; asked for a quiet space during exams"
      />
    </>
  );
}

type FormProps = { referral: Referral; onDone: () => void };

function InputField<T extends FieldValues>({
  control,
  name,
  label,
  required,
  placeholder,
}: FieldProps<T> & { placeholder?: string }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem required={required}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input
              {...field}
              value={field.value ?? ""}
              onChange={(event) => field.onChange(event.target.value || null)}
              placeholder={placeholder}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function ConfirmBriefForm({ referral, onDone }: FormProps) {
  const { isSaving, submit } = useSubmit(onDone);
  const form = useForm<ConfirmBrief>({
    resolver: zodResolver(ConfirmBriefSchema),
    defaultValues: {
      urgency: referral.urgency,
      principalApproved: false,
      studentAssent: false,
      consentWitness: null,
      abuseConcern: false,
      reportedToPrincipal: false,
      sexualAssault72h: false,
      followUpDate: kenyaDate(addDays(new Date(), FOLLOW_UP_DAYS[referral.urgency])),
      escort: null,
      selfNavigating: false,
      selfNavReason: null,
      selfNavAgreed: false,
    },
  });
  const [consent, selfNavigating, abuseConcern, sexualAssault72h] = useWatch({
    control: form.control,
    name: ["parentConsent", "selfNavigating", "abuseConcern", "sexualAssault72h"],
  });
  const canGoAlone =
    referral.urgency !== "EMERGENCY" &&
    !abuseConcern &&
    consent !== undefined &&
    consent !== "NOT_YET" &&
    consent !== "PARENT_MAY_HARM";
  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={toastOnError(
          form.handleSubmit((values) => submit(() => confirmBrief(referral.id, values))),
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Confirm the brief</DialogTitle>
        </DialogHeader>
        <CheckField
          control={form.control}
          name="principalApproved"
          label="The principal has approved this referral (or I will tell them today, sharing only what they need)."
        />
        <CheckField
          control={form.control}
          name="studentAssent"
          label="I explained the referral to the student in simple words and they agree."
        />
        <RadioField
          control={form.control}
          name="parentConsent"
          label="Parent or guardian consent"
          required
          choices={options(enumValues(ParentConsent), PARENT_CONSENT_LABELS)}
          onChange={(value) => {
            // Going alone is only an answer while it is offered.
            if (value === "NOT_YET" || value === "PARENT_MAY_HARM") {
              form.setValue("selfNavigating", false);
            }
            if (value === "PARENT_MAY_HARM") form.setValue("abuseConcern", true);
          }}
        />
        {consent === "PHONE_WITNESSED" && (
          <InputField
            control={form.control}
            name="consentWitness"
            label="Witness to the phone consent"
            required
            placeholder="e.g. Deputy principal"
          />
        )}
        <CheckField
          control={form.control}
          name="abuseConcern"
          label="This involves suspected or disclosed abuse (physical, sexual, emotional, neglect, early marriage, FGM)."
          onChecked={(value) => {
            if (value) {
              form.setValue("selfNavigating", false);
            } else {
              form.setValue("reportedToPrincipal", false);
              form.setValue("sexualAssault72h", false);
            }
          }}
        />
        {abuseConcern && (
          <div className="ml-2 flex flex-col gap-4 border-l border-grey-border pl-5">
            <Alert variant="primary" className="font-normal">
              Report today, not just refer. Tell the principal the same day. The principal reports
              to the Sub-County Children&apos;s Officer and, for a crime, the police. If the
              principal is the concern, go to the Children&apos;s Officer directly.
            </Alert>
            <CheckField
              control={form.control}
              name="reportedToPrincipal"
              label="The principal (or the Children's Officer) has been told today."
            />
            <CheckField
              control={form.control}
              name="sexualAssault72h"
              label="Sexual assault in the last 72 hours."
            />
            {sexualAssault72h && (
              <Alert variant="destructive" className="font-normal">
                This becomes an Emergency for GBV and post-rape care, and goes to the clinical team
                now. Same-day facility visit. PEP to prevent HIV must start within 72 hours. If
                possible, the student should not wash or change clothes first.
              </Alert>
            )}
          </div>
        )}
        <RadioField
          control={form.control}
          name="shaStatus"
          label="SHA registration"
          required
          choices={SHA_OPTIONS}
        />
        <DateField control={form.control} name="followUpDate" label="Follow-up date" required />
        <InputField
          control={form.control}
          name="escort"
          label="Who will go with the student?"
          placeholder="e.g. Mother, boarding master"
        />
        {canGoAlone && (
          <CheckField
            control={form.control}
            name="selfNavigating"
            label="The student (or family) prefers to go to a facility on their own."
          />
        )}
        {canGoAlone && selfNavigating && (
          <>
            <InputField
              control={form.control}
              name="selfNavReason"
              label="Reason (no clinical detail)"
              placeholder="e.g. Family prefers their own doctor"
            />
            <CheckField
              control={form.control}
              name="selfNavAgreed"
              label="I have agreed this with the student, and they know they can come back to the school pathway at any time."
            />
          </>
        )}
        <DialogFormFooter isSaving={isSaving} label="Confirm the brief" />
      </form>
    </Form>
  );
}

function ConsentForm({ referral, onDone }: FormProps) {
  const { isSaving, submit } = useSubmit(onDone);
  const form = useForm<RecordConsent>({
    resolver: zodResolver(RecordConsentSchema),
    defaultValues: {
      consentWitness: null,
      studentAssent: false,
      reportedToPrincipal: false,
      shaStatus: referral.shaStatus ?? undefined,
    },
  });
  const consent = useWatch({ control: form.control, name: "parentConsent" });
  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={toastOnError(
          form.handleSubmit((values) => submit(() => recordConsent(referral.id, values))),
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Record consent</DialogTitle>
        </DialogHeader>
        <RadioField
          control={form.control}
          name="parentConsent"
          label="Parent or guardian consent"
          required
          choices={options(CONSENT_GIVEN, PARENT_CONSENT_LABELS)}
        />
        {consent === "PHONE_WITNESSED" && (
          <FormField
            control={form.control}
            name="consentWitness"
            render={({ field }) => (
              <FormItem required>
                <FormLabel>Witness to the phone consent</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ""} placeholder="e.g. Deputy principal" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        {consent === "PARENT_MAY_HARM" && (
          <CheckField
            control={form.control}
            name="reportedToPrincipal"
            label="I have told the principal, or the Children's Officer if the principal is the concern."
          />
        )}
        <CheckField
          control={form.control}
          name="studentAssent"
          label="I explained the referral to the student and they agree."
        />
        <RadioField
          control={form.control}
          name="shaStatus"
          label="SHA registration"
          required
          choices={SHA_OPTIONS}
        />
        <DialogFormFooter isSaving={isSaving} label="Record consent and send" />
      </form>
    </Form>
  );
}

function ReplyForm({ referral, onDone }: FormProps) {
  const { isSaving, submit } = useSubmit(onDone);
  const form = useForm<Reply>({ resolver: zodResolver(ReplySchema), defaultValues: { reply: "" } });
  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={toastOnError(
          form.handleSubmit((values) => submit(() => replyToClinicalTeam(referral.id, values))),
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Reply to the clinical team</DialogTitle>
        </DialogHeader>
        {referral.infoRequest && (
          <p className="rounded-lg bg-grey-bg p-3 text-sm whitespace-pre-line">
            {referral.infoRequest}
          </p>
        )}
        <TextField control={form.control} name="reply" label="Your reply" required />
        <DialogFormFooter isSaving={isSaving} label="Send reply" />
      </form>
    </Form>
  );
}

function RebookForm({ referral, onDone }: FormProps) {
  const { isSaving, submit } = useSubmit(onDone);
  const form = useForm<Rebook>({
    resolver: zodResolver(RebookSchema),
    defaultValues: { reason: "" },
  });
  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={toastOnError(
          form.handleSubmit((values) => submit(() => askToRebook(referral.id, values))),
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Ask the clinical team to rebook</DialogTitle>
        </DialogHeader>
        <TextField
          control={form.control}
          name="reason"
          label="Why was the visit missed, and what has been solved?"
          required
          placeholder="e.g. No fare. The bursar will cover it and the matron will go with her."
        />
        <DialogFormFooter isSaving={isSaving} label="Send request" />
      </form>
    </Form>
  );
}

function FollowUpForm({ referral, onDone }: FormProps) {
  const { isSaving, submit } = useSubmit(onDone);
  const alone = referral.status === "SELF_NAVIGATING";
  const form = useForm<LogFollowUp>({
    resolver: zodResolver(LogFollowUpSchema),
    defaultValues: {
      type: "CHECK_IN",
      date: kenyaDate(new Date()),
      stillInCare: null,
      seenAtFacility: null,
      schoolAttendance: null,
      studentRating: null,
      note: null,
      worried: false,
      // The date already planned stays unless the teacher changes it.
      nextFollowUpDate:
        referral.followUpDate && referral.followUpDate > kenyaDate(new Date())
          ? referral.followUpDate
          : null,
    },
  });
  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={toastOnError(
          form.handleSubmit((values) => {
            if (alone && !values.nextFollowUpDate) {
              form.setError("nextFollowUpDate", { message: NEXT_DATE_NEEDED });
              return;
            }
            return submit(() => logFollowUp(referral.id, values));
          }),
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Log a follow-up</DialogTitle>
        </DialogHeader>
        <RadioField
          control={form.control}
          name="type"
          label="Kind of follow-up"
          required
          choices={options(FOLLOW_UP_TYPES, REFERRAL_FOLLOW_UP_TYPE_LABELS)}
          className="sm:grid-cols-2"
        />
        <DateField control={form.control} name="date" label="Date" required />
        {alone ? (
          <RadioField
            control={form.control}
            name="seenAtFacility"
            label="Has the student been seen at a facility?"
            choices={[
              { value: "YES", label: "Yes" },
              { value: "NOT_YET", label: "Not yet" },
            ]}
            className="grid-cols-2"
          />
        ) : (
          <RadioField
            control={form.control}
            name="stillInCare"
            label="Still attending care?"
            choices={[
              { value: "YES", label: "Yes" },
              { value: "NO", label: "No" },
              { value: "NOT_SURE", label: "Not sure" },
            ]}
            className="grid-cols-3"
          />
        )}
        <SchoolCheck control={form.control} />
        <DateField
          control={form.control}
          name="nextFollowUpDate"
          label="Next follow-up date"
          required={alone}
        />
        {referral.sentToClinicalTeam && (
          <CheckField
            control={form.control}
            name="worried"
            label="I am worried: alert the clinical team now. For a danger sign, act on the emergency steps first."
          />
        )}
        <DialogFormFooter isSaving={isSaving} label="Save follow-up" />
      </form>
    </Form>
  );
}

function CloseForm({ referral, onDone }: FormProps) {
  const { isSaving, submit } = useSubmit(onDone);
  const form = useForm<CloseReferral>({
    resolver: zodResolver(CloseReferralSchema),
    defaultValues: { schoolAttendance: null, studentRating: null, note: null, confirmed: false },
  });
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
        <RadioField
          control={form.control}
          name="outcome"
          label="Outcome"
          required
          choices={options(closingOutcomes(referral.status), REFERRAL_CLOSURE_OUTCOME_LABELS)}
        />
        <SchoolCheck control={form.control} />
        <CheckField
          control={form.control}
          name="confirmed"
          label="The outcome is recorded and the student knows they can come back at any time."
        />
        <DialogFormFooter isSaving={isSaving} label="Close referral" />
      </form>
    </Form>
  );
}

function SupportForm({ referral, onDone }: FormProps) {
  const { isSaving, submit } = useSubmit(onDone);
  const form = useForm<RequestSupport>({
    resolver: zodResolver(RequestSupportSchema),
    defaultValues: { note: "" },
  });
  const reason = useWatch({ control: form.control, name: "reason" });
  return (
    <Form {...form}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={toastOnError(
          form.handleSubmit((values) => submit(() => requestShamiriSupport(referral.id, values))),
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Request Shamiri support</DialogTitle>
        </DialogHeader>
        <RadioField
          control={form.control}
          name="reason"
          label="Why the school needs Shamiri"
          required
          choices={Object.entries(SUPPORT_REASONS).map(([value, label]) => ({ value, label }))}
        />
        <TextField
          control={form.control}
          name="note"
          label="What is happening? (no clinical detail)"
          required
        />
        {reason === "EMERGENCY" && (
          <Alert variant="destructive" className="font-normal">
            Also phone your clinical lead now. Act on the emergency steps first.
          </Alert>
        )}
        <DialogFormFooter isSaving={isSaving} label="Send request" />
      </form>
    </Form>
  );
}

const ACTION_LABELS: Record<TeacherAction, string> = {
  confirmBrief: "Confirm the brief",
  consent: "Record consent and send",
  reply: "Reply to the clinical team",
  rebook: "Ask the clinical team to rebook",
  followUp: "Log a follow-up",
  close: "Close the referral",
  support: "Request Shamiri support",
};

const FORMS: Record<TeacherAction, (props: FormProps) => React.ReactNode> = {
  confirmBrief: ConfirmBriefForm,
  consent: ConsentForm,
  reply: ReplyForm,
  rebook: RebookForm,
  followUp: FollowUpForm,
  close: CloseForm,
  support: SupportForm,
};

export function TeacherReferralActions({
  referral,
  followUpDue,
  slipHref,
  emergencyHref,
}: {
  referral: Referral;
  followUpDue: boolean;
  slipHref: string | null;
  emergencyHref: string | null;
}) {
  const [open, setOpen] = useState<TeacherAction | null>(null);
  const close = () => setOpen(null);
  const actions = teacherActions(referral.status).filter(
    (action) => action !== "confirmBrief" || referral.confirmBlocker === null,
  );
  if (actions.length === 0 && !slipHref && !emergencyHref) return null;
  const [first] = actions;
  // The next step stands out, unless it is a follow-up that is not due yet.
  const primary = first !== "support" && (first !== "followUp" || followUpDue) ? first : null;
  const OpenForm = open ? FORMS[open] : null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {referral.confirmBlocker && (
        <p className="w-full text-sm text-shamiri-text-dark-grey">{referral.confirmBlocker}</p>
      )}
      {actions
        .filter((action) => action !== "support")
        .map((action) => (
          <Button
            key={action}
            type="button"
            variant={action === primary ? "brand" : "outline"}
            onClick={() => setOpen(action)}
          >
            {ACTION_LABELS[action]}
          </Button>
        ))}
      {slipHref && (
        <Link href={slipHref} className={buttonVariants({ variant: "outline" })}>
          Print the slip
        </Link>
      )}
      {emergencyHref && (
        <Link
          href={emergencyHref}
          className={buttonVariants({
            variant: "outline",
            className: "border-red-border text-shamiri-light-red hover:text-shamiri-light-red",
          })}
        >
          Report an emergency
        </Link>
      )}
      {actions.includes("support") && (
        <Button
          type="button"
          variant="ghost"
          className="text-shamiri-text-dark-grey sm:ml-auto"
          onClick={() => setOpen("support")}
        >
          {ACTION_LABELS.support}
        </Button>
      )}
      <Dialog open={open !== null} onOpenChange={(next) => !next && close()}>
        <DialogContent className="lg:max-w-lg" aria-describedby={undefined}>
          {OpenForm && <OpenForm referral={referral} onDone={close} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
