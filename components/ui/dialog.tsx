"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type * as React from "react";
import { createContext, use, useRef, useTransition } from "react";

import { toastOnFailure } from "#/components/ui/use-toast";
import { cn } from "#/lib/utils";

type DialogSave = {
  isSaving: boolean;
  save: (work: () => Promise<unknown>) => void;
};

const DialogSaveContext = createContext<DialogSave | null>(null);

/**
 * Until the work passed to `useDialogSave().save` settles the dialog cannot be closed: Escape, a
 * click outside, the close button and `DialogClose` all do nothing, because closing would hide the
 * outcome of a write that still lands, and reopening could send it again. The work closes the
 * dialog itself once it succeeds.
 */
function Dialog({ onOpenChange, ...props }: DialogPrimitive.Root.Props) {
  const [isSaving, startSaving] = useTransition();
  const save = (work: () => Promise<unknown>) => startSaving(() => toastOnFailure(work));
  return (
    <DialogSaveContext value={{ isSaving, save }}>
      <DialogPrimitive.Root
        onOpenChange={(open, eventDetails) => {
          if (isSaving && !open) {
            eventDetails.cancel();
            return;
          }
          onOpenChange?.(open, eventDetails);
        }}
        {...props}
      />
    </DialogSaveContext>
  );
}

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

/**
 * The save of a form inside `Dialog`. `save` runs the work in a transition and toasts a failure.
 */
function useDialogSave() {
  const dialogSave = use(DialogSaveContext);
  if (!dialogSave) throw new Error("useDialogSave is only available inside Dialog");
  return dialogSave;
}

function DialogClose({ disabled, ...props }: DialogPrimitive.Close.Props) {
  const isSaving = use(DialogSaveContext)?.isSaving ?? false;
  return <DialogPrimitive.Close disabled={disabled || isSaving} {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: Omit<DialogPrimitive.Backdrop.Props, "className"> & { className?: string }) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-shamiri-black/40 transition-opacity duration-200 ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-150",
        className,
      )}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  ...props
}: Omit<DialogPrimitive.Popup.Props, "className" | "initialFocus" | "finalFocus"> & {
  className?: string;
}) {
  const openerRef = useRef<HTMLElement | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const isSaving = use(DialogSaveContext)?.isSaving ?? false;
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Viewport className="fixed inset-0 z-50 grid items-end justify-items-center overflow-y-auto overscroll-contain pt-10 sm:items-center sm:px-4 sm:py-6">
        <DialogPrimitive.Popup
          ref={popupRef}
          data-slot="dialog-content"
          className={cn(
            // A sheet from the bottom edge on phones, where thumbs are; a centred card from sm up.
            // Clipped without becoming a scroll box, so its header and footer stick to the screen.
            // Its children may shrink, so a wide table scrolls in its own box instead of being cut off.
            "relative z-50 grid w-full max-w-lg gap-4 overflow-clip *:min-w-0 rounded-t-2xl bg-background p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-dialog outline-none transition-[translate,scale,opacity] duration-300 ease-drawer data-starting-style:translate-y-full data-ending-style:translate-y-full data-ending-style:duration-200 sm:rounded-2xl sm:p-6 sm:pb-6 sm:duration-200 sm:ease-out-quint sm:data-starting-style:translate-y-2 sm:data-starting-style:scale-[0.97] sm:data-starting-style:opacity-0 sm:data-ending-style:translate-y-0 sm:data-ending-style:scale-[0.98] sm:data-ending-style:opacity-0 sm:data-ending-style:duration-150",
            className,
          )}
          initialFocus={() => {
            // A menu item that opens a dialog is gone once the menu closes; use the menu's button.
            const focused = document.activeElement;
            const menuButtonId = focused?.closest("[role=menu]")?.getAttribute("aria-labelledby");
            const opener = menuButtonId ? document.getElementById(menuButtonId) : focused;
            openerRef.current = opener instanceof HTMLElement ? opener : null;
            // On touch, focusing the first field raises the keyboard over half the sheet and scrolls
            // the title away before anything is read; the sheet itself takes focus there instead.
            return window.matchMedia("(pointer: coarse)").matches ? popupRef.current : true;
          }}
          // A dialog opened from state has no trigger to return focus to.
          finalFocus={() => (openerRef.current?.isConnected ? openerRef.current : true)}
          {...props}
        >
          <span
            aria-hidden
            className="absolute top-2 left-1/2 z-20 h-1 w-9 -translate-x-1/2 rounded-full bg-shamiri-light-grey sm:hidden"
          />
          {children}
          <DialogPrimitive.Close
            data-slot="dialog-close"
            disabled={isSaving}
            className="absolute top-3 right-3 z-20 grid size-8 touch-target place-items-center rounded-full text-shamiri-text-grey transition-colors hover:bg-accent hover:text-shamiri-black focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-shamiri-new-blue disabled:pointer-events-none disabled:opacity-30"
          >
            <X className="size-4" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Viewport>
    </DialogPortal>
  );
}

// The header and footer stay in view while a tall dialog scrolls, so its title and its actions are
// never off-screen. Each paints the background past its sides and outer edge (the header as far as
// the sheet's 2.5rem top gap on phones), and clips that paint at its inner edge so it cannot cover
// the content next to it.
const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "sticky top-0 z-10 flex flex-col gap-1.5 bg-background pr-8 text-left shadow-[0_0_0_2.5rem_var(--color-background)] [clip-path:inset(-2.5rem_-1rem_0_-1rem)] sm:[clip-path:inset(-2.5rem_-1.5rem_0_-1.5rem)]",
      className,
    )}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "sticky bottom-0 z-10 flex flex-col-reverse gap-2 bg-background shadow-[0_0_0_1.5rem_var(--color-background)] [clip-path:inset(0_-1rem_-1rem_-1rem)] sm:flex-row sm:flex-wrap sm:justify-end sm:[clip-path:inset(0_-1.5rem_-1.5rem_-1.5rem)]",
      className,
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

function DialogTitle({
  className,
  ...props
}: Omit<DialogPrimitive.Title.Props, "className"> & { className?: string }) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg leading-7 tracking-tight", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: Omit<DialogPrimitive.Description.Props, "className"> & { className?: string }) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  useDialogSave,
};
