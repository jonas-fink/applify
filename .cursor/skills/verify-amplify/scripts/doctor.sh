#!/usr/bin/env bash
set -euo pipefail

APP_ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
RUN_DIR="$APP_ROOT/.verify/run"
PID_FILE="$RUN_DIR/server.pid"
ORIGIN_FILE="$RUN_DIR/origin"

fail() {
  echo "doctor: $1" >&2
  exit 1
}

[[ -f "$PID_FILE" ]] || fail "missing ${PID_FILE}. Launch first."
[[ -f "$ORIGIN_FILE" ]] || fail "missing ${ORIGIN_FILE}. Launch first."

pid="$(tr -d '[:space:]' <"$PID_FILE")"
origin="$(tr -d '[:space:]' <"$ORIGIN_FILE")"
port="${origin##*:}"

kill -0 "$pid" 2>/dev/null || fail "pid ${pid} is not running."

is_under_root() {
  local current="$1"
  local root="$2"
  local guard=0
  while [[ -n "$current" && "$current" != "0" && "$current" != "1" && "$guard" -lt 20 ]]; do
    if [[ "$current" == "$root" ]]; then
      return 0
    fi
    current="$(ps -o ppid= -p "$current" | tr -d '[:space:]')"
    guard=$((guard + 1))
  done
  return 1
}

listeners="$(lsof -nP -iTCP:"$port" -sTCP:LISTEN -t 2>/dev/null | sort -u || true)"
[[ -n "$listeners" ]] || fail "nothing is listening on port ${port}."
while IFS= read -r listener; do
  is_under_root "$listener" "$pid" || fail "listener pid ${listener} is not the verification server ${pid}."
done <<<"$listeners"

home_file="$RUN_DIR/doctor-home.html"
home_code="$(curl -sS -m 10 -o "$home_file" -w '%{http_code}' "$origin/" || true)"
[[ "$home_code" == "200" ]] || fail "GET / returned ${home_code}, expected 200."
grep -q "Log in" "$home_file" || fail "GET / did not contain Log in."
rm -f "$home_file"

dash_code="$(curl -sS -m 10 -o /dev/null -w '%{http_code}' "$origin/dashboard" || true)"
case "$dash_code" in
  302|303|307|308) ;;
  *) fail "GET /dashboard returned ${dash_code}, expected a redirect." ;;
esac

env_file="$APP_ROOT/.env"
[[ -f "$env_file" ]] || fail "missing ${env_file}."
for key in POSTGRES_URL AUTH_SECRET; do
  line="$(grep -E "^${key}=." "$env_file" | head -n 1 || true)"
  [[ -n "$line" ]] || fail "${key} is missing or empty in .env."
done

echo "origin: ${origin}"
echo "pid: ${pid}"
echo "listener: match"
echo "home: 200 Log in"
echo "dashboard: ${dash_code}"
echo "env: POSTGRES_URL AUTH_SECRET"
echo "ok"
