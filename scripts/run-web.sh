#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
# shellcheck source=scripts/env.sh
source "$SCRIPT_DIR/env.sh"

cd "$PROJECT_DIR"

DART_DEFINE_ARGS=()
if [ -f "$PROJECT_DIR/.env.json" ]; then
  DART_DEFINE_ARGS+=(--dart-define-from-file=.env.json)
fi

exec flutter run -d chrome "${DART_DEFINE_ARGS[@]}"
