// oxlint JS plugin: repository conventions that used to live as prose in AGENTS.md.
// Each message says what to do instead, so the rule carries its own guidance.

import * as fs from "node:fs";
import * as path from "node:path";

/** @param {any} node */
function calleeName(node) {
  const callee = node?.callee;
  if (!callee) return null;
  if (callee.type === "Identifier") return callee.name;
  if (callee.type === "MemberExpression" && callee.property?.type === "Identifier") {
    return callee.property.name;
  }
  return null;
}

/** @param {any} node @returns {string | null} */
function propertyKey(node) {
  if (node?.type !== "Property") return null;
  if (node.key.type === "Identifier") return node.key.name;
  if (node.key.type === "Literal" && typeof node.key.value === "string") return node.key.value;
  return null;
}

/** @param {any} node */
function isFunction(node) {
  return node?.type === "ArrowFunctionExpression" || node?.type === "FunctionExpression";
}

const PALETTE =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const UTILITY =
  "bg|text|border|border-[trblxy]|ring|ring-offset|fill|stroke|from|via|to|outline|divide|placeholder|decoration|shadow|accent|caret";
const DEFAULT_PALETTE = new RegExp(
  `(?:^|[\\s:"'\`])!?((?:${UTILITY})-(?:${PALETTE})-\\d{2,3})(?![\\w-])`,
);
const ARBITRARY_COLOR = new RegExp(`(?:^|[\\s:"'\`])!?((?:${UTILITY})-\\[(?:#|rgb|hsl)[^\\]]*\\])`);

/** @type {import("oxlint/plugins-dev").Rule} */
const designTokens = {
  meta: {
    type: "suggestion",
    docs: { description: "Colors come from the @theme tokens in app/globals.css" },
    messages: {
      palette:
        "`{{match}}` is Tailwind's default palette. Use a design token from the @theme block in app/globals.css (shamiri-new-blue, red-bg, blue-border, ...).",
      arbitrary:
        "`{{match}}` is an arbitrary color. Use a design token from the @theme block in app/globals.css, or add one there.",
    },
  },
  create(context) {
    /** @param {any} node @param {string} text */
    function check(node, text) {
      const palette = DEFAULT_PALETTE.exec(text);
      if (palette) {
        context.report({ node, messageId: "palette", data: { match: palette[1] } });
        return;
      }
      const arbitrary = ARBITRARY_COLOR.exec(text);
      if (arbitrary) {
        context.report({ node, messageId: "arbitrary", data: { match: arbitrary[1] } });
      }
    }
    return {
      Literal(node) {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.raw);
      },
    };
  },
};

/** @param {any} node */
function isStatic(node) {
  if (!node) return false;
  if (node.type === "Literal") return true;
  if (node.type === "TemplateLiteral") return node.expressions.length === 0;
  if (node.type === "UnaryExpression") return isStatic(node.argument);
  return false;
}

/** @type {import("oxlint/plugins-dev").Rule} */
const noStaticInlineStyle = {
  meta: {
    type: "suggestion",
    docs: { description: "Static styles are Tailwind classes, not a style prop" },
    messages: {
      static:
        "Write `{{prop}}` as a Tailwind class merged through cn(). A style prop is only for values computed at runtime (a progress width).",
    },
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name?.name !== "style") return;
        // Components may take a style prop of their own; this rule is about DOM elements.
        const element = node.parent?.name;
        if (element?.type !== "JSXIdentifier" || !/^[a-z]/.test(element.name)) return;
        const expression = node.value?.expression;
        if (expression?.type !== "ObjectExpression") return;
        for (const property of expression.properties) {
          if (property.type === "Property" && isStatic(property.value)) {
            context.report({
              node: property,
              messageId: "static",
              data: { prop: propertyKey(property) ?? "this style" },
            });
          }
        }
      },
    };
  },
};

/** @type {import("oxlint/plugins-dev").Rule} */
const noCountInExtras = {
  meta: {
    type: "problem",
    docs: { description: "db.$count breaks inside relational-query extras" },
    messages: {
      count:
        "drizzle 0.45 rewrites every column inside `extras` to the current alias, which breaks `$count`. Use `countOf` from #/db/sql.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        if (calleeName(node) !== "$count") return;
        for (let up = node.parent; up; up = up.parent) {
          if (propertyKey(up) === "extras") {
            context.report({ node: node.callee, messageId: "count" });
            return;
          }
        }
      },
    };
  },
};

