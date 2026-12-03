import { ACTION } from '/shared/protocol.js';
import { renderNeoArcadeTitleScreen } from '/core/gameBranding.js';

const SEAT_COLORS = ['#22d3ee', '#f43f5e', '#a3e635', '#facc15', '#e879f9', '#fb923c', '#38bdf8', '#34d399'];

const TRIVIA_BANK = [
  { cat: '🌍 Geografi', q: 'Apa nama samudra paling luas di Bumi?', opts: ['Samudra Atlantik', 'Samudra Pasifik', 'Samudra Hindia', 'Samudra Arktik'], ans: 1 },
  { cat: '🔬 Sains', q: 'Planet mana yang dijuluki Planet Merah?', opts: ['Venus', 'Mars', 'Jupiter', 'Merkurius'], ans: 1 },
  { cat: '💻 Teknologi', q: 'Kepanjangan dari HTML adalah?', opts: ['HyperText Markup Language', 'HighTech Machine Link', 'Hyper Tool Multi Layer', 'Home Text Markup Line'], ans: 0 },
  { cat: '🍲 Kuliner', q: 'Rendang berasal dari provinsi mana di Indonesia?', opts: ['Jawa Tengah', 'Sumatera Barat', 'Sulawesi Selatan', 'Bali'], ans: 1 },
  { cat: '🦁 Hewan', q: 'Hewan darat tercepat di dunia adalah?', opts: ['Singa', 'Cheetah', 'Kuda Arab', 'Rusa'], ans: 1 },
  { cat: '🎮 Game', q: 'Karakter tukang ledeng ikonik yang memakai topi merah bernama?', opts: ['Luigi', 'Mario', 'Wario', 'Sonic'], ans: 1 },
  { cat: '🔭 Antariksa', q: 'Benda langit pusat tata surya kita adalah?', opts: ['Bumi', 'Bulan', 'Matahari', 'Bintang Utara'], ans: 2 },
  { cat: '🇮🇩 Sejarah', q: 'Hari Kemerdekaan Indonesia diperingati setiap tanggal?', opts: ['10 November', '1 Juni', '17 Agustus', '28 Oktober'], ans: 2 },
  { cat: '🧪 Kimia', q: 'Rumus kimia untuk air adalah?', opts: ['CO2', 'H2O', 'O2', 'NaCl'], ans: 1 },
  { cat: '🎵 Musik', q: 'Alat musik tradisional Jawa Barat dari bambu yang digoyangkan adalah?', opts: ['Gamelan', 'Sasando', 'Angklung', 'Kolintang'], ans: 2 },
  { cat: '🧮 Logika', q: 'Jika 3 + 5 × 2 dihitung dengan aturan matematika, hasilnya adalah?', opts: ['16', '13', '11', '10'], ans: 1 },
  { cat: '🏔️ Alam', q: 'Gunung tertinggi di dunia adalah?', opts: ['Gunung Fuji', 'Gunung Kilimanjaro', 'Gunung Everest', 'Puncak Jaya'], ans: 2 },
  { cat: '⚽ Olahraga', q: 'Berapa jumlah pemain inti dalam satu tim sepak bola di lapangan?', opts: ['9', '10', '11', '12'], ans: 2 },
  { cat: '🌐 Internet', q: 'Protokol web untuk koneksi terenkripsi yang aman ditandai dengan?', opts: ['HTTP', 'FTP', 'HTTPS', 'SMTP'], ans: 2 },
  { cat: '🦎 Fauna Nusantara', q: 'Kadal raksasa asli Indonesia yang hidup di NTT adalah?', opts: ['Iguana', 'Komodo', 'Biawak', 'Bunglon'], ans: 1 },
  { cat: '💡 Fisika', q: 'Satuan internasional untuk hambatan listrik adalah?', opts: ['Volt', 'Ampere', 'Watt', 'Ohm'], ans: 3 },
  { cat: '🎬 Animasi', q: 'Robot pencinta sampah dari film Pixar berjudul?', opts: ['Baymax', 'WALL-E', 'R2-D2', 'Bumblebee'], ans: 1 },
  { cat: '🌋 Geologi', q: 'Cairan panas di dalam perut bumi sebelum keluar ke permukaan disebut?', opts: ['Lava', 'Magma', 'Basalt', 'Sulfur'], ans: 1 },
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default class TriviaChaosHost {
  constructor(canvas, ctx, initialPlayers, engineApi) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
    this.engineApi = engineApi || {};

    this.animTime = 0;
    this.players = [];
    this.deck = [];
    this.round = 0;
    this.maxRounds = 7;
    this.phase = 'MAIN_MENU'; // MAIN_MENU | QUESTION | REVEAL | GAME_OVER
    this.timer = 14;
    this.question = null;
    this.confetti = [];
    this.emotes = new Map();
    this.ticker = 'Pilih A / B / C / D tercepat di HP kamu!';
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
      streak: 0,
      choice: null,
      lastGain: 0,
      botDelay: 2.5,
    }));

    let botIdx = 1;
    while (this.players.length < 3) {
      const idx = this.players.length;
      this.players.push({
        idx,
        slot: null,
        nickname: `Bot Pintar ${botIdx++}`,
        color: SEAT_COLORS[idx % SEAT_COLORS.length],
        isBot: true,
        score: 0,
        streak: 0,
        choice: null,
        lastGain: 0,
        botDelay: 2.2 + Math.random() * 4.5,
      });
    }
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
      streak: 0,
      choice: null,
      lastGain: 0,
      botDelay: 2.5,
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

  startNewMatch() {
    this._reportedMatchResult = false;
    this.deck = shuffle(TRIVIA_BANK).slice(0, this.maxRounds);
    this.round = 0;
    this.confetti = [];
    for (const p of this.players) {
      p.score = 0;
      p.streak = 0;
      p.choice = null;
      p.lastGain = 0;
    }
    this.nextQuestion();
  }

  nextQuestion() {
    if (this.round >= this.maxRounds) {
      this.finishMatch();
      return;
    }
    this.question = this.deck[this.round];
    this.round += 1;
    this.phase = 'QUESTION';
    this.timer = 14.0;
    for (const p of this.players) {
      p.choice = null;
      p.lastGain = 0;
      p.botDelay = 1.6 + Math.random() * 5.2;
    }
    const isDouble = this.round === this.maxRounds;
    this.ticker = isDouble
      ? '🔥 RONDE FINAL: POIN GANDA 2×! Jawab cepat dan tepat!'
      : `Pertanyaan ${this.round}/${this.maxRounds}: ${this.question.cat}`;
    this.engineApi?.sfx?.powerup?.();
    this.syncAllPhones();
  }

  submitAnswer(p, optIdx) {
    if (this.phase !== 'QUESTION' || !p || p.choice !== null) return;
    if (optIdx < 0 || optIdx > 3) return;
    p.choice = optIdx;

    if (optIdx === this.question.ans) {
      p.streak += 1;
      const mult = this.round === this.maxRounds ? 2 : 1;
      const speedBonus = Math.round((this.timer / 14) * 120);
      const streakBonus = Math.min(3, p.streak - 1) * 40;
      const pts = (150 + speedBonus + streakBonus) * mult;
      p.score += pts;
      p.lastGain = pts;
    } else {
      p.streak = 0;
      p.lastGain = 0;
    }

    if (p.slot !== null) {
      this.syncAllPhones({ [p.slot]: 20 });
    }
    if (this.players.every((x) => x.choice !== null)) {
      this.revealAnswer();
    }
  }

  revealAnswer() {
    this.phase = 'REVEAL';
    this.timer = 3.2;
    const anyCorrect = this.players.some((p) => !p.isBot && p.choice === this.question.ans);
    if (anyCorrect) this.engineApi?.sfx?.correct?.();
    else this.engineApi?.sfx?.wrong?.();
    this.ticker = `Jawaban Benar: ${['A', 'B', 'C', 'D'][this.question.ans]}. ${this.question.opts[this.question.ans]}`;
    this.syncAllPhones();
  }

  finishMatch() {
    this.phase = 'GAME_OVER';
    const sorted = [...this.players].sort((a, b) => b.score - a.score);
    const winner = sorted[0];
    this.ticker = `🏆 ${winner?.nickname || 'Juara'} JUARA KUIS CERDAS CERMAT!`;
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

  onInput(playerSlot, actionCode, pressed) {
    if (!pressed) return;
    if (this.phase === 'MAIN_MENU' && actionCode === ACTION.ACTION && playerSlot === this.getLeaderSlot()) {
      this.startNewMatch();
      return;
    }
    if (this.phase === 'GAME_OVER' && actionCode === ACTION.REMATCH && playerSlot === this.getLeaderSlot()) {
      this.startNewMatch();
      return;
    }
    if (this.phase === 'QUESTION' && actionCode >= ACTION.TOKEN_0 && actionCode <= ACTION.TOKEN_3) {
      const p = this.players.find((x) => x.slot === playerSlot);
      if (p) this.submitAnswer(p, actionCode - ACTION.TOKEN_0);
    }
  }

  onPlayerAction(playerSlot, payload) {
    if (!payload?.kind) return;
    if (payload.kind === 'START_MATCH' && this.phase === 'MAIN_MENU' && playerSlot === this.getLeaderSlot()) {
      this.startNewMatch();
    } else if (payload.kind === 'REMATCH' && playerSlot === this.getLeaderSlot()) {
      this.startNewMatch();
    } else if (payload.kind === 'ANSWER') {
      const p = this.players.find((x) => x.slot === playerSlot);
      if (p) this.submitAnswer(p, Number(payload.choice));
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

    if (this.phase === 'QUESTION') {
      const prev = Math.ceil(this.timer);
      this.timer -= dt;
      const next = Math.ceil(this.timer);
      if (next !== prev && next <= 3 && next >= 1) this.engineApi?.sfx?.tick?.();

      for (const p of this.players) {
        if (p.isBot && p.choice === null) {
          p.botDelay -= dt;
          if (p.botDelay <= 0) {
            const pick = Math.random() < 0.65 ? this.question.ans : Math.floor(Math.random() * 4);
            this.submitAnswer(p, pick);
          }
        }
      }
      if (this.timer <= 0) this.revealAnswer();
    } else if (this.phase === 'REVEAL') {
      this.timer -= dt;
      if (this.timer <= 0) this.nextQuestion();
    }
  }

  syncAllPhones(vibrateMap = {}) {
    if (!this.engineApi?.sendToPlayer) return;
    const sorted = [...this.players].sort((a, b) => b.score - a.score);
    const winner = sorted[0];

    for (const p of this.players) {
      if (p.isBot || p.slot === null) continue;
      this.engineApi.sendToPlayer(
        p.slot,
        {
          phase: this.phase,
          myColor: p.color,
          myScore: p.score,
          myStreak: p.streak,
          myChoice: p.choice,
          lastGain: p.lastGain,
          correctAns: this.phase === 'REVEAL' ? this.question?.ans : null,
          round: this.round,
          maxRounds: this.maxRounds,
          opts: this.question?.opts || [],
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
      renderNeoArcadeTitleScreen(ctx, width, height, 'trivia-chaos', {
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
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const isDouble = this.round === this.maxRounds;
    ctx.fillStyle = isDouble ? '#f43f5e' : '#38bdf8';
    ctx.font = '900 18px sans-serif';
    ctx.fillText(
      `❓ KUIS CERDAS CERMAT • RONDE ${this.round}/${this.maxRounds}${isDouble ? ' • 🔥 2× POIN' : ''}`,
      width / 2,
      36
    );

    if (this.question) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.beginPath();
      ctx.roundRect(74, 68, width - 148, 134, 24);
      ctx.fill();
      ctx.strokeStyle = isDouble ? '#f43f5e' : '#fbbf24';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '800 15px sans-serif';
      ctx.fillText(this.question.cat, width / 2, 98);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 30px sans-serif';
      ctx.fillText(this.question.q, width / 2, 148);

      if (this.phase === 'QUESTION') {
        const pct = Math.max(0, this.timer / 14);
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(96, 186, width - 192, 8);
        ctx.fillStyle = this.timer <= 4 ? '#f43f5e' : '#22d3ee';
        ctx.fillRect(96, 186, (width - 192) * pct, 8);
      }

      const optColors = ['#f43f5e', '#38bdf8', '#facc15', '#34d399'];
      const optLetters = ['A', 'B', 'C', 'D'];
      const bw = 546;
      const bh = 112;
      this.question.opts.forEach((opt, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const ox = 74 + col * (bw + 40);
        const oy = 226 + row * (bh + 24);
        const isCorrect = i === this.question.ans;
        const dimmed = this.phase === 'REVEAL' && !isCorrect;

        ctx.save();
        if (dimmed) ctx.globalAlpha = 0.35;
        ctx.fillStyle = this.phase === 'REVEAL' && isCorrect ? 'rgba(16, 185, 129, 0.25)' : 'rgba(15, 23, 42, 0.88)';
        ctx.beginPath();
        ctx.roundRect(ox, oy, bw, bh, 20);
        ctx.fill();
        ctx.strokeStyle = this.phase === 'REVEAL' && isCorrect ? '#34d399' : optColors[i];
        ctx.lineWidth = this.phase === 'REVEAL' && isCorrect ? 5 : 3;
        ctx.stroke();

        ctx.fillStyle = optColors[i];
        ctx.beginPath();
        ctx.roundRect(ox + 18, oy + 32, 48, 48, 12);
        ctx.fill();
        ctx.fillStyle = '#090d16';
        ctx.font = '900 24px sans-serif';
        ctx.fillText(optLetters[i], ox + 42, oy + 56);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 22px sans-serif';
        ctx.fillText(opt, ox + 82, oy + 56);
        ctx.restore();
      });
    }

    // Players Strip along bottom
    const ranked = [...this.players].sort((a, b) => b.score - a.score);
    const pw = 142;
    const gap = 10;
    let sx = width / 2 - (ranked.length * pw + (ranked.length - 1) * gap) / 2;
    for (const p of ranked) {
      const py = height - 154;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      ctx.roundRect(sx, py, pw, 76, 16);
      ctx.fill();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 13px sans-serif';
      ctx.fillText(p.nickname.slice(0, 11), sx + pw / 2, py + 20);

      ctx.fillStyle = '#fde047';
      ctx.font = '900 16px sans-serif';
      ctx.fillText(`${p.score}`, sx + pw / 2, py + 43);

      ctx.fillStyle = p.choice !== null ? '#34d399' : '#94a3b8';
      ctx.font = '700 11px sans-serif';
      const status =
        this.phase === 'REVEAL'
          ? p.choice === this.question?.ans
            ? `✓ +${p.lastGain}`
            : '✗ Salah'
          : p.choice !== null
          ? '✓ Terkunci'
          : '...';
      ctx.fillText(status, sx + pw / 2, py + 62);
      sx += pw + gap;
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 360, height - 56, 720, 36, 18);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px sans-serif';
    ctx.fillText(this.ticker, width / 2, height - 38);

    if (this.phase === 'GAME_OVER') {
      ctx.fillStyle = 'rgba(7, 11, 20, 0.84)';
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
      ctx.fillText(`🏆 ${ranked[0]?.nickname || 'Juara'} JUARA KUIS!`, width / 2, 160);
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
