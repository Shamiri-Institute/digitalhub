import { format } from "date-fns";
import { ChevronsUpDown } from "lucide-react";
import { type Dispatch, type SetStateAction, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { RescheduleSessionSchema } from "#/components/common/session/schema";
import { Icons } from "#/components/icons";
import { Button } from "#/components/ui/button";
import { Calendar } from "#/components/ui/calendar";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogPortal,
  DialogTitle,
  useDialogSave,
} from "#/components/ui/dialog";
import { Form, FormControl, FormField, FormLabel, FormMessage } from "#/components/ui/form";
import { Input } from "#/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select";
import { Separator } from "#/components/ui/separator";
import { toast, toastOnError } from "#/components/ui/use-toast";
import { rescheduleSession } from "#/lib/actions/session/session";
import { cn, handleMinutesChange } from "#/lib/utils";
import { zodResolver } from "#/lib/zod-resolver";
import type { Session } from "#/lib/actions/fetch-sessions";
import { DISPLAY_DATE } from "#/lib/date-utils";
import { sessionStartAt, sessionWallClock } from "#/lib/session-time";

export default function RescheduleSession({
  session,
  open,
  onOpenChange,
  children,
}: {
  session: Session;
  open: boolean;
  onOpenChange: Dispatch<SetStateAction<boolean>>;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogPortal>
          <DialogContent className="flex w-1/3 max-w-none flex-col gap-4">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold">Reschedule session</DialogTitle>
            </DialogHeader>
            {children}
            <RescheduleSessionForm key={session.id} session={session} onOpenChange={onOpenChange} />
          </DialogContent>
        </DialogPortal>
      </Dialog>
    </div>
  );
}

export function RescheduleSessionForm({
  session,
  onOpenChange,
}: {
  session: Session;
  onOpenChange: Dispatch<SetStateAction<boolean>>;
}) {
  const scheduledAtSchool = sessionWallClock(session.sessionDate);
  const [hour, setHour] = useState(format(scheduledAtSchool, "h"));
  const [minutes, setMinutes] = useState(format(scheduledAtSchool, "mm"));
  const [time, setTime] = useState(format(scheduledAtSchool, "aa"));
  const [timePicker, setTimePicker] = useState(false);
  const { isSaving, save } = useDialogSave();

  const form = useForm<z.infer<typeof RescheduleSessionSchema>>({
    resolver: zodResolver(RescheduleSessionSchema),
    defaultValues: {
      sessionDate: scheduledAtSchool,
      sessionStartTime: format(scheduledAtSchool, "h:mm aa"),
    },
  });

  const onSubmit = (data: z.infer<typeof RescheduleSessionSchema>) => {
    const startsAt = sessionStartAt(data.sessionDate, data.sessionStartTime);
    if (!startsAt) {
      form.setError("sessionStartTime", { message: "Please enter a valid start time" });
      return;
    }
    data.sessionDate = startsAt;

    save(async () => {
      const response = await rescheduleSession(session.id, data);
      if (!response.success) {
        onOpenChange(false);
        toast({
          variant: "destructive",
          description:
            response.message ?? "Something went wrong while trying to reschedule the session.",
        });
        return;
      }

      toast({
        description: response.message,
      });
      onOpenChange(false);
    });
  };

  return (
    <Form {...form}>
      <form noValidate onSubmit={toastOnError(form.handleSubmit(onSubmit))} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="sessionDate"
            render={({ field }) => (
              <div>
                <FormLabel required>Date</FormLabel>
                <Popover>
                  <PopoverTrigger
                    render={
                      <Button
                        variant={"outline"}
                        className={cn(
                          "mt-1.5 w-full justify-start px-3 text-left font-medium",
                          !field.value && "text-muted-foreground",
                        )}
                      />
                    }
                  >
                    <Icons.calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                    {field.value ? format(field.value, DISPLAY_DATE) : <span>Pick a date</span>}
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      captionLayout="dropdown"
                      onSelect={field.onChange}
                      autoFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}
          />
          <FormField
            control={form.control}
            name="sessionStartTime"
            render={({ field }) => (
              <div>
                <FormLabel>Start time (Nairobi time)</FormLabel>
                <Popover open={timePicker} onOpenChange={setTimePicker}>
                  <PopoverTrigger
                    render={
                      <Button
                        variant={"outline"}
                        className={cn(
                          "mt-1.5 w-full justify-start px-3 text-left font-medium active:scale-100",
                          !field.value && "text-muted-foreground",
                        )}
                      />
                    }
                  >
                    <Icons.clock className="mr-2 h-4 w-4 text-muted-foreground" />
                    {field.value ? field.value : <span>Pick a time</span>}
                  </PopoverTrigger>
                  <PopoverContent className="w-auto px-4 py-3" align="start">
                    <div className="flex flex-col gap-2">
                      <span className="text-sm">Pick a start time</span>
                      <div className="flex items-center gap-2 py-2">
                        <div className="relative w-16">
                          <Input
                            type="number"
                            onChange={(e) => {
                              setHour(e.target.value);
                            }}
                            value={hour}
                            min={1}
                            max={12}
                            className="transparent-number-arrows"
                          />
                          <div className="pointer-events-none absolute right-1 top-1/2 flex -translate-y-1/2 flex-col items-center justify-center space-y-0.5 text-muted-foreground">
                            <ChevronsUpDown className="mr-2 h-4 w-4" />
                          </div>
                        </div>
                        <span>:</span>
                        <div className="relative w-16">
                          <Input
                            type="number"
                            onChange={(e) => {
                              setMinutes(handleMinutesChange(e.target.value));
                            }}
                            value={minutes}
                            min={0}
                            max={59}
                            className="transparent-number-arrows"
                          />
                          <div className="pointer-events-none absolute right-1 top-1/2 flex -translate-y-1/2 flex-col items-center justify-center space-y-0.5 text-muted-foreground">
                            <ChevronsUpDown className="mr-2 h-4 w-4" />
                          </div>
                        </div>
                        <Select
                          onValueChange={(value) => {
                            setTime(value);
                          }}
                          defaultValue={time}
                        >
                          <FormControl>
                            <SelectTrigger className="w-16">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="min-w-16">
                            {["AM", "PM"].map((time) => {
                              return (
                                <SelectItem key={time} value={time}>
                                  <span>{time}</span>
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                      <Separator />
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          type="button"
                          size="sm"
                          className="text-sm font-semibold leading-6 text-shamiri-new-blue hover:text-shamiri-new-blue"
                          onClick={() => {
                            setTimePicker(false);
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          className="flex items-center gap-2 bg-shamiri-new-blue text-sm font-semibold leading-6 text-white"
                          type="button"
                          size="sm"
                          onClick={() => {
                            const timeString = `${hour}:${minutes} ${time}`;
                            field.onChange(timeString);
                            setTimePicker(false);
                          }}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>
                <FormMessage className="pt-1" />
              </div>
            )}
          />
        </div>

        <Separator />

        <div className="flex justify-end gap-6">
          <DialogClose
            render={
              <Button
                variant="ghost"
                type="button"
                className="text-shamiri-new-blue hover:text-shamiri-dark-blue"
              />
            }
          >
            Cancel
          </DialogClose>
          <Button variant="brand" loading={isSaving} disabled={isSaving}>
            Save Changes
          </Button>
        </div>
      </form>
    </Form>
  );
}
