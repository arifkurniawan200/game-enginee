import os from 'node:os';

export const PORT = Number(process.env.PORT) || 3000;
export const ROOM_ID_LENGTH = 4;
export const MAX_PLAYERS_PER_ROOM = 16;

/**
 * Auto-detect the machine's primary IPv4 LAN address so phones on the same Wi-Fi
 * can scan the QR code without manually editing localhost.
 */
export function getLocalIp() {
  if (process.env.PUBLIC_HOST) {
    return process.env.PUBLIC_HOST;
  }

  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, addrs] of Object.entries(interfaces)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family === 'IPv4' && !addr.internal) {
        candidates.push({ name, address: addr.address });
      }
    }
  }

  // Prefer common Wi-Fi / LAN private ranges over virtual bridge interfaces
  const preferred = candidates.find(
    (c) =>
      c.address.startsWith('192.168.') ||
      c.address.startsWith('10.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(c.address)
  );

  return preferred?.address || candidates[0]?.address || 'localhost';
}
