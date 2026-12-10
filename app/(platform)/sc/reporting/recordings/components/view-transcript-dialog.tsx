"use client";

import { Suspense, use, useId, useRef, useState } from "react";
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
import { clockTime, PLAY_LEAD_SECONDS, playFrom, RecordingPlayer } from "./recording-player";

interface ViewTranscriptDialogProps {
  recording: RecordingTableData;
  transcript: Promise<RecordingTranscript | null | "failed">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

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
  const list = useRef<HTMLOListElement>(null);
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

  return (
    <>
      <RecordingPlayer audioUrl={audioUrl} audioRef={audio} onTimeUpdate={onTimeUpdate}>
        <div className="flex shrink-0 items-center gap-2">
          <Checkbox id={followId} checked={follow} onCheckedChange={setFollow} />
          <Label htmlFor={followId} className="text-xs font-normal text-shamiri-text-grey">
            Follow the audio
          </Label>
        </div>
      </RecordingPlayer>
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
                "flex scroll-mt-32 scroll-mb-2 gap-3 px-3 py-2 text-sm transition-colors",
                heard && "bg-blue-bg",
              )}
            >
              <button
                type="button"
                data-timestamp
                onClick={() => playFrom(audio.current, from)}
                aria-label={`Play from ${clockTime(line.start)}`}
                className={cn(
                  "-mx-1 h-fit w-16 shrink-0 rounded px-1 text-left text-shamiri-new-blue tabular-nums underline decoration-dotted underline-offset-2 hover:decoration-solid focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-shamiri-new-blue",
                  heard ? "font-semibold" : "font-medium",
                )}
              >
                {clockTime(line.start)}
              </button>
              {line.gap ? (
                <span className="text-shamiri-text-grey italic">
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
