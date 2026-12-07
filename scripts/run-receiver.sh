#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
RECEIVER_DIR="$PROJECT_DIR/laptop-receiver"

if [ ! -d "$RECEIVER_DIR/node_modules" ]; then
  echo "==> Instalando dependencias del receptor local..."
  (cd "$RECEIVER_DIR" && npm install)
fi

exec node "$RECEIVER_DIR/server.mjs"
