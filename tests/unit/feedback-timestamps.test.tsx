import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  linkTimestamps,
  MarkdownText,
  timestampSeconds,
} from "#/app/(platform)/sc/reporting/recordings/components/feedback-shared";
import { RecordingAudioContext } from "#/app/(platform)/sc/reporting/recordings/components/recording-player";

describe("timestampSeconds", () => {
  it("reads h:mm:ss and mm:ss, with minutes past 59 in a long session", () => {
    expect(timestampSeconds("00:12:34")).toBe(754);
    expect(timestampSeconds("1:02:03")).toBe(3723);
    expect(timestampSeconds("12:34")).toBe(754);
    expect(timestampSeconds("72:05")).toBe(4325);
  });
});

describe("linkTimestamps", () => {
  // The shapes the retired pipeline and prompt v7 write, from production feedback.
  it.each([
    ["at [00:12:34], she", "at [12:34](#seek=754), she"],
    ["praised ([00:01:02 - 00:01:30])", "praised ([01:02](#seek=62) – [01:30](#seek=90))"],
    ["quoted (`[00:12:34]`)", "quoted ([12:34](#seek=754))"],
    ["`[00:01:02 - 00:01:30]`", "[01:02](#seek=62) – [01:30](#seek=90)"],
    ["(`00:01:02`)", "([01:02](#seek=62))"],
    ["around 12:34, then", "around [12:34](#seek=754), then"],
    ["at 72:05 near the end", "at [1:12:05](#seek=4325) near the end"],
    ["from [1:02:03]", "from [1:02:03](#seek=3723)"],
  ])("links %s", (text, linked) => {
    expect(linkTimestamps(text)).toBe(linked);
  });

  it("keeps brackets that hold more than times", () => {
    expect(linkTimestamps("[student, 00:12:34]")).toBe("[student, [12:34](#seek=754)]");
  });

  it.each([
    "the session began at 10:30 am",
    "ended 2:15pm",
    "an open to closed ratio of 3:1",
    "version 1.12:30",
    "a minute value of 12:75",
  ])("leaves %s alone", (text) => {
    expect(linkTimestamps(text)).toBe(text);
  });
});

describe("MarkdownText", () => {
  const render = (text: string, duration: number | null) =>
    renderToStaticMarkup(
      <RecordingAudioContext value={duration === null ? null : { playFrom: () => {}, duration }}>
        <MarkdownText>{text}</MarkdownText>
      </RecordingAudioContext>,
    );

  it("plays each time once the recording has loaded", () => {
    const html = render("**Good** pacing at [00:12:34]", 3600);
    expect(html).toContain('<strong class="font-semibold">Good</strong>');
    expect(html).toContain('aria-label="Play from 12:34"');
  });

  it("leaves times as text without a recording, or past its end", () => {
    expect(render("at [00:12:34]", null)).toBe("at 12:34");
    expect(render("at [01:12:34]", 3600)).toBe("at 1:12:34");
  });

  it("keeps the judge's own links", () => {
    expect(render("see [the protocol](https://example.org)", 3600)).toBe(
      'see <a href="https://example.org">the protocol</a>',
    );
  });
});
