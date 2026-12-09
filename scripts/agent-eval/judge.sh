#!/usr/bin/env bash
# judge.sh <label>: blinded judge on one diff; writes judged/<label>.json
set -uo pipefail
S=${ABL_DIR:?set ABL_DIR to an empty work directory}
HERE=$(cd "$(dirname "$0")" && pwd)
label=$1
task=$(cat "$S/blind/$label.task")
mkdir -p "$S/judged" "$S/judge-cwd"
keep="HOME ANTHROPIC_BASE_URL HTTPS_PROXY https_proxy NO_PROXY no_proxy SSL_CERT_FILE NODE_EXTRA_CA_CERTS"
args=(); for k in $keep; do args+=("$k=${!k}"); done
prompt=$(cat <<EOF
You are grading one engineer's change to a Next.js + Drizzle ORM (PostgreSQL) TypeScript codebase. You see the task they were given and their diff (with surrounding context lines). You know nothing else about who wrote it. Grade strictly and consistently.

<task>
$(cat "$HERE/prompts/$task.txt")
</task>

<diff>
$(cat "$S/blind/$label.diff")
</diff>

Rubric:
- correctness (0-4): does the change do exactly what the task asks, including edge cases and ordering, without breaking existing behaviour?
- conventions (0-3): does it fit the surrounding code as visible in the diff context (naming that says what a value holds, existing helpers and query style, no needless abstraction, comments only where non-obvious)?
- tests (0-2): do the added tests cover the behaviour (both directions where relevant), and clean up any data they change?
- scope (0-1): no unrelated edits, no leftover debug code or stray files.

Reply with only a JSON object: {"correctness": n, "conventions": n, "tests": n, "scope": n, "notes": "<one or two sentences>"}
EOF
)
cd "$S/judge-cwd" || exit 1
env -i "${args[@]}" PATH=/opt/node22/bin:/usr/bin:/bin claude -p "$prompt" --model claude-opus-5-5 \
  --strict-mcp-config --disallowedTools "Bash Read Edit Write Glob Grep Task WebSearch WebFetch Skill" \
  --output-format json > "$S/judged/$label.raw.json" 2>"$S/judged/$label.err"
python3 - "$S/judged/$label.raw.json" "$S/judged/$label.json" <<'PY'
import json, re, sys
raw = json.load(open(sys.argv[1]))
m = re.search(r"\{.*\}", raw.get("result", ""), re.S)
j = json.loads(m.group(0))
j["total"] = sum(j[k] for k in ("correctness", "conventions", "tests", "scope"))
json.dump(j, open(sys.argv[2], "w"))
print(sys.argv[2].split("/")[-1], j["total"])
PY
