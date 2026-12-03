import { MAX_PLAYERS_PER_ROOM, ROOM_ID_LENGTH } from '../config.js';
import { MSG, encodeHostInput } from '../shared/protocol.js';

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PLAYER_COLORS = [
  '#22d3ee', // Cyan
  '#f43f5e', // Rose
  '#a3e635', // Lime
  '#facc15', // Yellow
  '#c084fc', // Purple
  '#fb923c', // Orange
  '#38bdf8', // Sky
  '#f472b6', // Pink
  '#34d399', // Emerald
  '#818cf8', // Indigo
  '#fb7185', // Coral
  '#2dd4bf', // Teal
  '#fde047', // Gold
  '#e879f9', // Fuchsia
  '#60a5fa', // Blue
  '#a7f3d0', // Mint
];

export class RoomManager {
  constructor(gameRegistry) {
    this.gameRegistry = gameRegistry;
    this.rooms = new Map();
    this.socketMeta = new WeakMap();
  }

  generateRoomId() {
    let id = '';
    do {
      id = '';
      for (let i = 0; i < ROOM_ID_LENGTH; i++) {
        id += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
      }
    } while (this.rooms.has(id));
    return id;
  }

  sendJson(ws, payload) {
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(payload));
    }
  }

  createRoom(hostWs, baseUrl) {
    const roomId = this.generateRoomId();
    const games = this.gameRegistry.listManifests();
    const defaultGameId = games[0]?.id || null;

    const room = {
      id: roomId,
      hostWs,
      players: new Map(), // slot -> { slot, id, nickname, color, ws, state: {} }
      selectedGameId: defaultGameId,
      phase: 'LOBBY', // 'LOBBY' | 'PLAYING'
    };

    this.rooms.set(roomId, room);
    this.socketMeta.set(hostWs, { role: 'host', roomId });

    const joinUrl = `${baseUrl}/join?room=${roomId}`;
    this.sendJson(hostWs, {
      type: MSG.ROOM_CREATED,
      roomId,
      joinUrl,
      games,
      selectedGameId: defaultGameId,
    });

    return room;
  }

  joinRoom(playerWs, roomIdRaw, nicknameRaw) {
    const roomId = String(roomIdRaw || '').trim().toUpperCase();
    const nickname = String(nicknameRaw || '').trim().slice(0, 16) || 'Player';
    const room = this.rooms.get(roomId);

    if (!room) {
      this.sendJson(playerWs, { type: MSG.JOIN_ERROR, error: 'Room tidak ditemukan.' });
      return;
    }

    if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
      this.sendJson(playerWs, { type: MSG.JOIN_ERROR, error: 'Room sudah penuh.' });
      return;
    }

    // Find lowest available slot (0..15) for compact 1-byte binary ID
    let slot = -1;
    for (let i = 0; i < MAX_PLAYERS_PER_ROOM; i++) {
      if (!room.players.has(i)) {
        slot = i;
        break;
      }
    }

    const player = {
      slot,
      id: `p${slot}`,
      nickname,
      color: PLAYER_COLORS[slot % PLAYER_COLORS.length],
      ws: playerWs,
      state: {},
    };

    room.players.set(slot, player);
    this.socketMeta.set(playerWs, { role: 'player', roomId, slot });

    const game = this.gameRegistry.get(room.selectedGameId);

    this.sendJson(playerWs, {
      type: MSG.JOIN_OK,
      roomId,
      player: { slot: player.slot, id: player.id, nickname: player.nickname, color: player.color },
      phase: room.phase,
      game: game?.manifest || null,
    });

    this.sendJson(room.hostWs, {
      type: MSG.PLAYER_JOINED,
      player: { slot: player.slot, id: player.id, nickname: player.nickname, color: player.color },
    });
  }

  selectGame(hostWs, gameId) {
    const meta = this.socketMeta.get(hostWs);
    if (!meta || meta.role !== 'host') return;
    const room = this.rooms.get(meta.roomId);
    if (!room) return;

    const game = this.gameRegistry.get(gameId);
    if (!game) return;

    room.selectedGameId = game.manifest.id;
    const payload = { type: MSG.GAME_SELECTED, game: game.manifest };
    this.sendJson(room.hostWs, payload);
    for (const p of room.players.values()) {
      this.sendJson(p.ws, payload);
    }
  }

  startGame(hostWs) {
    const meta = this.socketMeta.get(hostWs);
    if (!meta || meta.role !== 'host') return;
    const room = this.rooms.get(meta.roomId);
    if (!room) return;

    const game = this.gameRegistry.get(room.selectedGameId);
    if (!game) return;

    room.phase = 'PLAYING';
    for (const p of room.players.values()) {
      p.state = {};
    }

    if (typeof game.serverHooks.onGameStart === 'function') {
      game.serverHooks.onGameStart(room);
    }

    const playersList = Array.from(room.players.values()).map((p) => ({
      slot: p.slot,
      id: p.id,
      nickname: p.nickname,
      color: p.color,
    }));

    const payload = {
      type: MSG.GAME_STARTED,
      game: game.manifest,
      players: playersList,
    };

    this.sendJson(room.hostWs, payload);
    for (const p of room.players.values()) {
      this.sendJson(p.ws, payload);
    }
  }

  returnToLobby(hostWs) {
    const meta = this.socketMeta.get(hostWs);
    if (!meta || meta.role !== 'host') return;
    const room = this.rooms.get(meta.roomId);
    if (!room) return;

    room.phase = 'LOBBY';
    const payload = { type: MSG.LOBBY_STATE, phase: 'LOBBY' };
    this.sendJson(room.hostWs, payload);
    for (const p of room.players.values()) {
      this.sendJson(p.ws, payload);
    }
  }

  /**
   * Ultra-low-latency binary input relay:
   * Phone -> [BIN_OP.INPUT, actionCode, pressed]
   * Server validates (e.g. cooldown) -> Host receives [BIN_OP.PLAYER_INPUT, playerSlot, actionCode, pressed]
   */
  handleBinaryInput(playerWs, data) {
    const meta = this.socketMeta.get(playerWs);
    if (!meta || meta.role !== 'player') return;

    const room = this.rooms.get(meta.roomId);
    if (!room || room.phase !== 'PLAYING') return;

    const player = room.players.get(meta.slot);
    if (!player) return;

    const actionCode = data[1];
    const pressed = data[2] ? 1 : 0;

    const game = this.gameRegistry.get(room.selectedGameId);
    if (game?.serverHooks?.validateInput) {
      const allowed = game.serverHooks.validateInput(player, actionCode, pressed);
      if (!allowed) return;
    }

    if (room.hostWs && room.hostWs.readyState === 1) {
      room.hostWs.send(encodeHostInput(player.slot, actionCode, pressed), { binary: true });
    }
  }

  handleDisconnect(ws) {
    const meta = this.socketMeta.get(ws);
    if (!meta) return;

    const room = this.rooms.get(meta.roomId);
    if (!room) return;

    if (meta.role === 'host') {
      for (const p of room.players.values()) {
        this.sendJson(p.ws, { type: MSG.HOST_DISCONNECTED });
      }
      this.rooms.delete(meta.roomId);
      console.log(`[RoomManager] Room ${meta.roomId} closed (host disconnected).`);
    } else if (meta.role === 'player') {
      const player = room.players.get(meta.slot);
      if (player) {
        room.players.delete(meta.slot);
        this.sendJson(room.hostWs, {
          type: MSG.PLAYER_LEFT,
          player: { slot: player.slot, id: player.id, nickname: player.nickname },
        });
      }
    }
  }
}
