"use client";

import type { interventionSession, sessionName } from "#/db/schema";
import { addHours, format } from "date-fns";
import type React from "react";
import { type Dispatch, type SetStateAction } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { MarkAttendanceSchema } from "#/app/(platform)/hc/schemas";
import { Button } from "#/components/ui/button";
import {
  Dialog,
  DialogContent,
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
import { RadioGroup, RadioGroupItem } from "#/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select";
import { Separator } from "#/components/ui/separator";
import { Textarea } from "#/components/ui/textarea";
import { toast, toastOnError } from "#/components/ui/use-toast";
import { cn, sessionDisplayName } from "#/lib/utils";
import { zodResolver } from "#/lib/zod-resolver";

type Attendance = {
  id: string;
  attendanceId: string;
  sessionId: string;
  attended: boolean | null;
  absenceReason: string | null;
  comments?: string | null;
};

type MarkAttendanceProps = {
  id?: string;
  title: string;
  children: React.ReactNode;
  sessions?: (typeof interventionSession.$inferSelect & {
    session: typeof sessionName.$inferSelect | null;
  })[];
  attendances: Attendance[];
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  markAttendanceAction: (data: z.infer<typeof MarkAttendanceSchema>) => Promise<{
    success: boolean;
    message: string;
  }>;
  markBulkAttendanceAction?: (
    ids: string[],
    data: z.infer<typeof MarkAttendanceSchema>,
  ) => Promise<{
    success: boolean;
    message: string;
  }>;
  selectedSessionId?: string;
  sessionMode?: "single" | "many";
  bulkMode?: boolean;
  setBulkMode?: Dispatch<SetStateAction<boolean>>;
  selectedIds?: string[];
  onSuccess?: () => void;
};

export function MarkAttendance(props: MarkAttendanceProps) {
  return (
    <Dialog
      open={props.isOpen}
      onOpenChange={(open) => {
        if (!open) props.setBulkMode?.(false);
        props.setIsOpen(open);
      }}
    >
      <DialogContent className="lg:w-2/5 lg:max-w-none">
        <MarkAttendanceContent {...props} />
      </DialogContent>
    </Dialog>
  );
}

function MarkAttendanceContent({
  title,
  children,
  sessions,
  attendances,
  id,
  setIsOpen,
  markAttendanceAction,
  markBulkAttendanceAction,
  selectedSessionId,
  sessionMode = "many",
  bulkMode = false,
  setBulkMode,
  selectedIds,
  onSuccess,
}: MarkAttendanceProps) {
  const selectableSessions = (sessions ?? [])
    .filter((session) => session.occurred)
    .toSorted((a, b) => a.sessionDate.getTime() - b.sessionDate.getTime());

  const form = useForm<z.infer<typeof MarkAttendanceSchema>>({
    resolver: zodResolver(MarkAttendanceSchema),
    defaultValues: getDefaultValues(selectedSessionId),
  });

  const statusWatcher = form.watch("attended");

  function getDefaultValues(sessionId?: string) {
    const defaultSession = sessionId || selectableSessions.at(-1)?.id;
    // Callers keep the row opened last in state, and it need not be one of the selected rows.
    const defaultAttendance = bulkMode
      ? undefined
      : attendances.find((attendance) => attendance.sessionId === defaultSession);
    return {
      sessionId: defaultSession,
      id: bulkMode ? undefined : id,
      attended: defaultAttendance ? getAttendanceStatus(defaultAttendance) : "unmarked",
      absenceReason: defaultAttendance?.absenceReason ?? undefined,
      comments: defaultAttendance?.comments ?? undefined,
      bulkMode,
    };
  }

  function close() {
    setBulkMode?.(false);
    setIsOpen(false);
  }

  const onSubmit = async (data: z.infer<typeof MarkAttendanceSchema>) => {
    let response:
      | {
          success: boolean;
          message: string;
        }
      | undefined;
    if (bulkMode && markBulkAttendanceAction && selectedIds) {
      response = await markBulkAttendanceAction(selectedIds, data);
    } else {
      response = await markAttendanceAction(data);
    }

    if (!response.success) {
      toast({
        variant: "destructive",
        description: response.message ?? "Something went wrong during submission, please try again",
      });
      return;
    }
    toast({
      description: response.message,
    });

    onSuccess?.();
    close();
  };

  function getAttendanceStatus(attendance: Attendance) {
    let status: "attended" | "missed" | "unmarked";
    if (attendance?.attended) {
      status = "attended";
    } else if (attendance?.attended === false) {
      status = "missed";
    } else {
      status = "unmarked";
    }

    return status;
  }

  return (
    <Form {...form}>
      <DialogHeader>
        <DialogTitle className="text-xl font-semibold">{title}</DialogTitle>
      </DialogHeader>
      {children}
      <form noValidate onSubmit={toastOnError(form.handleSubmit(onSubmit))} className="space-y-5">
        {sessionMode === "many" && (
          <FormField
            control={form.control}
            name="sessionId"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <FormLabel>Select session</FormLabel>
                <Select
                  onValueChange={(value) => {
                    field.onChange(value);
                    form.reset(getDefaultValues(value));
                  }}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a session" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {selectableSessions.map((session) => {
                      const time = `${format(session.sessionDate, "h:mm")} - ${format(
                        session.sessionEndTime ?? addHours(session.sessionDate, 1.5),
                        "h:mm a",
                      )}`;
                      return (
                        <SelectItem key={session.id} value={session.id}>
                          <div className="flex items-center gap-2">
                            <span>{sessionDisplayName(session.session?.sessionName ?? "")}</span>
                            <span>-</span>
                            <span>{format(new Date(session.sessionDate), "dd MMM yyyy")}</span>
                            <span className="h-1 w-1 rounded-full bg-black" />
                            <span>{time}</span>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <FormField
          control={form.control}
          name="attended"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel>Select attendance</FormLabel>
              <RadioGroup
                defaultValue={field.value}
                value={field.value}
                name="attended"
                onValueChange={(value) => {
                  field.onChange(value);
                  form.setValue("comments", undefined);
                  form.setValue("absenceReason", undefined);
                }}
                className="grid grid-cols-2 gap-2 lg:grid-cols-3"
              >
                <div className="relative">
                  <CustomIndicator className="green" label={"Attended"} />
                  <RadioGroupItem
                    aria-label="Attended"
                    value="attended"
                    id="mark_attended"
                    className="custom-radio border-grey-border data-checked:border-shamiri-green"
                  />
                </div>
                <div className="relative">
                  <CustomIndicator className="red" label={"Missed"} />
                  <RadioGroupItem
                    aria-label="Missed"
                    value="missed"
                    id="mark_missed"
                    className="custom-radio border-grey-border  data-checked:border-shamiri-red"
                  />
                </div>
                <div className="relative">
                  <CustomIndicator className="blue" label={"Unmarked"} />
                  <RadioGroupItem
                    aria-label="Unmarked"
                    value="unmarked"
                    id="Unmarked_"
                    className="custom-radio border-grey-border  data-checked:border-shamiri-new-blue"
                  />
                </div>
              </RadioGroup>
              <FormMessage />
            </FormItem>
          )}
        />
        {statusWatcher === "missed" && (
          <div className="space-y-5">
            <FormField
              control={form.control}
              name="absenceReason"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel>Select reason for above</FormLabel>
                  <Select
                    onValueChange={(value) => {
                      field.onChange(value);
                    }}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a reason" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="max-h-[200px]">
                      {[
                        "School fees",
                        "Sickness",
                        "Suspension",
                        "School transfer",
                        "Group transfer",
                        "Other priorities",
                        "Mistrust",
                        "Other reason",
                      ].map((reason) => {
                        return (
                          <SelectItem key={reason} value={reason}>
                            {reason}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="comments"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel>Additional comments</FormLabel>
                  <FormControl>
                    <Textarea placeholder="" className="resize-none" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}
        <FormField
          control={form.control}
          name="id"
          render={({ field }) => (
            <FormItem>
              <Input id="id" name="id" type="hidden" value={field.value} />
              <FormMessage />
            </FormItem>
          )}
        />
        <Separator />
        <DialogFooter className="flex justify-end">
          <Button
            className="text-shamiri-new-blue hover:bg-blue-bg"
            variant="ghost"
            onClick={() => {
              close();
            }}
            type="button"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={form.formState.isSubmitting}
            loading={form.formState.isSubmitting}
          >
            Submit
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

export function CustomIndicator({ className, label }: { className: string; label: string }) {
  return (
    // z-10: the radio button after this overlay is `relative`, so without it the button's
    // background paints over the label. pointer-events-none lets clicks reach the button.
    <div className="custom-indicator pointer-events-none absolute inset-0 z-10 flex h-20 items-center pl-6">
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "indicator h-4 w-4 rounded-full border border-grey-border bg-white shadow-sm",
            className,
          )}
        />
        <span>{label}</span>
      </div>
    </div>
  );
}
