"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select";

const ANY = "any";

type Option = { id: string; name: string };

export function QueueFilters({ hubs, schools }: { hubs: Option[]; schools: Option[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const setFilter = (key: "hub" | "school", value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value === ANY) params.delete(key);
    else params.set(key, value);
    // A school belongs to one hub, so a new hub clears the school.
    if (key === "hub") params.delete("school");
    router.replace(`${pathname}?${params.toString()}`);
  };

  const filter = (key: "hub" | "school", label: string, options: Option[]) => (
    <Select value={searchParams.get(key) ?? ANY} onValueChange={(value) => setFilter(key, value)}>
      <SelectTrigger aria-label={label} className="w-full bg-white sm:w-56">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        <SelectItem value={ANY}>{label === "Hub" ? "All hubs" : "All schools"}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      {filter("hub", "Hub", hubs)}
      {filter("school", "School", schools)}
    </div>
  );
}
