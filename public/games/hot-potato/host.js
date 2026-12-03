import { ACTION } from '/shared/protocol.js';
import { renderNeoArcadeTitleScreen } from '/core/gameBranding.js';

const SEAT_COLORS = ['#22d3ee', '#f43f5e', '#a3e635', '#facc15', '#e879f9', '#fb923c', '#38bdf8', '#34d399'];

export default class HotPotatoHost {
  constructor(canvas, ctx, initialPlayers, engineApi) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
    this.engineApi = engineApi || {};

    this.animTime = 0;
    this.players = [];
    this.bombHolderIdx = 0;
    this.fuseTotal = 9;
    this.fuseTimer = 9;
    this.tickAccum = 0;
    this.passCount = 0;
    this.phase = 'MAIN_MENU'; // MAIN_MENU | PLAYING | ROUND_BOOM | GAME_OVER
    this.boomTimer = 0;
    this.boomPos = { x: this.width / 2, y: this.height / 2 };
    this.particles = [];
    this.confetti = [];
    this.emotes = new Map();
    this.ticker = 'Oper bom secepat mungkin!';
    this.winner = null;
    this._reportedMatchResult = false;

    this.setupRoster(initialPlayers);
    this.syncAllPhones();
  }

  getLeaderSlot() {
    if (this.engineApi?.getLeaderSlot) return this.engineApi.getLeaderSlot();
    const firstHuman = this.players.find((p) => !p.isBot);
    return firstHuman ? firstHuman.slot : 0;
  }

  setupRoster(initialPlayers) {
    const sorted = [...(initialPlayers || [])].sort((a, b) => a.slot - b.slot).slice(0, 8);
    this.players = sorted.map((p, idx) => ({
      idx,
      slot: p.slot,
      nickname: p.nickname || `P${p.slot + 1}`,
      color: p.color || SEAT_COLORS[idx % SEAT_COLORS.length],
      isBot: false,
      lives: 3,
      eliminated: false,
      botDelay: 0.9,
      passes: 0,
    }));

    // If solo, add 3 quick bots so 1 player can enjoy Hot Potato too
    let botIdx = 1;
    while (this.players.length < 3) {
      const idx = this.players.length;
      this.players.push({
        idx,
        slot: null,
        nickname: `Bot ${botIdx++}`,
        color: SEAT_COLORS[idx % SEAT_COLORS.length],
        isBot: true,
        lives: 3,
        eliminated: false,
        botDelay: 0.8 + Math.random() * 0.7,
        passes: 0,
      });
    }
  }

  onPlayerJoined(player) {
    if (this.players.length >= 8) return;
    if (this.players.some((p) => p.slot === player.slot)) return;
    const idx = this.players.length;
    this.players.push({
      idx,
      slot: player.slot,
      nickname: player.nickname,
      color: player.color || SEAT_COLORS[idx % SEAT_COLORS.length],
      isBot: false,
      lives: 3,
      eliminated: false,
      botDelay: 0.9,
      passes: 0,
    });
    this.syncAllPhones();
  }

  onPlayerLeft(playerSlot) {
    const p = this.players.find((x) => x.slot === playerSlot);
    if (p) {
      p.isBot = true;
      p.slot = null;
      p.nickname = `Bot (${p.nickname.slice(0, 8)})`;
      this.syncAllPhones();
    }
  }

  onEmote(playerSlot, emoji) {
    const p = this.players.find((x) => x.slot === playerSlot);
    if (p) this.emotes.set(p.idx, { emoji, timer: 2.0 });
  }

  startNewRound() {
    const alive = this.players.filter((p) => !p.eliminated);
    if (alive.length <= 1) {
      this.finishMatch(alive[0] || this.players[0]);
      return;
    }

    const chosen = alive[Math.floor(Math.random() * alive.length)];
    this.bombHolderIdx = chosen.idx;
    this.fuseTotal = 6.5 + Math.random() * 5.0;
    this.fuseTimer = this.fuseTotal;
    this.tickAccum = 0;
    this.passCount = 0;
    this.phase = 'PLAYING';
    chosen.botDelay = 0.7 + Math.random() * 0.6;
    this.ticker = `💣 Bom mulai di tangan ${chosen.nickname}! Cepat oper!`;
    this.engineApi?.sfx?.powerup?.();
    this.syncAllPhones({ [chosen.slot]: 80 });
  }

  finishMatch(winner) {
    this.winner = winner;
    this.phase = 'GAME_OVER';
    this.ticker = `🏆 ${winner?.nickname || 'Juara'} bertahan paling akhir!`;
    this.engineApi?.sfx?.victory?.();
    if (!this._reportedMatchResult) {
      this._reportedMatchResult = true;
      const standings = [...this.players]
        .sort((a, b) => {
          if (a === winner) return -1;
          if (b === winner) return 1;
          if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
          return b.lives - a.lives || b.passes - a.passes;
        })
        .filter((p) => !p.isBot && Number.isInteger(p.slot))
        .map((p) => ({ slot: p.slot }));
      this.engineApi?.reportMatchResult?.(standings);
    }
    const cols = ['#fbbf24', '#22d3ee', '#f43f5e', '#a3e635', '#e879f9', '#ffffff'];
    this.confetti = Array.from({ length: 70 }, () => ({
      x: Math.random() * this.width,
      y: -Math.random() * this.height * 0.5,
      vx: (Math.random() - 0.5) * 100,
      vy: 90 + Math.random() * 140,
      size: 6 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 6,
      color: cols[Math.floor(Math.random() * cols.length)],
    }));
    this.syncAllPhones();
  }

  getNodeCoords(idx) {
    const n = Math.max(1, this.players.length);
    const angle = (idx / n) * Math.PI * 2 - Math.PI / 2;
    const rx = 310;
    const ry = 205;
    return {
      x: this.width / 2 + Math.cos(angle) * rx,
      y: this.height / 2 + 25 + Math.sin(angle) * ry,
    };
  }

  passBomb(fromIdx, targetIdx = null) {
    if (this.phase !== 'PLAYING' || fromIdx !== this.bombHolderIdx) return;
    const alive = this.players.filter((p) => !p.eliminated && p.idx !== fromIdx);
    if (alive.length === 0) return;

    let target = null;
    if (targetIdx !== null) {
      target = alive.find((p) => p.idx === targetIdx) || null;
    }
    if (!target) {
      // Clockwise next alive player
      for (let step = 1; step <= this.players.length; step++) {
        const candidate = this.players[(fromIdx + step) % this.players.length];
        if (!candidate.eliminated && candidate.idx !== fromIdx) {
          target = candidate;
          break;
        }
      }
    }
    if (!target) return;

    const giver = this.players[fromIdx];
    giver.passes += 1;
    this.bombHolderIdx = target.idx;
    this.passCount += 1;
    target.botDelay = 0.55 + Math.random() * 0.65;

    this.engineApi?.sfx?.step?.();
    this.ticker = `💨 ${giver.nickname} lempar bom ke ${target.nickname}!`;
    const vib = target.slot !== null ? { [target.slot]: 65 } : {};
    this.syncAllPhones(vib);
  }

  onInput(playerSlot, actionCode, pressed) {
    if (!pressed) return;
    if (this.phase === 'MAIN_MENU' && actionCode === ACTION.ACTION && playerSlot === this.getLeaderSlot()) {
      this.startNewRound();
      return;
    }
    if (this.phase === 'GAME_OVER' && actionCode === ACTION.REMATCH && playerSlot === this.getLeaderSlot()) {
      this._reportedMatchResult = false;
      this.players.forEach((p) => {
        p.lives = 3;
        p.eliminated = false;
        p.passes = 0;
      });
      this.confetti = [];
      this.startNewRound();
      return;
    }

    if (this.phase === 'PLAYING' && actionCode === ACTION.ACTION) {
      const p = this.players.find((x) => x.slot === playerSlot);
      if (p) this.passBomb(p.idx, null);
    }
  }

  onPlayerAction(playerSlot, payload) {
    if (!payload?.kind) return;
    if (payload.kind === 'START_MATCH' && this.phase === 'MAIN_MENU' && playerSlot === this.getLeaderSlot()) {
      this.startNewRound();
    } else if (payload.kind === 'PASS_BOMB' && this.phase === 'PLAYING') {
      const p = this.players.find((x) => x.slot === playerSlot);
      if (p) this.passBomb(p.idx, Number(payload.targetIdx));
    } else if (payload.kind === 'REMATCH' && playerSlot === this.getLeaderSlot()) {
      this._reportedMatchResult = false;
      this.players.forEach((p) => {
        p.lives = 3;
        p.eliminated = false;
        p.passes = 0;
      });
      this.confetti = [];
      this.startNewRound();
    }
  }

  explodeBomb() {
    const victim = this.players[this.bombHolderIdx];
    if (!victim) return;

    victim.lives -= 1;
    if (victim.lives <= 0) victim.eliminated = true;
    this.boomPos = this.getNodeCoords(victim.idx);
    this.engineApi?.sfx?.bombExplode?.();

    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const spd = 90 + Math.random() * 210;
      this.particles.push({
        x: this.boomPos.x,
        y: this.boomPos.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.65,
        maxLife: 0.65,
        color: i % 2 === 0 ? '#f43f5e' : '#fbbf24',
      });
    }

    this.phase = 'ROUND_BOOM';
    this.boomTimer = 2.1;
    this.ticker = victim.eliminated
      ? `💀 DUAR!! ${victim.nickname} KEHABISAN NYAWA!`
      : `💥 DUAR!! ${victim.nickname} kena ledakan! (Sisa ${victim.lives} ❤️)`;

    const vib = victim.slot !== null ? { [victim.slot]: 260 } : {};
    this.syncAllPhones(vib);
  }

  update(dt) {
    this.animTime += dt;

    for (const cf of this.confetti) {
      cf.x += cf.vx * dt;
      cf.y += cf.vy * dt;
      cf.rot += cf.vRot * dt;
      if (cf.y > this.height + 20) {
        cf.y = -15;
        cf.x = Math.random() * this.width;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (const [idx, em] of this.emotes.entries()) {
      em.timer -= dt;
      if (em.timer <= 0) this.emotes.delete(idx);
    }

    if (this.phase === 'ROUND_BOOM') {
      this.boomTimer -= dt;
      if (this.boomTimer <= 0) {
        this.startNewRound();
      }
      return;
    }

    if (this.phase !== 'PLAYING') return;

    this.fuseTimer -= dt;
    const urgency = 1 - Math.max(0, this.fuseTimer / this.fuseTotal);
    const tickInterval = Math.max(0.14, 0.58 - urgency * 0.44);
    this.tickAccum += dt;
    if (this.tickAccum >= tickInterval) {
      this.tickAccum = 0;
      this.engineApi?.sfx?.tick?.();
    }

    const holder = this.players[this.bombHolderIdx];
    if (holder && holder.isBot && !holder.eliminated) {
      holder.botDelay -= dt;
      if (holder.botDelay <= 0) {
        const aliveOthers = this.players.filter((p) => !p.eliminated && p.idx !== holder.idx);
        const pick = aliveOthers[Math.floor(Math.random() * aliveOthers.length)];
        this.passBomb(holder.idx, pick ? pick.idx : null);
      }
    }

    if (this.fuseTimer <= 0) {
      this.explodeBomb();
    }
  }

  syncAllPhones(vibrateMap = {}) {
    if (!this.engineApi?.sendToPlayer) return;
    const holder = this.players[this.bombHolderIdx];

    for (const p of this.players) {
      if (p.slot === null) continue;
      const targets = this.players
        .filter((o) => !o.eliminated && o.idx !== p.idx)
        .map((o) => ({ idx: o.idx, nickname: o.nickname, color: o.color, lives: o.lives }));

      this.engineApi.sendToPlayer(
        p.slot,
        {
          phase: this.phase,
          myIdx: p.idx,
          myColor: p.color,
          myLives: p.lives,
          eliminated: p.eliminated,
          hasBomb: this.phase === 'PLAYING' && this.bombHolderIdx === p.idx,
          holderName: holder?.nickname || '',
          targets,
          winnerSlot: this.winner?.slot ?? null,
          winnerName: this.winner?.nickname || '',
        },
        vibrateMap[p.slot] || 0
      );
    }
  }

  render() {
    const { ctx, width, height } = this;
    if (this.phase === 'MAIN_MENU') {
      renderNeoArcadeTitleScreen(ctx, width, height, 'hot-potato', {
        animTime: this.animTime,
        players: this.players.map((p) => ({
          slot: p.slot,
          emoteKey: p.idx,
          nickname: p.nickname,
          color: p.color,
        })),
        emotes: this.emotes,
      });
      return;
    }

    const grad = ctx.createRadialGradient(width / 2, height / 2, 40, width / 2, height / 2, 720);
    grad.addColorStop(0, '#1e1b4b');
    grad.addColorStop(1, '#070b14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Header
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 32px sans-serif';
    ctx.fillText('💣 OPER BOM (HOT POTATO 8P)', width / 2, 46);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 17px sans-serif';
    ctx.fillText(this.ticker, width / 2, 86);

    // Connecting ring
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(width / 2, height / 2 + 25, 310, 205, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Draw player nodes around circle
    for (const p of this.players) {
      const pos = this.getNodeCoords(p.idx);
      const isHolder = this.phase === 'PLAYING' && this.bombHolderIdx === p.idx;

      ctx.globalAlpha = p.eliminated ? 0.3 : 1;
      if (isHolder) {
        const pulse = 58 + Math.sin(this.animTime * 18) * 8;
        ctx.fillStyle = 'rgba(244, 63, 94, 0.32)';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isHolder ? '#f43f5e' : p.color;
      ctx.lineWidth = isHolder ? 5 : 3;
      ctx.stroke();

      ctx.fillStyle = p.color;
      ctx.font = '900 18px sans-serif';
      ctx.fillText(p.nickname.slice(0, 10), pos.x, pos.y - 68);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 16px sans-serif';
      ctx.fillText(p.eliminated ? '💀' : `${'❤️'.repeat(p.lives)}`, pos.x, pos.y + 62);

      if (isHolder) {
        const shake = Math.sin(this.animTime * 35) * 4;
        ctx.font = '42px sans-serif';
        ctx.fillText('💣', pos.x + shake, pos.y + 2);
      } else {
        ctx.fillStyle = p.color;
        ctx.font = '900 24px sans-serif';
        ctx.fillText(p.nickname.charAt(0).toUpperCase(), pos.x, pos.y + 2);
      }

      const em = this.emotes.get(p.idx);
      if (em) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(pos.x + 22, pos.y - 54, 42, 32, 16);
        ctx.fill();
        ctx.font = '20px sans-serif';
        ctx.fillText(em.emoji, pos.x + 43, pos.y - 38);
      }
      ctx.globalAlpha = 1;
    }

    // Center bomb urgency indicator
    if (this.phase === 'PLAYING') {
      const urgency = 1 - Math.max(0, this.fuseTimer / this.fuseTotal);
      ctx.fillStyle = urgency > 0.7 ? '#f43f5e' : '#fbbf24';
      ctx.font = '900 22px sans-serif';
      ctx.fillText(`🔥 OPER KE TEMAN! (${this.passCount}× Oper)`, width / 2, height / 2 + 25);
    }

    // Explosion particles
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Victory overlay + Confetti
    if (this.phase === 'GAME_OVER') {
      ctx.fillStyle = 'rgba(7, 11, 20, 0.8)';
      ctx.fillRect(0, 0, width, height);

      for (const cf of this.confetti) {
        ctx.save();
        ctx.translate(cf.x, cf.y);
        ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color;
        ctx.fillRect(-cf.size / 2, -cf.size / 3, cf.size, (cf.size * 2) / 3);
        ctx.restore();
      }

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(width / 2 - 280, height / 2 - 150, 560, 300, 28);
      ctx.fill();
      ctx.strokeStyle = this.winner?.color || '#fbbf24';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.font = '52px sans-serif';
      ctx.fillText('🏆', width / 2, height / 2 - 80);
      ctx.fillStyle = this.winner?.color || '#fbbf24';
      ctx.font = '900 32px sans-serif';
      ctx.fillText(`${this.winner?.nickname || 'Juara'} MENANG!`, width / 2, height / 2 - 15);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 16px sans-serif';
      ctx.fillText('Tekan MAIN LAGI di HP Player 1 untuk ronde baru', width / 2, height / 2 + 50);
    }
  }
}
