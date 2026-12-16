"use client";

import { useForm, useWatch } from "react-hook-form";

import { Button } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  useDialogSave,
} from "#/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "#/components/ui/form";
import { Input } from "#/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select";
import { Separator } from "#/components/ui/separator";
import { toast, toastOnError } from "#/components/ui/use-toast";
import {
  FACILITY_OWNERSHIP_LABELS,
  FACILITY_SERVICE_LABELS,
  type FacilityService,
} from "#/db/enums";
import { KENYAN_COUNTIES } from "#/lib/app-constants/constants";
import {
  archiveFacility,
  createFacility,
  updateFacility,
} from "#/lib/actions/clinical-team/facilities";
import {
  type FacilityDetails,
  FacilityDetailsSchema,
} from "#/lib/actions/clinical-team/facility-schemas";
import { zodResolver } from "#/lib/zod-resolver";
import type { ActionResponse } from "#/types/actions.types";
import type { Facility, HubOption } from "../queries";

type DialogProps = { open: boolean; onOpenChange: (open: boolean) => void };

const NO_LEVEL = "none";
const LEVELS = [2, 3, 4, 5, 6];

const CONTACT_FIELDS = [
  { name: "mentalHealthContactName", label: "Mental health contact", type: "text", required: true },
  { name: "mentalHealthContactPhone", label: "Phone number", type: "tel", required: true },
  { name: "mentalHealthContactEmail", label: "Email address", type: "email", required: false },
] as const;

const EMPTY_DETAILS: FacilityDetails = {
  hubId: "",
  name: "",
  county: "",
  subCounty: "",
  level: null,
  ownership: "PUBLIC",
  address: "",
  hours: "",
  services: [],
  mentalHealthContactName: "",
  mentalHealthContactPhone: "",
  mentalHealthContactEmail: "",
  handlesEmergencies: false,
  emergencyPhone: "",
};

function facilityDetails(facility: Facility): FacilityDetails {
  return {
    hubId: facility.hubId,
    name: facility.name,
    county: facility.county ?? "",
    subCounty: facility.subCounty ?? "",
    level: facility.level,
    ownership: facility.ownership,
    address: facility.address ?? "",
    hours: facility.hours ?? "",
    services: facility.services,
    mentalHealthContactName: facility.mentalHealthContactName,
    mentalHealthContactPhone: facility.mentalHealthContactPhone,
    mentalHealthContactEmail: facility.mentalHealthContactEmail ?? "",
    handlesEmergencies: facility.handlesEmergencies,
    emergencyPhone: facility.emergencyPhone ?? "",
  };
}

