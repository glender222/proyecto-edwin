const SESSION_STORAGE_KEY = 'presentacontrol_session_v1';

const DEMO_SLIDES = [
  {
    title: '1. Vinculación instantánea por QR',
    body: 'Escanea el código QR con la app en tu celular y prueba cambiar de diapositiva.',
  },
  {
    title: '2. Control total sin cables',
    body: 'Muévete con libertad mientras expones, sin pedir que pasen la diapositiva.',
  },
  {
    title: '3. Tus propias diapositivas',
    body: 'Usa "Cargar imágenes" arriba si presentas desde una laptop donde no quieres descargar nada.',
  },
  {
    title: '4. PowerPoint y Canva en vivo',
    body: 'Con la app descargable para Windows o Linux puedes mover PowerPoint y Canva con animaciones.',
  },
  {
    title: '5. Modo pantalla negra y regreso',
    body: 'Desde el celular también puedes pausar en pantalla negra o volver al inicio al instante.',
  },
];

const qrImage = document.getElementById('qr-image');
const roomCodeEl = document.getElementById('room-code');
const roomCodeManualEl = document.getElementById('room-code-manual');
const tokenCodeEl = document.getElementById('token-code');
const wsUrlEl = document.getElementById('ws-url');
const hostFieldGroup = document.getElementById('host-field-group');
const hostSelect = document.getElementById('host-select');
const copyPayloadBtn = document.getElementById('copy-payload-btn');
const connectionPill = document.getElementById('connection-pill');
const connectionLabel = document.getElementById('connection-label');
const wsHealthText = document.getElementById('ws-health-text');
const newRoomBtn = document.getElementById('new-room-btn');
const downloadButtons = document.getElementById('download-buttons');
const btnDownloadWin = document.getElementById('btn-download-win');
const btnDownloadLinux = document.getElementById('btn-download-linux');
const winMeta = document.getElementById('win-meta');
const linuxMeta = document.getElementById('linux-meta');
const demoStage = document.getElementById('demo-stage');
const demoImage = document.getElementById('demo-image');
const demoCounter = document.getElementById('demo-counter');
const demoTitle = document.getElementById('demo-title');
const demoBody = document.getElementById('demo-body');
const slideUploadInput = document.getElementById('slide-upload-input');

let currentSession = null;
let currentPayload = null;
let currentSlideIndex = 0;
let uploadedImages = [];
let blackout = false;
let ws = null;
let reconnectTimer = null;

function orderDownloadsByClientOS() {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('linux') && !ua.includes('android')) {
    btnDownloadLinux.className = 'btn btn-primary';
    btnDownloadWin.className = 'btn btn-secondary';
    downloadButtons.prepend(btnDownloadLinux);
  }
}

function formatMegabytes(bytes) {
  if (!bytes) return '';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function copyTextFallback(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  textarea.remove();
  return Promise.resolve();
}

function activeSlideCount() {
  return uploadedImages.length > 0 ? uploadedImages.length : DEMO_SLIDES.length;
}

function renderDemoSlide() {
  const total = activeSlideCount();
  if (currentSlideIndex >= total) {
    currentSlideIndex = 0;
  }
  demoCounter.textContent = `${currentSlideIndex + 1} / ${total}`;

  if (blackout) {
    demoImage.hidden = true;
    demoTitle.hidden = false;
    demoBody.hidden = false;
    demoTitle.textContent = 'Pantalla en negro';
    demoBody.textContent = 'Toca el botón negro nuevamente en tu celular para reanudar.';
    demoStage.style.background = '#09090b';
    return;
  }

  if (uploadedImages.length > 0) {
    demoStage.style.background = '#09090b';
    demoTitle.hidden = true;
    demoBody.hidden = true;
    demoImage.hidden = false;
    demoImage.src = uploadedImages[currentSlideIndex];
    return;
  }

  const slide = DEMO_SLIDES[currentSlideIndex];
  demoStage.style.background = '';
  demoImage.hidden = true;
  demoTitle.hidden = false;
  demoBody.hidden = false;
  demoTitle.textContent = slide.title;
  demoBody.textContent = slide.body;
}

function renderState(state) {
  if (state.remoteCount > 0) {
    connectionLabel.textContent =
      state.remoteCount === 1
        ? 'Teléfono conectado'
        : `${state.remoteCount} teléfonos conectados`;
    connectionPill.className = 'status-tag status-connected';
  } else {
    connectionLabel.textContent = 'Esperando teléfono';
    connectionPill.className = 'status-tag status-waiting';
  }

  const isCloud = Boolean(state.injectorStatus?.disabledByServer) || Boolean(state.isCloudOrigin);
  hostFieldGroup.hidden = isCloud || !(state.candidates?.length > 1);

  if (state.downloads?.windows) {
    const win = state.downloads.windows;
    btnDownloadWin.setAttribute('aria-disabled', win.available ? 'false' : 'true');
    winMeta.textContent = win.available
      ? `Windows 10 / 11 · ${formatMegabytes(win.sizeBytes)}`
      : 'No disponible aún';
  }
  if (state.downloads?.linux) {
    const lin = state.downloads.linux;
    btnDownloadLinux.setAttribute('aria-disabled', lin.available ? 'false' : 'true');
    linuxMeta.textContent = lin.available
      ? `Linux x86_64 · ${formatMegabytes(lin.sizeBytes)}`
      : 'No disponible aún';
  }
}

function saveStoredSession(payload) {
  currentSession = { room: payload.room, token: payload.token };
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(currentSession));
}

function loadStoredSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.room && parsed?.token) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function applySessionResponse(data, selectedHost) {
  currentPayload = data.payload;
  saveStoredSession(data.payload);

  roomCodeEl.textContent = data.payload.room;
  roomCodeManualEl.textContent = data.payload.room;
  tokenCodeEl.textContent = data.payload.token;
  wsUrlEl.textContent = data.payload.ws;

  const query = new URLSearchParams({
    room: data.payload.room,
    token: data.payload.token,
  });
  if (selectedHost) {
    query.set('host', selectedHost);
  }
  qrImage.src = `/api/qr.svg?${query.toString()}`;

  const candidates = data.state.candidates || [];
  if (hostSelect.options.length === 0 && candidates.length > 0) {
    for (const candidate of candidates) {
      const option = document.createElement('option');
      option.value = candidate.address;
      option.textContent = `${candidate.address} (${candidate.interfaceName})`;
      if (candidate.address === data.state.primaryHost) {
        option.selected = true;
      }
      hostSelect.appendChild(option);
    }
  }

  renderState(data.state);
}

async function createFreshRoom(selectedHost) {
  const query = selectedHost ? `?host=${encodeURIComponent(selectedHost)}` : '';
  const response = await fetch(`/api/rooms${query}`, { method: 'POST' });
  const data = await response.json();
  applySessionResponse(data, selectedHost);
}

async function initOrRefreshSession(selectedHost) {
  const stored = loadStoredSession();
  if (!stored) {
    await createFreshRoom(selectedHost);
    return;
  }

  const query = new URLSearchParams({
    room: stored.room,
    token: stored.token,
  });
  if (selectedHost) {
    query.set('host', selectedHost);
  }

  const response = await fetch(`/api/session?${query.toString()}`);
  if (response.status === 404) {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    await createFreshRoom(selectedHost);
    return;
  }

  const data = await response.json();
  applySessionResponse(data, selectedHost);
}

function connectWebSocket() {
  if (!currentSession) return;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
    ws.close();
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
  wsHealthText.textContent = 'Conectando sala...';

  ws.addEventListener('open', () => {
    wsHealthText.textContent = 'Sala activa y lista para escanear.';
    ws.send(
      JSON.stringify({
        type: 'join',
        role: 'web',
        room: currentSession.room,
        token: currentSession.token,
      }),
    );
  });

  ws.addEventListener('message', async (event) => {
    const msg = JSON.parse(event.data);
    if (msg.type === 'error' && msg.code === 'ROOM_NOT_FOUND') {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      await createFreshRoom(hostSelect.value || undefined);
      connectWebSocket();
      return;
    }
    if (msg.type === 'state') {
      renderState(msg);
      return;
    }
    if (msg.type === 'slide_action') {
      const total = activeSlideCount();
      if (msg.action === 'next') {
        blackout = false;
        currentSlideIndex = (currentSlideIndex + 1) % total;
      } else if (msg.action === 'prev') {
        blackout = false;
        currentSlideIndex = (currentSlideIndex - 1 + total) % total;
      } else if (msg.action === 'black') {
        blackout = !blackout;
      } else if (msg.action === 'start') {
        blackout = false;
        currentSlideIndex = 0;
      }
      renderDemoSlide();
    }
  });

  ws.addEventListener('close', () => {
    wsHealthText.textContent = 'Reconectando sala...';
    reconnectTimer = setTimeout(connectWebSocket, 1500);
  });
}

hostSelect.addEventListener('change', () => {
  initOrRefreshSession(hostSelect.value);
});

newRoomBtn.addEventListener('click', async () => {
  await createFreshRoom(hostSelect.value || undefined);
  connectWebSocket();
});

copyPayloadBtn.addEventListener('click', async () => {
  if (!currentPayload) return;
  await copyTextFallback(JSON.stringify(currentPayload));
  copyPayloadBtn.textContent = 'JSON copiado ✓';
  setTimeout(() => {
    copyPayloadBtn.textContent = 'Copiar JSON del QR';
  }, 1500);
});

slideUploadInput.addEventListener('change', () => {
  for (const prevUrl of uploadedImages) {
    URL.revokeObjectURL(prevUrl);
  }
  const files = Array.from(slideUploadInput.files || []).sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
  uploadedImages = files.map((file) => URL.createObjectURL(file));
  currentSlideIndex = 0;
  blackout = false;
  renderDemoSlide();
});

document.getElementById('demo-next-btn').addEventListener('click', () => {
  blackout = false;
  currentSlideIndex = (currentSlideIndex + 1) % activeSlideCount();
  renderDemoSlide();
});

document.getElementById('demo-prev-btn').addEventListener('click', () => {
  blackout = false;
  const total = activeSlideCount();
  currentSlideIndex = (currentSlideIndex - 1 + total) % total;
  renderDemoSlide();
});

document.getElementById('demo-fullscreen-btn').addEventListener('click', () => {
  if (!document.fullscreenElement) {
    demoStage.requestFullscreen();
  } else {
    document.exitFullscreen();
  }
});

orderDownloadsByClientOS();
renderDemoSlide();
initOrRefreshSession().then(connectWebSocket);
