"use client";

import { SpeedInsights } from "@vercel/speed-insights/next";
import { useEffect, useId, useState, useSyncExternalStore } from "react";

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

// The consent cookie and whether the viewer reopened the choice, shared by every component that
// reads them. The cookie is only written here, so a change here is the only one to announce.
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

/** Shows the cookie choice again, so the viewer can change or withdraw their consent. */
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
}

// Speed Insights keeps its script once loaded, so each measurement checks consent before it leaves.
function sendIfConsented<T>(event: T) {
  return parseConsent(readConsentCookie())?.performance ? event : null;
}

/**
 * The cookie notice, and the optional tracking it allows. Shows until the viewer chooses, and again
 * from "Cookie settings". Nothing optional runs before the viewer opts in.
 */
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
          // A fresh notice each time it opens, starting from the choice on record.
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
    // Centred: the Sentry bug button holds the bottom-right corner, Next's dev tools the bottom-left.
    <section
      aria-labelledby={headingId}
      className="fixed inset-x-4 bottom-4 z-50 max-h-[calc(100vh-2rem)] overflow-y-auto rounded-xl border border-border bg-white p-5 shadow-lg sm:inset-x-auto sm:left-1/2 sm:w-md sm:-translate-x-1/2"
    >
      <h2 id={headingId} className="text-base font-semibold text-shamiri-black">
        Cookies on Shamiri Hub
      </h2>
      <div className="mt-2 space-y-2 text-sm text-shamiri-text-grey">
        {/* The first layer says what and why; who provides each service, and where it processes
            data, is one click away under "Manage cookies" (a layered notice). */}
        <p>We use some essential cookies to make the Hub work.</p>
        <p>
          We&apos;d also like to use optional cookies to help us fix errors and see how fast pages
          load. You can change your choice at any time in{" "}
          <span className="font-medium">Cookie settings</span>.
        </p>
      </div>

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
            outside Kenya.
          </p>
        </fieldset>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {/* Rejecting is as easy as accepting: same size, same weight, one click. */}
        <Button type="button" onClick={() => saveConsent(NO_OPTIONAL_CONSENT)}>
          Reject optional
        </Button>
        <Button type="button" onClick={() => saveConsent(ALL_OPTIONAL_CONSENT)}>
          Accept all
        </Button>
        {customising ? (
          <Button type="button" variant="outline" onClick={() => saveConsent(choices)}>
            Save choices
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={() => setCustomising(true)}>
            Manage cookies
          </Button>
        )}
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Close
          </Button>
        )}
      </div>
    </section>
  );
}

/**
 * Logs the signed-in user's cookie choice on the server each time it changes, including a choice
 * made on the login page before they signed in. Render only where someone is signed in.
 */
export function ConsentLogSync() {
  const cookie = useSyncExternalStore<string | null | typeof NOT_READ>(
    subscribe,
    readConsentCookie,
    () => NOT_READ,
  );
  // effect: sends the choice in the consent cookie to the server's consent log
  useEffect(() => {
    if (typeof cookie === "string") void recordConsent();
  }, [cookie]);
  return null;
}

/** A link-style button that reopens the cookie choice; for footers and menus. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={openCookieSettings}>
      Cookie settings
    </button>
  );
}
