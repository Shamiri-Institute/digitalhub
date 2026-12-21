"use client";

import { SpeedInsights } from "@vercel/speed-insights/next";
import { useId, useState, useSyncExternalStore } from "react";

import { Button } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import {
  ALL_OPTIONAL_CONSENT,
  CONSENT_COOKIE,
  CONSENT_MAX_AGE_SECONDS,
  type ConsentChoices,
  consentCookieValue,
  NO_OPTIONAL_CONSENT,
  parseConsent,
  serializeConsent,
} from "#/lib/consent";
import { recordConsent } from "#/lib/actions/record-consent";
import { setReplayConsent } from "#/lib/sentry-replay-consent";

const listeners = new Set<() => void>();
let settingsOpen = false;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  for (const listener of listeners) listener();
}

// The server cannot see the cookie, so the notice waits for the browser rather than flash.
const NOT_READ = Symbol("not read");

function readConsentCookie() {
  return consentCookieValue(document.cookie);
}

export function openCookieSettings() {
  settingsOpen = true;
  notify();
}

function saveConsent(choices: ConsentChoices) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  // oxlint-disable-next-line unicorn/no-document-cookie -- one cookie, no Cookie Store API in all browsers yet
  document.cookie = `${CONSENT_COOKIE}=${serializeConsent(choices)}; path=/; max-age=${CONSENT_MAX_AGE_SECONDS}; samesite=lax${secure}`;
  settingsOpen = false;
  notify();
  void setReplayConsent(choices.replay);
  // Logged for a signed-in user; if this request fails, the next page load logs it.
  recordConsent().catch(() => {});
}

// Speed Insights keeps its script once loaded, so each measurement checks consent before it leaves.
function sendIfConsented<T>(event: T) {
  return parseConsent(readConsentCookie())?.performance ? event : null;
}

export function CookieConsent() {
  const cookie = useSyncExternalStore<string | null | typeof NOT_READ>(
    subscribe,
    readConsentCookie,
    () => NOT_READ,
  );
  const reopened = useSyncExternalStore(
    subscribe,
    () => settingsOpen,
    () => false,
  );
  if (cookie === NOT_READ) return null;

  const consent = parseConsent(cookie);
  return (
    <>
      {consent?.performance && <SpeedInsights beforeSend={sendIfConsented} />}
      {(consent === null || reopened) && (
        <ConsentNotice
          key={reopened ? "settings" : "first"}
          saved={consent}
          customising={reopened}
          onCancel={
            consent
              ? () => {
                  settingsOpen = false;
                  notify();
                }
              : undefined
          }
        />
      )}
    </>
  );
}

const PURPOSES: Array<{ key: keyof ConsentChoices; label: string; description: string }> = [
  {
    key: "replay",
    label: "Error replays",
    description:
      "When something goes wrong, Sentry keeps a short recording of the screen so we can find the fault. All text is masked and images are hidden.",
  },
  {
    key: "performance",
    label: "Performance measurement",
    description:
      "Vercel Speed Insights measures how fast pages load, without cookies or identifiers.",
  },
];

function ConsentNotice({
  saved,
  customising: startCustomising,
  onCancel,
}: {
  saved: ConsentChoices | null;
  customising: boolean;
  onCancel?: () => void;
}) {
  const headingId = useId();
  const [customising, setCustomising] = useState(startCustomising);
  const [choices, setChoices] = useState<ConsentChoices>(saved ?? NO_OPTIONAL_CONSENT);

  return (
    // Docked compactly at the bottom without obscuring login forms or page CTAs on phones.
    <section
      aria-labelledby={headingId}
      className="fixed inset-x-3 bottom-[calc(var(--tab-bar-height)+0.75rem)] z-50 max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl border border-border bg-white p-4 shadow-lg sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-[26rem]"
    >
      <h2 id={headingId} className="text-sm font-semibold text-shamiri-black">
        Cookies on Shamiri Hub
      </h2>
      <p className="mt-1 text-xs leading-5 text-shamiri-text-grey">
        We use essential cookies to keep you signed in, plus optional cookies to diagnose errors and
        measure page speed. Change anytime in{" "}
        <span className="font-medium text-shamiri-text-dark-grey">Cookie settings</span>.
      </p>

      {customising && (
        <fieldset className="mt-4 space-y-3">
          <legend className="sr-only">Optional cookies</legend>
          <div className="flex gap-3">
            <Checkbox id={`${headingId}-necessary`} checked disabled className="mt-0.5" />
            <div className="space-y-1">
              <label htmlFor={`${headingId}-necessary`} className="text-sm font-medium">
                Strictly necessary (always on)
              </label>
              <p className="text-xs text-shamiri-text-grey">
                Your sign-in session, your time zone, this choice, and error reports sent to Sentry
                so we can keep the Hub working. Error reports contain no recordings.
              </p>
            </div>
          </div>
          {PURPOSES.map((purpose) => (
            <div key={purpose.key} className="flex gap-3">
              <Checkbox
                id={`${headingId}-${purpose.key}`}
                checked={choices[purpose.key]}
                onCheckedChange={(checked) =>
                  setChoices((current) => ({ ...current, [purpose.key]: checked }))
                }
                className="mt-0.5"
              />
              <div className="space-y-1">
                <label htmlFor={`${headingId}-${purpose.key}`} className="text-sm font-medium">
                  {purpose.label}
                </label>
                <p className="text-xs text-shamiri-text-grey">{purpose.description}</p>
              </div>
            </div>
          ))}
          <p className="text-xs text-shamiri-text-grey">
            Sentry and Vercel provide these services for Shamiri Institute and may process the data
            in other countries.
          </p>
        </fieldset>
      )}

      <div className="mt-3.5 flex flex-wrap gap-2">
        {/* Rejecting is as easy as accepting: same size, same neutral weight so page CTAs stay primary. */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => saveConsent(NO_OPTIONAL_CONSENT)}
        >
          Reject optional
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => saveConsent(ALL_OPTIONAL_CONSENT)}
        >
          Accept all
        </Button>
        {customising ? (
          <Button type="button" variant="brand" size="sm" onClick={() => saveConsent(choices)}>
            Save choices
          </Button>
        ) : (
          <Button type="button" variant="ghost" size="sm" onClick={() => setCustomising(true)}>
            Manage cookies
          </Button>
        )}
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Close
          </Button>
        )}
      </div>
    </section>
  );
}

export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={openCookieSettings}>
      Cookie settings
    </button>
  );
}
