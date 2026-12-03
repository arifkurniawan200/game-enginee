/**
 * Shared Low-Latency Protocol (Node.js + Browser ESM)
 *
 * - Control/Lifecycle events use JSON (infrequent).
 * - Real-time gameplay inputs use 3-4 byte Binary Uint8Array frames
 *   to eliminate JSON.stringify / JSON.parse overhead on every button press.
 */

export const BIN_OP = {
  INPUT: 0x01,        // Phone -> Server: [BIN_OP.INPUT, actionCode, state(0|1)]
  PLAYER_INPUT: 0x02, // Server -> Host: [BIN_OP.PLAYER_INPUT, playerSlot, actionCode, state(0|1)]
};

export const ACTION = {
  LEFT: 1,
  RIGHT: 2,
  UP: 3,
  DOWN: 4,
  JUMP: 5,
  ACTION: 6,
  TOGGLE_GRAVITY: 7,
};

export const ACTION_BY_NAME = {
  LEFT: ACTION.LEFT,
  RIGHT: ACTION.RIGHT,
  UP: ACTION.UP,
  DOWN: ACTION.DOWN,
  JUMP: ACTION.JUMP,
  ACTION: ACTION.ACTION,
  TOGGLE_GRAVITY: ACTION.TOGGLE_GRAVITY,
};

export const NAME_BY_ACTION = Object.fromEntries(
  Object.entries(ACTION_BY_NAME).map(([k, v]) => [v, k])
);

export const MSG = {
  // Host -> Server
  CREATE_ROOM: 'CREATE_ROOM',
  SELECT_GAME: 'SELECT_GAME',
  START_GAME: 'START_GAME',
  RETURN_TO_LOBBY: 'RETURN_TO_LOBBY',

  // Server -> Host
  ROOM_CREATED: 'ROOM_CREATED',
  PLAYER_JOINED: 'PLAYER_JOINED',
  PLAYER_LEFT: 'PLAYER_LEFT',

  // Phone -> Server
  JOIN_ROOM: 'JOIN_ROOM',

  // Server -> Phone
  JOIN_OK: 'JOIN_OK',
  JOIN_ERROR: 'JOIN_ERROR',
  HOST_DISCONNECTED: 'HOST_DISCONNECTED',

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
