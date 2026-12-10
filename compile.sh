#!/usr/bin/env bash
# PixelCraft Compiler Studio — compile (build) launcher for bash, macOS and Linux.
# Windows users can double-click compile.bat instead; this is the same steps.
set -euo pipefail
cd "$(dirname "$0")"

echo "=================================================="
echo "  PixelCraft Compiler Studio  -  COMPILE (build)"
echo "=================================================="
echo

if ! command -v node >/dev/null 2>&1; then
  echo "[error] Node.js was not found on PATH."
  echo "        Install Node 20 or newer from https://nodejs.org, then run this again."
  exit 1
fi
echo "[info] Node $(node -v)"

if [ ! -d node_modules ]; then
  echo "[setup] Installing dependencies (first run, this takes a minute)..."
  if [ -f package-lock.json ]; then npm ci; else npm install; fi
  echo
fi

echo "[build] Type-checking and bundling into dist/ ..."
if ! npm run build; then
  echo
  echo "[failed] The build did not finish. Read the messages above."
  exit 1
fi

echo
echo "[ok] Build finished. The studio is ready in dist/."
printf 'Open it now? [Y/n] '
read -r open_it || open_it=""
case "$open_it" in
  n | N) echo "Run ./run.sh whenever you want to open the last build." ;;
  *) exec "$(dirname "$0")/run.sh" ;;
esac
