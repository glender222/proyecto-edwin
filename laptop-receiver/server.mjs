import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import QRCode from 'qrcode';
import { WebSocketServer } from 'ws';

import { KeyInjector } from './key_injector.mjs';
import { getCandidateLanAddresses, getPrimaryLanAddress } from './network.mjs';
import {
  buildWindowsBatLauncher,
  buildWindowsOneLiner,
  buildWindowsPowerShellScript,
} from './windows_agent.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DOWNLOADS_DIR = path.join(__dirname, 'downloads');

const DOWNLOADABLE_FILES = {
  '/downloads/PresentaControl.exe': {
    fileName: 'PresentaControl.exe',
    contentType: 'application/vnd.microsoft.portable-executable',
  },
  '/downloads/PresentaControl-linux': {
    fileName: 'PresentaControl-linux',
    contentType: 'application/octet-stream',
  },
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function generateRoomId(existingRooms) {
  let candidate;
  do {
    candidate = crypto.randomBytes(2).toString('hex').toUpperCase();
  } while (existingRooms.has(candidate));
  return candidate;
}

function generateToken() {
  return String(crypto.randomInt(100000, 999999));
}

function isLoopbackHost(hostHeader) {
  if (!hostHeader) return true;
  const bare = hostHeader.split(':')[0].toLowerCase();
  return bare === 'localhost' || bare === '127.0.0.1' || bare === '[::1]';
}

export async function createReceiverServer({
  port = Number(process.env.PORT || 3000),
  host = process.env.HOST || '0.0.0.0',
  dryRun = process.env.DRY_RUN === '1',
  disableLocalKeys = process.env.DISABLE_LOCAL_KEYS === '1',
  publicBaseUrl = process.env.PUBLIC_BASE_URL || '',
  onKeyAction = null,
} = {}) {
  const injector = disableLocalKeys ? null : new KeyInjector({ dryRun });
  const injectorStatus = disableLocalKeys
    ? { ok: true, mode: 'cloud-relay (sin teclado local)', disabledByServer: true }
    : await injector.init();

  const rooms = new Map();

  function createRoomSession() {
    const room = generateRoomId(rooms);
    const token = generateToken();
    const session = {
      room,
      token,
      injectKeysEnabled: !disableLocalKeys,
      userOverrodeLocalInject: false,
      currentSlide: 1,
      totalSlides: 5,
      webClients: new Set(),
      remoteClients: new Set(),
      agentClients: new Set(),
      logs: [],
      lastBaseUrls: null,
      updatedAt: Date.now(),
    };
    rooms.set(room, session);
    return session;
  }

  const defaultSession = createRoomSession();

  async function inspectDownloads() {
    const readMeta = async (routePath) => {
      const spec = DOWNLOADABLE_FILES[routePath];
      try {
        const stat = await fs.stat(path.join(DOWNLOADS_DIR, spec.fileName));
        return {
          available: stat.isFile(),
          sizeBytes: stat.size,
          url: routePath,
          fileName: spec.fileName,
        };
      } catch {
        return {
          available: false,
          sizeBytes: 0,
          url: routePath,
          fileName: spec.fileName,
        };
      }
    };

    return {
      windows: await readMeta('/downloads/PresentaControl.exe'),
      linux: await readMeta('/downloads/PresentaControl-linux'),
    };
  }

  const downloadsMeta = await inspectDownloads();

  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - 4 * 60 * 60 * 1000;
    for (const [id, session] of rooms.entries()) {
      if (id === defaultSession.room) continue;
      const totalClients =
        session.webClients.size +
        session.remoteClients.size +
        session.agentClients.size;
      if (totalClients === 0 && session.updatedAt < cutoff) {
        rooms.delete(id);
      }
    }
  }, 15 * 60 * 1000);
  cleanupTimer.unref();

  function pushLog(session, message) {
    session.updatedAt = Date.now();
    const entry = {
      time: new Date().toLocaleTimeString('es-PE', { hour12: false }),
      message,
    };
    session.logs.unshift(entry);
    if (session.logs.length > 20) {
      session.logs.pop();
    }
    return entry;
  }

  function resolveBaseUrls(req, selectedHost) {
    const actualPort = server.address()?.port ?? port;

    if (publicBaseUrl) {
      const normalized = publicBaseUrl.replace(/\/+$/, '');
      const wsBase = normalized.replace(/^http/i, 'ws');
      return {
        httpBase: normalized,
        wsUrl: `${wsBase}/ws`,
        primaryHost: new URL(normalized).hostname,
        isCloudOrigin: true,
      };
    }

    if (selectedHost && !disableLocalKeys) {
      return {
        httpBase: `http://${selectedHost}:${actualPort}`,
        wsUrl: `ws://${selectedHost}:${actualPort}/ws`,
        primaryHost: selectedHost,
        isCloudOrigin: false,
      };
    }

    const forwardedHost = req?.headers?.['x-forwarded-host']
      ?.split(',')[0]
      .trim();
    const hostHeader = forwardedHost || req?.headers?.host || '';

    if (hostHeader && !isLoopbackHost(hostHeader)) {
      const forwardedProto = req?.headers?.['x-forwarded-proto']
        ?.split(',')[0]
        .trim()
        .toLowerCase();
      const isHttps =
        forwardedProto === 'https' || Boolean(req?.socket?.encrypted);
      const httpProto = isHttps ? 'https' : 'http';
      const wsProto = isHttps ? 'wss' : 'ws';
      return {
        httpBase: `${httpProto}://${hostHeader}`,
        wsUrl: `${wsProto}://${hostHeader}/ws`,
        primaryHost: hostHeader.split(':')[0],
        isCloudOrigin: true,
      };
    }

    const lanIp = getPrimaryLanAddress();
    return {
      httpBase: `http://${lanIp}:${actualPort}`,
      wsUrl: `ws://${lanIp}:${actualPort}/ws`,
      primaryHost: lanIp,
      isCloudOrigin: false,
    };
  }

  function buildPayload(session, baseUrls) {
    return {
      v: 1,
      ws: baseUrls.wsUrl,
      room: session.room,
      token: session.token,
    };
  }

  function buildWindowsUrls(session, baseUrls) {
    const query = new URLSearchParams({
      room: session.room,
      token: session.token,
    });
    if (!baseUrls.isCloudOrigin && baseUrls.primaryHost) {
      query.set('host', baseUrls.primaryHost);
    }
    const scriptHttpUrl = `${baseUrls.httpBase}/windows.ps1?${query.toString()}`;
    const batHttpUrl = `/api/windows-connector.bat?${query.toString()}`;
    return {
      scriptHttpUrl,
      batHttpUrl,
      oneLiner: buildWindowsOneLiner({ scriptHttpUrl }),
    };
  }

  function buildStateSnapshot(session, baseUrls) {
    const effectiveBase =
      baseUrls ||
      session.lastBaseUrls || {
        httpBase: `http://${getPrimaryLanAddress()}:${server.address()?.port ?? port}`,
        wsUrl: `ws://${getPrimaryLanAddress()}:${server.address()?.port ?? port}/ws`,
        primaryHost: getPrimaryLanAddress(),
        isCloudOrigin: false,
      };
    session.lastBaseUrls = effectiveBase;
    const winUrls = buildWindowsUrls(session, effectiveBase);

    return {
      type: 'state',
      room: session.room,
      token: session.token,
      remoteCount: session.remoteClients.size,
      webCount: session.webClients.size,
      agentCount: session.agentClients.size,
      injectKeysEnabled: session.injectKeysEnabled,
      injectorStatus,
      currentSlide: session.currentSlide,
      totalSlides: session.totalSlides,
      title: 'Presentación conectada',
      candidates: disableLocalKeys ? [] : getCandidateLanAddresses(),
      primaryHost: effectiveBase.primaryHost,
      isCloudOrigin: effectiveBase.isCloudOrigin,
      port: server.address()?.port ?? port,
      windowsOneLiner: winUrls.oneLiner,
      windowsBatUrl: winUrls.batHttpUrl,
      downloads: downloadsMeta,
      logs: session.logs,
    };
  }

  function broadcastTo(clients, payload) {
    const encoded = JSON.stringify(payload);
    for (const client of clients) {
      if (client.readyState === 1) {
        client.send(encoded);
      }
    }
  }

  function broadcastRoomState(session) {
    const snapshot = buildStateSnapshot(session);
    broadcastTo(session.webClients, snapshot);
    broadcastTo(session.remoteClients, snapshot);
  }

  function resolveSessionFromQuery(searchParams) {
    const reqRoom = searchParams.get('room')?.trim().toUpperCase();
    const reqToken = searchParams.get('token')?.trim();

    if (!reqRoom) {
      return { session: defaultSession, error: null };
    }

    const found = rooms.get(reqRoom);
    if (!found || (reqToken && found.token !== reqToken) || !reqToken) {
      return { session: null, error: 'ROOM_NOT_FOUND' };
    }
    return { session: found, error: null };
  }

  const server = http.createServer(async (req, res) => {
    const requestUrl = new URL(req.url || '/', 'http://localhost');
    const selectedHost = requestUrl.searchParams.get('host') || undefined;
    const baseUrls = resolveBaseUrls(req, selectedHost);

    if (requestUrl.pathname === '/api/rooms' && req.method === 'POST') {
      const session = createRoomSession();
      const payload = buildPayload(session, baseUrls);
      res.writeHead(201, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(
        JSON.stringify({
          payload,
          state: buildStateSnapshot(session, baseUrls),
        }),
      );
      return;
    }

    if (requestUrl.pathname === '/api/session') {
      const { session, error } = resolveSessionFromQuery(requestUrl.searchParams);
      if (error || !session) {
        res.writeHead(404, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        res.end(JSON.stringify({ error: 'ROOM_NOT_FOUND' }));
        return;
      }

      const payload = buildPayload(session, baseUrls);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(
        JSON.stringify({
          payload,
          state: buildStateSnapshot(session, baseUrls),
        }),
      );
      return;
    }

    if (requestUrl.pathname === '/api/qr.svg') {
      const { session, error } = resolveSessionFromQuery(requestUrl.searchParams);
      if (error || !session) {
        res.writeHead(404);
        res.end('Room not found');
        return;
      }

      const payload = buildPayload(session, baseUrls);
      const qrSvg = await QRCode.toString(JSON.stringify(payload), {
        type: 'svg',
        margin: 1,
        width: 280,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      });
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(qrSvg);
      return;
    }

    if (requestUrl.pathname === '/windows.ps1') {
      const { session, error } = resolveSessionFromQuery(requestUrl.searchParams);
      if (error || !session) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end("Write-Host 'Sala expirada o invalida. Recarga la web e intenta de nuevo.' -ForegroundColor Red");
        return;
      }

      const payload = buildPayload(session, baseUrls);
      const script = buildWindowsPowerShellScript({
        wsUrl: payload.ws,
        room: payload.room,
        token: payload.token,
      });
      res.writeHead(200, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(script);
      return;
    }

    if (requestUrl.pathname === '/api/windows-connector.bat') {
      const { session, error } = resolveSessionFromQuery(requestUrl.searchParams);
      if (error || !session) {
        res.writeHead(404);
        res.end('Room not found');
        return;
      }

      const { scriptHttpUrl } = buildWindowsUrls(session, baseUrls);
      const bat = buildWindowsBatLauncher({ scriptHttpUrl });
      res.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="PresentaControl-${session.room}.bat"`,
        'Cache-Control': 'no-store',
      });
      res.end(bat);
      return;
    }

    if (Object.hasOwn(DOWNLOADABLE_FILES, requestUrl.pathname)) {
      const spec = DOWNLOADABLE_FILES[requestUrl.pathname];
      const targetPath = path.join(DOWNLOADS_DIR, spec.fileName);
      try {
        const fileData = await fs.readFile(targetPath);
        res.writeHead(200, {
          'Content-Type': spec.contentType,
          'Content-Length': String(fileData.length),
          'Content-Disposition': `attachment; filename="${spec.fileName}"`,
          'Cache-Control': 'no-cache',
        });
        res.end(fileData);
      } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Archivo no compilado en este servidor.');
      }
      return;
    }

    if (requestUrl.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          ok: true,
          activeRooms: rooms.size,
          injectorStatus,
        }),
      );
      return;
    }

    const safeRelPath =
      requestUrl.pathname === '/'
        ? 'index.html'
        : requestUrl.pathname.replace(/^\/+/, '');
    const resolvedPath = path.resolve(PUBLIC_DIR, safeRelPath);

    if (!resolvedPath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    try {
      const fileContent = await fs.readFile(resolvedPath);
      const ext = path.extname(resolvedPath);
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      });
      res.end(fileContent);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    let clientRole = null;
    let activeSession = null;
    let authenticated = false;
    const reqBaseUrls = resolveBaseUrls(req, undefined);

    ws.on('message', async (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        ws.send(JSON.stringify({ type: 'error', message: 'JSON inválido' }));
        return;
      }

      if (msg.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
        return;
      }

      if (msg.type === 'join') {
        const reqRoom = msg.room ? String(msg.room).trim().toUpperCase() : defaultSession.room;
        const reqToken = msg.token ? String(msg.token).trim() : '';
        const targetSession = rooms.get(reqRoom);

        if (msg.role === 'web') {
          if (!targetSession || (msg.room && targetSession.token !== reqToken)) {
            ws.send(
              JSON.stringify({
                type: 'error',
                code: 'ROOM_NOT_FOUND',
                message: 'La sala expiró. Recargando sesión...',
              }),
            );
            ws.close(4004, 'Room not found');
            return;
          }

          clientRole = 'web';
          activeSession = targetSession;
          activeSession.lastBaseUrls = reqBaseUrls;
          authenticated = true;
          activeSession.webClients.add(ws);
          ws.send(JSON.stringify(buildStateSnapshot(activeSession, reqBaseUrls)));
          broadcastRoomState(activeSession);
          return;
        }

        if (msg.role === 'remote' || msg.role === 'agent') {
          if (!targetSession || targetSession.token !== reqToken) {
            ws.send(
              JSON.stringify({
                type: 'error',
                code: 'AUTH_FAILED',
                message: 'Sala o token incorrecto',
              }),
            );
            ws.close(4001, 'Unauthorized');
            return;
          }

          clientRole = msg.role;
          activeSession = targetSession;
          authenticated = true;
          if (clientRole === 'remote') {
            activeSession.remoteClients.add(ws);
            pushLog(activeSession, 'Celular conectado por QR/WebSocket');
          } else {
            activeSession.agentClients.add(ws);
            if (!disableLocalKeys && !activeSession.userOverrodeLocalInject) {
              activeSession.injectKeysEnabled = false;
            }
            pushLog(activeSession, 'Conector Windows/remoto conectado');
          }
          ws.send(
            JSON.stringify({
              type: 'joined',
              room: activeSession.room,
              role: clientRole,
            }),
          );
          broadcastRoomState(activeSession);
          return;
        }
      }

      if (!authenticated || !activeSession) {
        ws.send(
          JSON.stringify({
            type: 'error',
            code: 'NOT_JOINED',
            message: 'Debes enviar join primero',
          }),
        );
        return;
      }

      if (msg.type === 'toggle_inject' && clientRole === 'web') {
        if (disableLocalKeys) {
          return;
        }
        activeSession.userOverrodeLocalInject = true;
        activeSession.injectKeysEnabled = Boolean(msg.enabled);
        pushLog(
          activeSession,
          activeSession.injectKeysEnabled
            ? 'Inyección local de teclas activada en servidor'
            : 'Inyección local de teclas pausada en servidor',
        );
        broadcastRoomState(activeSession);
        return;
      }

      if (msg.type === 'command') {
        const action = String(msg.action || '');
        const seq = msg.seq ?? null;

        if (!['next', 'prev', 'black', 'start'].includes(action)) {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: `Acción no válida: ${action}`,
            }),
          );
          return;
        }

        if (action === 'next') {
          activeSession.currentSlide =
            activeSession.currentSlide >= activeSession.totalSlides
              ? 1
              : activeSession.currentSlide + 1;
        } else if (action === 'prev') {
          activeSession.currentSlide =
            activeSession.currentSlide <= 1
              ? activeSession.totalSlides
              : activeSession.currentSlide - 1;
        }

        let deliveredRemoteAgent = false;
        if (activeSession.agentClients.size > 0) {
          broadcastTo(activeSession.agentClients, {
            type: 'command',
            action,
            seq,
          });
          deliveredRemoteAgent = true;
        }

        let keyResult = { ok: true, skipped: true };
        if (!disableLocalKeys && activeSession.injectKeysEnabled && injector) {
          keyResult = await injector.sendAction(action);
          if (onKeyAction) {
            onKeyAction(action, keyResult, activeSession.room);
          }
        }

        const labels = {
          next: 'Siguiente (→)',
          prev: 'Atrás (←)',
          black: 'Pantalla negra (B)',
          start: 'Iniciar presentación (F5)',
        };
        const targetLabel = deliveredRemoteAgent
          ? ' → enviado a conector Windows'
          : !disableLocalKeys && activeSession.injectKeysEnabled
            ? ' → tecla enviada al sistema local'
            : ' → visor web (sin conector Windows conectado)';
        pushLog(activeSession, `${labels[action]}${targetLabel}`);

        ws.send(
          JSON.stringify({
            type: 'ack',
            seq,
            action,
            ok: deliveredRemoteAgent ? true : keyResult.ok,
            error: keyResult.error || null,
          }),
        );
        broadcastTo(activeSession.webClients, {
          type: 'slide_action',
          action,
          currentSlide: activeSession.currentSlide,
        });
        broadcastRoomState(activeSession);
      }
    });

    ws.on('close', () => {
      if (!activeSession) return;
      if (clientRole === 'web') {
        activeSession.webClients.delete(ws);
      } else if (clientRole === 'remote') {
        activeSession.remoteClients.delete(ws);
        pushLog(activeSession, 'Celular desconectado');
      } else if (clientRole === 'agent') {
        activeSession.agentClients.delete(ws);
        if (
          !disableLocalKeys &&
          activeSession.agentClients.size === 0 &&
          !activeSession.userOverrodeLocalInject
        ) {
          activeSession.injectKeysEnabled = true;
        }
        pushLog(activeSession, 'Conector Windows/remoto desconectado');
      }
      broadcastRoomState(activeSession);
    });
  });

  await new Promise((resolve) => {
    server.listen(port, host, resolve);
  });

  const actualPort = server.address().port;

  return {
    server,
    wss,
    room: defaultSession.room,
    token: defaultSession.token,
    port: actualPort,
    injectorStatus,
    getPayload: (selectedHost) =>
      buildPayload(defaultSession, resolveBaseUrls(null, selectedHost)),
    async printTerminalBanner() {
      const baseUrls = resolveBaseUrls(null, undefined);
      const payload = buildPayload(defaultSession, baseUrls);
      const qrTerminal = await QRCode.toString(JSON.stringify(payload), {
        type: 'terminal',
        small: true,
      });

      console.log('\n==================================================');
      console.log('  PresentaControl — Servidor Multi-Sala (0% IA)');
      console.log('==================================================');
      console.log(`  Abre en tu navegador: http://localhost:${actualPort}`);
      console.log(`  URL pública / Wi-Fi:  ${baseUrls.httpBase}`);
      console.log(`  WebSocket:            ${payload.ws}`);
      console.log(`  Sala consola:         ${defaultSession.room} / ${defaultSession.token}`);
      console.log(`  Modo teclas:          ${injectorStatus.mode}`);
      console.log('--------------------------------------------------');
      if (!disableLocalKeys) {
        console.log(qrTerminal);
      }
      console.log('==================================================\n');
    },
    async close() {
      clearInterval(cleanupTimer);
      if (injector) {
        injector.close();
      }
      for (const client of wss.clients) {
        client.terminate();
      }
      await new Promise((resolve) => wss.close(resolve));
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const instance = await createReceiverServer();
  await instance.printTerminalBanner();

  const shutdown = async () => {
    await instance.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
