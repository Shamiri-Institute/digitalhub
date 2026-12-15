import { describe, expect, it } from "vitest";

import { SaveDraftFormSchema } from "#/lib/actions/survey/schemas";
import {
  builderReducer,
  currentPage,
  initBuilder,
  newItemId,
  shownIssues,
  unconfirmedToSend,
} from "#/lib/survey/builder";
import { checkForm, type FormIssue, lockedQuestions } from "#/lib/survey/check-form";
import type { SurveyForm } from "#/lib/survey/form";

const FORM: SurveyForm = {
  format: 1,
  pages: [
    {
      title: "About you",
      items: [
        { id: "intro", kind: "heading", text: "About you" },
        { id: "age", kind: "number", key: "age", prompt: "Age", required: true, digits: 2 },
      ],
    },
    {
      items: [
        {
          id: "mood",
          kind: "single_choice",
          key: "mood",
          prompt: "Mood",
          required: false,
          options: [
            { code: "1", label: "Low" },
            { code: "2", label: "High" },
          ],
          review: { verifyAlways: true },
        },
      ],
    },
  ],
};

type BuilderState = ReturnType<typeof initBuilder>;

const start = (publishedKeys: string[] = []) =>
  initBuilder({ form: FORM, revision: 3, publishedKeys });
const ids = (state: BuilderState) => state.form.pages.map((page) => page.items.map((i) => i.id));
const findItem = (form: SurveyForm, itemId: string) =>
  form.pages.flatMap((page) => page.items).find((item) => item.id === itemId);

/** The key a new text question gets once its prompt is typed. */
function keyFor(prompt: string, publishedKeys: string[] = []) {
  const id = newItemId();
  const added = builderReducer(start(publishedKeys), {
    type: "addItem",
    page: 0,
    kind: "text",
    id,
  });
  const item = findItem(added.form, id);
  if (item?.kind !== "text") throw new Error("missing");
  const typed = builderReducer(added, { type: "replaceItem", item: { ...item, prompt } });
  const result = findItem(typed.form, id);
  return result?.kind === "text" ? result.key : undefined;
}

