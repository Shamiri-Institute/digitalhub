"use client";

import { addDays, format } from "date-fns";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { type Control, type FieldPath, useForm, useWatch } from "react-hook-form";

import RenderParsedPhoneNumber from "#/components/common/render-parsed-phone-number";
import { Alert } from "#/components/ui/alert";
import { Button } from "#/components/ui/button";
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
import { toast, toastOnError } from "#/components/ui/use-toast";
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
import { createReferral } from "#/lib/actions/teacher/referrals";
import {
  FOLLOW_UP_DAYS,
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

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t pt-6 first:border-t-0 first:pt-0">
      <h2 className="text-lg font-semibold text-shamiri-black">
        {n}. {title}
      </h2>
      {children}
    </section>
  );
}

function CheckboxField({
  control,
  name,
  label,
  onChecked,
}: {
  control: Control<NewReferral>;
  name: FieldPath<NewReferral>;
  label: string;
  onChecked?: (checked: boolean) => void;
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
}: {
  students: StudentOption[];
  boardingDay: string | null;
  facilities: HubFacility[];
}) {
  const router = useRouter();
  const [isSaving, startSaving] = useTransition();
  const form = useForm<NewReferral>({
    resolver: zodResolver(NewReferralSchema),
    defaultValues: {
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
  const [urgency, signs, abuseConcern, sexualAssault72h, parentConsent, selfNavigating, paper] =
    useWatch({
      control,
      name: [
        "urgency",
        "signs",
        "abuseConcern",
        "sexualAssault72h",
        "parentConsent",
        "selfNavigating",
        "enteredFromPaper",
      ],
    });
  const emergency = urgency === "EMERGENCY";
  const emergencyNumbers = facilities.flatMap((f) =>
    f.handlesEmergencies && f.emergencyPhone
      ? [{ id: f.id, name: f.name, phone: f.emergencyPhone }]
      : [],
  );

  const setUrgency = (value: ReferralUrgency) => {
    form.setValue("urgency", value, { shouldValidate: form.formState.isSubmitted });
    form.setValue("followUpDate", followUpFor(value));
    if (value === "EMERGENCY") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onSubmit = (values: NewReferral) => {
    startSaving(async () => {
      const response = await createReferral(values);
      if (!response.success || !response.data) {
        toast({ variant: "destructive", description: response.message });
        return;
      }
      toast({ description: response.message });
      router.push(
        response.data.status === "SELF_NAVIGATING"
          ? `/teacher/referrals/${response.data.id}/slip`
          : "/teacher/referrals",
      );
    });
  };

  const submitLabel = emergency
    ? "Record emergency referral"
    : selfNavigating
      ? "Record and give details"
      : parentConsent === "NOT_YET"
        ? "Save as consent pending"
        : "Send to the clinical team";

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={toastOnError(form.handleSubmit(onSubmit))}
        className="flex max-w-3xl flex-col gap-6"
      >
        {emergency && (
          <Alert variant="destructive" className="flex flex-col gap-3">
            <h2 className="text-base font-semibold">Emergency: act first, record after</h2>
            <ol className="list-decimal space-y-1 pl-5 font-normal">
              <li>Stay with the student. Never leave them alone. Send someone else for help.</li>
              <li>Make the area safe. Move anything that could cause harm, and other students.</li>
              <li>Phone a facility&apos;s emergency number (below).</li>
              <li>Tell the principal or the most senior staff member on duty.</li>
              <li>
                Get the student to a facility with an adult escort. Contact the parent unless they
                may be the cause of harm.
              </li>
              <li>Record the referral here, during or after the call.</li>
            </ol>
            {emergencyNumbers.length > 0 ? (
              <ul className="space-y-1">
                {emergencyNumbers.map((f) => (
                  <li key={f.id}>
                    {f.name}: {RenderParsedPhoneNumber(f.phone)}
                  </li>
                ))}
              </ul>
            ) : (
              <p>Your hub has no emergency numbers yet. Phone the nearest facility.</p>
            )}
            <p className="font-normal">Consent and principal approval are not needed to act.</p>
          </Alert>
        )}

        <Section n={1} title="Student">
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
                  <Input {...field} value={field.value ?? ""} placeholder="07XX XXX XXX (mother)" />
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
                <div className="grid gap-4 sm:grid-cols-2">
                  {REFERRAL_SIGN_GROUPS.map((group) => (
                    <fieldset
                      key={group.label}
                      className={group.danger ? "rounded-lg border-2 border-red-border p-3" : "p-3"}
                    >
                      <legend className="px-1 text-sm font-semibold">{group.label}</legend>
                      <div className="flex flex-col gap-2">
                        {(Object.entries(group.signs) as [ReferralSign, string][]).map(
                          ([code, label]) => (
                            <div key={code} className="flex items-start gap-2 text-sm">
                              <Checkbox
                                id={`sign-${code}`}
                                checked={field.value.includes(code)}
                                onCheckedChange={(checked) => {
                                  const next = checked
                                    ? [...field.value, code]
                                    : field.value.filter((s) => s !== code);
                                  field.onChange(next);
                                  if (mustBeEmergency({ signs: next, sexualAssault72h })) {
                                    setUrgency("EMERGENCY");
                                  }
                                }}
                              />
                              <label htmlFor={`sign-${code}`}>{label}</label>
                            </div>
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
            <Alert variant="destructive">You ticked a danger sign, so this is an Emergency.</Alert>
          )}
          <FormField
            control={control}
            name="urgency"
            render={({ field }) => (
              <FormItem required>
                <RadioGroup
                  value={field.value ?? ""}
                  onValueChange={(value) => setUrgency(value as ReferralUrgency)}
                  className="flex flex-col gap-3"
                >
                  {enumValues(ReferralUrgency).map((value) => (
                    <label
                      key={value}
                      htmlFor={`urgency-${value}`}
                      className="flex items-start gap-3 rounded-lg border p-3"
                    >
                      <RadioGroupItem id={`urgency-${value}`} value={value} className="mt-1" />
                      <span className="flex flex-col">
                        <span className="font-semibold">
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
          />
          {abuseConcern && (
            <div className="flex flex-col gap-3 pl-6">
              <Alert variant="primary" className="font-normal">
                Report today, not just refer. Tell the principal the same day. The principal reports
                to the Sub-County Children&apos;s Officer and, for a crime, the police. If the
                principal is the concern, go to the Children&apos;s Officer directly.
              </Alert>
              <CheckboxField
                control={control}
                name="reportedToPrincipal"
                label="The principal (or the Children's Officer) has been told today."
              />
              <CheckboxField
                control={control}
                name="sexualAssault72h"
                label="Sexual assault in the last 72 hours."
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
            </div>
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
            label="The principal has approved this referral (or I will tell them today, sharing only what they need)."
          />
          <CheckboxField
            control={control}
            name="studentAssent"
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
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (value === "PARENT_MAY_HARM") form.setValue("abuseConcern", true);
                  }}
                  className="flex flex-col gap-2"
                >
                  {enumValues(ParentConsent).map((value) => (
                    <label
                      key={value}
                      htmlFor={`consent-${value}`}
                      className="flex items-center gap-2 text-sm"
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
                : "The referral is saved as consent pending and is not sent yet. Explain again, invite the parent to school and answer their fears. If the student is at risk of harm, consent does not stop protection."}
            </Alert>
          )}
          {parentConsent === "PARENT_MAY_HARM" && (
            <Alert variant="primary" className="font-normal">
              Do not call, warn or question the parent. The principal and the Sub-County
              Children&apos;s Officer decide when the family is contacted and who consents to care.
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
                  onValueChange={field.onChange}
                  className="flex flex-col gap-2"
                >
                  {enumValues(ShaStatus).map((value) => (
                    <label
                      key={value}
                      htmlFor={`sha-${value}`}
                      className="flex items-center gap-2 text-sm"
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
                    <Input type="date" min={today()} {...field} />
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
          {!emergency && (
            <CheckboxField
              control={control}
              name="selfNavigating"
              label="The student (or family) prefers to go to a facility on their own."
            />
          )}
          {selfNavigating && !emergency && (
            <div className="flex flex-col gap-3 pl-6">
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
            </div>
          )}
          <CheckboxField
            control={control}
            name="enteredFromPaper"
            label="I am entering this from a paper form."
          />
          {paper && (
            <FormField
              control={control}
              name="paperDate"
              render={({ field }) => (
                <FormItem required className="pl-6 sm:w-1/2">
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

        <div className="flex justify-end gap-3 border-t pt-6">
          <Button type="button" variant="outline" onClick={() => router.push("/teacher/referrals")}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={emergency ? "destructive" : "brand"}
            disabled={isSaving}
            loading={isSaving}
          >
            {submitLabel}
          </Button>
        </div>
      </form>
    </Form>
  );
}
