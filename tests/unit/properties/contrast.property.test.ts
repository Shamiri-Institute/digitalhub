// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import fc from "fast-check";

// fix(ui): align colours with the Figma Hub redesign (#1084)
// fix(ui): meet WCAG AA contrast in tokens (#1039)
export const commits = [
  "9686d000d450840525ed184892c54e087f4eac02",
  "65fa2cb8012a3047dfa7eedfbd8575c6ae5196a5",
] as const;

// Text, and fills that sit under white text. Graph hues are marks, not text.
const TEXT_TOKENS = [
  "shamiri-light-red",
  "shamiri-new-blue",
  "shamiri-text-grey",
  "shamiri-text-dark-grey",
  "shamiri-green",
  "shamiri-dark-orange",
  "shamiri-black",
  "shamiri-dark-blue",
] as const;

const AA = 4.5;
const css = readFileSync(path.resolve(import.meta.dirname, "../../../app/globals.css"), "utf8");

function token(name: string) {
  const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match?.[1]) throw new Error(`Missing hex token --color-${name}`);
  return match[1];
}

function channel(hex: string, offset: number) {
  const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function contrast(foreground: string, background: string) {
  const luminance = (hex: string) =>
    0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
  const left = luminance(foreground);
  const right = luminance(background);
  const [lighter, darker] = left > right ? [left, right] : [right, left];
  return (lighter + 0.05) / (darker + 0.05);
}

const backgrounds = ["#ffffff", token("background-secondary")] as const;

it("keeps text tokens at WCAG AA against white and the secondary background", () => {
  fc.assert(
    fc.property(
      fc.constantFrom(...TEXT_TOKENS),
      fc.constantFrom(...backgrounds),
      (name, background) => {
        expect(contrast(token(name), background)).toBeGreaterThanOrEqual(AA);
      },
    ),
  );
});