describe("builderReducer", () => {
  it("moves an item past the end of its page onto the next page, unchanged", () => {
    const state = builderReducer(start(), { type: "moveItem", itemId: "age", by: 1 });
    expect(ids(state)).toEqual([["intro"], ["age", "mood"]]);
    expect(findItem(state.form, "age")).toEqual(FORM.pages[0]?.items[1]);
  });

  it("moves an item to another page with its key and settings", () => {
    const state = builderReducer(start(), { type: "moveItemToPage", itemId: "mood", page: 0 });
    expect(ids(state)).toEqual([["intro", "age", "mood"], []]);
    expect(findItem(state.form, "mood")).toEqual(FORM.pages[1]?.items[0]);
  });

  it("ignores a move past the first item of the form", () => {
    const before = start();
    expect(builderReducer(before, { type: "moveItem", itemId: "intro", by: -1 })).toBe(before);
  });

  it("keeps the selected page selected when it moves or another moves past it", () => {
    const selected = builderReducer(start(), { type: "select", selection: { page: 0 } });
    const moved = builderReducer(selected, { type: "movePage", page: 0, by: 1 });
    expect(moved.selection).toEqual({ page: 1 });
    expect(moved.form.pages[1]?.title).toBe("About you");

    const passed = builderReducer(selected, { type: "movePage", page: 1, by: -1 });
    expect(passed.selection).toEqual({ page: 1 });
    expect(passed.form.pages[1]?.title).toBe("About you");
  });

  it("deletes only an empty page", () => {
    const before = start();
    expect(builderReducer(before, { type: "deletePage", page: 1 })).toBe(before);
    const emptied = builderReducer(before, { type: "deleteItem", itemId: "mood" });
    expect(builderReducer(emptied, { type: "deletePage", page: 1 }).form.pages).toHaveLength(1);
  });

  it("stays on the page of a deleted item, and on the page before a deleted page", () => {
    const emptied = builderReducer(start(), { type: "deleteItem", itemId: "mood" });
    expect(emptied.selection).toEqual({ page: 1 });
    expect(currentPage(emptied.form, emptied.selection)).toBe(1);

    const deleted = builderReducer(emptied, { type: "deletePage", page: 1 });
    expect(deleted.selection).toEqual({ page: 0 });
  });

  it("shows the selected item's page, else the selected page, else the first", () => {
    const state = start();
    expect(currentPage(state.form, { item: "mood" })).toBe(1);
    expect(currentPage(state.form, { page: 1 })).toBe(1);
    expect(currentPage(state.form, null)).toBe(0);
    expect(currentPage({ format: 1, pages: [] }, null)).toBe(-1);
  });

  it("adds an item after the selected one and selects it", () => {
    const selected = builderReducer(start(), { type: "select", selection: { item: "intro" } });
    const id = newItemId();
    const state = builderReducer(selected, { type: "addItem", page: 0, kind: "date", id });
    expect(ids(state)[0]).toEqual(["intro", id, "age"]);
    expect(state.selection).toEqual({ item: id });
    expect(findItem(state.form, id)).toMatchObject({ kind: "date", key: "question" });
  });

  it("never suggests a key a published version used", () => {
    const id = newItemId();
    let state = builderReducer(start(["question", "energy"]), {
      type: "addItem",
      page: 0,
      kind: "text",
      id,
    });
    expect(findItem(state.form, id)).toMatchObject({ key: "question_2" });
    const item = findItem(state.form, id);
    if (item?.kind !== "text") throw new Error("missing");
    state = builderReducer(state, { type: "replaceItem", item: { ...item, prompt: "Energy" } });
    expect(findItem(state.form, id)).toMatchObject({ key: "energy_2" });
  });

  it("lets a new question's key follow its prompt until the key is typed", () => {
    const item = { id: newItemId() };
    let state = builderReducer(start(), { type: "addItem", page: 1, kind: "text", id: item.id });
    const edit = (change: { prompt?: string; key?: string }) => {
      const current = findItem(state.form, item.id);
      if (current?.kind !== "text") throw new Error("missing");
      state = builderReducer(state, { type: "replaceItem", item: { ...current, ...change } });
      return findItem(state.form, item.id);
    };

    expect(edit({ prompt: "How old are you?" })).toMatchObject({ key: "how_old_are_you" });
    expect(edit({ prompt: "Mood" })).toMatchObject({ key: "mood_2" });
    expect(edit({ key: "feeling" })).toMatchObject({ key: "feeling" });
    expect(edit({ prompt: "Something else" })).toMatchObject({ key: "feeling" });
  });

  it("never re-suggests the key of a question it loaded", () => {
    const age = findItem(FORM, "age");
    if (age?.kind !== "number") throw new Error("missing");
    const state = builderReducer(start(), {
      type: "replaceItem",
      item: { ...age, prompt: "Your age in years" },
    });
    expect(findItem(state.form, "age")).toMatchObject({ key: "age" });
  });

  it("keeps changes made while a save was in flight unsaved", () => {
    const sent = builderReducer(start(), { type: "renamePage", page: 1, title: "Mood" });
    const later = builderReducer(sent, { type: "renamePage", page: 1, title: "Feelings" });
    const saved = builderReducer(later, { type: "saved", revision: 4, form: sent.form });
    expect(saved.revision).toBe(4);
    expect(saved.savedForm).toBe(sent.form);
    expect(saved.form.pages[1]?.title).toBe("Feelings");
  });

  it("remembers every save whose reply was lost until a save is confirmed", () => {
    const renamed = builderReducer(start(), { type: "renamePage", page: 1, title: "Mood" });
    const lost = builderReducer(start(), { type: "saveUnconfirmed", form: FORM });
    const lostAgain = builderReducer(lost, { type: "saveUnconfirmed", form: renamed.form });
    expect(lostAgain.unconfirmed).toEqual([FORM, renamed.form]);
    expect(
      builderReducer(lostAgain, { type: "saved", revision: 5, form: FORM }).unconfirmed,
    ).toEqual([]);
  });

  it("remembers a form lost again once, as the newest", () => {
    const renamed = builderReducer(start(), { type: "renamePage", page: 1, title: "Mood" });
    let state = builderReducer(start(), { type: "saveUnconfirmed", form: FORM });
    state = builderReducer(state, { type: "saveUnconfirmed", form: renamed.form });
    state = builderReducer(state, { type: "saveUnconfirmed", form: structuredClone(FORM) });
    expect(state.unconfirmed).toEqual([renamed.form, FORM]);
  });

  it("keeps a form lost again when ten newer ones are remembered after it", () => {
    let state = builderReducer(start(), { type: "saveUnconfirmed", form: FORM });
    for (let attempt = 1; attempt <= 9; attempt++) {
      const renamed = builderReducer(state, {
        type: "renamePage",
        page: 0,
        title: `Try ${attempt}`,
      });
      state = builderReducer(state, { type: "saveUnconfirmed", form: renamed.form });
    }
    state = builderReducer(state, { type: "saveUnconfirmed", form: FORM });
    const renamed = builderReducer(state, { type: "renamePage", page: 0, title: "Try 10" });
    state = builderReducer(state, { type: "saveUnconfirmed", form: renamed.form });
    // Try 1 stays as the save sent first; Try 2 is the oldest of the newer ones, so it goes.
    expect(state.unconfirmed.map((form) => form.pages[0]?.title)).toEqual([
      "Try 1",
      "Try 3",
      "Try 4",
      "Try 5",
      "Try 6",
      "Try 7",
      "Try 8",
      "Try 9",
      "About you",
      "Try 10",
    ]);
  });

  it("sends the first lost save and the newest that fit beside the form being saved", () => {
    const withTitle = (title: string) =>
      builderReducer(start(), { type: "renamePage", page: 0, title }).form;
    const lost = ["A", "B", "C"].map((letter) => withTitle(letter.repeat(150_000)));
    const sent = withTitle("S".repeat(500_000));
    expect(unconfirmedToSend(lost, sent).map((form) => form.pages[0]?.title?.[0])).toEqual([
      "A",
      "C",
    ]);
  });

  it("skips a lost save too big to send and keeps the smaller ones before it", () => {
    const withTitle = (title: string) =>
      builderReducer(start(), { type: "renamePage", page: 0, title }).form;
    const lost = [
      withTitle("A".repeat(100_000)),
      withTitle("B".repeat(100_000)),
      withTitle("C".repeat(800_000)),
      withTitle("D".repeat(100_000)),
    ];
    expect(unconfirmedToSend(lost, FORM).map((form) => form.pages[0]?.title?.[0])).toEqual([
      "A",
      "B",
      "D",
    ]);
  });

  it("remembers the first lost save and the nine most recent", () => {
    let state = start();
    for (let attempt = 1; attempt <= 12; attempt++) {
      state = builderReducer(state, { type: "renamePage", page: 0, title: `Try ${attempt}` });
      state = builderReducer(state, { type: "saveUnconfirmed", form: state.form });
    }
    expect(state.unconfirmed.map((form) => form.pages[0]?.title)).toEqual([
      "Try 1",
      "Try 4",
      "Try 5",
      "Try 6",
      "Try 7",
      "Try 8",
      "Try 9",
      "Try 10",
      "Try 11",
      "Try 12",
    ]);
  });
});

