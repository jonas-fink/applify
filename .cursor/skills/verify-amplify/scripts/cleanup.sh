#!/usr/bin/env bash
set -euo pipefail

APP_ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
RUN_DIR="$APP_ROOT/.verify/run"
PID_FILE="$RUN_DIR/server.pid"
EMAIL="${1:-}"

kill_tree() {
  local current="$1"
  local child
  for child in $(pgrep -P "$current" 2>/dev/null || true); do
    kill_tree "$child"
  done
  kill "$current" 2>/dev/null || true
}

if [[ -f "$PID_FILE" ]]; then
  pid="$(tr -d '[:space:]' <"$PID_FILE")"
  if kill -0 "$pid" 2>/dev/null; then
    kill_tree "$pid"
    for _ in $(seq 1 20); do
      kill -0 "$pid" 2>/dev/null || break
      sleep 0.25
    done
    if kill -0 "$pid" 2>/dev/null; then
      kill -9 "$pid" 2>/dev/null || true
    fi
  fi
fi

if [[ -n "$EMAIL" ]]; then
  node "$APP_ROOT/.cursor/skills/verify-amplify/scripts/delete-user.mjs" "$EMAIL"
fi

rm -rf "$RUN_DIR"
echo "cleanup: server stopped, run state removed, artifacts kept"
