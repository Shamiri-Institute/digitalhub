"use client";

import { useForm } from "react-hook-form";
import type { z } from "zod";

import { Button } from "#/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Separator } from "#/components/ui/separator";
import { toast, toastOnError } from "#/components/ui/use-toast";
import { TeacherDetailsSchema } from "#/lib/actions/teacher/manage-teacher-schemas";
import { addTeacher, replaceTeacher, updateTeacher } from "#/lib/actions/teacher/manage-teachers";
import { zodResolver } from "#/lib/zod-resolver";
import type { ActionResponse } from "#/types/actions.types";
import type { ActiveTeacher, HubSchoolTeacher } from "../queries";

type FormValues = z.infer<typeof TeacherDetailsSchema>;

type DialogProps = { open: boolean; onOpenChange: (open: boolean) => void };

const FIELDS = [
  { name: "teacherName", label: "Full name", type: "text" },
  { name: "teacherEmail", label: "Email address", type: "email" },
  { name: "cellNumber", label: "Phone number", type: "tel" },
  { name: "title", label: "Title", type: "text" },
] as const;

const EMPTY_DETAILS: FormValues = { teacherName: "", teacherEmail: "", cellNumber: "", title: "" };

function pointPersonDetails(school: HubSchoolTeacher): FormValues {
  return {
    ...EMPTY_DETAILS,
    teacherName: school.pointPersonName ?? "",
    teacherEmail: school.pointPersonEmail ?? "",
    cellNumber: school.pointPersonPhone ?? "",
  };
}

function TeacherForm({
  title,
  description,
  submitLabel,
  defaultValues,
  submit,
  onDone,
}: {
  title: string;
  description: string;
  submitLabel: string;
  defaultValues: FormValues;
  submit: (values: FormValues) => Promise<ActionResponse>;
  onDone: () => void;
}) {
  const form = useForm<FormValues>({
    resolver: zodResolver(TeacherDetailsSchema),
    defaultValues,
  });

  const onSubmit = async (values: FormValues) => {
    const response = await submit(values);
    if (!response.success) {
      toast({ variant: "destructive", description: response.message });
      return;
    }
    toast({ description: response.message });
    onDone();
  };

  return (
    <Form {...form}>
      <form noValidate onSubmit={toastOnError(form.handleSubmit(onSubmit))}>
        <DialogHeader>
          <DialogTitle className="text-xl">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-4">
          {FIELDS.map(({ name, label, type }) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <FormItem required>
                  <FormLabel>{label}</FormLabel>
                  <FormControl>
                    <Input {...field} type={type} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
        </div>
        <Separator className="mb-4" />
        <DialogFooter className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={onDone}>
            Cancel
          </Button>
          <Button
            variant="brand"
            type="submit"
            disabled={form.formState.isSubmitting}
            loading={form.formState.isSubmitting}
          >
            {submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

export function AddTeacherDialog({
  open,
  onOpenChange,
  school,
}: DialogProps & { school: HubSchoolTeacher }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="lg:w-2/5 lg:max-w-none">
        <TeacherForm
          title="Add teacher"
          description={`They refer students at ${school.schoolName} and can sign in as soon as they are added. The details start from the school's point person.`}
          submitLabel="Add teacher"
          defaultValues={pointPersonDetails(school)}
          submit={(values) => addTeacher(school.id, values)}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

export function EditTeacherDialog({
  open,
  onOpenChange,
  school,
  teacher,
}: DialogProps & { school: HubSchoolTeacher; teacher: ActiveTeacher }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="lg:w-2/5 lg:max-w-none">
        <TeacherForm
          title={`Edit ${teacher.teacherName}`}
          description={`${school.schoolName}'s teacher. A new email becomes their login email.`}
          submitLabel="Save changes"
          defaultValues={{
            teacherName: teacher.teacherName,
            teacherEmail: teacher.teacherEmail,
            cellNumber: teacher.cellNumber ?? "",
            title: teacher.title ?? "",
          }}
          submit={(values) => updateTeacher(teacher.id, values)}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

export function ReplaceTeacherDialog({
  open,
  onOpenChange,
  school,
  teacher,
}: DialogProps & { school: HubSchoolTeacher; teacher: ActiveTeacher }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="lg:w-2/5 lg:max-w-none">
        <TeacherForm
          title={`Replace ${teacher.teacherName}`}
          description={`${teacher.teacherName} loses access to the platform. The new teacher takes over ${school.schoolName}'s referrals.`}
          submitLabel="Replace teacher"
          defaultValues={EMPTY_DETAILS}
          submit={(values) => replaceTeacher(teacher.id, values)}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
