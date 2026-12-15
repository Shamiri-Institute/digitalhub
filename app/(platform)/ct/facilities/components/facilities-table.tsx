"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Archive, Pencil, Plus } from "lucide-react";
import { useState } from "react";

import RenderParsedPhoneNumber from "#/components/common/render-parsed-phone-number";
import { RowActionsTrigger } from "#/components/common/row-actions-menu";
import DataTable from "#/components/data-table";
import { Button } from "#/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "#/components/ui/dropdown-menu";
import { FACILITY_SERVICE_LABELS } from "#/db/enums";
import type { Facility, HubOption } from "../queries";
import { AddFacilityDialog, ArchiveFacilityDialog, EditFacilityDialog } from "./facility-dialogs";

function facilityColumns(hubs: HubOption[]): ColumnDef<Facility>[] {
  return [
    { accessorKey: "name", header: "Name", id: "Name" },
    { accessorKey: "hubName", header: "Hub", id: "Hub" },
    {
      id: "Level",
      header: "Level",
      accessorFn: (facility) => facility.level ?? "",
    },
    {
      id: "Services",
      header: "Services",
      accessorFn: (facility) =>
        facility.services.map((service) => FACILITY_SERVICE_LABELS[service]).join(", "),
    },
    {
      id: "Contact",
      header: "Contact",
      accessorFn: (facility) =>
        `${facility.mentalHealthContactName} ${facility.mentalHealthContactPhone}`,
      cell: ({ row }) => (
        <>
          {row.original.mentalHealthContactName}{" "}
          <span className="block text-muted-foreground">
            {RenderParsedPhoneNumber(row.original.mentalHealthContactPhone)}
          </span>
        </>
      ),
    },
    {
      id: "Emergencies",
      header: "Emergencies",
      accessorFn: (facility) => facility.emergencyPhone ?? "No",
      cell: ({ row }) =>
        row.original.emergencyPhone ? RenderParsedPhoneNumber(row.original.emergencyPhone) : "No",
    },
    {
      id: "button",
      cell: ({ row }) => <FacilityMenu facility={row.original} hubs={hubs} />,
      enableHiding: false,
    },
  ];
}

type OpenDialog = "edit" | "archive" | null;

function FacilityMenu({ facility, hubs }: { facility: Facility; hubs: HubOption[] }) {
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  const dialogProps = (dialog: OpenDialog) => ({
    open: openDialog === dialog,
    onOpenChange: (open: boolean) => setOpenDialog(open ? dialog : null),
    facility,
  });

  return (
    <>
      <DropdownMenu>
        <RowActionsTrigger label={`Actions for ${facility.name}`} />
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setOpenDialog("edit")}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit facility
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-shamiri-light-red"
            onClick={() => setOpenDialog("archive")}
          >
            <Archive className="mr-2 h-4 w-4" />
            Archive facility
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <EditFacilityDialog {...dialogProps("edit")} hubs={hubs} />
      <ArchiveFacilityDialog {...dialogProps("archive")} />
    </>
  );
}

export default function FacilitiesTable({
  facilities,
  hubs,
}: {
  facilities: Facility[];
  hubs: HubOption[];
}) {
  const [addOpen, setAddOpen] = useState(false);

  return (
    <>
      <DataTable
        data={facilities}
        columns={facilityColumns(hubs)}
        className="data-table data-table-action bg-white"
        emptyStateMessage="No facilities yet"
        getRowCanExpand={() => false}
        editColumns={false}
        renderTableActions={
          <Button variant="brand" className="flex gap-2" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add facility
          </Button>
        }
      />
      <AddFacilityDialog open={addOpen} onOpenChange={setAddOpen} hubs={hubs} />
    </>
  );
}
