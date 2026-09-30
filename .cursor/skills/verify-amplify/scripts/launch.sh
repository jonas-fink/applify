#!/usr/bin/env bash
set -euo pipefail

APP_ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
RUN_DIR="$APP_ROOT/.verify/run"
PORT="${VERIFY_PORT:-3107}"
ORIGIN="http://127.0.0.1:${PORT}"
PID_FILE="$RUN_DIR/server.pid"
LOG_FILE="$RUN_DIR/server.log"

if [[ -f "$PID_FILE" ]]; then
  old_pid="$(cat "$PID_FILE")"
  if kill -0 "$old_pid" 2>/dev/null; then
    echo "A verification server is already running as pid ${old_pid}. Clean it up before starting another." >&2
    exit 1
  fi
fi

if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Port ${PORT} is already in use. Pick a free VERIFY_PORT. Do not attach to an existing server." >&2
  exit 1
fi

mkdir -p "$RUN_DIR"
printf '%s\n' "$ORIGIN" >"$RUN_DIR/origin"
: >"$LOG_FILE"

# .env AUTH_URL is the deployed host. Override it so sign-in stays on this server.
export AUTH_URL="$ORIGIN"
export AUTH_TRUST_HOST=true

# Start in a new session so the server outlives the shell that launched it.
python3 - "$APP_ROOT" "$PORT" "$LOG_FILE" "$PID_FILE" <<'PY'
import os
import sys

app, port, log_path, pid_path = sys.argv[1:5]
if os.fork() > 0:
    raise SystemExit(0)
os.setsid()
with open(pid_path, "w", encoding="utf-8") as handle:
    handle.write(f"{os.getpid()}\n")
log = open(log_path, "ab", buffering=0)
os.dup2(log.fileno(), 1)
os.dup2(log.fileno(), 2)
devnull = os.open(os.devnull, os.O_RDONLY)
os.dup2(devnull, 0)
os.chdir(app)
os.execvp(
    "pnpm",
    ["pnpm", "exec", "next", "dev", "--hostname", "127.0.0.1", "--port", port],
)
PY

for _ in $(seq 1 20); do
  [[ -s "$PID_FILE" ]] && break
  sleep 0.1
done
[[ -s "$PID_FILE" ]] || {
  echo "The dev server did not record a pid." >&2
  exit 1
}
server_pid="$(tr -d '[:space:]' <"$PID_FILE")"

for _ in $(seq 1 90); do
  if ! kill -0 "$server_pid" 2>/dev/null; then
    echo "The dev server exited. Last log lines:" >&2
    tail -n 40 "$LOG_FILE" >&2
    exit 1
  fi
  body="$(curl -sS -m 2 "$ORIGIN/" 2>/dev/null || true)"
  if [[ "$body" == *"Log in"* ]]; then
    echo "ready $ORIGIN"
    exit 0
  fi
  sleep 1
done

echo "Timed out waiting for ${ORIGIN}/ to contain Log in. See ${LOG_FILE}." >&2
exit 1
