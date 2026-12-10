"use client";

import { Suspense, use, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog";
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
  const [playingIndex, setPlayingIndex] = useState(-1);
  const [audioFailed, setAudioFailed] = useState(false);

  const playFrom = (seconds: number) => {
    const player = audio.current;
    if (!player) return;
    player.currentTime = Math.max(0, seconds - PLAY_LEAD_SECONDS);
    player.play().catch(() => {});
  };
  const onTimeUpdate = () => {
    const now = audio.current?.currentTime ?? 0;
    setPlayingIndex(segments.findLastIndex((segment) => segment.start <= now));
  };

  // Segments are stored in the order of the audio cuts; Gemini's times are estimates and can
  // disagree with it, so only the gaps (our own cut times) are placed by time.
  const firstSegmentFrom = (start: number) => {
    const index = segments.findIndex((segment) => segment.start >= start);
    return index === -1 ? segments.length : index;
  };
  const lines = [
    ...segments.map((segment, index) => ({ ...segment, gap: false, order: index })),
    ...gaps.map((gap) => ({
      ...gap,
      text: "",
      gap: true,
      order: firstSegmentFrom(gap.start) - 0.5,
    })),
  ].toSorted((a, b) => a.order - b.order);

  return (
    <>
      <div className="sticky -top-6 z-10 -mx-6 bg-white px-6 py-2">
        {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the transcript below is its text */}
        <audio
          ref={audio}
          src={audioUrl}
          controls
          preload="metadata"
          aria-label="Session recording"
          className="w-full"
          onTimeUpdate={onTimeUpdate}
          onError={() => setAudioFailed(true)}
        />
        {audioFailed ? (
          <p className="text-sm text-shamiri-light-red">The recording could not be played.</p>
        ) : (
          <p className="text-xs text-shamiri-text-grey">
            Click a time to listen from there. Times are approximate.
          </p>
        )}
      </div>
      <ol className="divide-y divide-grey-border rounded-md border border-grey-border">
        {lines.map((line) => (
          <li
            key={`${line.gap ? "gap" : "segment"}-${line.start}-${line.end}-${line.text}`}
            className={cn(
              "flex gap-3 px-3 py-2 text-sm",
              !line.gap && line.order === playingIndex && "bg-blue-bg",
            )}
          >
            <button
              type="button"
              onClick={() => playFrom(line.start)}
              aria-label={`Play from ${clockTime(line.start)}`}
              className="w-16 shrink-0 text-left font-mono text-shamiri-new-blue tabular-nums hover:underline"
            >
              {clockTime(line.start)}
            </button>
            {line.gap ? (
              <span className="text-shamiri-light-red italic">
                {clockTime(line.start)} to {clockTime(line.end)} not transcribed
              </span>
            ) : (
              <span className="text-shamiri-black">{line.text}</span>
            )}
          </li>
        ))}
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
