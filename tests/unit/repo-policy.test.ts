import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";
import plugin from "#/lint/repo-policy.mjs";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("repo-policy/no-default-tailwind-palette", plugin.rules["no-default-tailwind-palette"], {
  valid: [
    {
      filename: "test.tsx",
      code: `const x = <div className="bg-shamiri-new-blue text-red-base border-blue-border" />;`,
    },
    {
      filename: "test.tsx",
      code: `const x = <div className={cn("bg-red-bg text-shamiri-text-grey", active && "bg-blue-bg")} />;`,
    },
    `const badge = cva("rounded px-2", { variants: { tone: { danger: "bg-red-bg text-red-base" } } });`,
    `const label = "text-red-500 is not in className or cn";`,
  ],
  invalid: [
    {
      filename: "test.tsx",
      code: `const x = <div className="bg-red-500 text-white" />;`,
      errors: [{ messageId: "defaultPalette" }],
    },
    {
      filename: "test.tsx",
      code: `const x = <div className={cn("p-2", isError && "border-rose-300")} />;`,
      errors: [{ messageId: "defaultPalette" }],
    },
    {
      filename: "test.tsx",
      code: `const x = <div className="hover:bg-blue-600/50" />;`,
      errors: [{ messageId: "defaultPalette" }],
    },
    {
      code: `const badge = cva("text-slate-700");`,
      errors: [{ messageId: "defaultPalette" }],
    },
  ],
});

tester.run("repo-policy/no-db-count-in-extras", plugin.rules["no-db-count-in-extras"], {
  valid: [
    `const n = await db.$count(student, eq(student.schoolId, schoolId));`,
    `db.query.school.findMany({ extras: (s) => ({ total: countOf(student.schoolId, s.id).as("total") }) });`,
  ],
  invalid: [
    {
      code: `db.query.school.findMany({ extras: (s) => ({ total: db.$count(student, eq(student.schoolId, s.id)) }) });`,
      errors: [{ messageId: "inExtras" }],
    },
    {
      code: `tx.query.school.findFirst({ extras: { total: tx.$count(student) } });`,
      errors: [{ messageId: "inExtras" }],
    },
  ],
});

tester.run("repo-policy/no-pool-end-in-unit-tests", plugin.rules["no-pool-end-in-unit-tests"], {
  valid: [`await db.delete(student).where(eq(student.id, id));`],
  invalid: [
    {
      code: `afterAll(async () => { await pool.end(); });`,
      errors: [{ messageId: "noPoolEnd" }],
    },
  ],
});

tester.run(
  "repo-policy/no-direct-env-mutation-in-tests",
  plugin.rules["no-direct-env-mutation-in-tests"],
  {
    valid: [`vi.stubEnv("DEBUG", "1");`, `const url = process.env.DATABASE_URL;`],
    invalid: [
      {
        code: `process.env.DEBUG = "1";`,
        errors: [{ messageId: "useStubEnv" }],
      },
      {
        code: `delete process.env.DEBUG;`,
        errors: [{ messageId: "useStubEnv" }],
      },
    ],
  },
);

tester.run("repo-policy/no-module-mocks-in-tests", plugin.rules["no-module-mocks-in-tests"], {
  valid: [
    `vi.mock("server-only", () => ({}));`,
    `vi.spyOn(console, "error").mockImplementation(() => {});`,
  ],
  invalid: [
    {
      code: `vi.mock("#/db/client", () => ({ db: {} }));`,
      errors: [{ messageId: "noMock" }],
    },
    {
      code: `vi.doMock("next/cache", () => ({ refresh: vi.fn() }));`,
      errors: [{ messageId: "noMock" }],
    },
  ],
});

tester.run("repo-policy/no-revalidate-path", plugin.rules["no-revalidate-path"], {
  valid: [
    `import { refresh } from "next/cache";`,
    `import { revalidatePath } from "some-other-lib";`,
  ],
  invalid: [
    {
      code: `import { revalidatePath } from "next/cache";`,
      errors: [{ messageId: "useRefresh" }],
    },
    {
      code: `import { refresh, revalidateTag } from "next/cache";`,
      errors: [{ messageId: "useRefresh" }],
    },
  ],
});
