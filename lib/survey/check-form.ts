// The rules a draft's form must meet to be saved, in one place: the builder runs them on every
// render to show messages beside the fields, and the save action runs them again as the authority.
// Rules about a finished form (no empty pages, enough options) are in `checkPublishable`, which
// only publishing runs, so a half-built draft still saves.

import {
  ITEM_KIND_LABELS,
  isQuestion,
  type QuestionItem,
  type QuestionKind,
  type SurveyForm,
  SurveyFormSchema,
} from "#/lib/survey/form";
import { isReservedKey } from "#/lib/survey/export-options";
import { isBlank } from "#/lib/survey/rich-text";

/**
 * A question as a published or retired version of the survey has it. Answers already use its key
 * and codes, so they keep their meaning: the question (matched by id, which survives draft copies)
 * keeps its key, no question asks something of another kind under it, and its option codes and
 * grid row keys stay, in place, ahead of any new ones.
 */
export type LockedQuestion = {
  id: string;
  key: string;
  kind: QuestionKind;
  versionNumber: number;
  /** Option codes in order; empty for a kind without options. */
  codes: string[];
  /** Grid row keys in order; empty for any other kind. */
  rowKeys: string[];
};

/** Every question of the given published and retired versions, newest version first. */
export function lockedQuestions(
  versions: { versionNumber: number; form: SurveyForm }[],
): LockedQuestion[] {
  return versions
    .toSorted((a, b) => b.versionNumber - a.versionNumber)
    .flatMap(({ versionNumber, form }) =>
      form.pages
        .flatMap((page) => page.items)
        .filter(isQuestion)
        .map((q) => ({
          id: q.id,
          key: q.key,
          kind: q.kind,
          versionNumber,
          codes: "options" in q ? q.options.map((o) => o.code) : [],
          rowKeys: q.kind === "grid" ? q.rows.map((r) => r.key) : [],
        })),
    );
}

/** The newest published question asked under a key, if any. */
export function publishedQuestion(locked: LockedQuestion[], key: string) {
  return locked.find((q) => q.key === key);
}

/**
 * One problem with the form. `itemId` and `field` say where to show it, by id rather than by
 * position, so the message stays on its field when the item moves. `field` is a property of the
 * item, or `options.<i>.code`, `rows.<i>.key` and the like for an entry of a list. Without an
 * `itemId` the problem is with the form as a whole.
 */
export type FormIssue = { itemId?: string; field: string; message: string };

export type FormCheck =
  | { success: true; form: SurveyForm; issues: [] }
  | { success: false; issues: FormIssue[] };

/** Where an issue shows, for looking it up while rendering a field. */
export function issueKey(itemId: string, field: string) {
  return `${itemId}:${field}`;
}

/** The first message for each field. */
export function indexIssues(issues: FormIssue[]) {
  const messages = new Map<string, string>();
  for (const issue of issues) {
    const key = issue.itemId ? issueKey(issue.itemId, issue.field) : issue.field;
    if (!messages.has(key)) {
      messages.set(key, issue.message);
    }
  }
  return messages;
}

/** Checks a form, typed or straight from a request. Pure. */
export function checkForm(input: unknown, locked: LockedQuestion[]): FormCheck {
  const parsed = SurveyFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) => shapeIssue(input, issue.path, issue.message)),
    };
  }

  const form = parsed.data;
  const issues: FormIssue[] = [];
  const items = form.pages.flatMap((page) => page.items);
  const questions = items.filter(isQuestion);

  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.id)) {
      issues.push({ field: "form", message: `Two items share the id ${item.id}` });
    }
    ids.add(item.id);
  }

  const keys = new Set<string>();
  for (const question of questions) {
    if (keys.has(question.key)) {
      issues.push({
        itemId: question.id,
        field: "key",
        message: "Another question already uses this key",
      });
    }
    keys.add(question.key);
    // A grid's columns are `key.row`, and a key published before this rule must stay as it was.
    if (
      question.kind !== "grid" &&
      isReservedKey(question.key) &&
      !publishedQuestion(locked, question.key)
    ) {
      issues.push({
        itemId: question.id,
        field: "key",
        message: `The export uses ${question.key} as a column of its own`,
      });
    }
    issues.push(...entryIssues(question), ...lockIssues(question, locked));
  }

  return issues.length === 0 ? { success: true, form, issues: [] } : { success: false, issues };
}

