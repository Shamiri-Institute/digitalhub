import type { fellow, supervisor } from "#/db/schema";
import type React from "react";
import type { Dispatch, SetStateAction } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { ReplaceGroupLeaderSchema } from "#/components/common/fellow/schema";
import { Button } from "#/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select";
import { Separator } from "#/components/ui/separator";
import { toast, toastOnError } from "#/components/ui/use-toast";
import { replaceGroupLeader } from "#/lib/actions/fellow";
import { zodResolver } from "#/lib/zod-resolver";

type ReplaceFellowProps = {
  fellowId: string;
  groupId: string;
  open: boolean;
  onOpenChange: Dispatch<SetStateAction<boolean>>;
  children?: React.ReactNode;
  supervisors: (Pick<typeof supervisor.$inferSelect, "id" | "supervisorName"> & {
    fellows: Pick<typeof fellow.$inferSelect, "id" | "fellowName" | "droppedOut">[];
  })[];
};

export default function ReplaceFellow(props: ReplaceFellowProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="lg:w-2/5 lg:max-w-none">
        <ReplaceFellowForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function ReplaceFellowForm({
  fellowId,
  groupId,
  onOpenChange,
  children,
  supervisors,
}: ReplaceFellowProps) {
  const { isSaving, save } = useDialogSave();
  const form = useForm<z.infer<typeof ReplaceGroupLeaderSchema>>({
    resolver: zodResolver(ReplaceGroupLeaderSchema),
    defaultValues: { leaderId: fellowId, groupId },
  });
  const supervisorWatcher = form.watch("supervisorId");

  const onSubmit = (data: z.infer<typeof ReplaceGroupLeaderSchema>) => {
    save(async () => {
      const response = await replaceGroupLeader({
        leaderId: data.newLeaderId,
        groupId,
      });

      if (!response.success) {
        toast({
          variant: "destructive",
          description:
            response.message ?? "Something went wrong during submission, please try again",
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
      <form noValidate onSubmit={toastOnError(form.handleSubmit(onSubmit))}>
        <DialogHeader className="mb-4">
          <DialogTitle className="text-xl">Replace fellow</DialogTitle>
        </DialogHeader>
        {children}
        <div className="space-y-6">
          <div className="flex flex-col">
            <div className="col-span-2 py-2">
              <span className="pb-2 text-xs uppercase text-shamiri-text-grey">
                Assign group to replacement fellow
              </span>
            </div>
            <div className="flex flex-col gap-3">
              <FormField
                control={form.control}
                name="supervisorId"
                render={({ field }) => (
                  <FormItem required>
                    <FormLabel>Select supervisor</FormLabel>
                    <Select
                      onValueChange={(val) => {
                        field.onChange(val);
                        form.resetField("newLeaderId");
                      }}
                      value={field.value}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={"Select"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="max-h-[200px]">
                        {supervisors.map((supervisor) => {
                          return (
                            <SelectItem key={supervisor.id} value={supervisor.id}>
                              {supervisor.supervisorName}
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
                name="newLeaderId"
                render={({ field }) => (
                  <FormItem required>
                    <FormLabel>Select replacement fellow</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={"Select"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="max-h-[200px]">
                        {supervisorWatcher !== undefined
                          ? supervisors
                              .find((supervisor) => supervisorWatcher === supervisor.id)
                              ?.fellows.filter(
                                (fellow) => !fellow.droppedOut && fellow.id !== fellowId,
                              )
                              .map((fellow) => {
                                return (
                                  <SelectItem key={fellow.id} value={fellow.id}>
                                    {fellow.fellowName}
                                  </SelectItem>
                                );
                              })
                          : []}
                        {supervisorWatcher !== undefined &&
                        supervisors.find((supervisor) => supervisorWatcher === supervisor.id)
                          ?.fellows.length === 0 ? (
                          <SelectItem value={" "} disabled={true}>
                            Supervisor has no fellows assigned.
                          </SelectItem>
                        ) : null}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
        </div>
        <Separator className="my-6" />
        <DialogFooter className="flex justify-end gap-2">
          <DialogClose
            render={
              <Button
                variant="ghost"
                type="button"
                className="text-base font-semibold leading-6 text-shamiri-new-blue hover:text-shamiri-new-blue"
              />
            }
          >
            Cancel
          </DialogClose>
          <Button variant="brand" type="submit" disabled={isSaving} loading={isSaving}>
            Replace
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
