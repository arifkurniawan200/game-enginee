import { ACTION } from '../../src/shared/protocol.js';

const GRAVITY_COOLDOWN_MS = 500;

export function onGameStart(room) {
  for (const player of room.players.values()) {
    player.state.lastGravityAt = 0;
  }
}

export function validateInput(player, actionCode, pressed) {
  if (actionCode === ACTION.TOGGLE_GRAVITY) {
    if (!pressed) return false; // Trigger on pointerdown only
    const now = performance.now();
    const last = player.state.lastGravityAt || 0;
    if (now - last < GRAVITY_COOLDOWN_MS) {
      return false;
    }
    player.state.lastGravityAt = now;
  }
  return true;
}
