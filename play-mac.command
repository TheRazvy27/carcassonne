#!/bin/bash
set -e
cd "$(dirname "$0")"

PORT=8080
while lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null 2>&1; do
  PORT=$((PORT + 1))
done

echo "Starting Carcassonne ASCII server on http://localhost:$PORT ..."
/usr/bin/python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SERVER_PID=$!

cleanup() {
  echo ""
  echo "Stopping server (PID $SERVER_PID)..."
  kill "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

sleep 0.6
open "http://localhost:$PORT"
echo "Press Ctrl+C to stop the server."
wait "$SERVER_PID"
