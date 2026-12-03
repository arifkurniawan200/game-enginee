import { ACTION } from '/shared/protocol.js';
import { renderNeoArcadeTitleScreen } from '/core/gameBranding.js';

const SEAT_COLORS = ['#22d3ee', '#f43f5e', '#a3e635', '#facc15', '#e879f9', '#fb923c', '#38bdf8', '#34d399'];

const WORD_BANK = [
  'GAJAH', 'ROKET', 'PIZZA', 'KUCING', 'SEPEDA', 'RUMAH', 'GUNUNG', 'BALON',
  'KAPAL', 'GITAR', 'MATAHARI', 'KOPI', 'DINOSAURUS', 'BINTANG', 'PAYUNG', 'ES KRIM',
  'MOBIL', 'BURUNG', 'APEL', 'POHON', 'TOPI', 'JAM TANGAN', 'KELINCI', 'PELANGI',
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default class DrawGuessHost {
  constructor(canvas, ctx, initialPlayers, engineApi) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
    this.engineApi = engineApi || {};

    this.animTime = 0;
    this.players = [];
    this.wordQueue = shuffle(WORD_BANK);
    this.round = 0;
    this.maxRounds = 4;
    this.phase = 'MAIN_MENU'; // MAIN_MENU | DRAWING | ROUND_END | GAME_OVER
    this.roundTimer = 45;
    this.revealTimer = 0;
    this.artistIdx = 0;
    this.secretWord = 'ROKET';
    this.choiceOptions = [];
    this.strokes = [];
    this.guessedSlots = new Set();
    this.chatFeed = [];
    this.confetti = [];
    this.emotes = new Map();
    this.ticker = 'Pelukis sedang menggambar... tebak secepat mungkin!';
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
    }));

    if (this.players.length === 0) {
      this.players.push({
        idx: 0,
        slot: 0,
        nickname: 'Player 1',
        color: SEAT_COLORS[0],
        isBot: false,
        score: 0,
      });
    }

    this.maxRounds = Math.min(6, Math.max(3, this.players.length));
  }

  onPlayerJoined(player) {
    if (this.players.length >= 8 || this.players.some((p) => p.slot === player.slot)) return;
    const idx = this.players.length;
    this.players.push({
      idx,
      slot: player.slot,
      nickname: player.nickname,
      color: player.color || SEAT_COLORS[idx % SEAT_COLORS.length],
      isBot: false,
      score: 0,
    });
    this.syncAllPhones();
  }

  onPlayerLeft(playerSlot) {
    const p = this.players.find((x) => x.slot === playerSlot);
    if (p) {
      p.isBot = true;
      p.slot = null;
      p.nickname = `Ex-${p.nickname.slice(0, 8)}`;
      this.syncAllPhones();
    }
  }

  onEmote(playerSlot, emoji) {
    const p = this.players.find((x) => x.slot === playerSlot);
    if (p) this.emotes.set(p.idx, { emoji, timer: 2.0 });
  }

  pickNextWord() {
    if (this.wordQueue.length === 0) this.wordQueue = shuffle(WORD_BANK);
    return this.wordQueue.pop();
  }

  startNextRound() {
    if (this.round >= this.maxRounds) {
      this.finishMatch();
      return;
    }
    this.round += 1;
    const humans = this.players.filter((p) => !p.isBot);
    const artist = humans.length > 0 ? humans[(this.round - 1) % humans.length] : this.players[0];
    this.artistIdx = artist.idx;
    this.secretWord = this.pickNextWord();
    const decoys = shuffle(WORD_BANK.filter((w) => w !== this.secretWord)).slice(0, 3);
    this.choiceOptions = shuffle([this.secretWord, ...decoys]);
    this.strokes = [];
    this.guessedSlots.clear();
    this.chatFeed = [];
    this.phase = 'DRAWING';
    this.roundTimer = 42;
    this.ticker = `🎨 Giliran ${artist.nickname} menggambar! Tebak kata rahasianya!`;
    this.engineApi?.sfx?.powerup?.();
    this.syncAllPhones();
  }

  endDrawingRound(reason = 'Waktu habis!') {
    this.phase = 'ROUND_END';
    this.revealTimer = 3.2;
    this.ticker = `${reason} Jawabannya: ${this.secretWord}!`;
    this.engineApi?.sfx?.step?.();
    this.syncAllPhones();
  }

  finishMatch() {
    this.phase = 'GAME_OVER';
    const sorted = [...this.players].sort((a, b) => b.score - a.score);
    const winner = sorted[0];
    this.ticker = `🏆 ${winner?.nickname || 'Juara'} MENANG TEBAK GAMBAR!`;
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

  submitGuess(playerSlot, rawGuess) {
    if (this.phase !== 'DRAWING') return;
    const p = this.players.find((x) => x.slot === playerSlot);
    if (!p || p.idx === this.artistIdx || this.guessedSlots.has(playerSlot)) return;

    const clean = String(rawGuess || '').trim().toUpperCase().slice(0, 24);
    if (!clean) return;

    if (clean === this.secretWord) {
      this.guessedSlots.add(playerSlot);
      const order = this.guessedSlots.size - 1;
      const pts = Math.max(120, 300 - order * 50);
      p.score += pts;
      const artist = this.players[this.artistIdx];
      if (artist) artist.score += 80;

      this.chatFeed.unshift({ name: p.nickname, color: p.color, text: `BENAR! (+${pts})`, correct: true });
      this.chatFeed = this.chatFeed.slice(0, 5);
      this.engineApi?.sfx?.correct?.();
      this.ticker = `🎉 ${p.nickname} berhasil menebak (+${pts})!`;

      const guesserCount = this.players.filter((x) => !x.isBot && x.idx !== this.artistIdx).length;
      if (guesserCount > 0 && this.guessedSlots.size >= guesserCount) {
        this.endDrawingRound('Semua menebak benar!');
      } else {
        this.syncAllPhones({ [playerSlot]: 40 });
      }
    } else {
      this.chatFeed.unshift({ name: p.nickname, color: p.color, text: clean, correct: false });
      this.chatFeed = this.chatFeed.slice(0, 5);
      this.engineApi?.sfx?.wrong?.();
      this.syncAllPhones({ [playerSlot]: 80 });
    }
  }

  onInput(playerSlot, actionCode, pressed) {
    if (!pressed) return;
    if (this.phase === 'MAIN_MENU' && actionCode === ACTION.ACTION && playerSlot === this.getLeaderSlot()) {
      this.startNextRound();
      return;
    }
    if (this.phase === 'GAME_OVER' && actionCode === ACTION.REMATCH && playerSlot === this.getLeaderSlot()) {
      this._reportedMatchResult = false;
      this.players.forEach((p) => (p.score = 0));
      this.round = 0;
      this.confetti = [];
      this.startNextRound();
    }
  }

  onPlayerAction(playerSlot, payload) {
    if (!payload?.kind) return;
    if (payload.kind === 'START_MATCH' && this.phase === 'MAIN_MENU' && playerSlot === this.getLeaderSlot()) {
      this.startNextRound();
      return;
    }
    if (payload.kind === 'REMATCH' && playerSlot === this.getLeaderSlot()) {
      this._reportedMatchResult = false;
      this.players.forEach((p) => (p.score = 0));
      this.round = 0;
      this.confetti = [];
      this.startNextRound();
      return;
    }

    const p = this.players.find((x) => x.slot === playerSlot);
    if (!p) return;

    if (payload.kind === 'DRAW_STROKE' && this.phase === 'DRAWING' && p.idx === this.artistIdx) {
      const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));
      this.strokes.push({
        x0: clamp01(payload.x0),
        y0: clamp01(payload.y0),
        x1: clamp01(payload.x1),
        y1: clamp01(payload.y1),
        color: String(payload.color || '#22d3ee').slice(0, 16),
        size: Math.max(2, Math.min(18, Number(payload.size) || 6)),
      });
      if (this.strokes.length > 1500) this.strokes.shift();
    } else if (payload.kind === 'DRAW_CLEAR' && this.phase === 'DRAWING' && p.idx === this.artistIdx) {
      this.strokes = [];
    } else if (payload.kind === 'GUESS') {
      this.submitGuess(playerSlot, payload.text);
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

    if (this.phase === 'DRAWING') {
      const prevSec = Math.ceil(this.roundTimer);
      this.roundTimer -= dt;
      const nextSec = Math.ceil(this.roundTimer);
      if (nextSec !== prevSec && nextSec <= 5 && nextSec >= 1) {
        this.engineApi?.sfx?.tick?.();
      }
      if (prevSec > 28 && nextSec <= 28) {
        // Expose 4 smart choice buttons after 14s
        this.syncAllPhones();
      }
      if (this.roundTimer <= 0) {
        this.endDrawingRound('Waktu habis!');
      }
    } else if (this.phase === 'ROUND_END') {
      this.revealTimer -= dt;
      if (this.revealTimer <= 0) {
        this.startNextRound();
      }
    }
  }

  syncAllPhones(vibrateMap = {}) {
    if (!this.engineApi?.sendToPlayer) return;
    const sorted = [...this.players].sort((a, b) => b.score - a.score);
    const winner = sorted[0];
    const artist = this.players[this.artistIdx];

    for (const p of this.players) {
      if (p.isBot || p.slot === null) continue;
      const isArtist = p.idx === this.artistIdx;
      this.engineApi.sendToPlayer(
        p.slot,
        {
          phase: this.phase,
          myColor: p.color,
          myScore: p.score,
          round: this.round,
          maxRounds: this.maxRounds,
          isArtist,
          artistName: artist?.nickname || 'Pelukis',
          secretWord: isArtist || this.phase !== 'DRAWING' ? this.secretWord : null,
          wordLength: this.secretWord.length,
          showChoices: this.roundTimer <= 28,
          choices: this.roundTimer <= 28 ? this.choiceOptions : [],
          alreadyGuessed: this.guessedSlots.has(p.slot),
          winnerSlot: winner?.slot ?? null,
          winnerName: winner?.nickname || 'Juara',
        },
        vibrateMap[p.slot] || 0
      );
    }
  }

  render() {
    const { ctx, width, height } = this;
    if (this.phase === 'MAIN_MENU') {
      renderNeoArcadeTitleScreen(ctx, width, height, 'draw-guess', {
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

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Header
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 28px sans-serif';
    ctx.fillText(`🎨 TEBAK GAMBAR KILAT • RONDE ${this.round}/${this.maxRounds}`, width / 2, 34);

    // Drawing Canvas Frame (Left-Center)
    const bx = 46;
    const by = 78;
    const bw = 820;
    const bh = 540;
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 24);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Render live strokes inside canvas frame
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx + 6, by + 6, bw - 12, bh - 12, 20);
    ctx.clip();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of this.strokes) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.beginPath();
      ctx.moveTo(bx + s.x0 * bw, by + s.y0 * bh);
      ctx.lineTo(bx + s.x1 * bw, by + s.y1 * bh);
      ctx.stroke();
    }
    ctx.restore();

    if (this.strokes.length === 0 && this.phase === 'DRAWING') {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.font = '700 20px sans-serif';
      ctx.fillText(`${this.players[this.artistIdx]?.nickname || 'Pelukis'} sedang bersiap menggambar di HP...`, bx + bw / 2, by + bh / 2);
    }

    // Secret Word Hint & Timer Top Bar inside Board
    const masked =
      this.phase === 'DRAWING'
        ? this.secretWord
            .split('')
            .map((ch) => (ch === ' ' ? '   ' : '_'))
            .join(' ')
        : this.secretWord;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(bx + 18, by + 16, 460, 42, 14);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px monospace';
    ctx.fillText(`KATA: ${masked}`, bx + 34, by + 37);

    if (this.phase === 'DRAWING') {
      ctx.fillStyle = this.roundTimer <= 8 ? '#f43f5e' : '#fbbf24';
      ctx.beginPath();
      ctx.roundRect(bx + bw - 126, by + 16, 108, 42, 14);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090d16';
      ctx.font = '900 20px sans-serif';
      ctx.fillText(`⏳ ${Math.ceil(this.roundTimer)}s`, bx + bw - 72, by + 37);
    }

    // Right Sidebar: Players Scoreboard & Guess Feed
    const sx = 894;
    const sw = width - sx - 40;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(sx, by, sw, 316, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 13px sans-serif';
    ctx.fillText('SKOR PEMAIN', sx + 18, by + 22);

    const ranked = [...this.players].sort((a, b) => b.score - a.score);
    ranked.slice(0, 8).forEach((p, idx) => {
      const py = by + 44 + idx * 32;
      const isArt = p.idx === this.artistIdx;
      ctx.fillStyle = isArt ? 'rgba(251, 191, 36, 0.16)' : 'rgba(255,255,255,0.04)';
      ctx.beginPath();
      ctx.roundRect(sx + 14, py, sw - 28, 28, 8);
      ctx.fill();
      ctx.fillStyle = p.color;
      ctx.font = '800 13px sans-serif';
      ctx.fillText(`${isArt ? '🎨' : `#${idx + 1}`} ${p.nickname.slice(0, 12)}`, sx + 24, py + 14);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`${p.score} PTS`, sx + sw - 24, py + 14);
      ctx.textAlign = 'left';
    });

    // Guess Chat Feed
    const fy = by + 332;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(sx, fy, sw, 208, 20);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '900 12px sans-serif';
    ctx.fillText('TEBAKAN MASUK', sx + 18, fy + 22);

    this.chatFeed.forEach((entry, idx) => {
      const cy = fy + 48 + idx * 30;
      ctx.fillStyle = entry.correct ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.roundRect(sx + 14, cy, sw - 28, 24, 8);
      ctx.fill();
      ctx.fillStyle = entry.color;
      ctx.font = '700 12px sans-serif';
      ctx.fillText(`${entry.name.slice(0, 9)}: ${entry.text}`, sx + 22, cy + 12);
    });

    // Bottom Ticker
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 360, height - 56, 720, 38, 18);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 15px sans-serif';
    ctx.fillText(this.ticker, width / 2, height - 37);

    // Victory Overlay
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
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 44px sans-serif';
      ctx.fillText(`🏆 ${ranked[0]?.nickname || 'Juara'} MENANG TEBAK GAMBAR!`, width / 2, 160);
      ranked.slice(0, 4).forEach((p, idx) => {
        const py = 250 + idx * 66;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.beginPath();
        ctx.roundRect(width / 2 - 260, py, 520, 52, 14);
        ctx.fill();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = idx === 0 ? 3 : 1.5;
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 20px sans-serif';
        ctx.fillText(`#${idx + 1}  ${p.nickname}`, width / 2 - 235, py + 26);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#fde047';
        ctx.fillText(`${p.score} PTS`, width / 2 + 235, py + 26);
      });
    }
  }
}
