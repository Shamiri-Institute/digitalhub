import RenderParsedPhoneNumber from "#/components/common/render-parsed-phone-number";

/** A phone number a teacher can tap to call. */
export function PhoneLink({ phone }: { phone: string }) {
  return (
    <a
      href={`tel:${phone.replace(/\s/g, "")}`}
      className="whitespace-nowrap tabular-nums underline underline-offset-2"
    >
      {RenderParsedPhoneNumber(phone)}
    </a>
  );
}
