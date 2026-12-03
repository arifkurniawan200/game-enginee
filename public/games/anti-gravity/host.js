import { ACTION } from '/shared/protocol.js';
import { renderNeoArcadeTitleScreen } from '/core/gameBranding.js';

const GRAVITY_ACCEL = 1650;
const MOVE_SPEED = 360;
const MAX_FALL_SPEED = 850;
const PLAYER_SIZE = 34;
const CEILING_Y = 36;
const FLOOR_Y = 684;

export default class AntiGravityHost {
  constructor(canvas, ctx, initialPlayers, engineApi) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
    this.engineApi = engineApi || {};
    this.phase = 'MAIN_MENU'; // MAIN_MENU | PLAYING
    this.animTime = 0;
    this.entities = new Map();
    this.particles = [];
    this.emotes = new Map();

    this.platforms = [
      // Lower & Mid platforms
      { x: 180, y: 540, w: 220, h: 18 },
      { x: 540, y: 470, w: 200, h: 18 },
      { x: 880, y: 540, w: 220, h: 18 },
      // Upper & Ceiling platforms
      { x: 240, y: 180, w: 220, h: 18 },
      { x: 540, y: 240, w: 200, h: 18 },
      { x: 840, y: 180, w: 220, h: 18 },
    ];

    this.hazards = [
      // Floor spikes
      { x: 430, y: FLOOR_Y - 18, w: 80, h: 18, dir: 'up' },
      { x: 770, y: FLOOR_Y - 18, w: 80, h: 18, dir: 'up' },
      // Ceiling spikes
      { x: 470, y: CEILING_Y, w: 80, h: 18, dir: 'down' },
      { x: 740, y: CEILING_Y, w: 80, h: 18, dir: 'down' },
    ];