const QUERY_CALLBACKS = new Set(["where", "orderBy", "extras"]);

/**
 * A subquery (`db.select().from(...)...`, or `countOf(table.col, ...)`, which builds one) names its
 * own tables, so the imported table is right inside it.
 * @param {any} call
 */
function isSubquery(call) {
  if (calleeName(call) === "countOf") return true;
  for (let link = call; link;) {
    if (link.type === "CallExpression") {
      if (calleeName(link) === "from") return true;
      link = link.callee;
    } else if (link.type === "MemberExpression") {
      link = link.object;
    } else {
      return false;
    }
  }
  return false;
}

/** @type {import("oxlint/plugins-dev").Rule} */
const queryCallbackTable = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Inside a relational query's where/orderBy/extras callback, use the callback's table parameter",
    },
    messages: {
      imported:
        "`{{table}}` is the imported table. Inside `{{key}}` use the callback's table parameter: drizzle aliases nested relations, so the imported table points at the wrong alias.",
    },
  },
  create(context) {
    /** @type {Set<string>} */
    const schemaTables = new Set();
    return {
      ImportDeclaration(node) {
        const source = String(node.source.value);
        if (!/(^|\/)db\/schema(\.ts)?$/.test(source)) return;
        for (const specifier of node.specifiers) {
          if (specifier.type === "ImportSpecifier") schemaTables.add(specifier.local.name);
        }
      },
      MemberExpression(node) {
        if (node.object.type !== "Identifier" || !schemaTables.has(node.object.name)) return;
        for (let up = node.parent; up; up = up.parent) {
          if (up.type === "CallExpression" && isSubquery(up)) return;
          const key = propertyKey(up);
          if (key && QUERY_CALLBACKS.has(key) && isFunction(up.value)) {
            context.report({
              node: node.object,
              messageId: "imported",
              data: { table: node.object.name, key },
            });
            return;
          }
        }
      },
    };
  },
};

/** @type {import("oxlint/plugins-dev").Rule} */
const noFixedTimeZone = {
  meta: {
    type: "problem",
    docs: { description: "Server date maths uses the viewer's zone, not a fixed one" },
    messages: {
      fixed:
        "Use the viewer's zone from the `tz` cookie (TIME_ZONE_COOKIE in lib/schedule-view.ts); when it is missing, render without data and let the client set it. Only scheduling a school's sessions uses Africa/Nairobi: disable this rule on that line and say so.",
    },
  },
  create(context) {
    return {
      Literal(node) {
        if (typeof node.value === "string" && node.value.includes("Africa/Nairobi")) {
          context.report({ node, messageId: "fixed" });
        }
      },
      TemplateElement(node) {
        if (node.value.raw.includes("Africa/Nairobi")) context.report({ node, messageId: "fixed" });
      },
    };
  },
};

const WRITES = new Set(["insert", "update", "delete"]);

/** @type {import("oxlint/plugins-dev").Rule} */
const actionRefreshes = {
  meta: {
    type: "problem",
    docs: { description: "A server action that writes calls refresh() from next/cache" },
    messages: {
      missing:
        "`{{name}}` writes to the database but never calls `refresh()` from next/cache. Call it once the write (and any transaction) succeeds. If the page shows none of the written data, put `// no-refresh: <reason>` on the line above the function.",
    },
  },
  create(context) {
    const { sourceCode } = context;
    const isServerFile = sourceCode.ast.body.some(
      (/** @type {any} */ s) => s.type === "ExpressionStatement" && s.directive === "use server",
    );
    if (!isServerFile) return {};
    /** @param {any} root */
    function scan(root) {
      let writes = false;
      let refreshes = false;
      /** @param {any} node */
      const visit = (node) => {
        if (!node || typeof node.type !== "string") return;
        if (node.type === "CallExpression") {
          const name = calleeName(node);
          if (name === "refresh" || name === "redirect") refreshes = true;
          else if (
            name &&
            WRITES.has(name) &&
            node.callee.type === "MemberExpression" &&
            node.arguments.length === 1
          ) {
            writes = true;
          }
        }
        for (const key of Object.keys(node)) {
          if (key === "parent") continue;
          const child = node[key];
          if (Array.isArray(child)) child.forEach(visit);
          else if (child && typeof child === "object") visit(child);
        }
      };
      visit(root);
      return { writes, refreshes };
    }
    return {
      ExportNamedDeclaration(node) {
        const fn = node.declaration;
        if (fn?.type !== "FunctionDeclaration" || !fn.async) return;
        const comments = sourceCode.getCommentsBefore(node);
        if (comments.some((/** @type {any} */ c) => /^\s*no-refresh:\s*\S/.test(c.value))) return;
        const { writes, refreshes } = scan(fn.body);
        if (writes && !refreshes) {
          context.report({ node: fn.id, messageId: "missing", data: { name: fn.id.name } });
        }
      },
    };
  },
};

