import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";
import plugin from "#/lint/repo-policy.mjs";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const jsx = { languageOptions: { parserOptions: { lang: "tsx" } } } as const;

tester.run("repo-policy/design-tokens", plugin.rules["design-tokens"], {
  valid: [
    'const a = "bg-shamiri-new-blue text-red-base border-blue-border";',
    'const a = cn("my-5 bg-shamiri-light-grey", open && "text-muted-foreground");',
    'const a = "w-[120px] grid-cols-[1fr_2fr]";',
    'const a = "text-red-50-percent";',
  ],
  invalid: [
    { code: 'const a = "p-2 bg-red-500";', errors: [{ messageId: "palette" }] },
    { code: 'const a = "hover:text-blue-600";', errors: 1 },
    { code: "const a = `border-gray-200 ${x}`;", errors: 1 },
    { code: 'const a = "my-5 bg-[#E8E8E8]";', errors: [{ messageId: "arbitrary" }] },
    { code: 'const a = "text-[rgb(1,2,3)]";', errors: 1 },
  ],
});

tester.run("repo-policy/no-static-inline-style", plugin.rules["no-static-inline-style"], {
  valid: [
    { code: "<div style={{ width: `${progress}%` }} />", ...jsx },
    { code: '<FileInput style={{ display: "none" }} />', ...jsx },
    { code: '<div className="text-center" />', ...jsx },
  ],
  invalid: [
    { code: '<td style={{ textAlign: "center" }} />', ...jsx, errors: [{ messageId: "static" }] },
    { code: "<div style={{ width: 10, height: `${h}px` }} />", ...jsx, errors: 1 },
  ],
});

tester.run("repo-policy/no-count-in-extras", plugin.rules["no-count-in-extras"], {
  valid: [
    "db.select({ n: db.$count(student, eq(student.hubId, id)) }).from(hub);",
    "db.query.school.findMany({ extras: (s) => ({ n: countOf(student.schoolId, s.id).as('n') }) });",
  ],
  invalid: [
    {
      code: "db.query.school.findMany({ extras: (s) => ({ n: db.$count(student, eq(student.schoolId, s.id)) }) });",
      errors: [{ messageId: "count" }],
    },
  ],
});

const schemaImport = 'import { school, student } from "#/db/schema";\n';
tester.run("repo-policy/query-callback-table", plugin.rules["query-callback-table"], {
  valid: [
    `${schemaImport}db.query.school.findMany({ where: (s, { eq }) => eq(s.hubId, id) });`,
    `${schemaImport}db.query.school.findMany({ where: (s) => inArray(s.id, db.select({ id: student.schoolId }).from(student)) });`,
    `${schemaImport}db.query.school.findMany({ extras: (s) => ({ n: countOf(student.schoolId, s.id).as("n") }) });`,
    `${schemaImport}db.select().from(school).where(eq(school.hubId, id));`,
    "const school = { id: 1 };\ndb.query.x.findMany({ where: (t) => eq(t.id, school.id) });",
  ],
  invalid: [
    {
      code: `${schemaImport}db.query.school.findMany({ where: (s, { eq }) => eq(school.hubId, id) });`,
      errors: [{ messageId: "imported" }],
    },
    {
      code: `${schemaImport}db.query.school.findMany({ with: { students: { orderBy: (t, { asc }) => [asc(student.admissionNumber)] } } });`,
      errors: 1,
    },
  ],
});

tester.run("repo-policy/no-fixed-time-zone", plugin.rules["no-fixed-time-zone"], {
  valid: ["toZonedTime(date, viewerZone);", "toZonedTime(date, SCHOOL_TIME_ZONE);"],
  invalid: [
    { code: 'toZonedTime(date, "Africa/Nairobi");', errors: [{ messageId: "fixed" }] },
    { code: "sql`(${c} at time zone 'Africa/Nairobi')`;", errors: 1 },
  ],
});

tester.run("repo-policy/action-refreshes", plugin.rules["action-refreshes"], {
  valid: [
    "export async function rename(id, name) { await db.update(hub).set({ name }).where(eq(hub.id, id)); refresh(); }",
    '"use server";\nexport async function read(id) { return db.select().from(hub); }',
    '"use server";\nexport async function rename(id, name) { await db.update(hub).set({ name }); refresh(); }',
    '"use server";\nexport async function close(id) { await db.transaction(async (tx) => { await tx.delete(hub).where(x); }); refresh(); }',
    '"use server";\n// no-refresh: the client signs out next\nexport async function pick(id) { await db.update(member).set({ id }); }',
    '"use server";\nexport async function pick(id) { await db.update(member).set({ id }); redirect("/"); }',
  ],
  invalid: [
    {
      code: '"use server";\nexport async function rename(id, name) { await db.update(hub).set({ name }).where(eq(hub.id, id)); }',
      errors: [{ messageId: "missing" }],
    },
    {
      code: '"use server";\nexport async function rename(id, name) { await db.update(hub).set({ name }); revalidatePath("/hc"); }',
      errors: 1,
    },
    {
      code: '"use server";\nexport async function add(row) { await db.transaction(async (tx) => { await tx.insert(hub).values(row); }); }',
      errors: 1,
    },
  ],
});

