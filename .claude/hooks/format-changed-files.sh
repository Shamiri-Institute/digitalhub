#!/usr/bin/env sh
# Stop hook: format every file the agent changed this session (through Edit, Write or a shell
# script alike), so it never leaves code that stylecheck refuses for formatting.
set -eu
cd "${CLAUDE_PROJECT_DIR:-.}"
files=$({ git diff --name-only --diff-filter=ACMR HEAD; git ls-files --others --exclude-standard; } |
  grep -E '\.(ts|tsx|js|mjs|json|css|md|yml|yaml)$' || true)
[ -n "$files" ] || exit 0
# shellcheck disable=SC2086 # one argument per file
pnpm exec oxfmt --no-error-on-unmatched-pattern $files >/dev/null 2>&1 || true
