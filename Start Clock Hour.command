#!/bin/bash
# Starts Clock Hour on this Mac and opens it in Chrome.
# Double-click this file. Keep the Terminal window open while you use the app;
# close it (or press Ctrl+C) to stop.
cd "$(dirname "$0")" || exit 1

PORT=8787
if lsof -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Clock Hour is already running on port $PORT."
else
  if command -v python3 >/dev/null 2>&1; then
    python3 serve.py "$PORT" >/dev/null 2>&1 &
  else
    echo "Python was not found. Install it from python.org, or open index.html in Chrome directly."
    read -r -p "Press Return to close."
    exit 1
  fi
  sleep 1
fi

URL="http://localhost:$PORT/"
if [ -d "/Applications/Google Chrome.app" ]; then
  open -a "Google Chrome" "$URL"
else
  echo "Chrome was not found; opening in the default browser. Speech recognition works best in Chrome."
  open "$URL"
fi

echo
echo "Clock Hour is running at $URL"
echo "Allow the microphone when Chrome asks. Invented cases only: this is a prototype."
echo "Close this window to stop."
wait
