"use client";

import { Bug, Check, Copy, Mail } from "lucide-react";
import { useState } from "react";

import { Button } from "#/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog";
import { openBugReport } from "#/lib/open-bug-report";

const SUPPORT_EMAIL = "tech-support@shamiri.institute";
const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=Help%20with%20Shamiri%20Hub`;

export function HelpDialog({
  open,
  onOpenChange,
  shortcut,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shortcut: string;
}) {
  const [copied, setCopied] = useState(false);

  const copyEmail = () => {
    void navigator.clipboard?.writeText(SUPPORT_EMAIL).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Help &amp; tech support</DialogTitle>
          <DialogDescription>
            Need help with a session, student record, or account access? Report a bug or reach the
            Shamiri tech support team directly.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="flex items-center justify-between gap-2 rounded-lg border bg-background-secondary px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-xs font-medium text-shamiri-text-grey">Support email</p>
              <p className="truncate text-sm font-medium text-shamiri-black">{SUPPORT_EMAIL}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={copyEmail}
              className="h-8 shrink-0 gap-1.5 bg-white px-2.5 text-xs"
            >
              {copied ? (
                <>
                  <Check aria-hidden className="size-3.5 text-shamiri-green" />
                  Copied
                </>
              ) : (
                <>
                  <Copy aria-hidden className="size-3.5" />
                  Copy
                </>
              )}
            </Button>
          </div>
          <span className="sr-only" aria-live="polite">
            {copied ? "Support email copied to clipboard" : ""}
          </span>

          <div className="hidden space-y-2 rounded-lg border bg-white px-3.5 py-3 text-xs text-shamiri-text-dark-grey sm:block">
            <p className="font-medium text-shamiri-black">Keyboard shortcuts</p>
            <div className="flex items-center justify-between">
              <span>Search schools, people, and pages</span>
              <kbd>{shortcut}</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span>Collapse or expand sidebar</span>
              <kbd>[</kbd>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onOpenChange(false);
              void openBugReport();
            }}
            className="gap-1.5"
          >
            <Bug aria-hidden className="size-4 text-shamiri-text-grey" />
            Report a bug
          </Button>
          <Button
            variant="brand"
            render={<a href={SUPPORT_MAILTO} aria-label="Email tech support" />}
            className="gap-1.5"
          >
            <Mail aria-hidden className="size-4" />
            Email tech support
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