/** @type {import("oxlint/plugins-dev").Rule} */
const noRevalidatePath = {
  meta: {
    type: "problem",
    docs: { description: "Refresh the router with refresh(), not path or tag revalidation" },
    messages: {
      revalidate:
        "Use `refresh()` from `next/cache` after a mutation commits instead of `{{name}}`; this app has no server cache.",
    },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (node.source.value !== "next/cache") return;
        for (const spec of node.specifiers) {
          if (spec.type !== "ImportSpecifier") continue;
          const name =
            spec.imported.type === "Identifier" ? spec.imported.name : spec.imported.value;
          if (name === "revalidatePath" || name === "revalidateTag")
            context.report({ node: spec, messageId: "revalidate", data: { name } });
        }
      },
    };
  },
};

/** @type {import("oxlint/plugins-dev").Rule} */
const noModuleMocksInTests = {
  meta: {
    type: "problem",
    docs: { description: "Tests run against real local services; only server-only may be mocked" },
    messages: {
      mock: "Do not mock `{{target}}`; test against real local Postgres and SeaweedFS (only `server-only` may be mocked).",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const { callee } = node;
        if (
          callee.type !== "MemberExpression" ||
          callee.object.type !== "Identifier" ||
          callee.object.name !== "vi" ||
          callee.property.type !== "Identifier" ||
          (callee.property.name !== "mock" && callee.property.name !== "doMock")
        )
          return;
        const [arg] = node.arguments;
        const target = arg?.type === "Literal" && typeof arg.value === "string" ? arg.value : null;
        if (target === "server-only") return;
        context.report({ node, messageId: "mock", data: { target: target ?? "modules" } });
      },
    };
  },
};

/** @type {import("oxlint/plugins-dev").Rule} */
const unitTestIsolation = {
  meta: {
    type: "problem",
    docs: { description: "Vitest files share one process and one pool" },
    messages: {
      poolEnd: "Never end the shared pool: every test file in the worker uses it.",
      env: "Use `vi.stubEnv` instead of writing process.env; tests/unit/setup.ts undoes stubs after each file.",
    },
  },
  create(context) {
    /** @param {any} node */
    const isProcessEnv = (node) =>
      node?.type === "MemberExpression" &&
      node.object.type === "MemberExpression" &&
      node.object.object.type === "Identifier" &&
      node.object.object.name === "process" &&
      node.object.property.name === "env";
    return {
      CallExpression(node) {
        const callee = node.callee;
        if (
          calleeName(node) === "end" &&
          callee.type === "MemberExpression" &&
          callee.object.type === "Identifier" &&
          callee.object.name === "pool"
        ) {
          context.report({ node: callee, messageId: "poolEnd" });
        }
      },
      AssignmentExpression(node) {
        if (isProcessEnv(node.left)) context.report({ node: node.left, messageId: "env" });
      },
      UnaryExpression(node) {
        if (node.operator === "delete" && isProcessEnv(node.argument)) {
          context.report({ node: node.argument, messageId: "env" });
        }
      },
    };
  },
};

/** @type {import("oxlint/plugins-dev").Rule} */
const noTsSuppress = {
  meta: {
    type: "problem",
    docs: { description: "Type errors are fixed in the types, not silenced" },
    messages: {
      suppress:
        "Remove `@{{directive}}` and change the type so this line is valid. A description on the comment does not make the suppression safe.",
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          const match = /@(ts-expect-error|ts-ignore|ts-nocheck)\b/.exec(comment.value);
          if (!match?.[1]) continue;
          context.report({
            loc: comment.loc,
            messageId: "suppress",
            data: { directive: match[1] },
          });
        }
      },
    };
  },
};

/** @type {import("oxlint/plugins-dev").Rule} */
const e2eDrivesUi = {
  meta: {
    type: "problem",
    docs: { description: "E2E specs drive the UI, never a server action's endpoint" },
    messages: {
      action:
        "Action IDs and encoding are framework internals. Drive the UI that calls the action instead.",
    },
  },
  create(context) {
    return {
      // Reading a response's `next-action` header is fine; sending one posts to the action.
      Property(node) {
        const key = propertyKey(node);
        if (key && /^next-action$/i.test(key)) context.report({ node, messageId: "action" });
      },
    };
  },
};

