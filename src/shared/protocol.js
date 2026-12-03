/**
 * Shared Low-Latency Protocol (Node.js + Browser ESM)
 *
 * - Control/Lifecycle events use JSON (infrequent).
 * - Real-time gameplay inputs & emotes use 2-4 byte Binary Uint8Array frames
 *   to eliminate JSON.stringify / JSON.parse overhead on every button press.
 */

export const BIN_OP = {
  INPUT: 0x01,        // Phone -> Server: [BIN_OP.INPUT, actionCode, state(0|1)]
  PLAYER_INPUT: 0x02, // Server -> Host: [BIN_OP.PLAYER_INPUT, playerSlot, actionCode, state(0|1)]
  EMOTE: 0x03,        // Phone -> Server: [BIN_OP.EMOTE, emoteId]
  PLAYER_EMOTE: 0x04, // Server -> Host: [BIN_OP.PLAYER_EMOTE, playerSlot, emoteId]
};

export const EMOTES = ['😂', '😭', '🔥', '👏', '😈', '😎', '😜', '😡', '😱', '👋'];

export const ACTION = {
  LEFT: 1,
  RIGHT: 2,
  UP: 3,
  DOWN: 4,
  JUMP: 5,
  ACTION: 6,
  TOGGLE_GRAVITY: 7,
  TOKEN_0: 8,
  TOKEN_1: 9,
  TOKEN_2: 10,
  TOKEN_3: 11,
  REMATCH: 12,
};

export const ACTION_BY_NAME = {
  LEFT: ACTION.LEFT,
  RIGHT: ACTION.RIGHT,
  UP: ACTION.UP,
  DOWN: ACTION.DOWN,
  JUMP: ACTION.JUMP,
  ACTION: ACTION.ACTION,
  TOGGLE_GRAVITY: ACTION.TOGGLE_GRAVITY,
  TOKEN_0: ACTION.TOKEN_0,
  TOKEN_1: ACTION.TOKEN_1,
  TOKEN_2: ACTION.TOKEN_2,
  TOKEN_3: ACTION.TOKEN_3,
  REMATCH: ACTION.REMATCH,
};

export const NAME_BY_ACTION = Object.fromEntries(
  Object.entries(ACTION_BY_NAME).map(([k, v]) => [v, k])
);

export const MSG = {
  // Host or Leader (P1) -> Server
  CREATE_ROOM: 'CREATE_ROOM',
  SELECT_GAME: 'SELECT_GAME',
  START_GAME: 'START_GAME',
  RETURN_TO_LOBBY: 'RETURN_TO_LOBBY',
  KICK_PLAYER: 'KICK_PLAYER',
  TRANSFER_LEADER: 'TRANSFER_LEADER',

  // Server -> Host
  ROOM_CREATED: 'ROOM_CREATED',
  PLAYER_JOINED: 'PLAYER_JOINED',
  PLAYER_LEFT: 'PLAYER_LEFT',
  PLAYER_OFFLINE: 'PLAYER_OFFLINE',
  PLAYER_RECONNECTED: 'PLAYER_RECONNECTED',

  // Phone -> Server
  JOIN_ROOM: 'JOIN_ROOM',

  // Server -> Phone
  JOIN_OK: 'JOIN_OK',
  JOIN_ERROR: 'JOIN_ERROR',
  HOST_DISCONNECTED: 'HOST_DISCONNECTED',
  KICKED: 'KICKED',
  LEADER_CHANGED: 'LEADER_CHANGED',

  // 2-Way State Sync: Host <-> Specific Phone
  HOST_TO_PLAYER: 'HOST_TO_PLAYER',
  HOST_STATE: 'HOST_STATE',
  PLAYER_TO_HOST: 'PLAYER_TO_HOST',
  PLAYER_ACTION: 'PLAYER_ACTION',

  // Server -> Both
  GAME_SELECTED: 'GAME_SELECTED',
  GAME_STARTED: 'GAME_STARTED',
  LOBBY_STATE: 'LOBBY_STATE',
};

export function encodeClientInput(actionCode, pressed = 1) {
  const buf = new Uint8Array(3);
  buf[0] = BIN_OP.INPUT;
  buf[1] = actionCode & 0xff;
  buf[2] = pressed ? 1 : 0;
  return buf;
}

export function encodeHostInput(playerSlot, actionCode, pressed = 1) {
  const buf = new Uint8Array(4);
  buf[0] = BIN_OP.PLAYER_INPUT;
  buf[1] = playerSlot & 0xff;
  buf[2] = actionCode & 0xff;
  buf[3] = pressed ? 1 : 0;
  return buf;
}

export function encodeClientEmote(emoteId) {
  const buf = new Uint8Array(2);
  buf[0] = BIN_OP.EMOTE;
  buf[1] = emoteId & 0xff;
  return buf;
}

export function encodeHostEmote(playerSlot, emoteId) {
  const buf = new Uint8Array(3);
  buf[0] = BIN_OP.PLAYER_EMOTE;
  buf[1] = playerSlot & 0xff;
  buf[2] = emoteId & 0xff;
  return buf;
}
