"use client";

import { addDays, format } from "date-fns";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useTransition } from "react";
import {
  type Control,
  type DefaultValues,
  type FieldPath,
  useForm,
  useWatch,
} from "react-hook-form";

import { Alert } from "#/components/ui/alert";
import { Button } from "#/components/ui/button";
import { buttonVariants } from "#/components/ui/button-variants";
import { Checkbox } from "#/components/ui/checkbox";
import { Combobox } from "#/components/ui/combobox";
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
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select";
import { Textarea } from "#/components/ui/textarea";
import { toast, toastOnError, toastOnFailure } from "#/components/ui/use-toast";
import { cn } from "#/lib/utils";
import {
  enumValues,
  PARENT_CONSENT_LABELS,
  ParentConsent,
  REFERRAL_SERVICE_LABELS,
  REFERRAL_URGENCY_LABELS,
  ReferralService,
  ReferralUrgency,
  SHA_STATUS_LABELS,
  ShaStatus,
} from "#/db/enums";
import {
  EmergencyNumberList,
  EmergencySteps,
  emergencyNumbers as hubEmergencyNumbers,
} from "#/app/(platform)/teacher/components/emergency-steps";
import { createReferral, sendAsEmergency } from "#/lib/actions/teacher/referrals";
import {
  FOLLOW_UP_DAYS,
  initialStatus,
  isCalendarDate,
  mustBeEmergency,
  type NewReferral,
  NewReferralSchema,
  REFERRAL_SIGN_GROUPS,
  type ReferralSign,
  URGENCY_GUIDE,
} from "#/lib/teacher-referrals/form";
import type { HubFacility } from "#/lib/teacher-referrals/hub-facilities";
import { zodResolver } from "#/lib/zod-resolver";

type StudentOption = {
  id: string;
  name: string | null;
  admissionNumber: string | null;
  form: number | null;
  stream: string | null;
  openReferral: { id: string; reference: string } | null;
};

/** The open referral an emergency is sent on, with its answers to check. */
export type Escalating = {
  referralId: string;
  reference: string;
  values: Omit<DefaultValues<NewReferral>, "followUpDate">;
  // The follow-up date the referral has, as yyyy-MM-dd.
  followUpDate: string | null;
  // What the referral already records: child protection, consent, approval and SHA status. It is
  // never undone or replaced here, so the form shows it locked.
  locked: Record<
    | "abuseConcern"
    | "reportedToPrincipal"
    | "sexualAssault72h"
    | "principalApproved"
    | "studentAssent"
    | "parentConsent"
    | "shaStatus",
    boolean
  >;
  // The clinical team's question, if it asked the school one.
  infoRequest: string | null;
};

const today = () => format(new Date(), "yyyy-MM-dd");
const followUpFor = (urgency: ReferralUrgency) =>
  format(addDays(new Date(), FOLLOW_UP_DAYS[urgency]), "yyyy-MM-dd");

function studentLabel(s: StudentOption) {
  const details = [
    s.admissionNumber && `Adm ${s.admissionNumber}`,
    s.form && `Form ${s.form}${s.stream ? ` ${s.stream}` : ""}`,
  ].filter(Boolean);
  return [s.name ?? "Unnamed student", ...details].join(" · ");
}

// A school that is all boarders or all day scholars says which the student is.
function schoolBoarding(boardingDay: string | null) {
  if (boardingDay === "Boarding") return true;
  if (boardingDay === "Day") return false;
  return null;
}

// Numbered like the paper form, so a teacher copying one across can keep their place.
function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="flex items-baseline gap-2 border-b border-grey-border pb-3 text-lg font-semibold text-shamiri-black">
        <span className="tabular-nums text-shamiri-text-grey">{n}.</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

const optionClass = cn(
  "flex cursor-pointer items-start gap-3 rounded-lg border border-grey-border bg-white p-3 text-sm transition-colors",
  "hover:bg-grey-bg has-[[data-checked]]:border-blue-base has-[[data-checked]]:bg-blue-bg",
);
const dangerOptionClass =
  "has-[[data-checked]]:border-red-base has-[[data-checked]]:bg-red-bg hover:bg-red-bg";

