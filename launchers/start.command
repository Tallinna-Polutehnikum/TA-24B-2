#!/bin/zsh
set -eu

PROJECT_DIR="$(cd -- "$(dirname -- "$0")/.." && pwd)"
cd "$PROJECT_DIR"

choose_mode() {
  if command -v osascript >/dev/null 2>&1; then
    osascript <<'APPLESCRIPT'
      tell application "System Events"
        activate
      end tell
      set selectedButton to button returned of (display dialog "Welcome back! How do you want to run the site?" with title "Bradar Cinema Software Launcher" buttons {"Build Mode", "Developer Mode"} default button "Build Mode")
      selectedButton
APPLESCRIPT
  else
    echo "1) Build Mode"
    echo "2) Developer Mode"
    read -r choice
    if [[ "$choice" == "2" ]]; then
      echo "Developer Mode"
    else
      echo "Build Mode"
    fi
  fi
}

launch_terminal() {
  local command="$1"
  local shell_command="cd \"$PROJECT_DIR\" && $command"
  local apple_script_command
  apple_script_command="$(printf '%s' "$shell_command" | sed 's/\\/\\\\/g; s/"/\\"/g')"
  osascript <<APPLESCRIPT
  tell application "Terminal"
    activate
    do script "$apple_script_command"
  end tell
APPLESCRIPT
}

open_site() {
  open "$1"
}

wait_for_backend() {
  echo "Waiting for the backend to finish initializing..."
  local start_time
  start_time="$(date +%s)"
  while (( $(date +%s) - start_time < 300 )); do
    local api_port
    api_port="$(cat .bc-runtime/api-port 2>/dev/null || true)"
    if [[ -n "$api_port" ]] && curl --fail --silent --output /dev/null --max-time 10 "http://localhost:$api_port/movies"; then
      echo "Backend is ready."
      return 0
    fi
    sleep 2
  done
  echo "Backend did not become ready within 5 minutes. Frontend was not started." >&2
  return 1
}

wait_for_frontend() {
  local ports=("$@")
  echo "Waiting for Vite to start..."
  local start_time
  start_time="$(date +%s)"
  while (( $(date +%s) - start_time < 300 )); do
    for port in "${ports[@]}"; do
      if curl --fail --silent --output /dev/null --max-time 10 "http://localhost:$port/"; then
        FRONTEND_PORT="$port"
        echo "Frontend is ready on port $port."
        return 0
      fi
    done
    sleep 1
  done
  echo "Frontend did not become ready within 5 minutes." >&2
  return 1
}

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker not found. Please install Docker Desktop for Mac and try again."
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose is unavailable. Please install the Docker Compose plugin and try again."
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "curl not found. Please install curl and try again."
  exit 1
fi

case "${1:-}" in
    build)
        MODE="Build Mode"
        ;;
    dev)
        MODE="Developer Mode"
        ;;
    *)
        MODE="$(choose_mode)"
        ;;
esac

if [[ "$MODE" == "Developer Mode" ]]; then
  echo "Starting Site in Developer Mode..."
  echo "(c) Samir Miles Cibis, Aleksander Kartuzov, Daniel Helmrosin 2026, All Rights Reserved."
  sleep 3

  docker compose up -d --wait --wait-timeout 120

  launch_terminal "node scripts/service.js backend dev" >/dev/null
  wait_for_backend
  API_PORT="$(cat .bc-runtime/api-port)"
  launch_terminal "node scripts/service.js frontend dev" >/dev/null
  wait_for_frontend 5173 4300
  open_site "http://localhost:$FRONTEND_PORT/"

  echo "Developer Mode: http://localhost:$FRONTEND_PORT/"
  echo "API: http://localhost:$API_PORT"
  exit 0
fi

echo "Starting Site in Build Mode..."
echo "(c) Samir Miles Cibis, Aleksander Kartuzov, Daniel Helmrosin 2026, All Rights Reserved."
sleep 3

docker compose up -d --wait --wait-timeout 120

launch_terminal "node scripts/service.js backend build" >/dev/null
wait_for_backend
API_PORT="$(cat .bc-runtime/api-port)"
launch_terminal "node scripts/service.js frontend build" >/dev/null
wait_for_frontend 4173
open_site "http://localhost:$FRONTEND_PORT/"

echo "Main page: http://localhost:$FRONTEND_PORT/"
echo "API: http://localhost:$API_PORT"
