#!/usr/bin/env bash
# Runs every check for the backend and the storefront and prints each exit status.
set -u
root="$(cd "$(dirname "$0")/.." && pwd)"
frontend="$(cd "$root/../fikra-store-frontend" && pwd)"
status=0

run() {
  local name="$1"; shift
  echo "== $name"
  "$@"
  local code=$?
  echo "-> $name exit $code"
  [ "$code" -ne 0 ] && status=1
}

cd "$root" || exit 1
run "cargo check" cargo check
run "cargo test" cargo test
if [ -f "$frontend/package.json" ]; then
  cd "$frontend" || exit 1
  run "pnpm typecheck" pnpm typecheck
  run "pnpm build" pnpm build
fi
exit "$status"
