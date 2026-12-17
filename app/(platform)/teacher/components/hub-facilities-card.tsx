import { PhoneLink } from "#/components/referrals/phone-link";
import { FACILITY_SERVICE_LABELS } from "#/db/enums";
import type { HubFacility } from "#/lib/teacher-referrals/hub-facilities";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-3 rounded-xl border border-grey-border bg-white p-4"
    >
      <h2 className="text-base font-semibold text-shamiri-black">{title}</h2>
      {children}
    </section>
  );
}

/** Whom to phone in an emergency: the hub's facilities that take emergencies. */
export function EmergencyNumbersCard({ facilities }: { facilities: HubFacility[] }) {
  const numbers = facilities.flatMap((f) =>
    f.handlesEmergencies && f.emergencyPhone
      ? [{ id: f.id, name: f.name, phone: f.emergencyPhone }]
      : [],
  );
  return (
    <Card title="Emergency numbers">
      {numbers.length > 0 ? (
        <ul className="flex flex-col gap-2 text-sm">
          {numbers.map((n) => (
            <li key={n.id} className="flex flex-wrap justify-between gap-x-3">
              <span>{n.name}</span>
              <PhoneLink phone={n.phone} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-shamiri-text-dark-grey">
          Your hub has no emergency numbers yet. Phone the nearest facility.
        </p>
      )}
    </Card>
  );
}

/** The hub's facilities, each with its mental health contact. */
export function HubFacilitiesCard({
  hubName,
  facilities,
}: {
  hubName: string | null;
  facilities: HubFacility[];
}) {
  return (
    <Card title={hubName ? `Facilities in ${hubName}` : "Facilities"}>
      {facilities.length > 0 ? (
        <ul className="flex flex-col divide-y divide-grey-border text-sm">
          {facilities.map((f) => (
            <li key={f.id} className="flex flex-col gap-0.5 py-3 first:pt-0 last:pb-0">
              <p className="font-semibold text-shamiri-black">{f.name}</p>
              {f.services.length > 0 && (
                <p className="text-shamiri-text-dark-grey">
                  {f.services.map((s) => FACILITY_SERVICE_LABELS[s]).join(", ")}
                </p>
              )}
              <p>
                {f.mentalHealthContactName}: <PhoneLink phone={f.mentalHealthContactPhone} />
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-shamiri-text-dark-grey">
          No facilities on file yet. Ask the clinical team which facility to use.
        </p>
      )}
    </Card>
  );
}
