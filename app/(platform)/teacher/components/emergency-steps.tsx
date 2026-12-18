import { Alert } from "#/components/ui/alert";
import { PhoneLink } from "#/components/referrals/phone-link";
import type { HubFacility } from "#/lib/teacher-referrals/hub-facilities";

type EmergencyNumber = { id: string; name: string; phone: string };

/** The hub's facilities that take emergencies, with their emergency numbers. */
export function emergencyNumbers(facilities: HubFacility[]): EmergencyNumber[] {
  return facilities.flatMap((f) =>
    f.handlesEmergencies && f.emergencyPhone
      ? [{ id: f.id, name: f.name, phone: f.emergencyPhone }]
      : [],
  );
}

export function EmergencyNumberList({ numbers }: { numbers: EmergencyNumber[] }) {
  return (
    <ul className="space-y-1 font-semibold">
      {numbers.map((f) => (
        <li key={f.id}>
          {f.name}: <PhoneLink phone={f.phone} />
        </li>
      ))}
    </ul>
  );
}

export function EmergencySteps({
  numbers,
  recorded = false,
}: {
  numbers: EmergencyNumber[];
  recorded?: boolean;
}) {
  return (
    <Alert variant="destructive" className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">
        {recorded
          ? "Emergency referral recorded: keep acting"
          : "Emergency: act first, record after"}
      </h2>
      <ol className="list-decimal space-y-1 pl-5 font-normal">
        <li>Stay with the student. Never leave them alone. Send someone else for help.</li>
        <li>Make the area safe. Move anything that could cause harm, and other students.</li>
        <li>Phone a facility&apos;s emergency number (below).</li>
        <li>Tell the principal or the most senior staff member on duty.</li>
        <li>
          Get the student to a facility with an adult escort. Contact the parent unless they may be
          the cause of harm.
        </li>
        <li>
          {recorded
            ? "The referral is recorded and the clinical team has it."
            : "Record the referral here, during or after the call."}
        </li>
      </ol>
      {numbers.length > 0 ? (
        <EmergencyNumberList numbers={numbers} />
      ) : (
        <p>Your hub has no emergency numbers yet. Phone the nearest facility.</p>
      )}
      <p className="font-normal">Consent and principal approval are not needed to act.</p>
    </Alert>
  );
}
