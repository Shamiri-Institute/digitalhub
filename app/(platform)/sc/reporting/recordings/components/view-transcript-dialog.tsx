"use client";

import { Suspense, use, useEffect, useId, useRef, useState } from "react";
import { Checkbox } from "#/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog";
import { Label } from "#/components/ui/label";
import { cn } from "#/lib/utils";
import type { RecordingTranscript } from "../actions";
import type { RecordingTableData } from "./columns";

interface ViewTranscriptDialogProps {
  recording: RecordingTableData;
  transcript: Promise<RecordingTranscript | null | "failed">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function clockTime(seconds: number): string {
  const whole = Math.floor(seconds);
  const minutes = String(Math.floor((whole % 3600) / 60)).padStart(2, "0");
  const rest = String(whole % 60).padStart(2, "0");
  return whole >= 3600 ? `${Math.floor(whole / 3600)}:${minutes}:${rest}` : `${minutes}:${rest}`;
}

// Gemini writes the times rather than measuring them, so playback starts a little early to catch
// the start of a line stamped late.
const PLAY_LEAD_SECONDS = 2;

function TranscriptLines({
  transcript,
}: {
  transcript: Promise<RecordingTranscript | null | "failed">;
}) {
  const loaded = use(transcript);
  if (loaded === "failed") {
    return <p className="text-sm text-shamiri-light-red">The transcript could not be loaded.</p>;
  }
  if (!loaded?.segments || !loaded.gaps) {
    return <p className="text-sm text-shamiri-text-grey">No transcript is available.</p>;
  }

  return <Transcript segments={loaded.segments} gaps={loaded.gaps} audioUrl={loaded.audioUrl} />;
}

const SKIP_SECONDS = 5;

// Keys inside these keep their own meaning; a timestamp button gives up Space to play and pause.
const OWN_KEYS = "input, textarea, select, audio, [contenteditable], button:not([data-timestamp])";

/** The recording's audio above its transcript: a line's time plays the audio from that line. */
function Transcript({
  segments,
  gaps,
  audioUrl,
}: Pick<RecordingTranscript, "audioUrl"> & {
  segments: NonNullable<RecordingTranscript["segments"]>;
  gaps: NonNullable<RecordingTranscript["gaps"]>;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [audioState, setAudioState] = useState<"loading" | "ready" | "failed">("loading");
  const [heardKey, setHeardKey] = useState<string | null>(null);
  const [follow, setFollow] = useState(true);
  const followId = useId();

  // Segments are stored in the order of the audio cuts; Gemini's times are estimates and can
  // disagree with it, so only the gaps (our own cut times) are placed by time.
  const firstSegmentFrom = (start: number) => {
    const index = segments.findIndex((segment) => segment.start >= start);
    return index === -1 ? segments.length : index;
  };
  const lines = [
    ...segments.map((segment, index) => ({
      ...segment,
      key: `segment-${index}`,
      gap: false,
      order: index,
    })),
    ...gaps.map((gap, index) => ({
      ...gap,
      key: `gap-${index}`,
      text: "",
      gap: true,
      order: firstSegmentFrom(gap.start) - 0.5,
    })),
  ].toSorted((a, b) => a.order - b.order);

  const playFrom = (seconds: number) => {
    const player = audio.current;
    if (!player) return;
    player.currentTime = Math.max(0, seconds);
    player.play().catch(() => {});
  };

  const onTimeUpdate = () => {
    const now = audio.current?.currentTime ?? 0;
    const gapIndex = gaps.findIndex((gap) => gap.start <= now && now < gap.end);
    // A line lights up as its audio starts playing, the lead before its time.
    const segmentIndex = segments.findLastIndex(
      (segment) => segment.start - PLAY_LEAD_SECONDS <= now,
    );
    const key =
      gapIndex !== -1 ? `gap-${gapIndex}` : segmentIndex !== -1 ? `segment-${segmentIndex}` : null;
    if (key === heardKey) return;
    setHeardKey(key);
    if (!follow || !key) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.current
      ?.querySelector(`[data-line="${key}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  };

  // The listener captures, because the dialog stops arrow keys on their way back up.
  // effect: a document key listener, so the shortcuts work wherever focus is in the dialog.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const player = audio.current;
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
  }, []);

  return (
    <>
      <div className="sticky -top-6 z-10 -mx-6 space-y-1 border-b border-grey-border bg-white px-6 pt-2 pb-3">
        {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the transcript below is its text */}
        <audio
          ref={(node) => {
            audio.current = node;
            // The metadata can load before React listens for it, as it does from the cache.
            if (node && node.readyState >= HTMLMediaElement.HAVE_METADATA) setAudioState("ready");
          }}
          src={audioUrl}
          controls
          preload="metadata"
          aria-label="Session recording"
          className="w-full"
          onLoadedMetadata={() => setAudioState("ready")}
          onTimeUpdate={onTimeUpdate}
          onError={() => setAudioState("failed")}
        />
        {audioState === "failed" ? (
          <p className="text-sm text-shamiri-light-red">
            The recording could not be played. Close the transcript and open it again to retry.
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-shamiri-text-grey">
            <p aria-live="polite">
              {audioState === "loading"
                ? "Loading the recording…"
                : `Click a time to listen; times are approximate. Space plays or pauses, ← → skip ${SKIP_SECONDS} s.`}
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <Checkbox id={followId} checked={follow} onCheckedChange={setFollow} />
              <Label htmlFor={followId} className="text-xs font-normal text-shamiri-text-grey">
                Follow the audio
              </Label>
            </div>
          </div>
        )}
      </div>
      <ol ref={list} className="divide-y divide-grey-border rounded-md border border-grey-border">
        {lines.map((line) => {
          const heard = line.key === heardKey;
          // A gap starts at our own cut, so it plays from its time; a line starts early to catch
          // one stamped late.
          const from = line.gap ? line.start : line.start - PLAY_LEAD_SECONDS;
          return (
            <li
              key={line.key}
              data-line={line.key}
              aria-current={heard ? "true" : undefined}
              className={cn(
                "flex scroll-mt-32 scroll-mb-2 gap-3 border-l-2 px-3 py-2 text-sm transition-colors",
                heard ? "border-l-shamiri-new-blue bg-blue-bg" : "border-l-transparent",
              )}
            >
              <button
                type="button"
                data-timestamp
                onClick={() => playFrom(from)}
                aria-label={`Play from ${clockTime(line.start)}`}
                className="-mx-1 h-fit w-18 shrink-0 rounded px-1 text-left font-mono text-shamiri-new-blue tabular-nums hover:bg-blue-bg hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-shamiri-new-blue"
              >
                {clockTime(line.start)}
              </button>
              {line.gap ? (
                <span className="text-shamiri-light-red italic">
                  {clockTime(line.start)} to {clockTime(line.end)} not transcribed. Click the time
                  to listen to it.
                </span>
              ) : (
                <span className="text-shamiri-black">{line.text}</span>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

export default function ViewTranscriptDialog({
  recording,
  transcript,
  open,
  onOpenChange,
}: ViewTranscriptDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Transcript</DialogTitle>
          <DialogDescription>
            {recording.fellowName}, {recording.sessionName} ({recording.groupName})
          </DialogDescription>
        </DialogHeader>
        <Suspense fallback={<p className="text-sm text-shamiri-text-grey">Loading transcript…</p>}>
          <TranscriptLines transcript={transcript} />
        </Suspense>
      </DialogContent>
    </Dialog>
  );
}