/**
 * What a form must have to be published, on top of `checkForm`: at least one page, no empty page,
 * a question, no blank heading, paragraph, prompt, option or row label, at least two options on
 * every choice question and grid, and a row on every grid. Item messages say where the item is,
 * since the publish dialog lists them away from the fields.
 */
export function checkPublishable(form: SurveyForm): FormIssue[] {
  const issues: FormIssue[] = [];
  if (form.pages.length === 0) {
    issues.push({ field: "form", message: "Add a page before publishing" });
  }
  if (form.pages.length > 0 && !form.pages.some((page) => page.items.some(isQuestion))) {
    issues.push({ field: "form", message: "Add a question before publishing" });
  }
  form.pages.forEach((page, pageIndex) => {
    if (page.items.length === 0) {
      issues.push({
        field: `pages.${pageIndex}`,
        message: `Page ${pageIndex + 1} is empty. Add items to it or remove it.`,
      });
    }
    page.items.forEach((item, itemIndex) => {
      const where = `Page ${pageIndex + 1}, item ${itemIndex + 1}`;
      if (item.kind === "heading" || item.kind === "paragraph") {
        if (isBlank(item.text)) {
          issues.push({
            itemId: item.id,
            field: "text",
            message: `${where}: write the ${item.kind}'s text, or remove it`,
          });
        }
        return;
      }
      if (!isQuestion(item)) {
        return;
      }
      if (isBlank(item.prompt)) {
        issues.push({ itemId: item.id, field: "prompt", message: `${where}: write the question` });
      }
      if ("options" in item) {
        if (item.options.length < 2) {
          issues.push({
            itemId: item.id,
            field: "options",
            message: `${where}: add at least two options`,
          });
        }
        item.options.forEach((option, index) => {
          if (isBlank(option.label)) {
            issues.push({
              itemId: item.id,
              field: `options.${index}.label`,
              message: `${where}: give option ${index + 1} a label`,
            });
          }
        });
      }
      if (item.kind === "grid") {
        if (item.rows.length === 0) {
          issues.push({
            itemId: item.id,
            field: "rows",
            message: `${where}: add at least one row`,
          });
        }
        item.rows.forEach((row, index) => {
          if (isBlank(row.label)) {
            issues.push({
              itemId: item.id,
              field: `rows.${index}.label`,
              message: `${where}: give row ${index + 1} a label`,
            });
          }
        });
      }
    });
  });
  return issues;
}

/** Option codes and grid row keys are unique within their question; a number's range is in order. */
function entryIssues(question: QuestionItem): FormIssue[] {
  const issues: FormIssue[] = [];
  if ("options" in question) {
    issues.push(
      ...duplicates(question.options.map((o) => o.code)).map((i) => ({
        itemId: question.id,
        field: `options.${i}.code`,
        message: "Another option already uses this code",
      })),
    );
  }
  if (question.kind === "grid") {
    issues.push(
      ...duplicates(question.rows.map((r) => r.key)).map((i) => ({
        itemId: question.id,
        field: `rows.${i}.key`,
        message: "Another row already uses this key",
      })),
    );
  }
  if (question.kind === "number") {
    issues.push(...rangeIssues(question));
  }
  return issues;
}

/**
 * A number is written in digit boxes, which hold a whole number from 0 to 9…9. A range no such
 * number meets would flag every answer, and review would then refuse every correction.
 */