tester.run("repo-policy/unit-test-isolation", plugin.rules["unit-test-isolation"], {
  valid: [
    'vi.stubEnv("CRON_SECRET", "x");',
    "const url = process.env.DATABASE_URL;",
    "client.end();",
  ],
  invalid: [
    { code: "afterAll(() => pool.end());", errors: [{ messageId: "poolEnd" }] },
    { code: 'process.env.CRON_SECRET = "x";', errors: [{ messageId: "env" }] },
    { code: "delete process.env.CRON_SECRET;", errors: 1 },
  ],
});

tester.run("repo-policy/e2e-drives-ui", plugin.rules["e2e-drives-ui"], {
  valid: ['if (response.request().headers()["next-action"]) failed.push(response.url());'],
  invalid: [
    {
      code: 'await request.post("/hc/schools", { headers: { "Next-Action": id }, data });',
      errors: [{ messageId: "action" }],
    },
  ],
});

tester.run("repo-policy/no-revalidate-path", plugin.rules["no-revalidate-path"], {
  valid: [
    'import { refresh, redirect } from "next/cache";',
    'import { revalidatePath } from "./cache";',
  ],
  invalid: [
    { code: 'import { revalidatePath } from "next/cache";', errors: [{ messageId: "revalidate" }] },
    { code: 'import { refresh, revalidateTag } from "next/cache";', errors: 1 },
  ],
});

const tsx = { languageOptions: { parserOptions: { lang: "tsx" } } } as const;

tester.run("repo-policy/no-caught-error-message", plugin.rules["no-caught-error-message"], {
  valid: [
    {
      // The fix in #1149: the action returns a fixed sentence, via actionFailure.
      code: 'try { await db.update(school).set({ name }); } catch (err) { return actionFailure(err, "Sorry, could not update the school details"); }',
      ...tsx,
    },
    {
      code: 'try { await load(); } catch (error) { if (error instanceof NotFoundError) return { success: false, message: error.message }; return actionFailure(error, "Sorry"); }',
      ...tsx,
    },
    {
      code: "try { await load(); } catch (error) { if (!(error instanceof NotFoundError)) throw error; return { success: false, message: error.message }; }",
      ...tsx,
    },
    {
      code: "try { await save(); } catch (error) { if (error instanceof ActionError || error instanceof ZodError) return { message: error.message }; throw error; }",
      ...tsx,
    },
    "try { await save(); } catch (error) { if (error instanceof ZodError) return error.issues[0].message; }",
  ],
  invalid: [
    {
      // schools/actions.ts before 29956e58 (#1149): the update failure returned the driver message.
      code: 'try { await db.update(school).set({ name }); } catch (err) { return { success: false, message: (err as Error)?.message ?? "Sorry, could not update the school details" }; }',
      ...tsx,
      errors: [{ messageId: "leaked" }],
    },
    {
      code: 'try { await db.insert(school).values(row); } catch (error) { return { success: false, message: error instanceof Error ? error.message : "Failed to add school" }; }',
      ...tsx,
      errors: [{ messageId: "leaked" }],
    },
    {
      code: "try { await save(); } catch (error) { toast(error.message); }",
      ...tsx,
      errors: 1,
    },
  ],
});

tester.run("repo-policy/no-ts-suppress", plugin.rules["no-ts-suppress"], {
  valid: ["const count = 1;", "// count is the tally, not part of the report\nconst count = 1;"],
  invalid: [
    {
      // The directive #969 removed, and the one that came back in 7ef55d57.
      code: "// @ts-expect-error\ndelete school.count;",
      errors: [{ messageId: "suppress" }],
    },
    {
      code: "// @ts-expect-error: the delete operand must be optional\ndelete school.count;",
      errors: [{ messageId: "suppress" }],
    },
    { code: "// @ts-ignore\nconst row = data;", errors: 1 },
    { code: "/* @ts-nocheck */\nconst row = data;", errors: 1 },
  ],
});

