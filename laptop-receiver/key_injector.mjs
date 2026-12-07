import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const PYTHON_X11_SCRIPT = `
import ctypes
import sys

KEYSYMS = {
    'next': 0xFF53,   # XK_Right
    'prev': 0xFF51,   # XK_Left
    'black': 0x0062,  # XK_b
    'start': 0xFFC2,  # XK_F5
}

x11 = ctypes.CDLL('libX11.so.6')
xtst = ctypes.CDLL('libXtst.so.6')

x11.XOpenDisplay.argtypes = [ctypes.c_char_p]
x11.XOpenDisplay.restype = ctypes.c_void_p
x11.XKeysymToKeycode.argtypes = [ctypes.c_void_p, ctypes.c_ulong]
x11.XKeysymToKeycode.restype = ctypes.c_uint
x11.XFlush.argtypes = [ctypes.c_void_p]
x11.XSync.argtypes = [ctypes.c_void_p, ctypes.c_int]
x11.XCloseDisplay.argtypes = [ctypes.c_void_p]
xtst.XTestFakeKeyEvent.argtypes = [ctypes.c_void_p, ctypes.c_uint, ctypes.c_int, ctypes.c_ulong]

display = x11.XOpenDisplay(None)
if not display:
    sys.stderr.write('No se pudo abrir DISPLAY X11\\n')
    sys.exit(1)

print('READY', flush=True)

try:
    for raw_line in sys.stdin:
        action = raw_line.strip()
        sym = KEYSYMS.get(action)
        if not sym:
            print('ERR unknown_action', flush=True)
            continue
        keycode = x11.XKeysymToKeycode(display, sym)
        if keycode == 0:
            print('ERR missing_keycode', flush=True)
            continue
        xtst.XTestFakeKeyEvent(display, keycode, 1, 0)
        xtst.XTestFakeKeyEvent(display, keycode, 0, 0)
        x11.XFlush(display)
        x11.XSync(display, 0)
        print('OK ' + action, flush=True)
finally:
    x11.XCloseDisplay(display)
`;

const POWERSHELL_WIN_SCRIPT = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class KeySender {
  [DllImport("user32.dll")]
  public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
  [DllImport("user32.dll")]
  public static extern uint MapVirtualKey(uint uCode, uint uMapType);
  public static void Tap(byte vk, bool extended) {
    byte scan = (byte)MapVirtualKey(vk, 0);
    uint down = extended ? 0x0001u : 0x0000u;
    uint up = extended ? 0x0003u : 0x0002u;
    keybd_event(vk, scan, down, UIntPtr.Zero);
    keybd_event(vk, scan, up, UIntPtr.Zero);
  }
}
"@
[Console]::Out.WriteLine("READY")
[Console]::Out.Flush()
while (($line = [Console]::In.ReadLine()) -ne $null) {
  switch ($line.Trim()) {
    "next"  { [KeySender]::Tap(0x27, $true);  [Console]::Out.WriteLine("OK next") }
    "prev"  { [KeySender]::Tap(0x25, $true);  [Console]::Out.WriteLine("OK prev") }
    "black" { [KeySender]::Tap(0x42, $false); [Console]::Out.WriteLine("OK black") }
    "start" { [KeySender]::Tap(0x74, $false); [Console]::Out.WriteLine("OK start") }
    default { [Console]::Out.WriteLine("ERR unknown_action") }
  }
  [Console]::Out.Flush()
}
`;

/**
 * Inyector nativo de pulsaciones de teclado sin IA/LLM ni dependencias externas.
 * Mantiene un proceso persistente en Linux X11 o Windows para responder en <5 ms.
 */
export class KeyInjector {
  constructor({ dryRun = false } = {}) {
    this.dryRun = dryRun;
    this.worker = null;
    this.pending = [];
    this.buffer = '';
    this.platform = process.platform;
    this.mode = dryRun ? 'dry-run' : this.#detectMode();
  }

  #detectMode() {
    if (this.platform === 'linux') {
      return process.env.WAYLAND_DISPLAY && !process.env.DISPLAY
        ? 'linux-wayland'
        : 'linux-x11';
    }
    if (this.platform === 'win32') {
      return 'windows';
    }
    if (this.platform === 'darwin') {
      return 'macos';
    }
    return 'unsupported';
  }

  async init() {
    if (this.dryRun) {
      return { ok: true, mode: 'dry-run' };
    }

    if (this.mode === 'linux-x11') {
      try {
        await this.#startPersistentWorker('python3', ['-u', '-c', PYTHON_X11_SCRIPT]);
        return { ok: true, mode: 'linux-x11 (libXtst)' };
      } catch (err) {
        return { ok: false, mode: this.mode, error: err.message };
      }
    }

    if (this.mode === 'windows') {
      try {
        await this.#startPersistentWorker('powershell', [
          '-NoProfile',
          '-Command',
          POWERSHELL_WIN_SCRIPT,
        ]);
        return { ok: true, mode: 'windows (user32)' };
      } catch (err) {
        return { ok: false, mode: this.mode, error: err.message };
      }
    }

    return { ok: this.mode === 'macos', mode: this.mode };
  }

  #startPersistentWorker(command, args) {
    return new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: process.env,
      });

      let settled = false;
      let stderrBuf = '';

      const onStartupError = (err) => {
        if (!settled) {
          settled = true;
          reject(err);
        }
      };

      child.once('error', onStartupError);

      child.stderr.on('data', (chunk) => {
        stderrBuf += chunk.toString();
      });

      child.stdout.on('data', (chunk) => {
        this.buffer += chunk.toString();
        const lines = this.buffer.split(/\r?\n/);
        this.buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          if (!settled && trimmed === 'READY') {
            settled = true;
            this.worker = child;
            resolve();
            continue;
          }

          const nextResolver = this.pending.shift();
          if (nextResolver) {
            nextResolver(trimmed);
          }
        }
      });

      child.once('exit', (code) => {
        this.worker = null;
        while (this.pending.length > 0) {
          const resolver = this.pending.shift();
          resolver(`ERR worker_exited_${code}`);
        }
        if (!settled) {
          settled = true;
          reject(new Error(stderrBuf.trim() || `Worker exited with code ${code}`));
        }
      });
    });
  }

  async sendAction(action) {
    if (!['next', 'prev', 'black', 'start'].includes(action)) {
      return { ok: false, error: `Acción no soportada: ${action}` };
    }

    if (this.dryRun) {
      return { ok: true, mode: 'dry-run', action };
    }

    if (this.worker) {
      const response = await new Promise((resolve) => {
        this.pending.push(resolve);
        this.worker.stdin.write(`${action}\n`);
      });
      if (response.startsWith('OK')) {
        return { ok: true, mode: this.mode, action };
      }
      return { ok: false, mode: this.mode, error: response };
    }

    if (this.mode === 'macos') {
      const keyCodes = { next: 124, prev: 123, black: 11, start: 96 };
      await execFileAsync('osascript', [
        '-e',
        `tell application "System Events" to key code ${keyCodes[action]}`,
      ]);
      return { ok: true, mode: 'macos', action };
    }

    if (this.mode === 'linux-wayland') {
      const keyNames = { next: 'Right', prev: 'Left', black: 'b', start: 'F5' };
      await execFileAsync('wtype', ['-k', keyNames[action]]);
      return { ok: true, mode: 'linux-wayland', action };
    }

    return { ok: false, mode: this.mode, error: 'Inyector no disponible en este entorno' };
  }

  close() {
    if (this.worker) {
      this.worker.kill();
      this.worker = null;
    }
  }
}
