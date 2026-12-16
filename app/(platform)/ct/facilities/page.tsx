import PageHeading from "#/components/ui/page-heading";
import { Separator } from "#/components/ui/separator";
import FacilitiesTable from "./components/facilities-table";
import { fetchFacilityHubs } from "./queries";

export default async function FacilitiesPage() {
  const hubs = await fetchFacilityHubs();
  const facilities = hubs.flatMap(({ referralFacilities, ...hub }) =>
    referralFacilities.map((facility) => ({ ...facility, hubName: hub.hubName })),
  );

  return (
    <div className="flex h-full flex-col">
      <div className="container w-full grow space-y-3">
        <PageHeading title="Facilities" />
        <Separator />
        <FacilitiesTable
          facilities={facilities}
          hubs={hubs.map(({ id, hubName }) => ({ id, hubName }))}
        />
      </div>
    </div>
  );
}
