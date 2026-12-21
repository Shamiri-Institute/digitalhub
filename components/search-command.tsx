"use client";

import { ListFilter, Undo2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "#/components/ui/command";

export function SearchCommand({ data }: { data: { id: string; schoolName: string }[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedSchoolName = data.find(
    (school) => school.id === searchParams.get("query"),
  )?.schoolName;

  const handleReset = () => {
    const params = new URLSearchParams(searchParams);
    params.delete("query");
    router.replace(`${pathname}?${params.toString()}`);
    setOpen(false);
  };

  return (
    <div className="flex-1 shrink-0">
      <button
        type="button"
        className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg border border-input bg-white px-3 text-sm text-shamiri-text-dark-grey shadow-xs transition-colors hover:bg-background-secondary focus-visible:ring-2 focus-visible:ring-shamiri-new-blue focus-visible:outline-hidden"
        onClick={() => {
          if (!open) {
            setOpen(true);
          }
        }}
      >
        <ListFilter className="size-4 shrink-0 text-shamiri-text-grey" />
        {/* It narrows the charts on this page; finding a school to open is ⌘K's job. */}
        <span className="truncate select-none">
          {selectedSchoolName ?? "Filter charts by school"}
        </span>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Find a school"
          className="h-auto min-w-full rounded-lg bg-white px-3 py-1.5 text-base"
        />
        <CommandList>
          <CommandEmpty>No schools found</CommandEmpty>
          <CommandGroup heading="Schools">
            {data.map((school) => (
              <CommandItem
                key={school.id}
                onSelect={() => {
                  const params = new URLSearchParams(searchParams);
                  params.set("query", school.id);
                  router.push(`${pathname}?${params.toString()}`);
                  setOpen(false);
                }}
              >
                {school.schoolName}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Options">
            <CommandItem onSelect={handleReset} className="text-shamiri-light-red">
              <Undo2 className="mr-2 h-4 w-4" />
              Show all schools
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  );
}
