// @vitest-environment node
import { expect, it } from "vitest";
import fc from "fast-check";

import {
  GROUP_REPORT_SESSION_NAMES,
  GROUP_REPORT_SESSIONS_REQUIRED,
  heldGroupReportSessionCount,
} from "#/lib/fellow-group-report";

// fix: group report opens after four held sessions (#1054)
export const commits = ["55f3b17acea68935a6d96667552b09fbedf18b17"] as const;

const sessionName = fc.constantFrom("s0", "s1", "s2", "s3", "s4", "sv1", "f1");
const heldSession = fc.record({
  occurred: fc.constantFrom(true, false, null),
  session: fc.option(fc.record({ sessionName }), { nil: null }),
});

it("counts each held s1 to s4 once, and the report opens only when all four were held", () => {
  fc.assert(
    fc.property(fc.array(heldSession, { maxLength: 12 }), (sessions) => {
      const heldNames = new Set<string>();
      for (const session of sessions) {
        const name = session.session?.sessionName;
        if (
          session.occurred === true &&
          name !== undefined &&
          (GROUP_REPORT_SESSION_NAMES as readonly string[]).includes(name)
        ) {
          heldNames.add(name);
        }
      }
      const count = heldGroupReportSessionCount(sessions);
      expect(count).toBe(heldNames.size);
      expect(count >= GROUP_REPORT_SESSIONS_REQUIRED).toBe(
        GROUP_REPORT_SESSION_NAMES.every((name) => heldNames.has(name)),
      );
    }),
  );
});
