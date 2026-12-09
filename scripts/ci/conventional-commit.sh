#!/usr/bin/env sh
# Exits non-zero unless $1 is a Conventional Commits subject: type(scope)!: summary
set -eu
case "$1" in
  Merge\ *|Revert\ *|fixup!\ *|squash!\ *|amend!\ *) exit 0 ;;
esac
if ! printf '%s\n' "$1" | grep -Eq '^(feat|fix|refactor|perf|test|docs|build|ci|chore|style|revert)(\([a-z0-9,./ -]+\))?!?: [^ ].*'; then
  echo "Not a Conventional Commits subject: $1" >&2
  echo "Write it as type(scope): summary, e.g. fix(survey): refuse a range its digit boxes can't hold" >&2
  exit 1
fi
