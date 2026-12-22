"use client";

import { ArrowUpRight, Check, Copy, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog";
import type { WorkspaceHit } from "#/lib/actions/workspace-search";
import { getInitials } from "#/lib/utils";

/**
 * Zero-navigation quick preview opened from ⌘K when selecting a fellow, supervisor, or student.
 * Gives field staff immediate contact/status details without losing their current page, plus a
 * one-click jump into the filtered list view.
 */
export function QuickRecordDrawer({
  record,
  onOpenChange,
}: {
  record: WorkspaceHit | null;
  onOpenChange: (open: boolean) => void;
}) {
  const [copiedField, setCopiedField] = useState<"phone" | "email" | null>(null);

  if (!record?.preview) return null;
  const { preview } = record;
  const isDroppedOut = preview.status === "Dropped out";

  const copyText = (field: "phone" | "email", value: string) => {
    void navigator.clipboard?.writeText(value).then(() => {
      setCopiedField(field);
      setTimeout(() => setCopiedField((current) => (current === field ? null : current)), 1800);
    });
  };

  return (
    <Dialog open={record !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-start gap-3.5 pr-8">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-shamiri-new-light-blue font-heading text-base font-semibold text-shamiri-new-blue">
              {getInitials(record.label)}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="truncate text-lg">{record.label}</DialogTitle>
                {preview.status && (
                  <Badge variant={isDroppedOut ? "destructive" : "shamiri-green"}>
                    {preview.status}
                  </Badge>
                )}
              </div>
              <DialogDescription className="text-left">
                {[preview.roleLabel, preview.secondary].filter(Boolean).join(" · ")}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {preview.tertiary && (
            <div className="flex items-center gap-2.5 rounded-lg bg-background-secondary px-3 py-2.5 text-sm text-shamiri-text-dark-grey">
              <MapPin aria-hidden className="size-4 shrink-0 text-shamiri-text-grey" />
              <span className="min-w-0 truncate">{preview.tertiary}</span>
            </div>
          )}

          {preview.phone && (
            <div className="flex items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2">
              <a
                href={`tel:${preview.phone.replace(/\s+/g, "")}`}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-sm font-medium tabular-nums text-shamiri-new-blue hover:underline"
              >
                <Phone aria-hidden className="size-4 shrink-0" />
                <span className="truncate">{preview.phone}</span>
              </a>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => copyText("phone", preview.phone ?? "")}
                aria-label="Copy phone number"
                className="h-8 shrink-0 gap-1.5 px-2 text-xs text-shamiri-text-grey"
              >
                {copiedField === "phone" ? (
                  <>
                    <Check className="size-3.5 text-shamiri-green" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    Copy
                  </>
                )}
              </Button>
            </div>
          )}

          {preview.email && (
            <div className="flex items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2">
              <a
                href={`mailto:${preview.email}`}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-sm text-shamiri-text-dark-grey hover:text-shamiri-new-blue hover:underline"
              >
                <Mail aria-hidden className="size-4 shrink-0 text-shamiri-text-grey" />
                <span className="truncate">{preview.email}</span>
              </a>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => copyText("email", preview.email ?? "")}
                aria-label="Copy email address"
                className="h-8 shrink-0 gap-1.5 px-2 text-xs text-shamiri-text-grey"
              >
                {copiedField === "email" ? (
                  <>
                    <Check className="size-3.5 text-shamiri-green" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    Copy
                  </>
                )}
              </Button>
            </div>
          )}

          {!preview.phone && !preview.email && !preview.tertiary && (
            <p className="rounded-lg bg-background-secondary px-3 py-3 text-sm text-shamiri-text-grey">
              Open {preview.listLabel.toLowerCase()} to view full details and actions for{" "}
              {record.label}.
            </p>
          )}
          <span className="sr-only" aria-live="polite">
            {copiedField === "phone"
              ? "Phone number copied to clipboard"
              : copiedField === "email"
                ? "Email address copied to clipboard"
                : ""}
          </span>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            variant="brand"
            render={<Link href={record.href} onClick={() => onOpenChange(false)} />}
            className="gap-1.5"
          >
            Open in {preview.listLabel}
            <ArrowUpRight aria-hidden className="size-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
