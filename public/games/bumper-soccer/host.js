import { ACTION } from '/shared/protocol.js';
import { renderNeoArcadeTitleScreen } from '/core/gameBranding.js';

const TEAM_COLOR = ['#22d3ee', '#f43f5e']; // 0 = Cyan Left, 1 = Rose Right

export default class BumperSoccerHost {
  constructor(canvas, ctx, initialPlayers, engineApi) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
    this.engineApi = engineApi || {};

    this.animTime = 0;
    this.pitch = { x: 80, y: 86, w: 1120, h: 576 };
    this.goalHalfH = 104;
    this.players = [];
    this.scores = [0, 0];
    this.matchClock = 75;
    this.phase = 'MAIN_MENU'; // MAIN_MENU | PLAYING | GOAL_FREEZE | GAME_OVER
    this.goalFreezeTimer = 0;
    this.particles = [];
    this.confetti = [];
    this.emotes = new Map();
    this.ticker = '⚽ Tim Biru vs Tim Merah! Tahan arah & tekan TENDANG!';
    this._reportedMatchResult = false;
    this.hudSyncAccum = 0;

    this.ball = { x: this.width / 2, y: this.height / 2 + 12, vx: 0, vy: 0, r: 20 };

    this.setupRoster(initialPlayers);
    this.resetPositions();
    this.syncAllPhones();
  }

  getLeaderSlot() {
    if (this.engineApi?.getLeaderSlot) return this.engineApi.getLeaderSlot();
    const first = this.players.find((p) => !p.isBot);
    return first ? first.slot : 0;
  }

  setupRoster(initialPlayers) {
    const sorted = [...(initialPlayers || [])].sort((a, b) => a.slot - b.slot).slice(0, 8);
    this.players = sorted.map((p, idx) => {
      const team = idx % 2;
      return {
        idx,
        slot: p.slot,
        nickname: p.nickname || `P${p.slot + 1}`,
        team,
        color: TEAM_COLOR[team],
        isBot: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        r: 24,
        left: false,
        right: false,
        up: false,
        down: false,
        dashTimer: 0,
        dashCd: 0,
        goals: 0,
      };
    });

    let botNum = 1;
    while (this.players.length < 4) {
      const idx = this.players.length;
      const team = idx % 2;
      this.players.push({
        idx,
        slot: null,
        nickname: `Bot ${botNum++}`,
        team,
        color: TEAM_COLOR[team],
        isBot: true,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        r: 24,
        left: false,
        right: false,
        up: false,
        down: false,
        dashTimer: 0,
        dashCd: 0,
        goals: 0,
      });
    }
  }

  onPlayerJoined(player) {
    if (this.players.length >= 8 || this.players.some((p) => p.slot === player.slot)) return;
    const idx = this.players.length;
    const team = idx % 2;
    this.players.push({
      idx,
      slot: player.slot,
      nickname: player.nickname,
      team,
      color: TEAM_COLOR[team],
      isBot: false,
      x: this.width / 2 + (team === 0 ? -180 : 180),
      y: this.height / 2,
      vx: 0,
      vy: 0,
      r: 24,
      left: false,
      right: false,
      up: false,
      down: false,
      dashTimer: 0,
      dashCd: 0,
      goals: 0,
    });
    this.syncAllPhones();
  }

  onPlayerLeft(playerSlot) {
    const p = this.players.find((x) => x.slot === playerSlot);
    if (p) {
      p.isBot = true;
      p.slot = null;
      p.nickname = `Bot (${p.nickname.slice(0, 7)})`;
      this.syncAllPhones();
    }
  }

  onEmote(playerSlot, emoji) {
    const p = this.players.find((x) => x.slot === playerSlot);
    if (p) this.emotes.set(p.idx, { emoji, timer: 2.0 });
  }

  resetPositions() {
    const cy = this.pitch.y + this.pitch.h / 2;
    this.ball.x = this.pitch.x + this.pitch.w / 2;
    this.ball.y = cy;
    this.ball.vx = 0;
    this.ball.vy = 0;

    let count0 = 0;
    let count1 = 0;
    for (const p of this.players) {
      const slotOnSide = p.team === 0 ? count0++ : count1++;
      p.x = p.team === 0 ? this.pitch.x + 240 - slotOnSide * 42 : this.pitch.x + this.pitch.w - 240 + slotOnSide * 42;
      p.y = cy + (slotOnSide % 2 === 0 ? -72 : 72) * (Math.floor(slotOnSide / 2) + 1);
      p.vx = 0;
      p.vy = 0;
      p.dashTimer = 0;
    }
  }

  triggerDash(p) {
    if (!p || this.phase !== 'PLAYING' || p.dashCd > 0) return;
    p.dashTimer = 0.24;
    p.dashCd = 1.25;
    this.engineApi?.sfx?.boost?.();
    if (Math.hypot(this.ball.x - p.x, this.ball.y - p.y) < p.r + this.ball.r + 28) {
      const dx = this.ball.x - p.x;
      const dy = this.ball.y - p.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      this.ball.vx += (dx / d) * 620;
      this.ball.vy += (dy / d) * 620;
      this.engineApi?.sfx?.capture?.();
    }
  }

  finishMatch() {
    this.phase = 'GAME_OVER';
    const winTeam = this.scores[0] > this.scores[1] ? 0 : 1;
    this.ticker = winTeam === 0 ? '🏆 TIM BIRU MENANG!' : '🏆 TIM MERAH MENANG!';
    this.engineApi?.sfx?.victory?.();
    if (!this._reportedMatchResult) {
      this._reportedMatchResult = true;
      const sorted = [...this.players]
        .sort((a, b) => {
          const aWin = a.team === winTeam ? 1 : 0;
          const bWin = b.team === winTeam ? 1 : 0;
          return bWin - aWin || b.goals - a.goals;
        })
        .filter((p) => !p.isBot && Number.isInteger(p.slot))
        .map((p) => ({ slot: p.slot }));
      this.engineApi?.reportMatchResult?.(sorted);
    }
    const cols = ['#fbbf24', '#22d3ee', '#f43f5e', '#a3e635', '#ffffff'];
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

  restartMatch() {
    this._reportedMatchResult = false;
    this.scores = [0, 0];
    this.matchClock = 75;
    this.phase = 'PLAYING';
    this.confetti = [];
    this.players.forEach((p) => (p.goals = 0));
    this.resetPositions();
    this.ticker = '⚽ Pertandingan baru dimulai!';
    this.syncAllPhones();
  }

  onInput(playerSlot, actionCode, pressed) {
    if (this.phase === 'MAIN_MENU') {
      if (pressed && actionCode === ACTION.ACTION && playerSlot === this.getLeaderSlot()) {
        this.restartMatch();
      }
      return;
    }
    if (this.phase === 'GAME_OVER' && pressed && actionCode === ACTION.REMATCH && playerSlot === this.getLeaderSlot()) {
      this.restartMatch();
      return;
    }
    const p = this.players.find((x) => x.slot === playerSlot);
    if (!p) return;

    if (actionCode === ACTION.LEFT) p.left = pressed;
    else if (actionCode === ACTION.RIGHT) p.right = pressed;
    else if (actionCode === ACTION.UP) p.up = pressed;
    else if (actionCode === ACTION.DOWN) p.down = pressed;
    else if (actionCode === ACTION.ACTION && pressed) this.triggerDash(p);
  }

  onPlayerAction(playerSlot, payload) {
    if (payload?.kind === 'START_MATCH' && this.phase === 'MAIN_MENU' && playerSlot === this.getLeaderSlot()) {
      this.restartMatch();
    } else if (payload?.kind === 'REMATCH' && playerSlot === this.getLeaderSlot()) {
      this.restartMatch();
    }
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

    if (this.phase === 'MAIN_MENU' || this.phase === 'GAME_OVER') return;
    if (this.phase === 'GOAL_FREEZE') {
      this.goalFreezeTimer -= dt;
      if (this.goalFreezeTimer <= 0) {
        this.phase = 'PLAYING';
        this.resetPositions();
        this.syncAllPhones();
      }
      return;
    }

    this.matchClock = Math.max(0, this.matchClock - dt);
    if (this.matchClock <= 0 && this.scores[0] !== this.scores[1]) {
      this.finishMatch();
      return;
    }

    const { x: px, y: py, w: pw, h: ph } = this.pitch;
    const cy = py + ph / 2;

    // Move players
    for (const p of this.players) {
      if (p.dashTimer > 0) p.dashTimer -= dt;
      if (p.dashCd > 0) p.dashCd -= dt;

      let ix = 0;
      let iy = 0;
      if (p.isBot) {
        const goalTargetX = p.team === 0 ? px + pw : px;
        const behindBallX = this.ball.x + (p.team === 0 ? -36 : 36);
        const tx = p.team === 0 && this.ball.x < p.x ? behindBallX : p.team === 1 && this.ball.x > p.x ? behindBallX : this.ball.x;
        const dx = tx - p.x;
        const dy = this.ball.y - p.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        ix = dx / d;
        iy = dy / d;
        if (Math.hypot(this.ball.x - p.x, this.ball.y - p.y) < 56 && Math.sign(goalTargetX - p.x) === Math.sign(this.ball.x - p.x)) {
          this.triggerDash(p);
        }
      } else {
        ix = (p.right ? 1 : 0) - (p.left ? 1 : 0);
        iy = (p.down ? 1 : 0) - (p.up ? 1 : 0);
        const mag = Math.hypot(ix, iy);
        if (mag > 1) {
          ix /= mag;
          iy /= mag;
        }
      }

      const spd = p.dashTimer > 0 ? 520 : 270;
      p.vx += (ix * spd - p.vx) * (1 - Math.exp(-12 * dt));
      p.vy += (iy * spd - p.vy) * (1 - Math.exp(-12 * dt));
      p.x = Math.max(px + p.r, Math.min(px + pw - p.r, p.x + p.vx * dt));
      p.y = Math.max(py + p.r, Math.min(py + ph - p.r, p.y + p.vy * dt));

      // Player vs Ball collision
      const bdx = this.ball.x - p.x;
      const bdy = this.ball.y - p.y;
      const bd = Math.hypot(bdx, bdy);
      if (bd > 0.01 && bd < p.r + this.ball.r) {
        const nx = bdx / bd;
        const ny = bdy / bd;
        const overlap = p.r + this.ball.r - bd;
        this.ball.x += nx * overlap;
        this.ball.y += ny * overlap;
        const kickForce = p.dashTimer > 0 ? 520 : 260;
        this.ball.vx = p.vx * 0.7 + nx * kickForce;
        this.ball.vy = p.vy * 0.7 + ny * kickForce;
        this.engineApi?.sfx?.step?.();
      }
    }

    // Ball physics + walls + Goal check
    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;
    this.ball.vx *= Math.exp(-1.5 * dt);
    this.ball.vy *= Math.exp(-1.5 * dt);

    if (this.ball.y - this.ball.r < py) {
      this.ball.y = py + this.ball.r;
      this.ball.vy = Math.abs(this.ball.vy) * 0.85;
    } else if (this.ball.y + this.ball.r > py + ph) {
      this.ball.y = py + ph - this.ball.r;
      this.ball.vy = -Math.abs(this.ball.vy) * 0.85;
    }

    const inGoalMouth = Math.abs(this.ball.y - cy) < this.goalHalfH;
    if (this.ball.x - this.ball.r < px) {
      if (inGoalMouth) {
        this.scoreGoal(1); // Rose scores in Left goal
        return;
      }
      this.ball.x = px + this.ball.r;
      this.ball.vx = Math.abs(this.ball.vx) * 0.85;
    } else if (this.ball.x + this.ball.r > px + pw) {
      if (inGoalMouth) {
        this.scoreGoal(0); // Cyan scores in Right goal
        return;
      }
      this.ball.x = px + pw - this.ball.r;
      this.ball.vx = -Math.abs(this.ball.vx) * 0.85;
    }

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.25) {
      this.hudSyncAccum = 0;
      this.syncAllPhones();
    }
  }

  scoreGoal(scoringTeam) {
    this.scores[scoringTeam] += 1;
    this.engineApi?.sfx?.capture?.();
    this.ticker = scoringTeam === 0 ? '⚽ GOOOL UNTUK TIM BIRU!!' : '⚽ GOOOL UNTUK TIM MERAH!!';
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      const spd = 90 + Math.random() * 200;
      this.particles.push({
        x: this.ball.x,
        y: this.ball.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.7,
        color: TEAM_COLOR[scoringTeam],
      });
    }
    if (this.matchClock <= 0) {
      this.finishMatch();
      return;
    }
    this.phase = 'GOAL_FREEZE';
    this.goalFreezeTimer = 1.6;
    this.syncAllPhones();
  }

  syncAllPhones(vibrateMap = {}) {
    if (!this.engineApi?.sendToPlayer) return;
    const winTeam = this.scores[0] >= this.scores[1] ? 0 : 1;
    for (const p of this.players) {
      if (p.isBot || p.slot === null) continue;
      this.engineApi.sendToPlayer(
        p.slot,
        {
          phase: this.phase,
          myColor: p.color,
          myTeam: p.team,
          scoreCyan: this.scores[0],
          scoreRose: this.scores[1],
          clock: Math.ceil(this.matchClock),
          dashReady: p.dashCd <= 0,
          winTeam,
        },
        vibrateMap[p.slot] || 0
      );
    }
  }

  render() {
    const { ctx, width, height } = this;
    if (this.phase === 'MAIN_MENU') {
      renderNeoArcadeTitleScreen(ctx, width, height, 'bumper-soccer', {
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

    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, width, height);

    const { x: px, y: py, w: pw, h: ph } = this.pitch;
    const cy = py + ph / 2;

    // Scoreboard Header
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#22d3ee';
    ctx.font = '900 32px sans-serif';
    ctx.fillText(`BIRU  ${this.scores[0]}`, width / 2 - 170, 42);
    ctx.fillStyle = '#f43f5e';
    ctx.fillText(`${this.scores[1]}  MERAH`, width / 2 + 170, 42);
    ctx.fillStyle = this.matchClock <= 0 ? '#facc15' : '#ffffff';
    ctx.font = '900 22px monospace';
    ctx.fillText(this.matchClock <= 0 ? 'GOLDEN GOAL' : `${Math.ceil(this.matchClock)}s`, width / 2, 42);

    // Neon Pitch
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Center line & circle
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + pw / 2, py);
    ctx.lineTo(px + pw / 2, py + ph);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px + pw / 2, cy, 86, 0, Math.PI * 2);
    ctx.stroke();

    // Goals (Left Cyan, Right Rose)
    ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
    ctx.fillRect(px - 22, cy - this.goalHalfH, 22, this.goalHalfH * 2);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.fillRect(px + pw, cy - this.goalHalfH, 22, this.goalHalfH * 2);

    // Particles
    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Players
    for (const p of this.players) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.dashTimer > 0 ? '#fbbf24' : '#ffffff';
      ctx.lineWidth = p.dashTimer > 0 ? 5 : 2.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 12px sans-serif';
      ctx.fillText(p.nickname.slice(0, 8), p.x, p.y - p.r - 12);
    }

    // Ball
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Ticker
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 340, height - 48, 680, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px sans-serif';
    ctx.fillText(this.ticker, width / 2, height - 31);

    if (this.phase === 'GAME_OVER') {
      ctx.fillStyle = 'rgba(7, 11, 20, 0.82)';
      ctx.fillRect(0, 0, width, height);
      for (const cf of this.confetti) {
        ctx.save();
        ctx.translate(cf.x, cf.y);
        ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color;
        ctx.fillRect(-cf.size / 2, -cf.size / 3, cf.size, (cf.size * 2) / 3);
        ctx.restore();
      }
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 46px sans-serif';
      ctx.fillText(this.ticker, width / 2, height / 2 - 30);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 26px sans-serif';
      ctx.fillText(`Skor Akhir: BIRU ${this.scores[0]}  –  ${this.scores[1]} MERAH`, width / 2, height / 2 + 30);
    }
  }
}
