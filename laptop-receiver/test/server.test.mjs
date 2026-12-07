import assert from 'node:assert/strict';
import test from 'node:test';
import WebSocket from 'ws';

import { createReceiverServer } from '../server.mjs';

test('sirve sesión, QR SVG, valida token y reenvía comandos next/prev', async () => {
  const actions = [];
  const instance = await createReceiverServer({
    port: 0,
    host: '127.0.0.1',
    dryRun: true,
    onKeyAction: (action, result) => actions.push({ action, result }),
  });

  try {
    const baseUrl = `http://127.0.0.1:${instance.port}`;
    const sessionRes = await fetch(`${baseUrl}/api/session`);
    assert.equal(sessionRes.status, 200);
    const sessionJson = await sessionRes.json();
    assert.equal(sessionJson.payload.room, instance.room);
    assert.equal(sessionJson.payload.token, instance.token);
    assert.match(sessionJson.payload.ws, /^ws:\/\/.+:\d+\/ws$/);

    const qrRes = await fetch(`${baseUrl}/api/qr.svg`);
    assert.equal(qrRes.status, 200);
    const svgText = await qrRes.text();
    assert.match(svgText, /<svg/);

    // Rechaza token inválido
    await new Promise((resolve) => {
      const badWs = new WebSocket(`ws://127.0.0.1:${instance.port}/ws`);
      badWs.on('open', () => {
        badWs.send(
          JSON.stringify({
            type: 'join',
            role: 'remote',
            room: instance.room,
            token: '000000',
          }),
        );
      });
      badWs.on('message', (raw) => {
        const msg = JSON.parse(raw.toString());
        assert.equal(msg.type, 'error');
        assert.equal(msg.code, 'AUTH_FAILED');
        resolve();
      });
    });

    // Conecta vista web + control remoto válido
    const webWs = new WebSocket(`ws://127.0.0.1:${instance.port}/ws`);
    await new Promise((resolve) => webWs.once('open', resolve));
    webWs.send(
      JSON.stringify({
        type: 'join',
        role: 'web',
        room: instance.room,
        token: instance.token,
      }),
    );

    const remoteWs = new WebSocket(`ws://127.0.0.1:${instance.port}/ws`);
    await new Promise((resolve) => remoteWs.once('open', resolve));

    const remoteMessages = [];
    remoteWs.on('message', (raw) => {
      remoteMessages.push(JSON.parse(raw.toString()));
    });

    remoteWs.send(
      JSON.stringify({
        type: 'join',
        role: 'remote',
        room: instance.room,
        token: instance.token,
      }),
    );

    await new Promise((resolve) => setTimeout(resolve, 60));
    remoteWs.send(JSON.stringify({ type: 'command', action: 'next', seq: 1 }));
    remoteWs.send(JSON.stringify({ type: 'command', action: 'prev', seq: 2 }));

    await new Promise((resolve) => setTimeout(resolve, 100));

    assert.deepEqual(
      actions.map((a) => a.action),
      ['next', 'prev'],
    );
    assert.ok(actions.every((a) => a.result.ok));

    const acks = remoteMessages.filter((m) => m.type === 'ack');
    assert.equal(acks.length, 2);
    assert.equal(acks[0].seq, 1);
    assert.equal(acks[0].action, 'next');
    assert.equal(acks[1].seq, 2);
    assert.equal(acks[1].action, 'prev');

    webWs.close();
    remoteWs.close();
  } finally {
    await instance.close();
  }
});

test('aisla múltiples salas en modo nube y soporta X-Forwarded-Proto HTTPS/WSS', async () => {
  const instance = await createReceiverServer({
    port: 0,
    host: '127.0.0.1',
    disableLocalKeys: true,
  });

  try {
    const baseUrl = `http://127.0.0.1:${instance.port}`;

    const createRoom = async () => {
      const res = await fetch(`${baseUrl}/api/rooms`, {
        method: 'POST',
        headers: {
          'x-forwarded-proto': 'https',
          'x-forwarded-host': 'presenta.example.com',
        },
      });
      assert.equal(res.status, 201);
      return res.json();
    };

    const roomA = await createRoom();
    const roomB = await createRoom();

    assert.notEqual(roomA.payload.room, roomB.payload.room);
    assert.equal(roomA.payload.ws, 'wss://presenta.example.com/ws');
    assert.match(
      roomA.state.windowsOneLiner,
      /https:\/\/presenta\.example\.com\/windows\.ps1\?room=/,
    );
    assert.match(roomA.state.windowsOneLiner, /Tls12/);
    assert.equal(roomA.state.injectorStatus.disabledByServer, true);

    const agentA = new WebSocket(`ws://127.0.0.1:${instance.port}/ws`);
    const agentB = new WebSocket(`ws://127.0.0.1:${instance.port}/ws`);
    const remoteA = new WebSocket(`ws://127.0.0.1:${instance.port}/ws`);

    await Promise.all([
      new Promise((resolve) => agentA.once('open', resolve)),
      new Promise((resolve) => agentB.once('open', resolve)),
      new Promise((resolve) => remoteA.once('open', resolve)),
    ]);

    const msgsA = [];
    const msgsB = [];
    agentA.on('message', (raw) => msgsA.push(JSON.parse(raw.toString())));
    agentB.on('message', (raw) => msgsB.push(JSON.parse(raw.toString())));

    agentA.send(
      JSON.stringify({
        type: 'join',
        role: 'agent',
        room: roomA.payload.room,
        token: roomA.payload.token,
      }),
    );
    agentB.send(
      JSON.stringify({
        type: 'join',
        role: 'agent',
        room: roomB.payload.room,
        token: roomB.payload.token,
      }),
    );
    remoteA.send(
      JSON.stringify({
        type: 'join',
        role: 'remote',
        room: roomA.payload.room,
        token: roomA.payload.token,
      }),
    );

    await new Promise((resolve) => setTimeout(resolve, 60));
    remoteA.send(JSON.stringify({ type: 'command', action: 'next', seq: 1 }));
    await new Promise((resolve) => setTimeout(resolve, 80));

    assert.equal(msgsA.filter((m) => m.type === 'command').length, 1);
    assert.equal(msgsB.filter((m) => m.type === 'command').length, 0);

    agentA.close();
    agentB.close();
    remoteA.close();
  } finally {
    await instance.close();
  }
});

