import { ACTION } from '/shared/protocol.js';
import { renderNeoArcadeTitleScreen } from '/core/gameBranding.js';

const SEAT_COLORS = ['#22d3ee', '#f43f5e', '#a3e635', '#facc15', '#e879f9', '#fb923c', '#38bdf8', '#34d399'];

const FAKE_PROMPTS = [
  { label: '🟡 KUNING! JANGAN TEKAN!', color: '#facc15' },
  { label: '🟣 UNGU! AWAS JEBAKAN!', color: '#e879f9' },
  { label: '🔵 BIRU! TAHAN DULU!', color: '#38bdf8' },
];

export default class ReactionDuelHost {
  constructor(canvas, ctx, initialPlayers, engineApi) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
    this.engineApi = engineApi || {};

    this.animTime = 0;
    this.players = [];
    this.round = 1;
    this.maxRounds = 5;
    this.phase = 'MAIN_MENU'; // MAIN_MENU | WAIT_RED | FAKEOUT | GO_GREEN | ROUND_END | GAME_OVER
    this.stateTimer = 2.0;
    this.fakeInfo = FAKE_PROMPTS[0];
    this.greenElapsed = 0;
    this.greenWinners = [];
    this.confetti = [];
    this.emotes = new Map();
    this.ticker = 'Jangan tekan sampai lampu HIJAU menyala!';
    this._reportedMatchResult = false;

