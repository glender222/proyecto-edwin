function escapePsString(value) {
  return String(value).replace(/'/g, "''");
}

/**
 * Genera el script PowerShell nativo (Windows 10/11, sin Node.js ni Python)
 * que se conecta como cliente WebSocket saliente al servidor y simula teclas reales.
 * Incluye TLS 1.2 explicito para funcionar contra Azure HTTPS/WSS.
 */
export function buildWindowsPowerShellScript({ wsUrl, room, token }) {
  const safeWs = escapePsString(wsUrl);
  const safeRoom = escapePsString(room);
  const safeToken = escapePsString(token);

  return `$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
$wsUrl = '${safeWs}'
$room = '${safeRoom}'
$token = '${safeToken}'

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public static class PresentaKeySender {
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

function Send-SlideKey([string]$action) {
  switch ($action) {
    'next'  { [PresentaKeySender]::Tap(0x27, $true);  Write-Host '[->] Siguiente' }
    'prev'  { [PresentaKeySender]::Tap(0x25, $true);  Write-Host '[<-] Atras' }
    'black' { [PresentaKeySender]::Tap(0x42, $false); Write-Host '[B] Pantalla negra' }
    'start' { [PresentaKeySender]::Tap(0x74, $false); Write-Host '[F5] Iniciar presentacion' }
  }
}

Write-Host '=================================================='
Write-Host '  PresentaControl - Conector para Windows'
Write-Host '=================================================='
Write-Host ("Conectando a " + $wsUrl + " (Sala " + $room + ")...")

while ($true) {
  $ws = New-Object System.Net.WebSockets.ClientWebSocket
  $ws.Options.KeepAliveInterval = [TimeSpan]::FromSeconds(15)
  $cts = New-Object System.Threading.CancellationTokenSource

  try {
    $ws.ConnectAsync([Uri]$wsUrl, $cts.Token).GetAwaiter().GetResult()

    $joinJson = '{"type":"join","role":"agent","room":"' + $room + '","token":"' + $token + '"}'
    $joinBytes = [System.Text.Encoding]::UTF8.GetBytes($joinJson)
    $joinSeg = New-Object System.ArraySegment[byte] -ArgumentList (,$joinBytes)
    $ws.SendAsync($joinSeg, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $cts.Token).GetAwaiter().GetResult()

    Write-Host 'Conectado! Minimiza esta ventana y abre PowerPoint, Canva, Google Slides o PDF.' -ForegroundColor Green

    $buffer = New-Object byte[] 4096
    while ($ws.State -eq [System.Net.WebSockets.WebSocketState]::Open) {
      $ms = New-Object System.IO.MemoryStream
      do {
        $seg = New-Object System.ArraySegment[byte] -ArgumentList (,$buffer)
        $res = $ws.ReceiveAsync($seg, $cts.Token).GetAwaiter().GetResult()
        if ($res.MessageType -eq [System.Net.WebSockets.WebSocketMessageType]::Close) {
          throw 'Conexion cerrada por el servidor'
        }
        if ($res.Count -gt 0) {
          $ms.Write($buffer, 0, $res.Count)
        }
      } while (-not $res.EndOfMessage)

      $text = [System.Text.Encoding]::UTF8.GetString($ms.ToArray())
      $ms.Dispose()
      if ([string]::IsNullOrWhiteSpace($text)) { continue }

      $msg = $text | ConvertFrom-Json
      if ($msg.type -eq 'command') {
        Send-SlideKey ([string]$msg.action)
      } elseif ($msg.type -eq 'error') {
        Write-Host ("Error: " + $msg.message) -ForegroundColor Red
        if ($msg.code -eq 'AUTH_FAILED') { return }
      }
    }
  } catch {
    Write-Host ("Reconectando en 2s... (" + $_.Exception.Message + ")") -ForegroundColor Yellow
    Start-Sleep -Seconds 2
  } finally {
    $cts.Dispose()
    $ws.Dispose()
  }
}
`;
}

/**
 * Genera el comando de una sola linea para Win+R o PowerShell en Windows.
 */
export function buildWindowsOneLiner({ scriptHttpUrl }) {
  const safeUrl = escapePsString(scriptHttpUrl);
  return `powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12;$wc=New-Object System.Net.WebClient;$wc.Encoding=[System.Text.Encoding]::UTF8;Invoke-Expression($wc.DownloadString('${safeUrl}'))"`;
}

/**
 * Empaqueta un .bat liviano ejecutable con doble clic en Windows.
 */
export function buildWindowsBatLauncher({ scriptHttpUrl }) {
  const oneLiner = buildWindowsOneLiner({ scriptHttpUrl });
  return [
    '@echo off',
    'title PresentaControl - Conector Windows',
    oneLiner,
    'pause',
    '',
  ].join('\r\n');
}