test('sirve conector Windows PowerShell/.bat por sala y redirige teclas al agente remoto', async () => {
  const localActions = [];
  const instance = await createReceiverServer({
    port: 0,
    host: '127.0.0.1',
    dryRun: true,
    onKeyAction: (action) => localActions.push(action),
  });

  try {
    const baseUrl = `http://127.0.0.1:${instance.port}`;
    const created = await (await fetch(`${baseUrl}/api/rooms`, { method: 'POST' })).json();
    const { room, token } = created.payload;

    const psRes = await fetch(
      `${baseUrl}/windows.ps1?room=${room}&token=${token}&host=192.168.18.141`,
    );
    assert.equal(psRes.status, 200);
    const psText = await psRes.text();
    assert.match(psText, /PresentaKeySender/);
    assert.match(psText, /Tls12/);
    assert.match(psText, new RegExp(room));
    assert.match(psText, new RegExp(token));

    const batRes = await fetch(
      `${baseUrl}/api/windows-connector.bat?room=${room}&token=${token}&host=192.168.18.141`,
    );
    assert.equal(batRes.status, 200);
    const batText = await batRes.text();
    assert.match(batText, /powershell -NoProfile -ExecutionPolicy Bypass/);

    const agentWs = new WebSocket(`ws://127.0.0.1:${instance.port}/ws`);
    const remoteWs = new WebSocket(`ws://127.0.0.1:${instance.port}/ws`);
    await Promise.all([
      new Promise((resolve) => agentWs.once('open', resolve)),
      new Promise((resolve) => remoteWs.once('open', resolve)),
    ]);

    const agentMessages = [];
    agentWs.on('message', (raw) => agentMessages.push(JSON.parse(raw.toString())));

    agentWs.send(JSON.stringify({ type: 'join', role: 'agent', room, token }));
    remoteWs.send(JSON.stringify({ type: 'join', role: 'remote', room, token }));

    await new Promise((resolve) => setTimeout(resolve, 60));
    remoteWs.send(JSON.stringify({ type: 'command', action: 'next', seq: 10 }));
    await new Promise((resolve) => setTimeout(resolve, 80));

    assert.equal(localActions.length, 0);
    assert.equal(agentMessages.filter((m) => m.type === 'command').length, 1);

    agentWs.close();
    await new Promise((resolve) => setTimeout(resolve, 60));

    remoteWs.send(JSON.stringify({ type: 'command', action: 'prev', seq: 11 }));
    await new Promise((resolve) => setTimeout(resolve, 80));
    assert.deepEqual(localActions, ['prev']);

    remoteWs.close();
  } finally {
    await instance.close();
  }
});

test('expone metadatos y descargas de binarios Windows (.exe) y Linux', async () => {
  const instance = await createReceiverServer({
    port: 0,
    host: '127.0.0.1',
    disableLocalKeys: true,
  });

  try {
    const baseUrl = `http://127.0.0.1:${instance.port}`;
    const roomRes = await fetch(`${baseUrl}/api/rooms`, { method: 'POST' });
    const roomJson = await roomRes.json();

    assert.equal(roomJson.state.downloads.windows.available, true);
    assert.equal(roomJson.state.downloads.linux.available, true);
    assert.ok(roomJson.state.downloads.windows.sizeBytes > 1024 * 1024);
    assert.ok(roomJson.state.downloads.linux.sizeBytes > 1024 * 1024);

    const winHead = await fetch(`${baseUrl}/downloads/PresentaControl.exe`);
    assert.equal(winHead.status, 200);
    assert.match(
      winHead.headers.get('content-disposition') || '',
      /PresentaControl\.exe/,
    );
    const winBytes = new Uint8Array(await winHead.arrayBuffer());
    assert.equal(winBytes[0], 0x4d); // 'M'
    assert.equal(winBytes[1], 0x5a); // 'Z'

    const linHead = await fetch(`${baseUrl}/downloads/PresentaControl-linux`);
    assert.equal(linHead.status, 200);
    const linBytes = new Uint8Array(await linHead.arrayBuffer());
    assert.equal(linBytes[0], 0x7f); // ELF magic
    assert.equal(linBytes[1], 0x45); // 'E'
    assert.equal(linBytes[2], 0x4c); // 'L'
    assert.equal(linBytes[3], 0x46); // 'F'
  } finally {
    await instance.close();
  }
});
