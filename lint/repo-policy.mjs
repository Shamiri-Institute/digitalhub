// oxlint JS plugin enforcing repository invariants that previously lived only as prose in AGENTS.md.

const TAILWIND_DEFAULT_COLORS =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const DEFAULT_PALETTE_RE = new RegExp(
  `(?:^|[\\s:])(bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|accent|caret|divide|placeholder)-(${TAILWIND_DEFAULT_COLORS})-(50|[1-9]00|950)(?:\\/[0-9]+)?(?=$|\\s)`,
  "g",
);

/**
 * @param {string} value
 * @returns {string[]}
 */
function findDefaultPaletteTokens(value) {
  const matches = [];
  for (const match of value.matchAll(DEFAULT_PALETTE_RE)) {
    matches.push(match[0].trim());
  }
  return matches;
}

/** @type {import("oxlint/plugins-dev").Rule} */
const noDefaultTailwindPalette = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Use @theme design tokens from app/globals.css instead of default Tailwind palette colors",
    },
    messages: {
      defaultPalette:
        "Avoid default Tailwind palette class `{{token}}`. Use a `@theme` design token from `app/globals.css` (e.g. `shamiri-new-blue`, `red-bg`, `blue-border`).",
    },
  },
  create(context) {
    const visited = new WeakSet();

    /**
     * @param {unknown} node
     * @param {string} text
     */
    function checkText(node, text) {
      if (!node || typeof node !== "object" || visited.has(node)) return;
      visited.add(node);
      for (const token of findDefaultPaletteTokens(text)) {
        context.report({
          node: /** @type {import("oxlint/plugins-dev").ESTree.Node} */ (node),
          messageId: "defaultPalette",
          data: { token },
        });
      }
    }

    /**
     * @param {Record<string, unknown> | null | undefined} expr
     */
    function walkClassStrings(expr) {
      if (!expr) return;
      if (expr.type === "Literal" && typeof expr.value === "string") {
        checkText(expr, expr.value);
      } else if (
        expr.type === "TemplateLiteral" &&
        Array.isArray(expr.quasis) &&
        Array.isArray(expr.expressions)
      ) {
        for (const quasi of expr.quasis) {
          const raw = /** @type {{ value?: { raw?: unknown } } | null} */ (quasi)?.value?.raw;
          if (typeof raw === "string") {
            checkText(quasi, raw);
          }
        }
        for (const sub of expr.expressions) {
          walkClassStrings(/** @type {Record<string, unknown>} */ (sub));
        }
      } else if (expr.type === "ConditionalExpression") {
        walkClassStrings(/** @type {Record<string, unknown>} */ (expr.consequent));
        walkClassStrings(/** @type {Record<string, unknown>} */ (expr.alternate));
      } else if (expr.type === "LogicalExpression") {
        walkClassStrings(/** @type {Record<string, unknown>} */ (expr.left));
        walkClassStrings(/** @type {Record<string, unknown>} */ (expr.right));
      } else if (expr.type === "ArrayExpression" && Array.isArray(expr.elements)) {
        for (const elem of expr.elements) {
          walkClassStrings(/** @type {Record<string, unknown>} */ (elem));
        }
      } else if (expr.type === "ObjectExpression" && Array.isArray(expr.properties)) {
        for (const prop of expr.properties) {
          const entry =
            /** @type {{ type?: string; key?: { type?: string; value?: unknown }; value?: unknown } | null} */ (
              prop
            );
          if (entry?.type === "Property") {
            if (entry.key?.type === "Literal" && typeof entry.key.value === "string") {
              checkText(entry.key, entry.key.value);
            }
            walkClassStrings(/** @type {Record<string, unknown>} */ (entry.value));
          }
        }
      } else if (expr.type === "CallExpression" && Array.isArray(expr.arguments)) {
        for (const arg of expr.arguments) {
          walkClassStrings(/** @type {Record<string, unknown>} */ (arg));
        }
      }
    }

    return {
      JSXAttribute(node) {
        if (node.name?.type !== "JSXIdentifier" || node.name.name !== "className") return;
        if (!node.value) return;
        if (node.value.type === "Literal" && typeof node.value.value === "string") {
          checkText(node.value, node.value.value);
        } else if (node.value.type === "JSXExpressionContainer") {
          walkClassStrings(node.value.expression);
        }
      },
      CallExpression(node) {
        if (
          node.callee?.type === "Identifier" &&
          (node.callee.name === "cn" || node.callee.name === "cva")
        ) {
          for (const arg of node.arguments) {
            walkClassStrings(arg);
          }
        }
      },
    };
  },
};

