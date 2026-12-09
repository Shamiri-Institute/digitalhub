#!/usr/bin/env bash
# build.sh <task T1|T2> <cond A|B|C|H> <rep>: creates $ABL_DIR/runs/<task>-<cond>-<rep>, a single-commit
# repository at the task's parent commit that differs between conditions only in agent text.
# A: the original AGENTS.md and skills; B: the domain-only AGENTS.md; C: today's AGENTS.md;
# H: C plus today's .claude hooks. Needs Postgres 18 on :5433 with a seeded shamiri_db as template.
set -euo pipefail
S=${ABL_DIR:?set ABL_DIR to an empty work directory}
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(git -C "$HERE" rev-parse --show-toplevel)
task=$1 cond=$2 rep=$3
case $task in T1) commit=788fb5f;; T2) commit=859cfa6;; esac
dir=$S/runs/$task-$cond-$rep
rm -rf "$dir"; mkdir -p "$dir"
cd "$REPO"; git archive "$commit^" | tar -x -C "$dir"
cd "$dir"
# The lints and checks from 829ee44, so every condition runs against the same enforcement.
[ -f "$S/enforce.patch" ] || git -C "$REPO" diff 97dbbf7 829ee44 -- . ':!AGENTS.md' > "$S/enforce.patch"
git apply "$S/enforce.patch"
# Same in every condition: the AGENTS.md size budget is not under test.
sed -i 's/const AGENTS_MD_BUDGET_BYTES = 6000;/const AGENTS_MD_BUDGET_BYTES = 100000;/' scripts/ci/check-repo.ts
case $cond in
  A|B) cp "$HERE/text/AGENTS.$cond.md" AGENTS.md ;;
  *) cp "$REPO/AGENTS.md" AGENTS.md ;;
esac
if [ "$cond" != A ]; then rm -rf .agents .claude .github/copilot-instructions.md skills-lock.json; fi
if [ "$cond" = H ]; then rm -rf .claude; cp -r "$REPO/.claude" .claude; fi
cp "$REPO/.env.development" .env.development
db="abl_${task}_${cond}_${rep}"; db=$(echo "$db" | tr '[:upper:]' '[:lower:]')
sed -i "s#^DATABASE_URL=.*#DATABASE_URL=\"postgres://youth:thriving@localhost:5433/$db\"#" .env.development
git init -q -b main && git add -A && git -c user.name=dev -c user.email=dev@example.com commit -qm "base" --no-verify
PATH=/opt/node24/bin:$PATH pnpm install --config.engine-strict=false --prefer-offline >/dev/null 2>&1
git config core.hooksPath .githooks
psql "postgres://youth:thriving@localhost:5433/postgres" -qc "drop database if exists $db" -c "create database $db template shamiri_db" >/dev/null
echo "$dir $db"
