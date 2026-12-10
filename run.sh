#!/usr/bin/env bash
# PixelCraft Compiler Studio — open the last build. Nothing is compiled here.
# Windows users can double-click run.bat instead; this is the same server.
set -euo pipefail
cd "$(dirname "$0")"

echo "=================================================="
echo "  PixelCraft Compiler Studio  -  RUN LAST BUILD"
echo "=================================================="
echo

if ! command -v node >/dev/null 2>&1; then
  echo "[error] Node.js was not found on PATH."
  echo "        Install Node 20 or newer from https://nodejs.org, then run this again."
  exit 1
fi

if [ ! -f dist/index.html ]; then
  echo "[error] There is no build in dist/ yet."
  printf 'Compile it now? [Y/n] '
  read -r build_now || build_now=""
  case "$build_now" in
    n | N) echo "Run ./compile.sh first, then ./run.sh."; exit 1 ;;
    *) exec "$(dirname "$0")/compile.sh" ;;
  esac
fi

exec node scripts/run-dist.mjs "$@"
