#!/usr/bin/env bash
# Variables de entorno para el SDK de Flutter, Android y navegador de pruebas.

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-$ANDROID_HOME}"
export CHROME_EXECUTABLE="${CHROME_EXECUTABLE:-/usr/bin/chromium}"

for _tool_dir in \
  "$ANDROID_HOME/emulator" \
  "$ANDROID_HOME/cmdline-tools/latest/bin" \
  "$ANDROID_HOME/platform-tools" \
  "$HOME/development/flutter/bin"; do
  case ":$PATH:" in
    *":$_tool_dir:"*) ;;
    *)
      if [ -d "$_tool_dir" ]; then
        export PATH="$_tool_dir:$PATH"
      fi
      ;;
  esac
done
unset _tool_dir
