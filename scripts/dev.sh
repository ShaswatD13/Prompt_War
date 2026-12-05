#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

export PORT="${PORT:-3010}"
export CLIENT_ORIGIN="${CLIENT_ORIGIN:-http://localhost:5180}"
export GEMINI_MODEL="${GEMINI_MODEL:-gemini-flash-latest}"
export GEMINI_TIMEOUT_MS="${GEMINI_TIMEOUT_MS:-60000}"

echo "Building server…"
npm run build --prefix server

echo "Starting API on :$PORT (Gemini model: $GEMINI_MODEL) and Vite on :5180"
node "$ROOT/server/dist/server.js" &
API_PID=$!
trap 'kill $API_PID 2>/dev/null || true' EXIT

npm run dev --prefix client -- --port 5180 --strictPort --bypass-lock
