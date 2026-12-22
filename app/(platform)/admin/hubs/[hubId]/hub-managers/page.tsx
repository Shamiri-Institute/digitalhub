import { notFound } from "next/navigation";

import { currentAdminUser } from "#/app/auth";
import { viewerTimeZone } from "#/lib/viewer-time-zone";
import HubManagersTable from "../../components/hub-managers-table";
import { fetchAdminHub, fetchHubManagers } from "../../queries";

export default async function HubManagersPage({ params }: { params: Promise<{ hubId: string }> }) {
  const { hubId } = await params;
  const [hub, admin, timeZone] = await Promise.all([
    fetchAdminHub(hubId),
    currentAdminUser(),
    viewerTimeZone(),
  ]);
  if (!hub) {
    notFound();
  }
  const managers = await fetchHubManagers(hub.id);
  const hubLabel = hub.hubName.replace(/\s+hub$/i, "");

  return (
    <HubManagersTable
      managers={managers}
      hubId={hub.id}
      hubName={hubLabel}
      canManage={admin?.profile.isSuperAdmin ?? false}
      timeZone={timeZone}
    />
  );
}