    for (const p of initialPlayers || []) {
      this.spawnPlayer(p);
    }
    this.syncAllPhones();
  }

  getLeaderSlot() {
    if (this.engineApi?.getLeaderSlot) return this.engineApi.getLeaderSlot();
    const first = Array.from(this.entities.values()).sort((a, b) => a.slot - b.slot)[0];
    return first ? first.slot : 0;
  }

  onLeaderChanged() {
    this.syncAllPhones();
  }

  syncAllPhones() {
    if (!this.engineApi?.sendToPlayer) return;
    for (const ent of this.entities.values()) {
      this.engineApi.sendToPlayer(ent.slot, {
        phase: this.phase,
        myColor: ent.color,
      });
    }
  }

  startMatch() {
    this.phase = 'PLAYING';
    this.engineApi?.sfx?.powerup?.();
    this.syncAllPhones();
  }

  spawnPlayer(p) {
    const startX = 140 + ((p.slot * 95) % (this.width - 280));
    this.entities.set(p.slot, {
      slot: p.slot,
      nickname: p.nickname,
      color: p.color,
      x: startX,
      y: FLOOR_Y - PLAYER_SIZE - 10,
      vx: 0,
      vy: 0,
      gravityDir: 1, // +1 = down, -1 = up
      left: false,
      right: false,
      respawnTimer: 0,
      flips: 0,
    });
  }

  onPlayerJoined(player) {
    if (!this.entities.has(player.slot)) {
      this.spawnPlayer(player);
      this.syncAllPhones();
    }
  }

  onPlayerLeft(slot) {
    this.entities.delete(slot);
  }

  onEmote(playerSlot, emoji) {
    this.emotes.set(playerSlot, { emoji, timer: 2.0 });
  }

  onPlayerAction(playerSlot, payload) {
    if (payload?.kind === 'START_MATCH' && this.phase === 'MAIN_MENU' && playerSlot === this.getLeaderSlot()) {
      this.startMatch();
    }
  }

  onInput(playerSlot, actionCode, pressed) {
    if (this.phase === 'MAIN_MENU') {
      if (pressed && playerSlot === this.getLeaderSlot() && (actionCode === ACTION.ACTION || actionCode === ACTION.TOGGLE_GRAVITY)) {
        this.startMatch();
      }
      return;
    }

    const ent = this.entities.get(playerSlot);
    if (!ent) return;

    if (actionCode === ACTION.LEFT) {
      ent.left = pressed;
    } else if (actionCode === ACTION.RIGHT) {
      ent.right = pressed;
    } else if (actionCode === ACTION.TOGGLE_GRAVITY && pressed) {
      ent.gravityDir *= -1;
      ent.vy *= 0.25; // Crisp momentum reversal
      ent.flips += 1;
      this.engineApi?.sfx?.jump?.();
      this.spawnBurst(ent.x + PLAYER_SIZE / 2, ent.y + PLAYER_SIZE / 2, ent.color);
    }
  }

  spawnBurst(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10;
      const speed = 90 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.35,
        maxLife: 0.35,
        color,
      });
    }
  }

  update(dt) {
    this.animTime += dt;
    for (const [slot, em] of this.emotes.entries()) {
      em.timer -= dt;
      if (em.timer <= 0) this.emotes.delete(slot);
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    if (this.phase === 'MAIN_MENU') return;

    // Update players
    for (const ent of this.entities.values()) {
      if (ent.respawnTimer > 0) {
        ent.respawnTimer -= dt;
        if (ent.respawnTimer <= 0) {
          ent.x = 140 + ((ent.slot * 95) % (this.width - 280));
          ent.y = FLOOR_Y - PLAYER_SIZE - 10;
          ent.vx = 0;
          ent.vy = 0;
          ent.gravityDir = 1;
        }
        continue;
      }

      // Horizontal movement
      const dirX = (ent.right ? 1 : 0) - (ent.left ? 1 : 0);
      ent.vx = dirX * MOVE_SPEED;
      ent.x += ent.vx * dt;

      if (ent.x < 16) ent.x = 16;
      if (ent.x + PLAYER_SIZE > this.width - 16) ent.x = this.width - 16 - PLAYER_SIZE;

      // Vertical Anti-Gravity physics
      ent.vy += ent.gravityDir * GRAVITY_ACCEL * dt;
      if (ent.vy > MAX_FALL_SPEED) ent.vy = MAX_FALL_SPEED;
      if (ent.vy < -MAX_FALL_SPEED) ent.vy = -MAX_FALL_SPEED;

      const prevY = ent.y;
      ent.y += ent.vy * dt;

      // Ceiling & Floor bounds
      if (ent.y < CEILING_Y) {
        ent.y = CEILING_Y;
        ent.vy = 0;
      } else if (ent.y + PLAYER_SIZE > FLOOR_Y) {
        ent.y = FLOOR_Y - PLAYER_SIZE;
        ent.vy = 0;
      }

      // Platform collisions (supports landing on top when gravity=1, or bottom when gravity=-1)
      for (const plat of this.platforms) {
        const overlapX = ent.x + PLAYER_SIZE > plat.x && ent.x < plat.x + plat.w;
        if (!overlapX) continue;

        if (ent.gravityDir > 0 && ent.vy >= 0) {
          if (prevY + PLAYER_SIZE <= plat.y + 4 && ent.y + PLAYER_SIZE >= plat.y) {
            ent.y = plat.y - PLAYER_SIZE;
            ent.vy = 0;
          }
        } else if (ent.gravityDir < 0 && ent.vy <= 0) {
          if (prevY >= plat.y + plat.h - 4 && ent.y <= plat.y + plat.h) {
            ent.y = plat.y + plat.h;
            ent.vy = 0;
          }
        }
      }

      // Hazard collision -> respawn
      for (const hz of this.hazards) {
        if (
          ent.x + PLAYER_SIZE > hz.x + 4 &&
          ent.x < hz.x + hz.w - 4 &&
          ent.y + PLAYER_SIZE > hz.y + 2 &&
          ent.y < hz.y + hz.h - 2
        ) {
          this.spawnBurst(ent.x + PLAYER_SIZE / 2, ent.y + PLAYER_SIZE / 2, '#f43f5e');
          ent.respawnTimer = 0.7;
          break;
        }
      }
    }
  }

  render() {
    const { ctx, width, height } = this;

    // Background
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, width, height);

    if (this.phase === 'MAIN_MENU') {
      const players = Array.from(this.entities.values()).map((e) => ({
        slot: e.slot,
        emoteKey: e.slot,
        nickname: e.nickname,
        color: e.color,
      }));
      renderNeoArcadeTitleScreen(ctx, width, height, 'anti-gravity', {
        animTime: this.animTime,
        players,
        emotes: this.emotes,
      });
      return;
    }

    // Subtle grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, CEILING_Y);
      ctx.lineTo(x, FLOOR_Y);
      ctx.stroke();
    }
    for (let y = CEILING_Y; y <= FLOOR_Y; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Ceiling & Floor
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, width, CEILING_Y);
    ctx.fillRect(0, FLOOR_Y, width, height - FLOOR_Y);

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, CEILING_Y - 3, width, 3);
    ctx.fillRect(0, FLOOR_Y, width, 3);

    // Platforms
    for (const plat of this.platforms) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(plat.x, plat.y, plat.w, 3);
      ctx.fillRect(plat.x, plat.y + plat.h - 3, plat.w, 3);
    }

    // Hazards (Spikes)
    ctx.fillStyle = '#f43f5e';
    for (const hz of this.hazards) {
      const spikes = 4;
      const sw = hz.w / spikes;
      for (let i = 0; i < spikes; i++) {
        const sx = hz.x + i * sw;
        ctx.beginPath();
        if (hz.dir === 'up') {
          ctx.moveTo(sx, hz.y + hz.h);
          ctx.lineTo(sx + sw / 2, hz.y);
          ctx.lineTo(sx + sw, hz.y + hz.h);
        } else {
          ctx.moveTo(sx, hz.y);
          ctx.lineTo(sx + sw / 2, hz.y + hz.h);
          ctx.lineTo(sx + sw, hz.y);
        }
        ctx.closePath();
        ctx.fill();
      }
    }

    // Particles
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Players
    for (const ent of this.entities.values()) {
      if (ent.respawnTimer > 0) continue;

      ctx.fillStyle = ent.color;
      ctx.beginPath();
      ctx.roundRect(ent.x, ent.y, PLAYER_SIZE, PLAYER_SIZE, 8);
      ctx.fill();

      // Gravity direction arrow inside player
      ctx.fillStyle = '#090d16';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        ent.gravityDir > 0 ? '▼' : '▲',
        ent.x + PLAYER_SIZE / 2,
        ent.y + PLAYER_SIZE / 2 + 1
      );

      // Nickname label
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px sans-serif';
      const labelY = ent.gravityDir > 0 ? ent.y - 12 : ent.y + PLAYER_SIZE + 14;
      ctx.fillText(ent.nickname, ent.x + PLAYER_SIZE / 2, labelY);
    }
  }
}
