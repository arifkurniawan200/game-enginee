import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { PORT, getAllLocalIps, getLocalIp } from '../config.js';
import { BIN_OP, MSG } from '../shared/protocol.js';
import { GameRegistry } from './gameRegistry.js';
import { RoomManager } from './roomManager.js';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const SHARED_DIR = path.resolve(process.cwd(), 'src', 'shared');
const THREE_BUILD_DIR = path.resolve(process.cwd(), 'node_modules', 'three', 'build');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

async function serveFile(res, filePath) {
  try {
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }
}

async function bootstrap() {
  const localIp = getLocalIp();
  const baseUrl = `http://${localIp}:${PORT}`;

  const gameRegistry = new GameRegistry();
  await gameRegistry.loadAll();

  const roomManager = new RoomManager(gameRegistry);

  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = reqUrl.pathname;

    // Clean routes
    if (pathname === '/' || pathname === '/host') {
      return serveFile(res, path.join(PUBLIC_DIR, 'host.html'));
    }
    if (pathname === '/join') {
      return serveFile(res, path.join(PUBLIC_DIR, 'controller.html'));
    }
    if (pathname === '/shared/protocol.js') {
      return serveFile(res, path.join(SHARED_DIR, 'protocol.js'));
    }
    if (pathname.startsWith('/vendor/three/')) {
      const rel = path.basename(pathname);
      const target = path.join(THREE_BUILD_DIR, rel);
      if (target.startsWith(THREE_BUILD_DIR)) {
        return serveFile(res, target);
      }
    }

    // Dynamic QR Code SVG endpoint
    if (pathname === '/api/qr') {
      const target = reqUrl.searchParams.get('url') || baseUrl;
      try {
        const svg = await QRCode.toString(target, {
          type: 'svg',
          margin: 1,
          color: { dark: '#0f172a', light: '#ffffff' },
        });
        res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
        return res.end(svg);
      } catch {
        res.writeHead(500);
        return res.end('QR generation failed');
      }
    }

    // API: list available games
    if (pathname === '/api/games') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(gameRegistry.listManifests()));
    }

    // Static assets under /public
    const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
    const fullPath = path.join(PUBLIC_DIR, safePath);
    if (!fullPath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    return serveFile(res, fullPath);
  });

  // Low-latency WebSocket server: disable perMessageDeflate to avoid compression overhead
  const wss = new WebSocketServer({ server, perMessageDeflate: false });

  wss.on('connection', (ws) => {
    // Disable Nagle's algorithm on underlying TCP socket for immediate packet dispatch
    if (ws._socket && typeof ws._socket.setNoDelay === 'function') {
      ws._socket.setNoDelay(true);
    }

    ws.on('message', (data, isBinary) => {
      if (isBinary) {
        const buf = data instanceof Uint8Array ? data : new Uint8Array(data);
        if (buf.length >= 3 && buf[0] === BIN_OP.INPUT) {
          roomManager.handleBinaryInput(ws, buf);
        } else if (buf.length >= 2 && buf[0] === BIN_OP.EMOTE) {
          roomManager.handleBinaryEmote(ws, buf);
        }
        return;
      }

      let msg;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return;
      }

      switch (msg.type) {
        case MSG.CREATE_ROOM:
          roomManager.createRoom(ws, baseUrl);
          break;
        case MSG.JOIN_ROOM:
          roomManager.joinRoom(ws, msg.roomId, msg.nickname);
          break;
        case MSG.SELECT_GAME:
          roomManager.selectGame(ws, msg.gameId);
          break;
        case MSG.START_GAME:
          roomManager.startGame(ws);
          break;
        case MSG.RETURN_TO_LOBBY:
          roomManager.returnToLobby(ws);
          break;
        case MSG.HOST_TO_PLAYER:
          roomManager.relayHostToPlayer(ws, msg);
          break;
        case MSG.PLAYER_TO_HOST:
          roomManager.relayPlayerToHost(ws, msg);
          break;
      }
    });

    ws.on('close', () => {
      roomManager.handleDisconnect(ws);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    const ips = getAllLocalIps();
    console.log('');
    console.log('==================================================');
    console.log('  🎮 Low-Latency Party Game Engine Running!');
    console.log(`  🖥️  Host Screen : http://localhost:${PORT}/host`);
    console.log(`  📱 Mobile LAN  : ${baseUrl}/join`);
    if (ips.length > 1) {
      console.log('  🌐 IP Terdeteksi:');
      for (const c of ips) {
        console.log(`     - ${c.name}: http://${c.address}:${PORT}/join${c.address === localIp ? '  (Dipilih untuk QR)' : ''}`);
      }
    }
    console.log('==================================================');
    console.log('');
  });
}

bootstrap();
