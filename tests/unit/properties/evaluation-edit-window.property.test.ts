// @vitest-environment node
import { expect, it } from "vitest";
import fc from "fast-check";

import {
  evaluationEditDeadline,
  mayEditEvaluation,
  requireEvaluationEditable,
} from "#/lib/evaluation-edit-window";

// fix(evaluations): enforce the 14-day edit window on the server (#998)
export const commits = ["d42f7883c168e2297fb56492151a747419200619"] as const;

const WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
const instant = fc
  .integer({ min: Date.UTC(2000, 0, 1), max: Date.UTC(2100, 0, 1) })
  .map((ms) => new Date(ms));

it("an evaluation is editable only before 14 days of 24 hours from when it was saved", () => {
  fc.assert(
    fc.property(instant, instant, (createdAt, now) => {
      const deadline = createdAt.getTime() + WINDOW_MS;
      expect(evaluationEditDeadline(createdAt).getTime()).toBe(deadline);
      const open = now.getTime() < deadline;
      expect(mayEditEvaluation(createdAt, now)).toBe(open);
      expect(() => requireEvaluationEditable(undefined, now)).not.toThrow();
      if (open) {
        expect(() => requireEvaluationEditable({ createdAt }, now)).not.toThrow();
      } else {
        expect(() => requireEvaluationEditable({ createdAt }, now)).toThrow(/14 days/);
      }
    }),
  );
});
