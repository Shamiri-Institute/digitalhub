"use client";

import { format } from "date-fns";
import { parsePhoneNumberWithError } from "libphonenumber-js";
import { Building2, ExternalLink, Flag, Info, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { useState } from "react";
import CountWidget from "#/app/(platform)/hc/components/count-widget";
import type { SchoolPanelData } from "#/components/common/schools/school-view-layout";
import SessionsOccurredWidget from "#/components/common/schools/sessions-occurred-widget";
import { Button } from "#/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog";
import { Separator } from "#/components/ui/separator";
import { DISPLAY_DATE } from "#/lib/date-utils";
import { getSchoolInitials } from "#/lib/utils";

function formatPhoneEntries(raw: string | null) {
  if (!raw || raw === "N/A") return [];
  return raw
    .split("/")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      try {
        const parsed = parsePhoneNumberWithError(entry, "KE");
        return { href: parsed.getURI(), label: parsed.formatNational() };
      } catch {
        return { href: `tel:${entry.replace(/\s+/g, "")}`, label: entry };
      }
    });
}

/**
 * Horizontal School Identity & Progress Ribbon paired with a slide-over School Details dialog.
 * Gives tables 100% of viewport width while keeping contacts, location, and dropout history one
 * tap away.
 */
export default function SchoolLeftPanel({ school }: { open?: boolean; school: SchoolPanelData }) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  const location = [school.schoolSubCounty?.trim(), school.schoolCounty].filter(Boolean).join(", ");
  const metaParts = [
    location || null,
    school.hub?.hubName ?? null,
    school.schoolType ?? null,
  ].filter(Boolean);
  const pointPhones = formatPhoneEntries(school.pointPersonPhone);
  const principalPhones = formatPhoneEntries(school.principalPhone);
  const primaryPhone = pointPhones[0] ?? principalPhones[0] ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-shamiri-new-light-blue font-heading text-lg font-semibold text-shamiri-new-blue ring-1 ring-shamiri-new-lighter-blue">
            {getSchoolInitials(school.schoolName)}
          </div>
          <div className="min-w-0 space-y-0.5">
            <h1 className="truncate font-heading text-xl font-semibold tracking-heading text-shamiri-black sm:text-2xl">
              {school.schoolName}
            </h1>
            {metaParts.length > 0 && (
              <p className="truncate text-sm text-shamiri-text-grey">{metaParts.join(" · ")}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <CountWidget
            className="w-full sm:w-auto"
            stats={[
              { title: "Sessions", count: school.interventionSessionsCount },
              { title: "Groups", count: school.interventionGroupsCount },
              { title: "Students", count: school.studentsCount },
            ]}
          />
          <div className="flex items-center gap-2">
            {primaryPhone && (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<a href={primaryPhone.href} aria-label={`Call ${primaryPhone.label}`} />}
                className="relative touch-target h-9 gap-1.5 bg-white text-shamiri-new-blue"
              >
                <Phone aria-hidden className="size-3.5" />
                <span className="hidden sm:inline tabular-nums">{primaryPhone.label}</span>
                <span className="sm:hidden">Call</span>
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDetailsOpen(true)}
              className="relative touch-target h-9 gap-1.5 bg-white"
            >
              <Info aria-hidden className="size-3.5 text-shamiri-text-grey" />
              <span>School details</span>
            </Button>
          </div>
        </div>
      </div>

      <SessionsOccurredWidget types={school.hub?.sessions} sessions={school.interventionSessions} />

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{school.schoolName}</DialogTitle>
            <DialogDescription>
              {metaParts.join(" · ") || "School profile and contact details"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-1 text-sm">
            <section className="space-y-3">
              <h3 className="text-xs font-medium tracking-caps text-shamiri-text-grey uppercase">
                Contact details
              </h3>
              <div className="space-y-3 rounded-xl border bg-background-secondary/60 p-3.5">
                <div className="flex items-start gap-3">
                  <Phone aria-hidden className="mt-0.5 size-4 shrink-0 text-shamiri-text-grey" />
                  <div className="min-w-0 space-y-1.5">
                    <p className="font-medium text-shamiri-black">Point teacher phone</p>
                    {pointPhones.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {pointPhones.map((phone) => (
                          <a
                            key={phone.href}
                            href={phone.href}
                            className="inline-flex items-center rounded-full border border-blue-border bg-white px-2.5 py-0.5 text-xs font-medium tabular-nums text-shamiri-new-blue hover:bg-blue-bg"
                          >
                            {phone.label}
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-shamiri-text-grey">Not available</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail aria-hidden className="mt-0.5 size-4 shrink-0 text-shamiri-text-grey" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-medium text-shamiri-black">Email</p>
                    {school.schoolEmail ? (
                      <a
                        href={`mailto:${school.schoolEmail}`}
                        className="block truncate text-shamiri-new-blue hover:underline"
                      >
                        {school.schoolEmail}
                      </a>
                    ) : (
                      <p className="text-shamiri-text-grey">Not available</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-shamiri-text-grey" />
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium text-shamiri-black">Location</p>
                    <p className="text-shamiri-text-dark-grey">{location || "Not recorded"}</p>
                    {school.latitude !== null && school.longitude !== null && (
                      <a
                        href={`https://maps.google.com?q=${school.latitude},${school.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-shamiri-new-blue hover:underline"
                      >
                        Get directions
                        <ExternalLink aria-hidden className="size-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-medium tracking-caps text-shamiri-text-grey uppercase">
                School leadership
              </h3>
              <dl className="grid grid-cols-1 gap-3 rounded-xl border bg-white p-3.5 sm:grid-cols-2">
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-shamiri-text-grey">
                    <UserRound aria-hidden className="size-3.5" />
                    Principal
                  </dt>
                  <dd className="mt-0.5 font-medium text-shamiri-black">
                    {school.principalName || "Not recorded"}
                  </dd>
                  {principalPhones.length > 0 && (
                    <dd className="mt-1 flex flex-wrap gap-1.5">
                      {principalPhones.map((phone) => (
                        <a
                          key={phone.href}
                          href={phone.href}
                          className="inline-flex items-center rounded-full border border-blue-border bg-blue-bg/60 px-2 py-0.5 text-xs font-medium tabular-nums text-shamiri-new-blue hover:bg-blue-bg"
                        >
                          {phone.label}
                        </a>
                      ))}
                    </dd>
                  )}
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-shamiri-text-grey">
                    <UserRound aria-hidden className="size-3.5" />
                    Point teacher
                  </dt>
                  <dd className="mt-0.5 font-medium text-shamiri-black">
                    {school.pointPersonName || "Not recorded"}
                  </dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-shamiri-text-grey">
                    <Building2 aria-hidden className="size-3.5" />
                    School type
                  </dt>
                  <dd className="mt-0.5 font-medium text-shamiri-black">
                    {school.schoolType || "Not recorded"}
                  </dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-shamiri-text-grey">
                    <Building2 aria-hidden className="size-3.5" />
                    Hub
                  </dt>
                  <dd className="mt-0.5 font-medium text-shamiri-black">
                    {school.hub?.hubName || "Not assigned"}
                  </dd>
                </div>
              </dl>
            </section>

            <Separator />

            <section className="space-y-2.5">
              <h3 className="text-xs font-medium tracking-caps text-shamiri-text-grey uppercase">
                Dropout history
              </h3>
              {school.schoolDropoutHistory.length > 0 ? (
                <ul className="divide-y divide-grey-border rounded-xl border bg-white">
                  {school.schoolDropoutHistory.map((history) => (
                    <li
                      key={history.id}
                      className="flex items-start justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="flex items-start gap-2.5">
                        <Flag
                          aria-hidden
                          className={
                            history.droppedOut
                              ? "mt-0.5 size-4 shrink-0 text-shamiri-red"
                              : "mt-0.5 size-4 shrink-0 text-shamiri-green"
                          }
                        />
                        <div className="space-y-0.5">
                          <p className="font-medium text-shamiri-black">
                            {history.droppedOut ? "Dropped out" : "Dropout undone"}
                          </p>
                          <p className="text-xs text-shamiri-text-grey">{history.user.name}</p>
                          {history.dropoutReason && (
                            <p className="text-xs text-shamiri-text-dark-grey">
                              Reason: {history.dropoutReason}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 text-xs tabular-nums text-shamiri-text-grey">
                        {format(history.createdAt, DISPLAY_DATE)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-shamiri-text-grey">
                  No dropout records for this school.
                </p>
              )}
            </section>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
