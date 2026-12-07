#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
# shellcheck source=scripts/env.sh
source "$SCRIPT_DIR/env.sh"

EMULATOR_ID="${1:-Pixel_7}"

cd "$PROJECT_DIR"

has_online_device() {
  adb devices | awk 'NR>1 && $2=="device" { found=1 } END { exit !found }'
}

if ! has_online_device; then
  echo "==> No hay dispositivo/emulador activo. Iniciando '$EMULATOR_ID'..."
  flutter emulators --launch "$EMULATOR_ID" >/dev/null 2>&1 &
  echo "==> Esperando a que Android termine de arrancar..."
  adb wait-for-device
  until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]; do
    sleep 2
  done
  echo "==> Emulador listo."
fi

DART_DEFINE_ARGS=()
if [ -f "$PROJECT_DIR/.env.json" ]; then
  DART_DEFINE_ARGS+=(--dart-define-from-file=.env.json)
fi

exec flutter run "${DART_DEFINE_ARGS[@]}"