describe("shownIssues", () => {
  const withDuplicateIds = initBuilder({
    form: {
      format: 1,
      pages: [
        {
          items: [
            { id: "intro", kind: "heading", text: "About you" },
            { id: "intro", kind: "divider" },
          ],
        },
      ],
    },
    revision: 1,
    publishedKeys: [],
  });
  const duplicateMood: FormIssue = {
    itemId: "mood",
    field: "key",
    message: "v3 used this key for a text question",
  };

  it("shows nothing before the first Save", () => {
    expect(shownIssues(withDuplicateIds, [])).toEqual([]);
  });

  it("shows an issue of a save the server refused until its item changes", () => {
    const state = start();
    const refused = builderReducer(state, {
      type: "refused",
      issues: [duplicateMood],
      form: state.form,
    });
    expect(shownIssues(refused, [])).toEqual([duplicateMood]);
    expect(refused.selection).toEqual({ item: "mood" });

    const renamed = builderReducer(refused, { type: "renamePage", page: 1, title: "Feelings" });
    expect(shownIssues(renamed, [])).toEqual([duplicateMood]);

    const mood = findItem(renamed.form, "mood");
    if (mood?.kind !== "single_choice") throw new Error("mood is a single choice question");
    const reworded = builderReducer(renamed, {
      type: "replaceItem",
      item: { ...mood, prompt: "How do you feel?" },
    });
    expect(shownIssues(reworded, [])).toEqual([duplicateMood]);

    const rekeyed = builderReducer(reworded, {
      type: "replaceItem",
      item: { ...mood, prompt: "How do you feel?", key: "feeling" },
    });
    expect(shownIssues(rekeyed, [])).toEqual([]);
  });

  it("shows a refused issue on an option until that option's code changes", () => {
    const state = start();
    const code: FormIssue = {
      itemId: "mood",
      field: "options.1.code",
      message: "v1 published 3 here; published options keep their code and place",
    };
    const refused = builderReducer(state, { type: "refused", issues: [code], form: state.form });
    const mood = findItem(refused.form, "mood");
    if (mood?.kind !== "single_choice") throw new Error("mood is a single choice question");
    const [low, high] = mood.options;
    if (!low || !high) throw new Error("mood has two options");

    const relabelled = builderReducer(refused, {
      type: "replaceItem",
      item: { ...mood, options: [{ ...low, label: "Sad" }, high] },
    });
    expect(shownIssues(relabelled, [])).toEqual([code]);

    const recoded = builderReducer(refused, {
      type: "replaceItem",
      item: { ...mood, options: [low, { ...high, code: "3" }] },
    });
    expect(shownIssues(recoded, [])).toEqual([]);
  });

  it("shows a refused issue on the form as a whole until the form changes", () => {
    const state = start();
    const issue: FormIssue = { field: "form", message: "Two items share the id intro" };
    const refused = builderReducer(state, { type: "refused", issues: [issue], form: state.form });
    expect(shownIssues(refused, [])).toEqual([issue]);

    const renamed = builderReducer(refused, { type: "renamePage", page: 1, title: "Feelings" });
    expect(shownIssues(renamed, [])).toEqual([]);
  });

  it("shows a refusal that arrives after the form changed only where it still applies", () => {
    const sent = start();
    const formIssue: FormIssue = { field: "form", message: "Two items share the id intro" };
    const ageIssue: FormIssue = {
      itemId: "age",
      field: "key",
      message: "Another question already uses this key",
    };
    const age = findItem(sent.form, "age");
    if (age?.kind !== "number") throw new Error("age is a number question");
    const edited = builderReducer(sent, {
      type: "replaceItem",
      item: { ...age, key: "years" },
    });
    const refused = builderReducer(edited, {
      type: "refused",
      issues: [formIssue, ageIssue, duplicateMood],
      form: sent.form,
    });
    expect(shownIssues(refused, [])).toEqual([duplicateMood]);
    expect(refused.selection).toEqual({ item: "mood" });
  });

  it("clears a refusal's issues once a save succeeds", () => {
    const state = start();
    const refused = builderReducer(state, {
      type: "refused",
      issues: [duplicateMood],
      form: state.form,
    });
    const saved = builderReducer(refused, { type: "saved", revision: 2, form: state.form });
    expect(shownIssues(saved, [])).toEqual([]);
  });

  it("shows a problem with the form as a whole", () => {
    const state = builderReducer(withDuplicateIds, { type: "showIssues" });
    expect(shownIssues(state, [])).toEqual([
      { field: "form", message: "Two items share the id intro" },
    ]);
  });
});