const followUpLabel = (date: string) =>
  isCalendarDate(date) ? format(new Date(`${date}T00:00:00`), "EEE d MMM yyyy") : null;

function Nested({ children }: { children: React.ReactNode }) {
  return (
    <div className="ml-2 flex flex-col gap-4 border-l border-grey-border pl-5">{children}</div>
  );
}

function CheckboxField({
  control,
  name,
  label,
  onChecked,
  disabled,
}: {
  control: Control<NewReferral>;
  name: FieldPath<NewReferral>;
  label: string;
  onChecked?: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <div className="flex items-start gap-2">
            <FormControl>
              <Checkbox
                disabled={disabled}
                checked={field.value === true}
                onCheckedChange={(checked) => {
                  field.onChange(checked === true);
                  onChecked?.(checked === true);
                }}
              />
            </FormControl>
            <FormLabel className="font-normal leading-5">{label}</FormLabel>
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function NewReferralForm({
  students,
  boardingDay,
  facilities,
  escalating,
}: {
  students: StudentOption[];
  boardingDay: string | null;
  facilities: HubFacility[];
  escalating?: Escalating;
}) {
  const router = useRouter();
  const [isSaving, startSaving] = useTransition();
  // A recorded emergency keeps its steps and numbers on screen: the teacher may still have to phone.
  const [emergencyRecorded, setEmergencyRecorded] = useState<string | null>(null);
  const form = useForm<NewReferral>({
    resolver: zodResolver(NewReferralSchema),
    defaultValues: escalating
      ? {
          ...escalating.values,
          // Kept, unless it has passed: the form takes a date from today on.
          followUpDate:
            escalating.followUpDate && escalating.followUpDate >= today()
              ? escalating.followUpDate
              : followUpFor("EMERGENCY"),
        }
      : {
          studentId: "",
          boarding: schoolBoarding(boardingDay),
          guardianContact: null,
          signs: [],
          concernNote: null,
          askedAboutSuicide: false,
          abuseConcern: false,
          reportedToPrincipal: false,
          sexualAssault72h: false,
          service: "COUNSELLING",
          principalApproved: false,
          studentAssent: false,
          consentWitness: null,
          followUpDate: followUpFor("PRIORITY"),
          escort: null,
          selfNavigating: false,
          selfNavReason: null,
          selfNavAgreed: false,
          enteredFromPaper: false,
          paperDate: null,
        },
  });
  const { control } = form;
  const [
    urgency,
    signs,
    abuseConcern,
    sexualAssault72h,
    parentConsent,
    selfNavigating,
    paper,
    studentId,
    followUpDate,
  ] = useWatch({
    control,
    name: [
      "urgency",
      "signs",
      "abuseConcern",
      "sexualAssault72h",
      "parentConsent",
      "selfNavigating",
      "enteredFromPaper",
      "studentId",
      "followUpDate",
    ],
  });
  const chosenStudent = students.find((s) => s.id === studentId);
  const emergency = urgency === "EMERGENCY";
  const emergencyNumbers = hubEmergencyNumbers(facilities);

  // Going on one's own is hidden in an emergency, for child protection and without parent consent.
  // A tick left there could not be seen, so hiding it clears it.
  const canGoAlone = !emergency && !abuseConcern && parentConsent !== "NOT_YET";
  const clearSelfNavigation = () => {
    form.setValue("selfNavigating", false);
    form.setValue("selfNavAgreed", false);
  };

  const setUrgency = (value: ReferralUrgency) => {
    if (value === form.getValues("urgency")) return;
    form.setValue("urgency", value, { shouldValidate: form.formState.isSubmitted });
    form.setValue("followUpDate", followUpFor(value));
    if (value === "EMERGENCY") {
      clearSelfNavigation();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Unticking it hides its own questions, so it clears them too.
  const setAbuseConcern = (value: boolean) => {
    form.setValue("abuseConcern", value, { shouldValidate: form.formState.isSubmitted });
    if (value) {
      clearSelfNavigation();
    } else {
      form.setValue("reportedToPrincipal", false);
      form.setValue("sexualAssault72h", false);
    }
  };

  const onSubmit = (values: NewReferral) => {
    startSaving(() =>
      toastOnFailure(async () => {
        if (escalating) {
          const response = await sendAsEmergency(escalating.referralId, values);
          toast({
            variant: response.success ? "default" : "destructive",
            description: response.message,
          });
          // The referral keeps the emergency steps up until a clinician sees the student.
          if (response.success) router.replace(`/teacher/referrals/${escalating.referralId}`);
          return;
        }
        const response = await createReferral(values);
        if (!response.success || !response.data) {
          toast({ variant: "destructive", description: response.message });
          return;
        }
        toast({ description: response.message });
        if (values.urgency === "EMERGENCY") {
          setEmergencyRecorded(response.data.id);
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        router.push(
          response.data.status === "SELF_NAVIGATING"
            ? `/teacher/referrals/${response.data.id}/slip`
            : `/teacher/referrals/${response.data.id}`,
        );
      }),
    );
  };

  const status = initialStatus({ selfNavigating, parentConsent, urgency, abuseConcern });
  const outcome = escalating
    ? {
        submit: "Send as an emergency",
        next: `${escalating.reference} goes to the clinical team as an emergency.`,
      }
    : emergency
      ? { submit: "Record emergency referral", next: "Goes to the clinical team as an emergency." }
      : status === "SELF_NAVIGATING"
        ? {
            submit: "Record and give details",
            next: "The student goes on their own. You print a slip with the details.",
          }
        : status === "CONSENT_PENDING"
          ? {
              submit: "Save as consent pending",
              next: "Saved. The clinical team can see it, and starts work once consent is in.",
            }
          : { submit: "Send to the clinical team", next: "Goes to the clinical team." };

  if (emergencyRecorded) {
    return (
      <div className="flex max-w-2xl flex-col gap-6">
        <EmergencySteps numbers={emergencyNumbers} recorded />
        <Link
          href={`/teacher/referrals/${emergencyRecorded}`}
          className={buttonVariants({ variant: "outline" })}
        >
          Open the referral
        </Link>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={toastOnError(form.handleSubmit(onSubmit))}
        className="grid items-start gap-10 lg:grid-cols-[minmax(0,46rem)_20rem]"
      >
        <div className="flex min-w-0 flex-col gap-10">
          {emergency && <EmergencySteps numbers={emergencyNumbers} />}
          {escalating?.infoRequest && (
            <Alert variant="primary" className="font-normal">
              <span className="font-semibold">The clinical team asked:</span>{" "}
              {escalating.infoRequest} Answer it in your own words in section 2.
            </Alert>
          )}

          <Section n={1} title="Student">
            {escalating ? (
              <p className="font-medium text-shamiri-black">
                {chosenStudent && studentLabel(chosenStudent)}
              </p>
            ) : (
              <FormField
                control={control}
                name="studentId"
                render={({ field }) => (
                  <FormItem required>
                    <FormLabel>Student</FormLabel>
                    <FormControl>
                      <Combobox
                        items={students.map((s) => ({ id: s.id, label: studentLabel(s) }))}
                        activeItemId={field.value}
                        onSelectItem={field.onChange}
                        placeholder="Search your school's students"
                        inputPlaceholder="Name or admission number"
                        className="w-full"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            {chosenStudent?.openReferral && (
              <Alert variant="destructive" className="flex flex-col items-start gap-3">
                <p>
                  This student already has an open referral, {chosenStudent.openReferral.reference},
                  so a new one cannot be recorded. If they are in danger now, report the emergency
                  on {chosenStudent.openReferral.reference}.
                </p>
                {emergencyNumbers.length > 0 && <EmergencyNumberList numbers={emergencyNumbers} />}
                <Link
                  href={`/teacher/referrals/${chosenStudent.openReferral.id}/escalate`}
                  className={buttonVariants({ variant: "destructive" })}
                >
                  Report an emergency on {chosenStudent.openReferral.reference}
                </Link>
              </Alert>
            )}
            {schoolBoarding(boardingDay) === null && (
              <FormField
                control={control}
                name="boarding"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Boarding</FormLabel>
                    <Select
                      value={field.value === null ? "" : field.value ? "boarder" : "day"}
                      onValueChange={(value) => field.onChange(value === "boarder")}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="boarder">Boarder</SelectItem>
                        <SelectItem value="day">Day scholar</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={control}
              name="guardianContact"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parent or guardian contact</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      placeholder="07XX XXX XXX (mother)"
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </Section>

          <Section n={2} title="What you noticed">
            <FormField
              control={control}
              name="signs"
              render={({ field }) => (
                <FormItem>
                  <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                    {REFERRAL_SIGN_GROUPS.map((group) => (
                      <fieldset
                        key={group.label}
                        className={cn(
                          "flex flex-col gap-1 rounded-lg border p-2 pt-3",
                          group.danger ? "border-red-border bg-red-bg/40" : "border-transparent",
                        )}
                      >
                        <legend
                          className={cn(
                            "float-left mb-1 w-full px-2 text-sm font-semibold",
                            group.danger ? "text-shamiri-light-red" : "text-shamiri-text-dark-grey",
                          )}
                        >
                          {group.label}
                        </legend>
                        <div className="clear-both flex flex-col">
                          {(Object.entries(group.signs) as [ReferralSign, string][]).map(
                            ([code, label]) => (
                              <label
                                key={code}
                                htmlFor={`sign-${code}`}
                                className={cn(
                                  "flex cursor-pointer items-start gap-2.5 rounded-md px-2 py-1.5 text-sm",
                                  group.danger ? "hover:bg-red-bg" : "hover:bg-grey-bg",
                                )}
                              >
                                <Checkbox
                                  id={`sign-${code}`}
                                  className="mt-0.5"
                                  checked={field.value.includes(code)}
                                  onCheckedChange={(checked) => {
                                    const next = checked
                                      ? [...field.value, code]
                                      : field.value.filter((s) => s !== code);
                                    field.onChange(next);
                                    if (checked && code === "UNSAFE_AT_HOME") setAbuseConcern(true);
                                    if (mustBeEmergency({ signs: next, sexualAssault72h })) {
                                      setUrgency("EMERGENCY");
                                    }
                                  }}
                                />
                                {label}
                              </label>
                            ),
                          )}
                        </div>
                      </fieldset>
                    ))}
                  </div>
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name="concernNote"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    In your own words: facts only, how long it has lasted, what the student said
                  </FormLabel>
                  <FormControl>
                    <Textarea {...field} value={field.value ?? ""} rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <CheckboxField
              control={control}
              name="askedAboutSuicide"
              label='If I was worried, I asked directly: "Are you thinking about ending your life?"'
            />
          </Section>

          <Section n={3} title="How urgent is it?">
            {mustBeEmergency({ signs, sexualAssault72h }) && (
              <Alert variant="destructive">
                You ticked a danger sign, so this is an Emergency.
              </Alert>
            )}
            <FormField
              control={control}
              name="urgency"
              render={({ field }) => (
                <FormItem required>
                  <RadioGroup
                    value={field.value ?? ""}
                    onValueChange={(value) => setUrgency(value as ReferralUrgency)}
                    disabled={Boolean(escalating)}
                    className="grid gap-2 sm:grid-cols-2"
                  >
                    {enumValues(ReferralUrgency).map((value) => (
                      <label
                        key={value}
                        htmlFor={`urgency-${value}`}
                        className={cn(optionClass, value === "EMERGENCY" && dangerOptionClass)}
                      >
                        <RadioGroupItem id={`urgency-${value}`} value={value} className="mt-0.5" />
                        <span className="flex flex-col gap-0.5">
                          <span className="font-semibold text-shamiri-black">
                            {REFERRAL_URGENCY_LABELS[value]}: {URGENCY_GUIDE[value].due}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {URGENCY_GUIDE[value].hint}
                          </span>
                        </span>
                      </label>
                    ))}
                  </RadioGroup>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Section>

          <Section n={4} title="Child protection">
            <CheckboxField
              control={control}
              name="abuseConcern"
              label="This involves suspected or disclosed abuse (physical, sexual, emotional, neglect, early marriage, FGM)."
              onChecked={setAbuseConcern}
              disabled={escalating?.locked.abuseConcern}
            />
            {abuseConcern && (
              <Nested>
                <Alert variant="primary" className="font-normal">
                  Report today, not just refer. Tell the principal the same day. The principal
                  reports to the Sub-County Children&apos;s Officer and, for a crime, the police. If
                  the principal is the concern, go to the Children&apos;s Officer directly.
                </Alert>
                <CheckboxField
                  control={control}
                  name="reportedToPrincipal"
                  label="The principal (or the Children's Officer) has been told today."
                  disabled={escalating?.locked.reportedToPrincipal}
                />
                <CheckboxField
                  control={control}
                  name="sexualAssault72h"
                  label="Sexual assault in the last 72 hours."
                  disabled={escalating?.locked.sexualAssault72h}
                  onChecked={(checked) => {
                    if (!checked) return;
                    setUrgency("EMERGENCY");
                    form.setValue("service", "GBV_POST_RAPE_CARE");
                  }}
                />
                {sexualAssault72h && (
                  <Alert variant="destructive" className="font-normal">
                    Same-day facility visit. PEP to prevent HIV must start within 72 hours. If
                    possible, the student should not wash or change clothes first.
                  </Alert>
                )}
              </Nested>
            )}
          </Section>

          <Section n={5} title="Service needed">
            <FormField
              control={control}
              name="service"
              render={({ field }) => (
                <FormItem>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {enumValues(ReferralService).map((value) => (
                        <SelectItem key={value} value={value}>
                          {REFERRAL_SERVICE_LABELS[value]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Section>

          <Section n={6} title="Approval and consent">
            <CheckboxField
              control={control}
              name="principalApproved"
              disabled={escalating?.locked.principalApproved}
              label="The principal has approved this referral (or I will tell them today, sharing only what they need)."
            />
            <CheckboxField
              control={control}
              name="studentAssent"
              disabled={escalating?.locked.studentAssent}
              label="I explained the referral to the student in simple words and they agree."
            />
            <FormField
              control={control}
              name="parentConsent"
              render={({ field }) => (
                <FormItem required>
                  <FormLabel>Parent or guardian consent</FormLabel>
                  <RadioGroup
                    value={field.value ?? ""}
                    disabled={escalating?.locked.parentConsent}
                    onValueChange={(value) => {
                      field.onChange(value);
                      if (value === "PARENT_MAY_HARM") setAbuseConcern(true);
                      if (value === "NOT_YET") clearSelfNavigation();
                    }}
                    className="grid gap-2 sm:grid-cols-2"
                  >
                    {enumValues(ParentConsent).map((value) => (
                      <label
                        key={value}
                        htmlFor={`consent-${value}`}
                        className={cn(optionClass, "items-center")}
                      >
                        <RadioGroupItem id={`consent-${value}`} value={value} />
                        {PARENT_CONSENT_LABELS[value]}
                      </label>
                    ))}
                  </RadioGroup>
                  <FormMessage />
                </FormItem>
              )}
            />
            {parentConsent === "PHONE_WITNESSED" && (
              <FormField
                control={control}
                name="consentWitness"
                render={({ field }) => (
                  <FormItem required>
                    <FormLabel>Witness to the phone consent</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value ?? ""}
                        disabled={escalating?.locked.parentConsent}
                        placeholder="e.g. Deputy principal"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            {parentConsent === "NOT_YET" && (
              <Alert variant="primary" className="font-normal">
                {emergency
                  ? "In an emergency, consent is not needed to act. Keep trying to reach the family."
                  : abuseConcern
                    ? "Consent does not stop protection: the referral goes to the clinical team now. Keep trying to reach the family, unless they may be the cause of harm."
                    : "The referral waits as consent pending. The clinical team can see it, and starts work once consent is in. Explain again, invite the parent to school and answer their fears. If the student is at risk of harm, tick child protection: consent does not stop protection."}
              </Alert>
            )}
            {parentConsent === "PARENT_MAY_HARM" && (
              <Alert variant="primary" className="font-normal">
                Do not call, warn or question the parent. The principal and the Sub-County
                Children&apos;s Officer decide when the family is contacted and who consents to
                care.
              </Alert>
            )}
            <FormField
              control={control}
              name="shaStatus"
              render={({ field }) => (
                <FormItem required>
                  <FormLabel>SHA registration</FormLabel>
                  <RadioGroup
                    value={field.value ?? ""}
                    disabled={escalating?.locked.shaStatus}
                    onValueChange={field.onChange}
                    className="grid gap-2 sm:grid-cols-3"
                  >
                    {enumValues(ShaStatus).map((value) => (
                      <label
                        key={value}
                        htmlFor={`sha-${value}`}
                        className={cn(optionClass, "items-center")}
                      >
                        <RadioGroupItem id={`sha-${value}`} value={value} />
                        {SHA_STATUS_LABELS[value]}
                      </label>
                    ))}
                  </RadioGroup>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Section>

          <Section n={7} title="Follow-up">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={control}
                name="followUpDate"
                render={({ field }) => (
                  <FormItem required>
                    <FormLabel>Follow-up date</FormLabel>
                    <FormControl>
                      <Input type="date" min={today()} max="9999-12-31" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="escort"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Who will go with the student?</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value ?? ""}
                        placeholder="e.g. Mother, boarding master"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            {canGoAlone && (
              <CheckboxField
                control={control}
                name="selfNavigating"
                label="The student (or family) prefers to go to a facility on their own."
              />
            )}
            {selfNavigating && canGoAlone && (
              <Nested>
                <FormField
                  control={control}
                  name="selfNavReason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reason (no clinical detail)</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          value={field.value ?? ""}
                          placeholder="e.g. Family prefers their own doctor"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <CheckboxField
                  control={control}
                  name="selfNavAgreed"
                  label="I have agreed this with the student, and they know they can come back to the school pathway at any time."
                />
              </Nested>
            )}
            {!escalating && (
              <CheckboxField
                control={control}
                name="enteredFromPaper"
                label="I am entering this from a paper form."
              />
            )}
            {paper && (
              <FormField
                control={control}
                name="paperDate"
                render={({ field }) => (
                  <FormItem required className="ml-2 border-l border-grey-border pl-5 sm:w-1/2">
                    <FormLabel>Date on the paper form</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        max={today()}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value || null)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </Section>
        </div>

        <aside
          className={cn(
            "flex flex-col gap-5 rounded-xl border bg-white p-5 lg:sticky lg:top-6",
            emergency ? "border-red-border" : "border-grey-border",
          )}
        >
          <h2 className="text-base font-semibold text-shamiri-black">This referral</h2>
          <dl className="grid gap-3 text-sm">
            <SummaryRow term="Student">
              {chosenStudent ? (chosenStudent.name ?? "Unnamed student") : null}
            </SummaryRow>
            <SummaryRow term="Urgency" danger={emergency}>
              {urgency
                ? `${REFERRAL_URGENCY_LABELS[urgency]}: ${URGENCY_GUIDE[urgency].due}`
                : null}
            </SummaryRow>
            <SummaryRow term="Follow-up">
              {followUpDate ? followUpLabel(followUpDate) : null}
            </SummaryRow>
            <SummaryRow term="What happens">{outcome.next}</SummaryRow>
          </dl>
          <div className="flex flex-col gap-2">
            <Button
              type="submit"
              variant={emergency ? "destructive" : "brand"}
              disabled={isSaving || Boolean(chosenStudent?.openReferral)}
              loading={isSaving}
            >
              {outcome.submit}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                router.push(
                  escalating ? `/teacher/referrals/${escalating.referralId}` : "/teacher/referrals",
                )
              }
            >
              Cancel
            </Button>
          </div>
        </aside>
      </form>
    </Form>
  );
}

function SummaryRow({
  term,
  danger,
  children,
}: {
  term: string;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-shamiri-text-grey">{term}</dt>
      <dd className={cn("font-medium", danger ? "text-shamiri-light-red" : "text-shamiri-black")}>
        {children ?? <span className="font-normal text-shamiri-text-grey">Not chosen yet</span>}
      </dd>
    </div>
  );
}
