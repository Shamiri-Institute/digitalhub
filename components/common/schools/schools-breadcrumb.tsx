"use client";

import { Check, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icons } from "#/components/icons";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "#/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover";
import type { BreadcrumbSchool } from "#/components/common/schools/school-view-layout";
import type { ImplementerRole } from "#/db/enums";
import { cn } from "#/lib/utils";

export default function SchoolsBreadcrumb({
  schools,
  role,
}: {
  schools: BreadcrumbSchool[];
  role: ImplementerRole | undefined;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const schoolVisibleId = pathname.split("/")[3];

  const selectedSchool = schools.find((school) => school.visibleId === schoolVisibleId);
  const backHref =
    role === "HUB_COORDINATOR"
      ? "/hc/schools"
      : role === "SUPERVISOR"
        ? "/sc/schools"
        : role === "FELLOW"
          ? "/fel/schools"
          : role === "ADMIN"
            ? "/admin/hubs"
            : "/";

  const handleSchoolSelect = (nextVisibleId: string) => {
    const routeArray = pathname.split("/");
    routeArray[3] = nextVisibleId;
    router.push(routeArray.join("/"));
  };

  const schoolIndex = schools.findIndex((school) => school.visibleId === schoolVisibleId);
  const previousSchool = schools[schoolIndex - 1];
  const nextSchool = schools[schoolIndex + 1];

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-x-3 text-sm text-shamiri-text-dark-grey">
        <Link
          href={backHref}
          aria-label={role === "ADMIN" ? "Back to hubs" : "Back to schools"}
          className="relative touch-target flex size-8 shrink-0 items-center justify-center rounded-lg border bg-white text-shamiri-text-dark-grey shadow-xs transition-colors hover:text-shamiri-new-blue active:scale-95"
        >
          <Icons.arrowLeft className="size-4" />
        </Link>
        <div className="flex min-w-0 items-center gap-2 text-shamiri-text-grey">
          <Link
            href={backHref}
            className="relative touch-target shrink-0 rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-shamiri-new-blue hover:text-shamiri-new-blue"
          >
            {role === "ADMIN" ? "Hubs" : "Schools"}
          </Link>
          {role === "ADMIN" && selectedSchool?.hub?.hubName && (
            <>
              <span aria-hidden>/</span>
              <span className="truncate text-shamiri-text-dark-grey">
                {selectedSchool.hub.hubName}
              </span>
            </>
          )}
          <span aria-hidden>/</span>
          <Popover>
            <PopoverTrigger className="relative touch-target flex min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 font-medium text-shamiri-black transition-colors hover:bg-black/[0.04] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-shamiri-new-blue">
              <span className="truncate">{selectedSchool?.schoolName}</span>
              <ChevronsUpDown className="size-3.5 shrink-0 opacity-60" />
            </PopoverTrigger>
            <PopoverContent className="w-72 max-w-[calc(100vw-1.5rem)] p-0" align="start">
              <Command>
                <span className="px-3.5 pb-1 pt-2.5 text-[0.6875rem] font-medium uppercase tracking-caps text-muted-foreground">
                  Switch school
                </span>
                <CommandSeparator />
                <CommandInput placeholder="Search schools..." className="h-9" />
                <CommandList className="max-h-[300px] overflow-y-auto">
                  <CommandEmpty>No schools match that search.</CommandEmpty>
                  {schools.map((school) => (
                    <CommandItem
                      key={school.visibleId}
                      value={school.schoolName}
                      onSelect={() => handleSchoolSelect(school.visibleId)}
                      className="flex items-center justify-between gap-3 rounded-none border-b border-grey-border px-3 last:border-b-0"
                    >
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">{school.schoolName}</span>
                        <span className="truncate text-xs text-shamiri-text-grey">
                          {school.hub?.hubName ?? "No Hub"}
                        </span>
                      </div>
                      <Check
                        className={cn(
                          "size-4 shrink-0 text-shamiri-new-blue",
                          selectedSchool?.visibleId === school.visibleId
                            ? "opacity-100"
                            : "opacity-0",
                        )}
                      />
                    </CommandItem>
                  ))}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {schools.length > 1 && (
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <span className="text-xs tabular-nums text-shamiri-text-grey">
            {schoolIndex >= 0 ? `${schoolIndex + 1} of ${schools.length}` : null}
          </span>
          <div className="flex">
            <button
              type="button"
              aria-label="Previous school"
              disabled={schoolIndex <= 0}
              className={cn(
                "relative touch-target arrow-button rounded-l-lg",
                schoolIndex <= 0 ? "pointer-events-none opacity-40" : "",
              )}
              onClick={() => {
                if (previousSchool && schoolIndex > 0) {
                  handleSchoolSelect(previousSchool.visibleId);
                }
              }}
            >
              <ChevronLeft aria-hidden className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next school"
              disabled={schoolIndex === schools.length - 1}
              className={cn(
                "relative touch-target arrow-button -ml-px rounded-r-lg",
                schoolIndex === schools.length - 1 ? "pointer-events-none opacity-40" : "",
              )}
              onClick={() => {
                if (nextSchool) {
                  handleSchoolSelect(nextSchool.visibleId);
                }
              }}
            >
              <ChevronRight aria-hidden className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