/**
 * `instanceof Error` is not a safe narrow: driver errors extend Error and their message is the query.
 * @param {any} test
 * @param {string} name
 */
function isExpectedErrorTest(test, name) {
  if (!test) return false;
  if (test.type === "BinaryExpression" && test.operator === "instanceof") {
    return (
      test.left.type === "Identifier" &&
      test.left.name === name &&
      test.right.type === "Identifier" &&
      test.right.name !== "Error"
    );
  }
  if (test.type === "LogicalExpression" && test.operator === "||") {
    return isExpectedErrorTest(test.left, name) && isExpectedErrorTest(test.right, name);
  }
  if (test.type === "LogicalExpression" && test.operator === "&&") {
    return isExpectedErrorTest(test.left, name) || isExpectedErrorTest(test.right, name);
  }
  return false;
}

/** @param {any} node */
function identifierAt(node) {
  let current = node;
  while (
    current &&
    (current.type === "TSAsExpression" ||
      current.type === "TSNonNullExpression" ||
      current.type === "TSSatisfiesExpression" ||
      current.type === "ParenthesizedExpression" ||
      current.type === "ChainExpression")
  ) {
    current = current.expression;
  }
  return current?.type === "Identifier" ? current.name : null;
}

/**
 * `if (!(error instanceof NotFoundError)) throw error` narrows the rest of the block.
 * @param {any} statement
 * @param {string} name
 */
function isRejectingGuard(statement, name) {
  if (statement?.type !== "IfStatement") return false;
  const { test } = statement;
  if (test?.type !== "UnaryExpression" || test.operator !== "!") return false;
  if (!isExpectedErrorTest(test.argument, name)) return false;
  const consequent = statement.consequent;
  const body =
    consequent.type === "BlockStatement" ? consequent.body[consequent.body.length - 1] : consequent;
  return body?.type === "ThrowStatement" || body?.type === "ReturnStatement";
}

/** @type {import("oxlint/plugins-dev").Rule} */
const noCaughtErrorMessage = {
  meta: {
    type: "problem",
    docs: {
      description: "A caught error's message is not shown; it can be a query or a stack detail",
    },
    messages: {
      leaked:
        'A caught error\'s message can be the SQL query or a stack detail. Show a fixed sentence, or `actionFailure(error, "...")` and then `result.message`. Read `.message` only after `instanceof` narrows to an expected error such as ActionError or NotFoundError, not `Error`.',
    },
  },
  create(context) {
    return {
      MemberExpression(node) {
        if (
          node.computed ||
          node.property?.type !== "Identifier" ||
          node.property.name !== "message"
        )
          return;
        const root = identifierAt(node.object);
        if (!root) return;
        let catchClause = null;
        for (let up = node.parent; up; up = up.parent) {
          if (up.type === "CatchClause") {
            catchClause = up;
            break;
          }
        }
        const param = catchClause?.param;
        if (param?.type !== "Identifier" || param.name !== root) return;
        let child = node;
        for (let up = node.parent; up; child = up, up = up.parent) {
          if (
            (up.type === "IfStatement" || up.type === "ConditionalExpression") &&
            up.consequent === child &&
            isExpectedErrorTest(up.test, root)
          ) {
            return;
          }
          if (up.type === "BlockStatement") {
            const index = up.body.indexOf(child);
            if (up.body.slice(0, index).some((statement) => isRejectingGuard(statement, root))) {
              return;
            }
          }
          if (up.type === "CatchClause") break;
        }
        context.report({ node, messageId: "leaked" });
      },
    };
  },
};

const dataTableReachCache = new Map();
let repoRootCache = null;

