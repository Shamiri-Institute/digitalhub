"use client";

import type { ImplementerRole } from "#/db/enums";
import { Check, ChevronsUpDown, Filter } from "lucide-react";
import { useState } from "react";
import { selectPersonnel } from "#/app/actions";
import { signOutAndLeave } from "#/lib/auth-client";
import { confirmLeave } from "#/lib/hooks/use-leave-guard";
import { Button } from "#/components/ui/button";
import { toast } from "#/components/ui/use-toast";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandSeparator,
} from "#/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover";
import type { ImplementerPersonnel } from "#/lib/actions/fetch-personnel";
import type { SessionUser } from "#/lib/auth/session-user";
import type { Personnel } from "#/lib/types/personnel";
import { cn } from "#/lib/utils";

interface RoleSwitcherProps {
  loading: boolean;
  setLoading: (loading: boolean) => void;
  user: SessionUser | null;
  implementerMembers: ImplementerPersonnel;
}

// Development-only impersonation helper; the layout loads personnel only in development.
export function RoleSwitcher({ loading, setLoading, user, implementerMembers }: RoleSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState<Set<ImplementerRole>>(new Set());

  const activeMembership = user?.activeMembership ?? null;

  const handleRoleChange = async (member: Personnel) => {
    const leave = confirmLeave();
    if (!leave) return;
    setLoading(true);
    try {
      const data = await selectPersonnel({ identifier: member.id, role: member.role });

      if (!data) {
        throw new Error("Failed to update personnel");
      }

      await signOutAndLeave(leave);
    } catch (error) {
      console.error("Failed to switch role:", error);
      toast({ variant: "destructive", description: "Could not switch role. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const availableRoles: ImplementerRole[] = Array.from(
    new Set(implementerMembers.personnel.map((member) => member.role)),
  ).toSorted();

  const filteredPersonnel =
    selectedRoles.size === 0
      ? implementerMembers.personnel
      : implementerMembers.personnel.filter((member) => selectedRoles.has(member.role));

  const handleRoleToggle = (role: ImplementerRole) => {
    setSelectedRoles((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(role)) {
        newSet.delete(role);
      } else {
        newSet.add(role);
      }
      return newSet;
    });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            aria-expanded={open}
            className="h-auto min-h-9 w-full min-w-0 justify-between bg-white px-2.5 py-1.5 text-left shadow-panel border-0 filter hover:bg-white hover:shadow-md disabled:pointer-events-none disabled:grayscale"
            disabled={loading || !activeMembership}
          />
        }
      >
        <div className="flex min-w-0 flex-col items-start">
          <span className="w-full truncate text-sm font-medium">
            {activeMembership ? (
              <span className="flex min-w-0 flex-col items-start">
                <span className="w-full truncate font-medium">
                  {
                    implementerMembers.personnel.find(
                      (member) => member.id === implementerMembers.activePersonnelId,
                    )?.label
                  }
                </span>
                <span className="text-[0.6875rem] uppercase tracking-caps text-shamiri-new-blue">
                  {activeMembership.role.replace("_", " ")}
                </span>
              </span>
            ) : (
              "Select member"
            )}
          </span>
        </div>
        <ChevronsUpDown className="ml-2 size-4 shrink-0 text-shamiri-text-grey" />
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start">
        <Command>
          <span className="px-4 pb-1 pt-2 text-xs uppercase tracking-caps text-muted-foreground">
            select member to impersonate
          </span>
          <CommandSeparator />
          <div className="relative">
            <CommandInput
              placeholder={`Search ${filteredPersonnel.length} members...`}
              className="h-9 w-full"
            />
            <DropdownMenu>
              <DropdownMenuTrigger
                className="absolute right-1 top-0.5"
                render={
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      "h-8 w-8 p-0",
                      selectedRoles.size > 0
                        ? "text-shamiri-new-blue"
                        : "text-muted-foreground hover:text-shamiri-new-blue",
                    )}
                    aria-label="Filter by role"
                  />
                }
              >
                <Filter className="h-3.5 w-3.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" side="right" className="w-48">
                {availableRoles.map((role) => (
                  <DropdownMenuCheckboxItem
                    key={role}
                    checked={selectedRoles.has(role)}
                    onCheckedChange={() => handleRoleToggle(role)}
                    className="capitalize"
                  >
                    {role.replace("_", " ").toLowerCase()}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <CommandEmpty>No members found.</CommandEmpty>
          <CommandGroup className="max-h-[300px] overflow-y-scroll">
            {filteredPersonnel.map((member) => (
              <CommandItem
                key={member.id}
                value={`${member.role.replace("_", " ")} ${member.label} ${member.hub}`}
                onSelect={() => {
                  void handleRoleChange(member);
                  setOpen(false);
                }}
                className="flex items-center justify-between gap-3 rounded-none border-b px-3 last:border-b-0"
              >
                <div className="flex flex-col">
                  <div className="flex flex-col">
                    <span className="text-xs uppercase tracking-caps text-muted-foreground">
                      <span className="text-shamiri-new-blue">{member.role.replace("_", " ")}</span>
                    </span>
                    <span className="font-medium">{member.label}</span>
                    <span className="min-h-4 text-xs uppercase tracking-caps text-muted-foreground">
                      {member.hub ? `${member.hub}` : ""}
                    </span>
                  </div>
                </div>
                <Check
                  className={cn(
                    "h-4 w-4",
                    member.id === implementerMembers.activePersonnelId
                      ? "opacity-100"
                      : "opacity-0",
                  )}
                />
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
