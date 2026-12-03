import crypto from 'node:crypto';
import { MAX_PLAYERS_PER_ROOM, ROOM_ID_LENGTH } from '../config.js';
import { EMOTES, MSG, encodeHostEmote, encodeHostInput } from '../shared/protocol.js';

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PLAYER_COLORS = [
  '#22d3ee', // Cyan (P1)
  '#f43f5e', // Rose (P2)
  '#a3e635', // Lime (P3)
  '#facc15', // Yellow (P4)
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
  constructor(gameRegistry, { graceMs = 20000 } = {}) {
    this.gameRegistry = gameRegistry;
    this.graceMs = graceMs;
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

  getAuthorizedRoom(ws) {
    const meta = this.socketMeta.get(ws);
    if (!meta) return null;
    const room = this.rooms.get(meta.roomId);
    if (!room) return null;

    if (meta.role === 'host') return room;
    if (meta.role === 'player' && meta.slot === room.leaderSlot) return room;
    return null;
  }

  createRoom(hostWs, baseUrl) {
    const roomId = this.generateRoomId();
    const games = this.gameRegistry.listManifests();
    const defaultGameId = games.find((g) => g.id === 'ludo')?.id || games[0]?.id || null;

    const room = {
      id: roomId,
      hostWs,
      players: new Map(), // slot -> { slot, id, nickname, color, ws, state, reconnectToken, disconnected, graceTimer, lastState }
      leaderSlot: null,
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

  joinRoom(playerWs, roomIdRaw, nicknameRaw, reconnectTokenRaw = null) {
    const roomId = String(roomIdRaw || '').trim().toUpperCase();
    const nickname = String(nicknameRaw || '').trim().slice(0, 16) || 'Player';
    const room = this.rooms.get(roomId);

    if (!room) {
      this.sendJson(playerWs, { type: MSG.JOIN_ERROR, error: 'Room tidak ditemukan.' });
      return;
    }

    const games = this.gameRegistry.listManifests();
    const game = this.gameRegistry.get(room.selectedGameId);

    // Check if returning player matches an existing reconnectToken in this room
    if (reconnectTokenRaw) {
      const existing = Array.from(room.players.values()).find(
        (p) => p.reconnectToken === reconnectTokenRaw
      );
      if (existing) {
        if (existing.graceTimer) {
          clearTimeout(existing.graceTimer);
          existing.graceTimer = null;
        }
        existing.disconnected = false;
        existing.ws = playerWs;
        this.socketMeta.set(playerWs, { role: 'player', roomId, slot: existing.slot });

        const isLeader = existing.slot === room.leaderSlot;
        this.sendJson(playerWs, {
          type: MSG.JOIN_OK,
          roomId,
          reconnectToken: existing.reconnectToken,
          player: {
            slot: existing.slot,
            id: existing.id,
            nickname: existing.nickname,
            color: existing.color,
            isLeader,
          },
          phase: room.phase,
          game: game?.manifest || null,
          games,
          lastHostState: room.phase === 'PLAYING' ? existing.lastState : null,
        });

        this.sendJson(room.hostWs, {
          type: MSG.PLAYER_RECONNECTED,
          player: {
            slot: existing.slot,
            id: existing.id,
            nickname: existing.nickname,
            color: existing.color,
            isLeader,
          },
        });
        return;
      }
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

    if (room.leaderSlot === null) {
      room.leaderSlot = slot;
    }
    const isLeader = slot === room.leaderSlot;

    const player = {
      slot,
      id: `p${slot}`,
      nickname,
      color: PLAYER_COLORS[slot % PLAYER_COLORS.length],
      ws: playerWs,
      state: {},
      reconnectToken: crypto.randomUUID(),
      disconnected: false,
      graceTimer: null,
      lastState: null,
    };

    room.players.set(slot, player);
    this.socketMeta.set(playerWs, { role: 'player', roomId, slot });

    this.sendJson(playerWs, {
      type: MSG.JOIN_OK,
      roomId,
      reconnectToken: player.reconnectToken,
      player: {
        slot: player.slot,
        id: player.id,
        nickname: player.nickname,
        color: player.color,
        isLeader,
      },
      phase: room.phase,
      game: game?.manifest || null,
      games,
    });

    this.sendJson(room.hostWs, {
      type: MSG.PLAYER_JOINED,
      player: {
        slot: player.slot,
        id: player.id,
        nickname: player.nickname,
        color: player.color,
        isLeader,
      },
    });
  }

  selectGame(ws, gameId) {
    const room = this.getAuthorizedRoom(ws);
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

  startGame(ws) {
    const room = this.getAuthorizedRoom(ws);
    if (!room) return;

    const game = this.gameRegistry.get(room.selectedGameId);
    if (!game) return;

    const minPlayers = game.manifest.minPlayers ?? 1;
    if (room.players.size < minPlayers) return;

    room.phase = 'PLAYING';
    for (const p of room.players.values()) {
      p.state = {};
      p.lastState = null;
    }

    if (typeof game.serverHooks.onGameStart === 'function') {
      game.serverHooks.onGameStart(room);
    }

    const playersList = Array.from(room.players.values()).map((p) => ({
      slot: p.slot,
      id: p.id,
      nickname: p.nickname,
      color: p.color,
      isLeader: p.slot === room.leaderSlot,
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

  returnToLobby(ws) {
    const room = this.getAuthorizedRoom(ws);
    if (!room) return;

    room.phase = 'LOBBY';
    const payload = { type: MSG.LOBBY_STATE, phase: 'LOBBY' };
    this.sendJson(room.hostWs, payload);
    for (const p of room.players.values()) {
      p.lastState = null;
      this.sendJson(p.ws, payload);
    }
  }

  relayHostToPlayer(hostWs, msg) {
    const meta = this.socketMeta.get(hostWs);
    if (!meta || meta.role !== 'host') return;
    const room = this.rooms.get(meta.roomId);
    if (!room) return;

    const player = room.players.get(msg.targetSlot);
    if (!player) return;

    player.lastState = msg.state || {};
    if (player.disconnected) return;

    this.sendJson(player.ws, {
      type: MSG.HOST_STATE,
      state: msg.state || {},
      vibrateMs: Number(msg.vibrateMs) || 0,
    });
  }

  relayPlayerToHost(playerWs, msg) {
    const meta = this.socketMeta.get(playerWs);
    if (!meta || meta.role !== 'player') return;
    const room = this.rooms.get(meta.roomId);
    if (!room || room.phase !== 'PLAYING') return;

    // Optional nickname sync in room state if player edits name in game setup
    const payload = msg.payload || {};
    if (payload.kind === 'SET_NAME' && typeof payload.nickname === 'string') {
      const cleanName = payload.nickname.trim().slice(0, 16);
      if (cleanName) {
        const player = room.players.get(meta.slot);
        if (player) player.nickname = cleanName;
      }
    }

    this.sendJson(room.hostWs, {
      type: MSG.PLAYER_ACTION,
      fromSlot: meta.slot,
      payload,
    });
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

  /**
   * Instant binary emote relay (works in LOBBY and PLAYING)
   */
  handleBinaryEmote(playerWs, data) {
    const meta = this.socketMeta.get(playerWs);
    if (!meta || meta.role !== 'player') return;

    const room = this.rooms.get(meta.roomId);
    if (!room) return;

    const emoteId = data[1];
    if (emoteId >= EMOTES.length) return;

    if (room.hostWs && room.hostWs.readyState === 1) {
      room.hostWs.send(encodeHostEmote(meta.slot, emoteId), { binary: true });
    }
  }

  finalizePlayerLeave(room, slot) {
    const player = room.players.get(slot);
    if (!player) return;
    if (player.graceTimer) {
      clearTimeout(player.graceTimer);
      player.graceTimer = null;
    }
    room.players.delete(slot);

    // Promote next connected player to leader if current leader left
    if (room.leaderSlot === slot) {
      const nextLeader =
        Array.from(room.players.values())
          .filter((p) => !p.disconnected)
          .sort((a, b) => a.slot - b.slot)[0] ||
        Array.from(room.players.values()).sort((a, b) => a.slot - b.slot)[0];
      room.leaderSlot = nextLeader ? nextLeader.slot : null;
      if (nextLeader) {
        this.sendJson(nextLeader.ws, { type: MSG.LEADER_CHANGED, leaderSlot: nextLeader.slot });
        this.sendJson(room.hostWs, { type: MSG.LEADER_CHANGED, leaderSlot: nextLeader.slot });
      }
    }

    this.sendJson(room.hostWs, {
      type: MSG.PLAYER_LEFT,
      player: { slot: player.slot, id: player.id, nickname: player.nickname },
    });
  }

  kickPlayer(hostWs, targetSlot) {
    const meta = this.socketMeta.get(hostWs);
    if (!meta || meta.role !== 'host') return false;
    const room = this.rooms.get(meta.roomId);
    if (!room) return false;

    const slot = Number(targetSlot);
    const player = room.players.get(slot);
    if (!player) return false;

    if (player.ws) {
      this.sendJson(player.ws, { type: MSG.KICKED, reason: 'Dikeluarkan oleh Host.' });
      try {
        player.ws.close?.();
      } catch {
        // ignore
      }
    }
    this.finalizePlayerLeave(room, slot);
    return true;
  }

  transferLeader(hostWs, targetSlot) {
    const meta = this.socketMeta.get(hostWs);
    if (!meta || meta.role !== 'host') return false;
    const room = this.rooms.get(meta.roomId);
    if (!room) return false;

    const slot = Number(targetSlot);
    const target = room.players.get(slot);
    if (!target) return false;

    room.leaderSlot = slot;
    this.sendJson(room.hostWs, { type: MSG.LEADER_CHANGED, leaderSlot: slot });
    for (const p of room.players.values()) {
      this.sendJson(p.ws, { type: MSG.LEADER_CHANGED, leaderSlot: slot });
    }
    return true;
  }

  handleDisconnect(ws) {
    const meta = this.socketMeta.get(ws);
    if (!meta) return;

    const room = this.rooms.get(meta.roomId);
    if (!room) return;

    if (meta.role === 'host') {
      for (const p of room.players.values()) {
        if (p.graceTimer) {
          clearTimeout(p.graceTimer);
          p.graceTimer = null;
        }
        this.sendJson(p.ws, { type: MSG.HOST_DISCONNECTED });
      }
      this.rooms.delete(meta.roomId);
      console.log(`[RoomManager] Room ${meta.roomId} closed (host disconnected).`);
    } else if (meta.role === 'player') {
      const player = room.players.get(meta.slot);
      if (!player || player.ws !== ws) return;

      player.disconnected = true;
      player.ws = null;

      this.sendJson(room.hostWs, {
        type: MSG.PLAYER_OFFLINE,
        slot: player.slot,
        player: { slot: player.slot, id: player.id, nickname: player.nickname },
      });

      if (this.graceMs <= 0) {
        this.finalizePlayerLeave(room, meta.slot);
        return;
      }

      player.graceTimer = setTimeout(() => {
        if (!this.rooms.has(meta.roomId)) return;
        this.finalizePlayerLeave(room, meta.slot);
      }, this.graceMs);
    }
  }
}