function rangeIssues(question: Extract<QuestionItem, { kind: "number" }>): FormIssue[] {
  const { id: itemId, digits, min, max } = question;
  if (min !== undefined && max !== undefined && min > max) {
    return [{ itemId, field: "max", message: "Use a maximum above the minimum" }];
  }
  const largest = 10 ** digits - 1;
  const boxes = digits === 1 ? "1 digit box holds" : `${digits} digit boxes hold`;
  if (min !== undefined && Math.ceil(min) > largest) {
    return [{ itemId, field: "min", message: `${boxes} at most ${largest}` }];
  }
  if (max !== undefined && max < 0) {
    return [{ itemId, field: "max", message: "Digit boxes can't hold a number below 0" }];
  }
  if (min !== undefined && max !== undefined && Math.ceil(min) > Math.floor(max)) {
    return [{ itemId, field: "max", message: "Use a range that holds a whole number" }];
  }
  return [];
}

function lockIssues(question: QuestionItem, locked: LockedQuestion[]): FormIssue[] {
  const inherited = locked.find((q) => q.id === question.id && q.key !== question.key);
  if (inherited) {
    return [
      {
        itemId: question.id,
        field: "key",
        message: `v${inherited.versionNumber} was published with the key ${inherited.key}, so it can't change`,
      },
    ];
  }
  const published = publishedQuestion(locked, question.key);
  if (!published) {
    return [];
  }
  if (published.kind !== question.kind) {
    return [
      {
        itemId: question.id,
        field: "key",
        message: `v${published.versionNumber} used this key for a ${ITEM_KIND_LABELS[published.kind].toLowerCase()} question`,
      },
    ];
  }
  const version = `v${published.versionNumber}`;
  return [
    ...keptInPlace(question.id, "options", "code", published.codes, codesOf(question), version),
    ...keptInPlace(
      question.id,
      "rows",
      "key",
      published.rowKeys,
      question.kind === "grid" ? question.rows.map((r) => r.key) : [],
      version,
    ),
  ];
}

function codesOf(question: QuestionItem) {
  return "options" in question ? question.options.map((o) => o.code) : [];
}

/**
 * Published codes (or row keys) must lead the list unchanged and in order, so an answer's code
 * means the same choice in every version. New entries go after them.
 */
function keptInPlace(
  itemId: string,
  field: "options" | "rows",
  name: "code" | "key",
  published: string[],
  current: string[],
  version: string,
): FormIssue[] {
  const noun = field === "options" ? "option" : "row";
  const changed = published.findIndex((code, index) => current[index] !== code);
  if (changed === -1) {
    return [];
  }
  if (changed >= current.length) {
    return [
      {
        itemId,
        field,
        message: `Keep ${version}'s ${noun}s ${published.join(", ")} first, in order`,
      },
    ];
  }
  return [
    {
      itemId,
      field: `${field}.${changed}.${name}`,
      message: `${version} published ${published[changed]} here; published ${noun}s keep their ${name} and place`,
    },
  ];
}

/** The positions of values that already appeared earlier in the list. */
function duplicates(values: string[]) {
  const seen = new Set<string>();
  const repeated: number[] = [];
  values.forEach((value, index) => {
    if (seen.has(value)) {
      repeated.push(index);
    }
    seen.add(value);
  });
  return repeated;
}

/**
 * Turns a schema issue at `pages.<p>.items.<i>.<field...>` into one on that item, found by its id in
 * the input. Anything else, or an item without an id, is a problem with the form as a whole.
 */
function shapeIssue(input: unknown, path: PropertyKey[], message: string): FormIssue {
  const [pages, pageIndex, items, itemIndex, ...field] = path;
  if (pages === "pages" && items === "items" && field.length > 0) {
    const item = itemAt(input, pageIndex, itemIndex);
    if (typeof item?.id === "string") {
      return { itemId: item.id, field: field.map(String).join("."), message };
    }
  }
  return { field: "form", message: `${path.map(String).join(".") || "form"}: ${message}` };
}

function itemAt(input: unknown, pageIndex: unknown, itemIndex: unknown) {
  if (typeof pageIndex !== "number" || typeof itemIndex !== "number") {
    return null;
  }
  const page = (input as { pages?: { items?: { id?: unknown }[] }[] } | null)?.pages?.[pageIndex];
  return page?.items?.[itemIndex];
}
