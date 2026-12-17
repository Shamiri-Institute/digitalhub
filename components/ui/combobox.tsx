import { ChevronsUpDown } from "lucide-react";
import * as React from "react";

import { Button } from "#/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "#/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover";
import { cn } from "#/lib/utils";

type ComboboxProps = {
  items: { id: string; label: string; group?: string }[];
  activeItemId: string;
  onSelectItem: (itemId: string) => void;
  placeholder?: string;
  inputPlaceholder?: string;
  disabled?: boolean;
  className?: string;
} & Omit<React.ComponentProps<typeof Button>, "onSelect">;

export function Combobox({
  items,
  activeItemId,
  onSelectItem,
  placeholder,
  inputPlaceholder,
  disabled,
  className,
  ...triggerProps
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const groups = new Map<string | undefined, typeof items>();
  for (const item of items) {
    const groupItems = groups.get(item.group);
    if (groupItems) groupItems.push(item);
    else groups.set(item.group, [item]);
  }

  // cmdk calls the filter once per item on every keystroke, so finding the label is a lookup.
  const labelById = new Map(items.map((item) => [item.id.toLowerCase(), item.label.toLowerCase()]));

  return (
    <div className={cn("rounded-md border border-input bg-white px-1.5 py-0", className)}>
      <Popover open={open} onOpenChange={(o) => !disabled && setOpen(o)}>
        <PopoverTrigger
          render={
            <Button
              {...triggerProps}
              variant="base"
              aria-expanded={open}
              className="w-full justify-between px-1.5"
              disabled={disabled}
            />
          }
        >
          <span className="text-left text-sm">
            {activeItemId
              ? items.find((item) => item.id === activeItemId)?.label
              : placeholder || "Select item..."}
          </span>
          <ChevronsUpDown className="ml-1.5 size-4 shrink-0 opacity-50" />
        </PopoverTrigger>
        <PopoverContent
          className="w-(--anchor-width) min-w-72 max-w-(--available-width) p-0"
          align="start"
        >
          <Command
            filter={(value: string, search: string) =>
              labelById.get(value.toLowerCase())?.includes(search.toLowerCase()) ? 1 : 0
            }
          >
            <CommandInput
              placeholder={inputPlaceholder || "Type to filter results"}
              className="h-9"
            />
            <CommandEmpty>No item found.</CommandEmpty>
            <div className="max-h-48 overflow-y-scroll">
              {[...groups].map(([group, members]) => (
                // A lone heading names nothing the field doesn't, so one group has none.
                <CommandGroup key={group ?? ""} heading={groups.size > 1 ? group : undefined}>
                  {members.map((item) => (
                    <CommandItem
                      key={item.id}
                      value={item.id}
                      onSelect={() => {
                        onSelectItem(item.id);
                        setOpen(false);
                      }}
                    >
                      <span className="truncate text-ellipsis text-sm">{item.label}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </div>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