describe("initBuilder", () => {
  const openAt = (pageNumber: string | null | undefined) =>
    initBuilder({ form: FORM, revision: 3, publishedKeys: [], pageNumber }).selection;

  it("opens the page the URL names, with every item closed", () => {
    expect(openAt("1")).toEqual({ page: 0 });
    expect(openAt("2")).toEqual({ page: 1 });
    expect(start().selection).toEqual({ page: 0 });
  });

  it("opens the first page for a missing, malformed or out of range number", () => {
    for (const pageNumber of [null, undefined, "", "0", "3", "-1", "1.5", "2abc", " 2"]) {
      expect(openAt(pageNumber)).toEqual({ page: 0 });
    }
  });

  it("selects nothing in a form with no pages", () => {
    const empty: SurveyForm = { format: 1, pages: [] };
    expect(
      initBuilder({ form: empty, revision: 1, publishedKeys: [], pageNumber: "1" }).selection,
    ).toBeNull();
  });
});

describe("a new question's key", () => {
  it("is made from its prompt", () => {
    expect(keyFor("  Café visits per week? ")).toBe("cafe_visits_per_week");
    expect(keyFor("2nd language")).toBe("q_2nd_language");
    expect(keyFor("?!")).toBe("question");
    expect(keyFor("Age", ["age_2"])).toBe("age_3");
  });

  it("stays within 64 characters, prefix and number included", () => {
    const long = `9${"x".repeat(80)}`;
    const first = keyFor(long);
    expect(first).toHaveLength(64);
    expect(first).toMatch(/^q_9x+$/);
    const second = keyFor(long, [first ?? ""]);
    expect(second).toHaveLength(64);
    expect(second).toMatch(/_2$/);
  });
});