function repoRoot() {
  if (repoRootCache) return repoRootCache;
  let dir = process.cwd();
  for (let i = 0; i < 8; i++) {
    if (fs.existsSync(path.join(dir, "pnpm-lock.yaml")) && fs.existsSync(path.join(dir, "lint"))) {
      repoRootCache = dir;
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  repoRootCache = process.cwd();
  return repoRootCache;
}

/** @param {string} source @param {string} filename */
function resolveLocalModule(source, filename) {
  const root = repoRoot();
  let base = null;
  if (source.startsWith("#/")) base = path.join(root, source.slice(2));
  else if (source.startsWith(".")) {
    const from =
      filename && !filename.startsWith("<") ? path.dirname(path.resolve(filename)) : root;
    base = path.resolve(from, source);
  }
  if (!base) return null;
  const resolved = [base, `${base}.tsx`, `${base}.ts`, `${base}.jsx`, `${base}.js`].find(
    (candidate) => {
      try {
        return fs.statSync(candidate).isFile();
      } catch {
        return false;
      }
    },
  );
  if (!resolved) return null;
  const relative = path.relative(root, resolved);
  if (relative.startsWith("..") || path.isAbsolute(relative)) return null;
  return resolved;
}

/** @param {string} source */
function sourceIsDataTable(source) {
  return source === "#/components/data-table" || source.endsWith("/data-table");
}

/** @param {string | null} file @param {Set<string>} seen */
function reachesDataTable(file, seen) {
  if (!file) return false;
  if (file.endsWith(`${path.sep}data-table.tsx`) || file.endsWith(`${path.sep}data-table.ts`)) {
    return true;
  }
  const cached = dataTableReachCache.get(file);
  if (cached !== undefined) return cached;
  if (seen.has(file) || seen.size > 8) return false;
  seen.add(file);
  let text = "";
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    dataTableReachCache.set(file, false);
    return false;
  }
  const spec = /(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g;
  let hit = false;
  for (const match of text.matchAll(spec)) {
    const source = match[1];
    if (!source) continue;
    if (sourceIsDataTable(source)) {
      hit = true;
      break;
    }
    if (!source.startsWith(".") && !source.startsWith("#/")) continue;
    if (reachesDataTable(resolveLocalModule(source, file), seen)) {
      hit = true;
      break;
    }
  }
  dataTableReachCache.set(file, hit);
  return hit;
}

/** @param {string} filename */
function isAppLoading(filename) {
  return /(?:^|\/)app\/(?:.*\/)?loading\.tsx$/.test(String(filename).replaceAll("\\", "/"));
}

/** @param {any} node */
function isTypeOnly(node) {
  if (node.importKind === "type" || node.exportKind === "type") return true;
  const specs = node.specifiers;
  if (!Array.isArray(specs) || specs.length === 0) return false;
  for (const spec of specs) {
    if (spec.importKind !== "type" && spec.exportKind !== "type") return false;
  }
  return true;
}

/** @type {import("oxlint/plugins-dev").Rule} */
const serverLoadingSkeleton = {
  meta: {
    type: "problem",
    docs: {
      description: "A route loading.tsx stays a Server Component and does not import DataTable",
    },
    messages: {
      table:
        'A route loading.tsx is a Server Component. Render `TableLoadingSkeleton` from `#/components/common/table-loading-skeleton` instead of a client DataTable. A `"use client"` file, or a re-export of one, pulls the table into the loading bundle.',
    },
  },
  create(context) {
    if (!isAppLoading(context.filename)) return {};
    /** @param {any} node */
    function checkImport(node) {
      const source = node.source?.value;
      if (typeof source !== "string" || isTypeOnly(node)) return;
      const resolved = sourceIsDataTable(source)
        ? source
        : resolveLocalModule(source, context.filename);
      const reaches =
        sourceIsDataTable(source) ||
        (typeof resolved === "string" &&
          resolved !== source &&
          reachesDataTable(resolved, new Set()));
      if (reaches) context.report({ node: node.source ?? node, messageId: "table" });
    }
    return {
      ExpressionStatement(node) {
        if (node.expression?.type === "Literal" && node.expression.value === "use client") {
          context.report({ node, messageId: "table" });
        }
      },
      ImportDeclaration: checkImport,
      ExportNamedDeclaration: checkImport,
      ExportAllDeclaration: checkImport,
    };
  },
};

export default {
  meta: { name: "repo-policy", version: "1.0.0" },
  rules: {
    "design-tokens": designTokens,
    "no-static-inline-style": noStaticInlineStyle,
    "no-count-in-extras": noCountInExtras,
    "query-callback-table": queryCallbackTable,
    "no-fixed-time-zone": noFixedTimeZone,
    "action-refreshes": actionRefreshes,
    "no-revalidate-path": noRevalidatePath,
    "no-module-mocks-in-tests": noModuleMocksInTests,
    "unit-test-isolation": unitTestIsolation,
    "e2e-drives-ui": e2eDrivesUi,
    "no-caught-error-message": noCaughtErrorMessage,
    "no-ts-suppress": noTsSuppress,
    "server-loading-skeleton": serverLoadingSkeleton,
  },
};
