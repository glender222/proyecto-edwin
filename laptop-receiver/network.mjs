import os from 'node:os';

const VIRTUAL_IFACE_PATTERN =
  /^(lo|docker\d*|br-[a-z0-9]+|veth[a-z0-9]+|virbr\d*|tun\d*|tap\d*|wg\d*|tailscale\d*|vboxnet\d*|vmnet\d*)$/i;

const WIFI_HOTSPOT_PATTERN = /^(wl|wlan|wlp|wi-fi|wifi)/i;

/**
 * Devuelve las direcciones IPv4 activas de la laptop priorizando Wi-Fi / Hotspot
 * y excluyendo loopback o interfaces virtuales de contenedores.
 */
export function getCandidateLanAddresses() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries || VIRTUAL_IFACE_PATTERN.test(name)) {
      continue;
    }

    for (const entry of entries) {
      if (entry.family !== 'IPv4' || entry.internal) {
        continue;
      }

      const isPrivate =
        entry.address.startsWith('192.168.') ||
        entry.address.startsWith('10.') ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(entry.address);

      let score = 0;
      if (WIFI_HOTSPOT_PATTERN.test(name)) {
        score += 100;
      }
      if (isPrivate) {
        score += 50;
      }
      if (entry.address.startsWith('192.168.')) {
        score += 20;
      }

      candidates.push({
        interfaceName: name,
        address: entry.address,
        score,
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

export function getPrimaryLanAddress() {
  const candidates = getCandidateLanAddresses();
  return candidates[0]?.address ?? '127.0.0.1';
}
