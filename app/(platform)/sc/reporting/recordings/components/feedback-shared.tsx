"use client";

import { use } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { Badge } from "#/components/ui/badge";
import { cn } from "#/lib/utils";
import type { SafetyFlag } from "./feedback-types";
import { clockTime, RecordingAudioContext } from "./recording-player";

export function getScoreColor(score: string | number | undefined): string {
  if (!score) return "bg-muted text-shamiri-black";
  const numScore = typeof score === "string" ? Number.parseFloat(score) : score;
  if (Number.isNaN(numScore)) return "bg-muted text-shamiri-black";

  if (numScore >= 6) return "bg-green-bg text-green-base border-green-border";
  if (numScore >= 3) return "bg-yellow-bg text-shamiri-dark-orange border-yellow-border";
  return "bg-red-bg text-red-base border-red-border";
}

export function FeedbackSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border p-4">
      <h4 className="mb-3 font-semibold text-shamiri-text-dark-grey">{title}</h4>
      {children}
    </div>
  );
}

// A time into the recording, as the judge cites it: h:mm:ss, or mm:ss with the minutes past 59 in a
// long session. A clock time ("10:30 am") is not one.
const TIME = String.raw`(?<![\d:.])(?:\d{1,2}:[0-5]\d:[0-5]\d|\d{1,3}:[0-5]\d)(?![\d:])(?!\s?[ap]\.?m\b)`;
const TIMESTAMP = new RegExp(TIME, "gi");
// The judge sets times in brackets or code spans ("`[00:12:34 - 00:13:02]`"), alone or as a range;
// the marks go, as the link shows the time is one.
const MARKED_TIMES = new RegExp(
  String.raw`\x60?\[\s*(${TIME}(?:\s*[-–—]\s*${TIME})?)\s*\]\x60?|\x60(${TIME}(?:\s*[-–—]\s*${TIME})?)\x60`,
  "gi",
);
const SEEK_LINK = "#seek=";

export function timestampSeconds(timestamp: string) {
  return timestamp
    .split(":")
    .map(Number)
    .reduce((total, part) => total * 60 + part, 0);
}

/** Makes each time in the text a link to that point of the recording, written as clockTime. */
export function linkTimestamps(text: string) {
  return text
    .replace(MARKED_TIMES, (_, bracketed?: string, coded?: string) =>
      (bracketed ?? coded ?? "").replace(/\s*[-–—]\s*/, " – "),
    )
    .replace(TIMESTAMP, (time) => {
      const seconds = timestampSeconds(time);
      return `[${clockTime(seconds)}](${SEEK_LINK}${seconds})`;
    });
}

/** A time the text cites: a button that plays the recording from it, once it can be played. */
function TimestampLink({ href, children }: { href?: string; children?: React.ReactNode }) {
  const recording = use(RecordingAudioContext);
  if (!href?.startsWith(SEEK_LINK)) return <a href={href}>{children}</a>;
  const seconds = Number(href.slice(SEEK_LINK.length));
  // A time past the end of the recording cannot be played, and is likely not a time into it.
  if (!recording || seconds > recording.duration) return <>{children}</>;
  return (
    <button
      type="button"
      data-timestamp
      onClick={() => recording.playFrom(seconds)}
      aria-label={`Play from ${clockTime(seconds)}`}
      className="rounded-sm font-medium whitespace-nowrap text-shamiri-new-blue tabular-nums underline decoration-dotted underline-offset-2 hover:decoration-solid focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-shamiri-new-blue"
    >
      {children}
    </button>
  );
}

const markdownComponents: Components = {
  p: ({ children }) => <>{children}</>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  a: ({ href, children }) => <TimestampLink href={href}>{children}</TimestampLink>,
};

export function MarkdownText({ children }: { children: string }) {
  return <ReactMarkdown components={markdownComponents}>{linkTimestamps(children)}</ReactMarkdown>;
}

interface ScoreCardProps {
  questionKey: string;
  score: string | number | undefined;
  justification: string;
  extraContent?: React.ReactNode;
}

export function ScoreCard({ questionKey, score, justification, extraContent }: ScoreCardProps) {
  const label = questionKey.replace(/_/g, " ").replace("question ", "Question ");

  return (
    <div className="rounded-md border p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="font-medium capitalize">{label}</span>
        {score !== undefined && (
          <Badge
            variant="outline"
            className={cn("shrink-0 text-sm whitespace-nowrap", getScoreColor(score))}
          >
            Score: {score}
          </Badge>
        )}
      </div>
      {justification && (
        <p className="text-sm text-muted-foreground mt-2">
          <MarkdownText>{justification}</MarkdownText>
        </p>
      )}
      {extraContent}
    </div>
  );
}

export function SafetyFlagsSection({ flags }: { flags: SafetyFlag[] }) {
  if (!flags || flags.length === 0) return null;

  return (
    <FeedbackSection title="Safety Flags">
      <div className="space-y-3">
        {flags.map((flag, idx) => (
          <div
            // oxlint-disable-next-line react/no-array-index-key -- read-only server feedback list; idx disambiguates duplicate type+severity combos
            key={`${flag.type}-${flag.severity ?? ""}-${idx}`}
            className="rounded-md border border-red-border bg-red-bg p-4"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="font-semibold text-shamiri-light-red capitalize">
                {flag.type} {flag.severity && `- ${flag.severity} severity`}
              </span>
              {flag.requires_follow_up && (
                <Badge
                  variant="outline"
                  className="bg-shamiri-light-orange/10 text-shamiri-dark-orange border-shamiri-light-orange/40"
                >
                  Follow-up Required
                </Badge>
              )}
            </div>
            <p className="text-sm mb-2">
              <MarkdownText>{flag.description}</MarkdownText>
            </p>
            {flag.timestamp_reference && (
              <p className="text-xs text-muted-foreground">
                Timestamp: <MarkdownText>{flag.timestamp_reference}</MarkdownText>
              </p>
            )}
            {flag.context_analysis && (
              <div className="mt-2 pt-2 border-t border-red-border">
                <p className="text-xs text-muted-foreground">
                  <MarkdownText>{flag.context_analysis}</MarkdownText>
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </FeedbackSection>
  );
}
