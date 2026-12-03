import os from 'node:os';

export const PORT = Number(process.env.PORT) || 3000;
export const ROOM_ID_LENGTH = 4;
export const MAX_PLAYERS_PER_ROOM = 16;

const VIRTUAL_IFACE_PATTERN =
  /(vethernet|wsl|virtualbox|vbox|vmware|vmnet|docker|hyper-v|loopback|tailscale|zerotier|hamachi|tun|tap|br-|virbr)/i;

const WIFI_IFACE_PATTERN = /(wi-fi|wifi|wlan|wireless|en0)/i;
const ETHERNET_IFACE_PATTERN = /(ethernet|eth0|enp)/i;

function scoreCandidate(c) {
  let score = 0;

  if (VIRTUAL_IFACE_PATTERN.test(c.name)) score -= 100;
  // VirtualBox Host-Only default subnet
  if (c.address.startsWith('192.168.56.')) score -= 80;

  if (WIFI_IFACE_PATTERN.test(c.name)) score += 50;
  else if (ETHERNET_IFACE_PATTERN.test(c.name)) score += 30;

  if (c.address.startsWith('192.168.')) score += 20;
  else if (c.address.startsWith('10.')) score += 15;
  else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(c.address)) score += 10;

  return score;
}

export function getAllLocalIps() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, addrs] of Object.entries(interfaces)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family === 'IPv4' && !addr.internal) {
        candidates.push({ name, address: addr.address, score: 0 });
      }
    }
  }

  for (const c of candidates) {
    c.score = scoreCandidate(c);
  }

  return candidates.sort((a, b) => b.score - a.score);
}

/**
 * Auto-detect the machine's primary IPv4 LAN address (prioritizing Wi-Fi/Ethernet
 * over Windows WSL/VirtualBox/VMware virtual adapters).
 */
export function getLocalIp() {
  if (process.env.PUBLIC_HOST) {
    return process.env.PUBLIC_HOST;
  }

  const candidates = getAllLocalIps();
  return candidates[0]?.address || 'localhost';
}