function FacilityForm({
  title,
  submitLabel,
  hubs,
  defaultValues,
  submit,
  onDone,
}: {
  title: string;
  submitLabel: string;
  hubs: HubOption[];
  defaultValues: FacilityDetails;
  submit: (values: FacilityDetails) => Promise<ActionResponse>;
  onDone: () => void;
}) {
  const form = useForm<FacilityDetails>({
    resolver: zodResolver(FacilityDetailsSchema),
    defaultValues,
  });
  const selectedCounty = useWatch({ control: form.control, name: "county" });
  const handlesEmergencies = useWatch({ control: form.control, name: "handlesEmergencies" });
  const subCounties =
    KENYAN_COUNTIES.find((county) => county.name === selectedCounty)?.sub_counties ?? [];

  const textField = (name: "address" | "hours", label: string, className?: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  const { isSaving, save } = useDialogSave();

  const onSubmit = (values: FacilityDetails) => {
    save(async () => {
      const response = await submit(values);
      if (!response.success) {
        toast({ variant: "destructive", description: response.message });
        return;
      }
      toast({ description: response.message });
      onDone();
    });
  };

  return (
    <Form {...form}>
      <form noValidate onSubmit={toastOnError(form.handleSubmit(onSubmit))}>
        <DialogHeader>
          <DialogTitle className="text-xl">{title}</DialogTitle>
        </DialogHeader>
        <div className="grid max-h-[65vh] grid-cols-2 gap-4 overflow-y-auto px-1 py-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem required className="col-span-2">
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="hubId"
            render={({ field }) => (
              <FormItem required>
                <FormLabel>Hub</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select hub" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="max-h-60">
                    {hubs.map((hub) => (
                      <SelectItem key={hub.id} value={hub.id}>
                        {hub.hubName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="ownership"
            render={({ field }) => (
              <FormItem required>
                <FormLabel>Ownership</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {Object.entries(FACILITY_OWNERSHIP_LABELS).map(([ownership, label]) => (
                      <SelectItem key={ownership} value={ownership}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="level"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Level</FormLabel>
                <Select
                  onValueChange={(level) =>
                    field.onChange(level === NO_LEVEL ? null : Number(level))
                  }
                  value={field.value === null ? NO_LEVEL : String(field.value)}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={NO_LEVEL}>Not set</SelectItem>
                    {LEVELS.map((level) => (
                      <SelectItem key={level} value={String(level)}>
                        Level {level}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          {textField("hours", "Hours")}
          <FormField
            control={form.control}
            name="county"
            render={({ field }) => (
              <FormItem>
                <FormLabel>County</FormLabel>
                <Select
                  onValueChange={(county) => {
                    field.onChange(county);
                    form.setValue("subCounty", "");
                  }}
                  value={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select county" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="max-h-60">
                    {KENYAN_COUNTIES.map((county) => (
                      <SelectItem key={county.name} value={county.name}>
                        {county.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="subCounty"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Sub-county</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value}
                  disabled={subCounties.length === 0}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue
                        placeholder={selectedCounty ? "Select sub-county" : "Pick a county first"}
                      />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="max-h-60">
                    {subCounties.map((subCounty) => (
                      <SelectItem key={subCounty} value={subCounty}>
                        {subCounty}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          {textField("address", "Address", "col-span-2")}
          <FormField
            control={form.control}
            name="services"
            render={() => (
              <FormItem className="col-span-2">
                <FormLabel>Services</FormLabel>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(FACILITY_SERVICE_LABELS).map(([service, label]) => (
                    <FormField
                      key={service}
                      control={form.control}
                      name="services"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-y-0 space-x-3">
                          <FormControl>
                            <Checkbox
                              checked={field.value.includes(service as FacilityService)}
                              onCheckedChange={(checked) =>
                                field.onChange(
                                  checked === true
                                    ? [...field.value, service]
                                    : field.value.filter((chosen) => chosen !== service),
                                )
                              }
                            />
                          </FormControl>
                          <FormLabel className="font-medium">{label}</FormLabel>
                        </FormItem>
                      )}
                    />
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          {CONTACT_FIELDS.map(({ name, label, type, required }) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <FormItem required={required}>
                  <FormLabel>{label}</FormLabel>
                  <FormControl>
                    <Input {...field} type={type} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
          <FormField
            control={form.control}
            name="handlesEmergencies"
            render={({ field }) => (
              <FormItem className="col-span-2 flex flex-row items-center space-y-0 space-x-3">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                  />
                </FormControl>
                <FormLabel className="font-medium">Handles emergencies</FormLabel>
              </FormItem>
            )}
          />
          {handlesEmergencies && (
            <FormField
              control={form.control}
              name="emergencyPhone"
              render={({ field }) => (
                <FormItem required>
                  <FormLabel>Emergency phone number</FormLabel>
                  <FormControl>
                    <Input {...field} type="tel" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </div>
        <Separator className="mb-4" />
        <DialogFooter className="flex justify-end gap-2">
          <DialogClose render={<Button variant="ghost" type="button" />}>Cancel</DialogClose>
          <Button variant="brand" type="submit" disabled={isSaving} loading={isSaving}>
            {submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

export function AddFacilityDialog({
  open,
  onOpenChange,
  hubs,
}: DialogProps & { hubs: HubOption[] }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="lg:w-2/5 lg:max-w-none" aria-describedby={undefined}>
        <FacilityForm
          title="Add facility"
          submitLabel="Add facility"
          hubs={hubs}
          defaultValues={EMPTY_DETAILS}
          submit={createFacility}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

export function EditFacilityDialog({
  open,
  onOpenChange,
  facility,
  hubs,
}: DialogProps & { facility: Facility; hubs: HubOption[] }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="lg:w-2/5 lg:max-w-none" aria-describedby={undefined}>
        <FacilityForm
          title={`Edit ${facility.name}`}
          submitLabel="Save changes"
          hubs={hubs}
          defaultValues={facilityDetails(facility)}
          submit={(values) => updateFacility(facility.id, values)}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

export function ArchiveFacilityDialog({
  open,
  onOpenChange,
  facility,
}: DialogProps & { facility: Facility }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="lg:max-w-md">
        <ArchiveFacilityContent facility={facility} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ArchiveFacilityContent({ facility, onDone }: { facility: Facility; onDone: () => void }) {
  const { isSaving, save } = useDialogSave();

  const archive = () => {
    save(async () => {
      const response = await archiveFacility(facility.id);
      if (!response.success) {
        toast({ variant: "destructive", description: response.message });
        return;
      }
      toast({ description: response.message });
      onDone();
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-xl">Archive {facility.name}?</DialogTitle>
        <DialogDescription>It no longer appears in the facility list.</DialogDescription>
      </DialogHeader>
      <DialogFooter className="flex justify-end gap-2">
        <DialogClose render={<Button variant="ghost" type="button" autoFocus />}>
          Cancel
        </DialogClose>
        <Button
          variant="destructive"
          type="button"
          disabled={isSaving}
          loading={isSaving}
          onClick={archive}
        >
          Archive facility
        </Button>
      </DialogFooter>
    </>
  );
}
