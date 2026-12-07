#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/env.sh
source "$SCRIPT_DIR/env.sh"

echo "==> Verificando entorno Flutter y Android SDK..."
flutter doctor -v
echo ""
echo "==> Emuladores disponibles:"
flutter emulators
echo ""
echo "==> Dispositivos conectados (adb):"
adb devices
