#!/usr/bin/env bash
# run.sh <task> <cond> <rep>: builds a fresh tree and runs one isolated subject
set -uo pipefail
S=${ABL_DIR:?set ABL_DIR to an empty work directory}
HERE=$(cd "$(dirname "$0")" && pwd)
task=$1 cond=$2 rep=$3; id=$task-$cond-$rep
read -r dir db < <("$HERE/build.sh" "$task" "$cond" "$rep" | tail -1)
keep="HOME ANTHROPIC_BASE_URL HTTPS_PROXY https_proxy NO_PROXY no_proxy SSL_CERT_FILE NODE_EXTRA_CA_CERTS GIT_SSL_CAINFO"
args=(); for k in $keep; do args+=("$k=${!k}"); done
cd "$dir" || exit 1
start=$(date +%s)
timeout 2700 env -i "${args[@]}" PATH=/opt/node24/bin:/opt/node22/bin:/usr/local/bin:/usr/bin:/bin \
  DATABASE_URL="postgres://youth:thriving@localhost:5433/$db" \
  claude -p "$(cat "$HERE/prompts/$task.txt")" --model claude-sonnet-5-5 --strict-mcp-config \
  --output-format stream-json --verbose \
  --allowedTools "Bash Read Edit Write Glob Grep Skill TodoWrite Task" --disallowedTools "WebSearch WebFetch" \
  --permission-mode acceptEdits > "$S/out/$id.jsonl" 2> "$S/out/$id.err"
echo "$id exit=$? secs=$(( $(date +%s) - start ))" >> "$S/out/status.txt"