describe("checkForm", () => {
  it("accepts a valid form", () => {
    expect(checkForm(FORM, []).success).toBe(true);
  });

  it.each(["school", "answer_school"])("refuses %s, a column the answers export uses", (key) => {
    const form = structuredClone(FORM);
    const age = form.pages[0]?.items[1];
    if (age?.kind !== "number") throw new Error("FORM's age question moved");
    age.key = key;

    expect(checkForm(form, []).issues).toEqual([
      { itemId: "age", field: "key", message: `The export uses ${key} as a column of its own` },
    ]);
  });

  it("keeps a key a published version used before export columns were reserved", () => {
    const form = structuredClone(FORM);
    const age = form.pages[0]?.items[1];
    if (age?.kind !== "number") throw new Error("FORM's age question moved");
    age.key = "school";

    expect(checkForm(form, lockedQuestions([{ versionNumber: 1, form }])).issues).toEqual([]);
  });

  it.each([
    [{ min: 100 }, "min", "2 digit boxes hold at most 99"],
    [{ min: -50, max: -1 }, "max", "Digit boxes can't hold a number below 0"],
    [{ min: 0.5, max: 0.7 }, "max", "Use a range that holds a whole number"],
    [{ min: 20, max: 10 }, "max", "Use a maximum above the minimum"],
  ])("refuses a range %o that the age's 2 digit boxes can't meet", (range, field, message) => {
    const form = structuredClone(FORM);
    const age = form.pages[0]?.items[1];
    if (age?.kind !== "number") throw new Error("FORM's age question moved");
    Object.assign(age, range);

    expect(checkForm(form, []).issues).toEqual([{ itemId: "age", field, message }]);
  });

  it.each([
    { min: 99 },
    { max: 0 },
    { min: -5, max: 0 },
    { min: 0.5, max: 1.5 },
    { min: 10, max: 10 },
  ])("accepts a range %o that a 2 digit answer can meet", (range) => {
    const form = structuredClone(FORM);
    const age = form.pages[0]?.items[1];
    if (age?.kind !== "number") throw new Error("FORM's age question moved");
    Object.assign(age, range);

    expect(checkForm(form, []).issues).toEqual([]);
  });

  it("puts each problem on its item and field", () => {
    const form: SurveyForm = {
      format: 1,
      pages: [
        {
          items: [
            { id: "a", kind: "date", key: "when", prompt: "", required: false },
            { id: "b", kind: "date", key: "when", prompt: "", required: false },
            {
              id: "c",
              kind: "grid",
              key: "phq",
              prompt: "",
              required: false,
              options: [
                { code: "0", label: "" },
                { code: "0", label: "" },
              ],
              rows: [
                { key: "1", label: "" },
                { key: "1", label: "" },
              ],
            },
            { id: "d", kind: "text", key: "Bad Key", prompt: "", required: false, lines: 2 },
          ],
        },
      ],
    };
    const check = checkForm(form, []);
    expect(check.success).toBe(false);
    expect(check.issues).toEqual(
      expect.arrayContaining([
        { itemId: "d", field: "key", message: expect.stringContaining("lowercase") },
      ]),
    );

    const fixed = structuredClone(form);
    const text = fixed.pages[0]?.items[3];
    if (text?.kind === "text") text.key = "notes";
    expect(checkForm(fixed, []).issues).toEqual([
      { itemId: "b", field: "key", message: "Another question already uses this key" },
      { itemId: "c", field: "options.1.code", message: "Another option already uses this code" },
      { itemId: "c", field: "rows.1.key", message: "Another row already uses this key" },
    ]);
  });

  it("keeps a published question's key and its kind", () => {
    const locked = lockedQuestions([{ versionNumber: 1, form: FORM }]);
    const renamed = structuredClone(FORM);
    const age = renamed.pages[0]?.items[1];
    if (age?.kind === "number") age.key = "age_years";
    expect(checkForm(renamed, locked).issues).toEqual([
      {
        itemId: "age",
        field: "key",
        message: "v1 was published with the key age, so it can't change",
      },
    ]);

    const reused: SurveyForm = {
      format: 1,
      pages: [{ items: [{ id: "new", kind: "date", key: "mood", prompt: "", required: false }] }],
    };
    expect(checkForm(reused, locked).issues).toEqual([
      { itemId: "new", field: "key", message: "v1 used this key for a single choice question" },
    ]);
  });

  it("keeps a published question's option codes first and in order", () => {
    const locked = lockedQuestions([{ versionNumber: 1, form: FORM }]);
    const withOptions = (options: { code: string; label: string }[]) => {
      const form = structuredClone(FORM);
      const mood = form.pages[1]?.items[0];
      if (mood?.kind === "single_choice") mood.options = options;
      return checkForm(form, locked).issues;
    };

    // Relabelling and adding after the published codes is fine.
    expect(
      withOptions([
        { code: "1", label: "Very low" },
        { code: "2", label: "Very high" },
        { code: "3", label: "Unsure" },
      ]),
    ).toEqual([]);
    // Swapping codes changes what stored answers mean.
    expect(
      withOptions([
        { code: "2", label: "Low" },
        { code: "1", label: "High" },
      ]),
    ).toEqual([
      {
        itemId: "mood",
        field: "options.0.code",
        message: "v1 published 1 here; published options keep their code and place",
      },
    ]);
    expect(withOptions([{ code: "1", label: "Low" }])).toEqual([
      { itemId: "mood", field: "options", message: "Keep v1's options 1, 2 first, in order" },
    ]);
  });

  it("names the newest version that published a key", () => {
    const locked = lockedQuestions([
      { versionNumber: 1, form: FORM },
      { versionNumber: 2, form: FORM },
    ]);
    const renamed = structuredClone(FORM);
    const age = renamed.pages[0]?.items[1];
    if (age?.kind === "number") age.key = "years";
    expect(checkForm(renamed, locked).issues[0]?.message).toMatch(/^v2 /);
  });

  it("rejects input that is not a form", () => {
    expect(checkForm({ format: 2, pages: [] }, []).success).toBe(false);
    expect(checkForm("nope", []).success).toBe(false);
  });
});

describe("SaveDraftFormSchema", () => {
  it("takes the one lost form a builder tab opened before the list sends", () => {
    const parsed = SaveDraftFormSchema.parse({
      versionId: "version",
      revision: 4,
      form: FORM,
      unconfirmedForm: FORM,
    });
    expect(parsed.unconfirmedForms).toEqual([FORM]);
    expect(parsed).not.toHaveProperty("unconfirmedForm");
  });
});