    this.setupRoster(initialPlayers);
    this.syncAllPhones();
  }

  getLeaderSlot() {
    if (this.engineApi?.getLeaderSlot) return this.engineApi.getLeaderSlot();
    const first = this.players.find((p) => !p.isBot);
    return first ? first.slot : 0;
  }

  setupRoster(initialPlayers) {
    const sorted = [...(initialPlayers || [])].sort((a, b) => a.slot - b.slot).slice(0, 8);
    this.players = sorted.map((p, idx) => ({
      idx,
      slot: p.slot,
      nickname: p.nickname || `P${p.slot + 1}`,
      color: p.color || SEAT_COLORS[idx % SEAT_COLORS.length],
      isBot: false,
      score: 0,
      roundStatus: 'READY', // READY | TAPPED | FALSE_START
      reactionMs: null,
      botReactionTarget: 0.35,
    }));

    let botNum = 1;
    while (this.players.length < 3) {
      const idx = this.players.length;
      this.players.push({
        idx,
        slot: null,
        nickname: `Bot Kilat ${botNum++}`,
        color: SEAT_COLORS[idx % SEAT_COLORS.length],
        isBot: true,
        score: 0,
        roundStatus: 'READY',
        reactionMs: null,
        botReactionTarget: 0.24 + Math.random() * 0.26,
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
      score: 0,
      roundStatus: 'READY',
      reactionMs: null,
      botReactionTarget: 0.35,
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

  startRound(roundNum) {
    this.round = roundNum;
    this.phase = 'WAIT_RED';
    this.stateTimer = 1.6 + Math.random() * 1.4;
    this.greenElapsed = 0;
    this.greenWinners = [];
    for (const p of this.players) {
      p.roundStatus = 'READY';
      p.reactionMs = null;
      p.botReactionTarget = 0.22 + Math.random() * 0.28;
    }
    this.ticker = `Ronde ${this.round}/${this.maxRounds} — Tahan jari... tunggu HIJAU!`;
    this.syncAllPhones();
  }

  recordTap(p) {
    if (!p || p.roundStatus !== 'READY') return;

    if (this.phase === 'WAIT_RED' || this.phase === 'FAKEOUT') {
      p.roundStatus = 'FALSE_START';
      p.score = Math.max(0, p.score - 150);
      this.engineApi?.sfx?.warning?.();
      this.ticker = `🚫 FALSE START! ${p.nickname} kepencet duluan (-150)`;
      if (p.slot !== null) this.syncAllPhones({ [p.slot]: 180 });
      else this.syncAllPhones();
      return;
    }

    if (this.phase === 'GO_GREEN') {
      p.roundStatus = 'TAPPED';
      p.reactionMs = Math.max(12, Math.round(this.greenElapsed * 1000));
      const order = this.greenWinners.length;
      const pts = order === 0 ? 300 : order === 1 ? 200 : order === 2 ? 120 : 80;
      p.score += pts;
      this.greenWinners.push(p);
      if (order === 0) {
        this.engineApi?.sfx?.powerup?.();
        this.ticker = `⚡ TERCEPAT! ${p.nickname} (${p.reactionMs} ms) +${pts}!`;
      } else {
        this.engineApi?.sfx?.step?.();
      }
      this.syncAllPhones();
    }
  }

  onInput(playerSlot, actionCode, pressed) {
    if (!pressed) return;
    if (this.phase === 'MAIN_MENU' && actionCode === ACTION.ACTION && playerSlot === this.getLeaderSlot()) {
      this.startRound(1);
      return;
    }
    if (this.phase === 'GAME_OVER' && actionCode === ACTION.REMATCH && playerSlot === this.getLeaderSlot()) {
      this._reportedMatchResult = false;
      this.players.forEach((p) => (p.score = 0));
      this.confetti = [];
      this.startRound(1);
      return;
    }
    if (actionCode === ACTION.ACTION) {
      const p = this.players.find((x) => x.slot === playerSlot);
      if (p) this.recordTap(p);
    }
  }

  onPlayerAction(playerSlot, payload) {
    if (payload?.kind === 'START_MATCH' && this.phase === 'MAIN_MENU' && playerSlot === this.getLeaderSlot()) {
      this.startRound(1);
      return;
    }
    if (payload?.kind === 'REMATCH' && playerSlot === this.getLeaderSlot()) {
      this._reportedMatchResult = false;
      this.players.forEach((p) => (p.score = 0));
      this.confetti = [];
      this.startRound(1);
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

    for (const [idx, em] of this.emotes.entries()) {
      em.timer -= dt;
      if (em.timer <= 0) this.emotes.delete(idx);
    }

    if (this.phase === 'MAIN_MENU' || this.phase === 'GAME_OVER') return;

    if (this.phase === 'WAIT_RED') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        if (Math.random() < 0.58) {
          this.phase = 'FAKEOUT';
          this.fakeInfo = FAKE_PROMPTS[Math.floor(Math.random() * FAKE_PROMPTS.length)];
          this.stateTimer = 1.0 + Math.random() * 0.9;
          this.engineApi?.sfx?.tick?.();
          this.ticker = this.fakeInfo.label;
          this.syncAllPhones();
        } else {
          this.enterGreenPhase();
        }
      }
    } else if (this.phase === 'FAKEOUT') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.enterGreenPhase();
      }
    } else if (this.phase === 'GO_GREEN') {
      this.greenElapsed += dt;
      for (const p of this.players) {
        if (p.isBot && p.roundStatus === 'READY' && this.greenElapsed >= p.botReactionTarget) {
          this.recordTap(p);
        }
      }
      const allDone = this.players.every((p) => p.roundStatus !== 'READY');
      if (allDone || this.greenElapsed >= 2.8) {
        this.phase = 'ROUND_END';
        this.stateTimer = 2.0;
        this.syncAllPhones();
      }
    } else if (this.phase === 'ROUND_END') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        if (this.round >= this.maxRounds) {
          this.finishMatch();
        } else {
          this.startRound(this.round + 1);
        }
      }
    }
  }

  enterGreenPhase() {
    this.phase = 'GO_GREEN';
    this.greenElapsed = 0;
    this.engineApi?.sfx?.greenLight?.();
    this.ticker = '🟢 HIJAU!! TAP SEKARANG!!';
    this.syncAllPhones();
  }

  finishMatch() {
    this.phase = 'GAME_OVER';
    const sorted = [...this.players].sort((a, b) => b.score - a.score);
    const winner = sorted[0];
    this.ticker = `🏆 ${winner?.nickname || 'Juara'} MENANG ADU REFLEKS!`;
    this.engineApi?.sfx?.victory?.();
    if (!this._reportedMatchResult) {
      this._reportedMatchResult = true;
      this.engineApi?.reportMatchResult?.(
        sorted.filter((p) => !p.isBot && Number.isInteger(p.slot)).map((p) => ({ slot: p.slot }))
      );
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

  syncAllPhones(vibrateMap = {}) {
    if (!this.engineApi?.sendToPlayer) return;
    const sorted = [...this.players].sort((a, b) => b.score - a.score);
    const winner = sorted[0];

    for (const p of this.players) {
      if (p.slot === null) continue;
      this.engineApi.sendToPlayer(
        p.slot,
        {
          phase: this.phase,
          round: this.round,
          maxRounds: this.maxRounds,
          myColor: p.color,
          myScore: p.score,
          roundStatus: p.roundStatus,
          reactionMs: p.reactionMs,
          winnerSlot: winner?.slot ?? null,
          winnerName: winner?.nickname || '',
        },
        vibrateMap[p.slot] || 0
      );
    }
  }

  render() {
    const { ctx, width, height } = this;
    if (this.phase === 'MAIN_MENU') {
      renderNeoArcadeTitleScreen(ctx, width, height, 'reaction-duel', {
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

    // Big Traffic Light Signal Zone
    let sigColor = '#ef4444';
    let sigTitle = '🔴 MERAH — JANGAN TEKAN!';
    if (this.phase === 'FAKEOUT') {
      sigColor = this.fakeInfo.color;
      sigTitle = this.fakeInfo.label;
    } else if (this.phase === 'GO_GREEN') {
      sigColor = '#22c55e';
      sigTitle = '🟢 HIJAU!! TAP SEKARANG!!';
    } else if (this.phase === 'ROUND_END') {
      sigColor = '#38bdf8';
      sigTitle = `⏱️ RONDE ${this.round} SELESAI!`;
    }

    ctx.fillStyle = sigColor;
    ctx.globalAlpha = this.phase === 'GO_GREEN' ? 0.28 : 0.16;
    ctx.fillRect(0, 0, width, 260);
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '800 16px sans-serif';
    ctx.fillText(`⚡ ADU REFLEKS (8P)  •  RONDE ${this.round} / ${this.maxRounds}`, width / 2, 42);

    ctx.fillStyle = sigColor;
    ctx.font = '900 50px sans-serif';
    ctx.fillText(sigTitle, width / 2, 130);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px sans-serif';
    ctx.fillText(this.ticker, width / 2, 200);

    // Up to 8 player scorecards (2 rows x 4 cols)
    const cols = 4;
    const cw = 270;
    const ch = 160;
    const gap = 22;
    const startX = width / 2 - (cols * cw + (cols - 1) * gap) / 2;

    this.players.forEach((p, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (cw + gap);
      const y = 285 + row * (ch + 20);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.beginPath();
      ctx.roundRect(x, y, cw, ch, 20);
      ctx.fill();
      ctx.strokeStyle =
        p.roundStatus === 'FALSE_START' ? '#ef4444' : p.roundStatus === 'TAPPED' ? '#22c55e' : p.color;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = p.color;
      ctx.font = '900 20px sans-serif';
      ctx.fillText(p.nickname.slice(0, 13), x + 20, y + 36);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 20px sans-serif';
      ctx.fillText(`${p.score} PTS`, x + cw - 20, y + 36);

      ctx.textAlign = 'center';
      if (p.roundStatus === 'FALSE_START') {
        ctx.fillStyle = '#fda4af';
        ctx.font = '900 18px sans-serif';
        ctx.fillText('🚫 KECEPATAN!', x + cw / 2, y + 102);
      } else if (p.roundStatus === 'TAPPED') {
        ctx.fillStyle = '#4ade80';
        ctx.font = '900 26px monospace';
        ctx.fillText(`${p.reactionMs} ms`, x + cw / 2, y + 102);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 16px sans-serif';
        ctx.fillText('Siap di HP...', x + cw / 2, y + 102);
      }

      const em = this.emotes.get(p.idx);
      if (em) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(x + cw - 52, y - 16, 42, 32, 16);
        ctx.fill();
        ctx.font = '20px sans-serif';
        ctx.fillText(em.emoji, x + cw - 31, y);
      }
    });

    if (this.phase === 'GAME_OVER') {
      ctx.fillStyle = 'rgba(7, 11, 20, 0.85)';
      ctx.fillRect(0, 0, width, height);

      for (const cf of this.confetti) {
        ctx.save();
        ctx.translate(cf.x, cf.y);
        ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color;
        ctx.fillRect(-cf.size / 2, -cf.size / 3, cf.size, (cf.size * 2) / 3);
        ctx.restore();
      }

      const sorted = [...this.players].sort((a, b) => b.score - a.score);
      const winner = sorted[0];

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(width / 2 - 300, height / 2 - 190, 600, 380, 28);
      ctx.fill();
      ctx.strokeStyle = winner?.color || '#fbbf24';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '48px sans-serif';
      ctx.fillText('⚡🏆⚡', width / 2, height / 2 - 125);
      ctx.fillStyle = winner?.color || '#fbbf24';
      ctx.font = '900 32px sans-serif';
      ctx.fillText(`${winner?.nickname || 'Juara'} PALING KILAT!`, width / 2, height / 2 - 68);

      sorted.slice(0, 4).forEach((r, i) => {
        const py = height / 2 - 10 + i * 44;
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 18px sans-serif';
        ctx.fillText(`#${i + 1} ${r.nickname} — ${r.score} PTS`, width / 2, py);
      });

      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 15px sans-serif';
      ctx.fillText('Tekan MAIN LAGI di HP Player 1 untuk duel ulang!', width / 2, height / 2 + 162);
    }
  }
}
