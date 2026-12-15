"use client";

import { createContext, type ReactNode, type RefObject, useEffect, useState } from "react";

// Gemini writes the times rather than measuring them, so playback starts a little early to catch
// the start of a line stamped late.
export const PLAY_LEAD_SECONDS = 2;
const SKIP_SECONDS = 5;

// Keys inside these keep their own meaning; a timestamp button gives up Space to play and pause.
const OWN_KEYS = "input, textarea, select, audio, [contenteditable], button:not([data-timestamp])";

export function clockTime(seconds: number): string {
  const whole = Math.floor(seconds);
  const minutes = String(Math.floor((whole % 3600) / 60)).padStart(2, "0");
  const rest = String(whole % 60).padStart(2, "0");
  return whole >= 3600 ? `${Math.floor(whole / 3600)}:${minutes}:${rest}` : `${minutes}:${rest}`;
}

export function playFrom(player: HTMLAudioElement | null, seconds: number) {
  if (!player) return;
  player.currentTime = Math.max(0, seconds);
  player.play().catch(() => {});
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-grey-border bg-white px-1 font-sans text-shamiri-text-dark-grey">
      {children}
    </kbd>
  );
}

/** Plays the recording from a time, once it has loaded; null while it cannot be played. */
export const RecordingAudioContext = createContext<{
  playFrom: (seconds: number) => void;
  duration: number;
} | null>(null);

/**
 * The recording's audio, pinned to the top of a scrolling dialog. Space plays and pauses and the
 * arrow keys skip anywhere in the page, outside other controls.
 */
export function RecordingPlayer({
  audioUrl,
  audioRef,
  onReady,
  onTimeUpdate,
  children,
}: {
  audioUrl: string;
  audioRef: RefObject<HTMLAudioElement | null>;
  /** Called with the recording's length in seconds once it is known. */
  onReady?: (duration: number) => void;
  onTimeUpdate?: () => void;
  /** Controls shown beside the hint. */
  children?: ReactNode;
}) {
  const [audioState, setAudioState] = useState<"loading" | "ready" | "failed">("loading");
  const ready = (node: HTMLAudioElement) => {
    setAudioState("ready");
    onReady?.(node.duration);
  };

  // The listener captures, because the dialog stops arrow keys on their way back up.
  // effect: a document key listener, so the shortcuts work wherever focus is in the dialog.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const player = audioRef.current;
      if (!player || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target instanceof Element && event.target.closest(OWN_KEYS)) return;
      if (event.key === " ") {
        if (player.paused) player.play().catch(() => {});
        else player.pause();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const step = event.key === "ArrowLeft" ? -SKIP_SECONDS : SKIP_SECONDS;
        player.currentTime = Math.max(0, player.currentTime + step);
      } else {
        return;
      }
      event.preventDefault();
    };
    document.addEventListener("keydown", onKeyDown, { capture: true });
    return () => document.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [audioRef]);

  return (
    <div className="sticky -top-6 z-10 -mx-6 space-y-1 border-b border-grey-border bg-white px-6 pt-2 pb-3">
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the page below is its text */}
      <audio
        ref={(node) => {
          audioRef.current = node;
          // The metadata can load before React listens for it, as it does from the cache.
          if (node && node.readyState >= HTMLMediaElement.HAVE_METADATA) ready(node);
        }}
        src={audioUrl}
        controls
        preload="metadata"
        aria-label="Session recording"
        className="w-full"
        onLoadedMetadata={(event) => ready(event.currentTarget)}
        onTimeUpdate={onTimeUpdate}
        onError={() => setAudioState("failed")}
      />
      {audioState === "failed" ? (
        <p className="text-sm text-shamiri-light-red">
          The recording could not be played. Close this window and open it again to retry.
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-shamiri-text-grey">
          <p aria-live="polite">
            {audioState === "loading" ? (
              "Loading the recording…"
            ) : (
              <>
                Click a time to listen; times are approximate.{" "}
                <span className="pointer-coarse:hidden">
                  <Key>Space</Key> plays or pauses, <Key>←</Key> <Key>→</Key> skip {SKIP_SECONDS} s.
                </span>
              </>
            )}
          </p>
          {children}
        </div>
      )}
    </div>
  );
}