tester.run("repo-policy/action-catch-reports", plugin.rules["action-catch-reports"], {
  valid: [
    '"use server";\nexport async function save() { try { await write(); } catch (error) { return actionFailure(error, "Sorry"); } }',
    '"use server";\nexport async function save() { try { await write(); } catch (error) { if (isUniqueViolation(error)) throw new ActionError("Taken"); throw error; } }',
    '"use server";\nexport async function load() { try { return await read(); } catch (error) { if (!(error instanceof NotFoundError)) throw error; return { success: false, message: error.message }; } }',
    '"use server";\nfunction saveFailure(error) { return actionFailure(error, "Sorry"); }\nexport async function save() { try { await write(); } catch (error) { return saveFailure(error, "Sorry"); } }',
    '"use server";\nexport async function drop(key) { await deleteObject(key).catch((error) => { captureHandledError(error, "s3"); }); }',
    '"use server";\nexport async function drop(key) { await deleteObject(key).catch(reportUnexpected); }',
    "export async function read() { try { return await load(); } catch { return null; } }",
  ],
  invalid: [
    {
      // lib/actions/supervisor/index.ts before 29956e58 (#1149): the failure reached only the logs.
      code: '"use server";\nexport async function markManySupervisorAttendance(ids, data) { try { await write(ids, data); } catch (error) { console.error(error); return { success: false, message: "Something went wrong while updating supervisor attendance" }; } }',
      errors: [{ messageId: "swallowed" }],
    },
    {
      code: '"use server";\nexport async function save() { try { await write(); } catch (error) { unstable_rethrow(error); return { success: false, message: "Sorry" }; } }',
      errors: 1,
    },
    {
      code: '"use server";\nexport async function save() { try { await write(); } catch (error) { if (isUniqueViolation(error)) throw new ActionError("Taken"); return { success: false, message: "Sorry" }; } }',
      errors: 1,
    },
    {
      code: '"use server";\nfunction assertName(x) { if (!x) throw new ActionError("Missing"); }\nexport async function save() { try { await write(); } catch { assertName("ok"); return { success: false, message: "Sorry" }; } }',
      errors: 1,
    },
    {
      code: '"use server";\nexport async function drop(key) { await deleteObject(key).catch(() => null); }',
      errors: 1,
    },
    {
      code: '"use server";\nexport async function drop(key) { await deleteObject(key).catch(console.error); }',
      errors: 1,
    },
  ],
});

tester.run("repo-policy/no-copy-on-append", plugin.rules["no-copy-on-append"], {
  valid: [
    "for (const student of students) { const list = byGroup.get(id); if (list) list.push(student); else byGroup.set(id, [student]); }",
    "for (const student of students) { byGroup.set(id, [...other.get(id), student]); }",
    "for (const student of students) { byGroup.set(nextId, [...(byGroup.get(prevId) ?? []), student]); }",
    "const next = new Map(prev); next.set(id, [...(next.get(id) ?? []), item]);",
  ],
  invalid: [
    {
      // components/common/student/student-attendance.tsx before 93a80166 (#1158).
      code: 'for (const student of students) { const groupId = student.assignedGroupId ?? ""; byGroup.set(groupId, [...(byGroup.get(groupId) ?? []), student]); }',
      errors: [{ messageId: "copy" }],
    },
    {
      code: "items.forEach((item) => state.groups.set(k, [...(state.groups.get(k) || []), item]));",
      errors: 1,
    },
  ],
});

tester.run("repo-policy/no-date-string-parse", plugin.rules["no-date-string-parse"], {
  valid: [
    "new Date(`${value}T00:00:00Z`);",
    'new Date("2026-12-10");',
    'new Date("2026-12-10T09:00:00+03:00");',
    'Date.parse("2026-12-10");',
    'new Date(day + "T09:00:00");',
    "new Date(day + `T09:00:00`);",
    "new Date(row.createdAt);",
    "new Date(2026, 11, 10);",
  ],
  invalid: [
    {
      // schedule-new-session-form.tsx and reschedule-session.tsx before f30070dc (#1153).
      code: 'const combinedDateTime = new Date(`${format(new Date(data.sessionDate), "yyyy-MM-dd")}T${new Date(`1970-01-01 ${data.sessionStartTime}`).toTimeString().slice(0, 5)}:00`);',
      errors: [{ messageId: "parse" }],
    },
    { code: 'new Date("12/10/2026");', errors: 1 },
    { code: "new Date(`12-10-2026`);", errors: 1 },
    { code: 'Date.parse(day + " " + time);', errors: 1 },
    { code: "new Date(day + ` ${time}`);", errors: 1 },
    { code: "new Date(`${day}T9:00AM`);", errors: 1 },
  ],
});

tester.run("repo-policy/no-module-mocks-in-tests", plugin.rules["no-module-mocks-in-tests"], {
  valid: ['vi.mock("server-only", () => ({}));', "vi.fn();", 'vi.stubEnv("X", "y");'],
  invalid: [
    { code: 'vi.mock("#/db", () => ({}));', errors: [{ messageId: "mock" }] },
    { code: 'vi.doMock("next/cache");', errors: 1 },
  ],
});
