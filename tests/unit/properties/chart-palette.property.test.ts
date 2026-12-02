// @vitest-environment node
import { expect, it } from "vitest";
import fc from "fast-check";

import {
  categoryColor,
  foldIntoOther,
  OTHER_COLOR,
  SERIES_COLORS,
} from "#/components/charts/constants";

// fix(charts): brand-aligned categorical palette (ENG-2692) (#1058)
// fix(charts): draw hub and monitoring charts with tokens and readable labels (#1044)
export const commits = [
  "b603b636fd13ed7e7c4df963da29bddf67860ac0",
  "a647e4b6151f60ddd5ae7d423ea23f59762e33ce",
] as const;

const slice = fc.record({
  name: fc.stringMatching(/^[a-z][a-z0-9]{0,8}$/),
  value: fc.integer({ min: 0, max: 500 }),
});

it("gives each category its own colour until the palette runs out, then folds the rest into Other", () => {
  fc.assert(
    fc.property(fc.array(slice, { maxLength: 24 }), (slices) => {
      const folded = foldIntoOther(slices);
      const sum = (rows: { value: number }[]) => rows.reduce((total, row) => total + row.value, 0);
      expect(sum(folded)).toBe(sum(slices));
      expect(new Set(folded.map((row) => row.fill)).size).toBe(folded.length);

      if (slices.length <= SERIES_COLORS.length) {
        expect(folded.map(({ name, value }) => ({ name, value }))).toEqual(slices);
        expect(folded.map((row) => row.fill)).toEqual(SERIES_COLORS.slice(0, slices.length));
        return;
      }

      expect(folded).toHaveLength(SERIES_COLORS.length);
      expect(folded.at(-1)).toMatchObject({ name: "Other", fill: OTHER_COLOR });
      const largest = slices
        .map((row) => row.value)
        .toSorted((left, right) => right - left)
        .slice(0, SERIES_COLORS.length - 1)
        .toSorted((left, right) => left - right);
      const kept = folded
        .slice(0, -1)
        .map((row) => row.value)
        .toSorted((left, right) => left - right);
      expect(kept).toEqual(largest);
    }),
  );
});

it("keeps a known category on the same colour whichever other categories are present", () => {
  const name = fc.stringMatching(/^[a-z]{1,8}$/);
  fc.assert(
    fc.property(
      fc.uniqueArray(name, { minLength: 1, maxLength: SERIES_COLORS.length - 1 }),
      (names) => {
        for (const [index, category] of names.entries()) {
          expect(categoryColor(category, names)).toBe(SERIES_COLORS[index]);
        }
        expect(categoryColor("not-in-the-list", names)).toBe(SERIES_COLORS[names.length]);
      },
    ),
  );
});
