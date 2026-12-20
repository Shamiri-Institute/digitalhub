#!/usr/bin/env bash
# Builds and starts the Go presign server on :8081 with the app's dev env. Like dotenv (and the
# app), variables already in the environment win over .env.development.local.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
while IFS='=' read -r k v; do
  [[ -z $k || $k == \#* || -n ${!k+x} ]] || export "$k=$v"
done < "$here/../../.env.development.local"
cd "$here" && go build -o dh-presign . && exec ./dh-presign
