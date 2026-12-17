#!/usr/bin/env bash
# Start the Genda API on 0.0.0.0:8000 with the project venv.
# Usage: ./start.sh            (Git Bash, macOS, Linux)
#        ./start.sh --reload   (restart when code changes)
set -e
cd "$(dirname "$0")"

if [ -x ".venv/Scripts/python.exe" ]; then
  PY=".venv/Scripts/python.exe"
elif [ -x ".venv/bin/python" ]; then
  PY=".venv/bin/python"
else
  echo "No venv found. Run: python -m venv .venv && .venv/Scripts/python.exe -m pip install -r requirements.txt"
  exit 1
fi

# Keep the LAN address and port unless you set them in the shell.
export API_HOST="${API_HOST:-0.0.0.0}"
export API_PORT="${API_PORT:-8000}"

exec "$PY" -m app.cli serve "$@"