/** @type {import("oxlint/plugins-dev").Rule} */
const noDbCountInExtras = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow db.$count inside Drizzle relational query extras callbacks",
    },
    messages: {
      inExtras:
        "Use `countOf` from `#/db/sql` inside `extras`; `db.$count` breaks in Drizzle 0.45 because column references are rewritten to the current alias.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        if (
          node.callee?.type !== "MemberExpression" ||
          node.callee.property?.type !== "Identifier" ||
          node.callee.property.name !== "$count"
        ) {
          return;
        }
        for (let cur = node.parent; cur; cur = cur.parent) {
          if (
            cur.type === "Property" &&
            cur.key?.type === "Identifier" &&
            cur.key.name === "extras"
          ) {
            context.report({ node: node.callee, messageId: "inExtras" });
            return;
          }
        }
      },
    };
  },
};

/** @type {import("oxlint/plugins-dev").Rule} */
const noPoolEndInUnitTests = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow calling pool.end() in unit tests that share a single process pool",
    },
    messages: {
      noPoolEnd:
        "Never call `pool.end()` in unit tests; Vitest runs all files in one shared process (`isolate: false`).",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        if (
          node.callee?.type === "MemberExpression" &&
          node.callee.object?.type === "Identifier" &&
          node.callee.object.name === "pool" &&
          node.callee.property?.type === "Identifier" &&
          node.callee.property.name === "end"
        ) {
          context.report({ node: node.callee, messageId: "noPoolEnd" });
        }
      },
    };
  },
};

/** @type {import("oxlint/plugins-dev").Rule} */
const noDirectEnvMutationInTests = {
  meta: {
    type: "problem",
    docs: {
      description: "Require vi.stubEnv instead of mutating process.env directly in unit tests",
    },
    messages: {
      useStubEnv:
        "Use `vi.stubEnv(...)` instead of mutating `process.env` directly; `tests/unit/setup.ts` automatically restores stubs after each file.",
    },
  },
  create(context) {
    /**
     * @param {{ type?: string; object?: { type?: string; object?: { type?: string; name?: string }; property?: { type?: string; name?: string } } } | null | undefined} member
     */
    function isProcessEnvMember(member) {
      return (
        member?.type === "MemberExpression" &&
        member.object?.type === "MemberExpression" &&
        member.object.object?.type === "Identifier" &&
        member.object.object.name === "process" &&
        member.object.property?.type === "Identifier" &&
        member.object.property.name === "env"
      );
    }

    return {
      AssignmentExpression(node) {
        if (isProcessEnvMember(node.left)) {
          context.report({ node: node.left, messageId: "useStubEnv" });
        }
      },
      UnaryExpression(node) {
        if (node.operator === "delete" && isProcessEnvMember(node.argument)) {
          context.report({ node: node.argument, messageId: "useStubEnv" });
        }
      },
    };
  },
};

/** @type {import("oxlint/plugins-dev").Rule} */
const noModuleMocksInTests = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow vi.mock/vi.doMock in tests except for server-only",
    },
    messages: {
      noMock:
        "Do not mock `{{target}}`; test against real local Postgres and SeaweedFS (only `server-only` may be mocked).",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        if (
          node.callee?.type !== "MemberExpression" ||
          node.callee.object?.type !== "Identifier" ||
          node.callee.object.name !== "vi" ||
          node.callee.property?.type !== "Identifier" ||
          (node.callee.property.name !== "mock" && node.callee.property.name !== "doMock")
        ) {
          return;
        }
        const firstArg = node.arguments[0];
        if (firstArg?.type === "Literal" && firstArg.value === "server-only") {
          return;
        }
        const target =
          firstArg?.type === "Literal" && typeof firstArg.value === "string"
            ? firstArg.value
            : "modules";
        context.report({ node: node.callee, messageId: "noMock", data: { target } });
      },
    };
  },
};

/** @type {import("oxlint/plugins-dev").Rule} */
const noRevalidatePath = {
  meta: {
    type: "problem",
    docs: {
      description: "Use refresh() from next/cache instead of revalidatePath/revalidateTag",
    },
    messages: {
      useRefresh:
        "Use `refresh()` from `next/cache` after a mutation commits instead of `{{name}}`; this app has no server cache.",
    },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (node.source?.value !== "next/cache") return;
        for (const spec of node.specifiers) {
          if (
            spec.type === "ImportSpecifier" &&
            spec.imported?.type === "Identifier" &&
            (spec.imported.name === "revalidatePath" || spec.imported.name === "revalidateTag")
          ) {
            context.report({
              node: spec,
              messageId: "useRefresh",
              data: { name: spec.imported.name },
            });
          }
        }
      },
    };
  },
};

export default {
  meta: { name: "repo-policy", version: "1.0.0" },
  rules: {
    "no-default-tailwind-palette": noDefaultTailwindPalette,
    "no-db-count-in-extras": noDbCountInExtras,
    "no-pool-end-in-unit-tests": noPoolEndInUnitTests,
    "no-direct-env-mutation-in-tests": noDirectEnvMutationInTests,
    "no-module-mocks-in-tests": noModuleMocksInTests,
    "no-revalidate-path": noRevalidatePath,
  },
};
