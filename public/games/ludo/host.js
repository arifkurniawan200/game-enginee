import { ACTION } from '/shared/protocol.js';

const SEAT_THEMES = [
  { name: 'Biru', color: '#22d3ee', dark: '#083344', startTrack: 0 },   // P1: Bottom-Left
  { name: 'Merah', color: '#f43f5e', dark: '#4c0519', startTrack: 13 }, // P2: Top-Left
  { name: 'Hijau', color: '#a3e635', dark: '#1a2e05', startTrack: 26 }, // P3: Top-Right
  { name: 'Kuning', color: '#facc15', dark: '#451a03', startTrack: 39 }, // P4: Bottom-Right
];

// Standard 52-cell clockwise outer Ludo track [col, row] on a 15x15 grid
const MAIN_TRACK = [
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  [0, 7], [0, 6],
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  [7, 0], [8, 0],
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  [14, 7], [14, 8],
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  [7, 14], [6, 14],
];

// 8 Safe squares (4 start tiles + 4 star tiles)
const SAFE_TRACK_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const STAR_TRACK_INDICES = new Set([8, 21, 34, 47]);

const HOME_STRETCHES = [
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]], // P1 Bottom -> Up
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],     // P2 Left -> Right
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],     // P3 Top -> Down
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]], // P4 Right -> Left
];

const BASE_TOKEN_SLOTS = [
  [[1.8, 10.8], [3.6, 10.8], [1.8, 12.6], [3.6, 12.6]], // P1 Bottom-Left
  [[1.8, 1.8], [3.6, 1.8], [1.8, 3.6], [3.6, 3.6]],     // P2 Top-Left
  [[10.8, 1.8], [12.6, 1.8], [10.8, 3.6], [12.6, 3.6]], // P3 Top-Right
  [[10.8, 10.8], [12.6, 10.8], [10.8, 12.6], [12.6, 12.6]], // P4 Bottom-Right
];

const FINISH_COORDS = [
  [7.0, 8.15], // P1 Bottom triangle
  [5.85, 7.0], // P2 Left triangle
  [7.0, 5.85], // P3 Top triangle
  [8.15, 7.0], // P4 Right triangle
];

export default class LudoPartyHost {
  constructor(canvas, ctx, initialPlayers, engineApi) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
    this.engineApi = engineApi;
    this.initialPlayers = initialPlayers || [];

    this.boardX = 32;
    this.boardY = 30;
    this.cell = 44; // 15 * 44 = 660px

    this.particles = [];
    this.seatEmotes = new Map(); // seatIndex -> { emoji, timer }
    this.slotToSeat = new Map();

    this.resetMatch();
  }

  resetMatch() {
    this.slotToSeat.clear();
    this.seats = [];

    const sortedHumans = [...this.initialPlayers].sort((a, b) => a.slot - b.slot);

    for (let seatIdx = 0; seatIdx < 4; seatIdx++) {
      const theme = SEAT_THEMES[seatIdx];
      const human = sortedHumans[seatIdx] || null;
      if (human) {
        this.slotToSeat.set(human.slot, seatIdx);
      }
      this.seats.push({
        seatIdx,
        humanSlot: human ? human.slot : null,
        isBot: !human,
        nickname: human ? human.nickname : `Bot ${theme.name}`,
        color: theme.color,
        dark: theme.dark,
        startTrack: theme.startTrack,
        score: 0,
        consecutiveSixes: 0,
        tokens: [-1, -1, -1, -1], // -1 = base, 0..50 = track, 51..55 = stretch, 56 = finish
      });
    }

    this.turnSeat = 0;
    this.phase = 'TURN_WAIT_ROLL'; // TURN_WAIT_ROLL | DICE_ROLLING | TURN_PICK_TOKEN | TOKEN_MOVING | PAUSE_NEXT | GAME_OVER
    this.dice = 1;
    this.diceDisplay = 1;
    this.phaseTimer = 0;
    this.turnClock = 15;
    this.validMoves = [];
    this.movingAnim = null;
    this.ticker = `${this.seats[0].nickname} memulai permainan!`;
    this.winnerSeat = null;

    this.syncAllPhones();
  }

  onPlayerJoined(player) {
    // Allow late joiner to take over a Bot seat
    const botSeat = this.seats.find((s) => s.isBot);
    if (!botSeat) return;
    botSeat.isBot = false;
    botSeat.humanSlot = player.slot;
    botSeat.nickname = player.nickname;
    this.slotToSeat.set(player.slot, botSeat.seatIdx);
    this.ticker = `${player.nickname} menggantikan Bot di kursi P${botSeat.seatIdx + 1}!`;
    this.syncAllPhones();
  }

  onPlayerLeft(playerSlot) {
    const seatIdx = this.slotToSeat.get(playerSlot);
    if (seatIdx === undefined) return;
    this.slotToSeat.delete(playerSlot);
    const seat = this.seats[seatIdx];
    const theme = SEAT_THEMES[seatIdx];
    seat.isBot = true;
    seat.humanSlot = null;
    seat.nickname = `Bot ${theme.name}`;
    this.ticker = `Pemain keluar — diambil alih oleh ${seat.nickname}.`;
    this.syncAllPhones();
  }

  onEmote(playerSlot, emoji) {
    const seatIdx = this.slotToSeat.get(playerSlot);
    if (seatIdx === undefined) return;
    this.seatEmotes.set(seatIdx, { emoji, timer: 2.3 });
  }

  onInput(playerSlot, actionCode, pressed) {
    if (!pressed) return;
    const seatIdx = this.slotToSeat.get(playerSlot);
    if (seatIdx === undefined) return;

    if (this.phase === 'GAME_OVER' && actionCode === ACTION.REMATCH) {
      if (playerSlot === 0 || this.initialPlayers[0]?.slot === playerSlot) {
        this.resetMatch();
      }
      return;
    }

    if (seatIdx !== this.turnSeat) return;

    if (this.phase === 'TURN_WAIT_ROLL' && actionCode === ACTION.ACTION) {
      this.startDiceRoll();
      return;
    }

    if (this.phase === 'TURN_PICK_TOKEN') {
      const tokenIdxMap = {
        [ACTION.TOKEN_0]: 0,
        [ACTION.TOKEN_1]: 1,
        [ACTION.TOKEN_2]: 2,
        [ACTION.TOKEN_3]: 3,
      };
      const pickedIdx = tokenIdxMap[actionCode];
      if (pickedIdx === undefined) return;
      const move = this.validMoves.find((m) => m.tokenIndex === pickedIdx);
      if (move) {
        this.executeMove(move);
      }
    }
  }

  syncAllPhones(vibrateMap = {}) {
    if (!this.engineApi?.sendToPlayer) return;
    const activeSeat = this.seats[this.turnSeat];

    for (const seat of this.seats) {
      if (seat.humanSlot === null) continue;
      const vib = vibrateMap[seat.humanSlot] || 0;

      if (this.phase === 'GAME_OVER') {
        const winner = this.seats[this.winnerSeat];
        const sorted = [...this.seats].sort((a, b) => {
          const finA = a.tokens.filter((t) => t === 56).length;
          const finB = b.tokens.filter((t) => t === 56).length;
          return finB - finA || b.score - a.score;
        });
        const rank = sorted.findIndex((s) => s.seatIdx === seat.seatIdx) + 1;
        this.engineApi.sendToPlayer(
          seat.humanSlot,
          {
            phase: 'GAME_OVER',
            winnerSlot: winner.humanSlot,
            winnerName: winner.nickname,
            rankText: `Peringkat #${rank} • Skor ${seat.score}`,
          },
          vib
        );
        continue;
      }

      if (seat.seatIdx === this.turnSeat) {
        if (this.phase === 'TURN_WAIT_ROLL') {
          this.engineApi.sendToPlayer(
            seat.humanSlot,
            {
              phase: 'ROLL',
              hint: seat.consecutiveSixes > 0 ? 'Bonus lempar angka 6!' : 'Ketuk untuk melempar dadu',
            },
            vib
          );
        } else if (this.phase === 'TURN_PICK_TOKEN') {
          this.engineApi.sendToPlayer(
            seat.humanSlot,
            {
              phase: 'PICK_TOKEN',
              dice: this.dice,
              validMoves: this.validMoves,
            },
            vib
          );
        } else {
          this.engineApi.sendToPlayer(
            seat.humanSlot,
            {
              phase: 'WAIT',
              turnTitle: 'Giliran Kamu',
              message: this.phase === 'DICE_ROLLING' ? 'Mengocok dadu...' : 'Menggerakkan bidak...',
              dice: this.phase === 'DICE_ROLLING' ? null : this.dice,
            },
            vib
          );
        }
      } else {
        this.engineApi.sendToPlayer(
          seat.humanSlot,
          {
            phase: 'WAIT',
            turnTitle: `Giliran P${activeSeat.seatIdx + 1}`,
            message: `${activeSeat.nickname} sedang bermain...`,
            dice: this.phase === 'TURN_PICK_TOKEN' || this.phase === 'TOKEN_MOVING' ? this.dice : null,
          },
          vib
        );
      }
    }
  }

  getTrackIndex(seatIdx, step) {
    if (step < 0 || step > 50) return -1;
    return (this.seats[seatIdx].startTrack + step) % 52;
  }

  getValidMoves(seatIdx, dice) {
    const seat = this.seats[seatIdx];
    const moves = [];

    for (let i = 0; i < 4; i++) {
      const step = seat.tokens[i];
      if (step === 56) continue;

      if (step === -1) {
        if (dice === 6) {
          const targetTrack = this.getTrackIndex(seatIdx, 0);
          const captures = this.findOpponentsAtTrack(seatIdx, targetTrack).length > 0;
          moves.push({
            tokenIndex: i,
            fromStep: -1,
            toStep: 0,
            captures,
            finishes: false,
            safe: true,
            label: captures ? '⚔️ Keluar & Tendang!' : 'Keluar Base',
          });
        }
        continue;
      }

      const toStep = step + dice;
      if (toStep > 56) continue;

      if (toStep === 56) {
        moves.push({
          tokenIndex: i,
          fromStep: step,
          toStep,
          captures: false,
          finishes: true,
          safe: true,
          label: '🏁 Masuk Finish!',
        });
        continue;
      }

      if (toStep <= 50) {
        const targetTrack = this.getTrackIndex(seatIdx, toStep);
        const isSafe = SAFE_TRACK_INDICES.has(targetTrack);
        const opponents = isSafe ? [] : this.findOpponentsAtTrack(seatIdx, targetTrack);
        const captures = opponents.length > 0;
        let label = `Maju +${dice}`;
        if (captures) label = `⚔️ Tendang P${opponents[0].seatIdx + 1}!`;
        else if (isSafe) label = '★ Zona Aman';

        moves.push({
          tokenIndex: i,
          fromStep: step,
          toStep,
          captures,
          finishes: false,
          safe: isSafe,
          label,
        });
      } else {
        moves.push({
          tokenIndex: i,
          fromStep: step,
          toStep,
          captures: false,
          finishes: false,
          safe: true,
          label: 'Jalur Rumah',
        });
      }
    }

    return moves;
  }

  findOpponentsAtTrack(mySeatIdx, trackIdx) {
    if (trackIdx < 0 || SAFE_TRACK_INDICES.has(trackIdx)) return [];
    const hits = [];
    for (const other of this.seats) {
      if (other.seatIdx === mySeatIdx) continue;
      for (let t = 0; t < 4; t++) {
        if (this.getTrackIndex(other.seatIdx, other.tokens[t]) === trackIdx) {
          hits.push({ seatIdx: other.seatIdx, tokenIndex: t });
        }
      }
    }
    return hits;
  }

  pickBestMoveForBot(moves) {
    return [...moves].sort((a, b) => {
      const score = (m) =>
        (m.finishes ? 1000 : 0) +
        (m.captures ? 600 : 0) +
        (m.fromStep === -1 ? 300 : 0) +
        (m.safe ? 120 : 0) +
        m.toStep;
      return score(b) - score(a);
    })[0];
  }

  startDiceRoll() {
    this.phase = 'DICE_ROLLING';
    this.phaseTimer = 0.48;
    this.ticker = `${this.seats[this.turnSeat].nickname} melempar dadu...`;
    this.syncAllPhones();
  }

  finishDiceRoll() {
    const seat = this.seats[this.turnSeat];
    this.dice = 1 + Math.floor(Math.random() * 6);
    this.diceDisplay = this.dice;

    if (this.dice === 6 && seat.consecutiveSixes >= 2) {
      seat.consecutiveSixes = 0;
      this.ticker = `${seat.nickname} dapat 6 tiga kali! Giliran hangus.`;
      this.phase = 'PAUSE_NEXT';
      this.phaseTimer = 1.0;
      this.syncAllPhones();
      return;
    }

    const moves = this.getValidMoves(this.turnSeat, this.dice);
    if (moves.length === 0) {
      this.ticker = `${seat.nickname} dapat ${this.dice} — tidak ada bidak valid.`;
      this.phase = 'PAUSE_NEXT';
      this.phaseTimer = 0.9;
      this.syncAllPhones();
      return;
    }

    if (moves.length === 1) {
      this.executeMove(moves[0]);
      return;
    }

    if (seat.isBot) {
      this.executeMove(this.pickBestMoveForBot(moves));
      return;
    }

    this.validMoves = moves;
    this.phase = 'TURN_PICK_TOKEN';
    this.turnClock = 15;
    this.ticker = `${seat.nickname} dapat ${this.dice}! Pilih bidak di HP.`;
    this.syncAllPhones();
  }

  executeMove(move) {
    const seat = this.seats[this.turnSeat];
    this.validMoves = [];
    this.phase = 'TOKEN_MOVING';

    const steps = [];
    if (move.fromStep === -1) {
      steps.push(0);
    } else {
      for (let s = move.fromStep + 1; s <= move.toStep; s++) {
        steps.push(s);
      }
    }

    this.movingAnim = {
      seatIdx: this.turnSeat,
      tokenIndex: move.tokenIndex,
      steps,
      stepIdx: 0,
      stepTimer: 0.11,
      fromStep: move.fromStep,
      toStep: move.toStep,
    };

    this.ticker = `${seat.nickname} menggerakkan Bidak #${move.tokenIndex + 1}...`;
    this.syncAllPhones();
  }

  completeMove() {
    const anim = this.movingAnim;
    this.movingAnim = null;
    const seat = this.seats[anim.seatIdx];
    const finalStep = anim.toStep;
    seat.tokens[anim.tokenIndex] = finalStep;
    seat.score += anim.fromStep === -1 ? 10 : this.dice * 2;

    const vibrateMap = {};
    let didCapture = false;

    if (finalStep <= 50) {
      const trackIdx = this.getTrackIndex(seat.seatIdx, finalStep);
      const hits = this.findOpponentsAtTrack(seat.seatIdx, trackIdx);
      if (hits.length > 0) {
        didCapture = true;
        seat.score += 50 * hits.length;
        const coords = this.getCellCenter(MAIN_TRACK[trackIdx][0], MAIN_TRACK[trackIdx][1]);
        this.spawnBurst(coords.x, coords.y, seat.color);

        for (const h of hits) {
          const victim = this.seats[h.seatIdx];
          victim.tokens[h.tokenIndex] = -1;
          if (victim.humanSlot !== null) {
            vibrateMap[victim.humanSlot] = 220;
          }
        }
        this.ticker = `⚔️ ${seat.nickname} menendang bidak lawan! (+50 & Bonus Lempar)`;
      }
    }

    if (finalStep === 56) {
      seat.score += 100;
      const fCoord = FINISH_COORDS[seat.seatIdx];
      const pt = this.getCellCenter(fCoord[0], fCoord[1]);
      this.spawnBurst(pt.x, pt.y, seat.color);
      this.ticker = `🏁 Bidak #${anim.tokenIndex + 1} milik ${seat.nickname} masuk FINISH! (+100)`;
    }

    // Check Win Condition (all 4 tokens at 56)
    const finishedCount = seat.tokens.filter((t) => t === 56).length;
    if (finishedCount === 4) {
      this.winnerSeat = seat.seatIdx;
      this.phase = 'GAME_OVER';
      this.ticker = `🏆 ${seat.nickname} MENANG!`;
      this.syncAllPhones(vibrateMap);
      return;
    }

    // Bonus roll on 6 or capture
    if (this.dice === 6 || didCapture) {
      seat.consecutiveSixes = this.dice === 6 ? seat.consecutiveSixes + 1 : 0;
      this.phase = 'TURN_WAIT_ROLL';
      this.turnClock = 15;
      if (!didCapture) {
        this.ticker = `🎲 ${seat.nickname} dapat 6 — bonus lempar lagi!`;
      }
      this.syncAllPhones(vibrateMap);
      return;
    }

    seat.consecutiveSixes = 0;
    this.advanceTurn(vibrateMap);
  }

  advanceTurn(vibrateMap = {}) {
    this.turnSeat = (this.turnSeat + 1) % 4;
    this.phase = 'TURN_WAIT_ROLL';
    this.turnClock = 15;
    this.ticker = `Giliran ${this.seats[this.turnSeat].nickname}!`;
    this.syncAllPhones(vibrateMap);
  }

  spawnBurst(x, y, color) {
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      const spd = 80 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45,
        maxLife: 0.45,
        color,
      });
    }
  }

  update(dt) {
    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // Emote bubbles
    for (const [seatIdx, em] of this.seatEmotes.entries()) {
      em.timer -= dt;
      if (em.timer <= 0) this.seatEmotes.delete(seatIdx);
    }

    const activeSeat = this.seats[this.turnSeat];

    if (this.phase === 'TURN_WAIT_ROLL') {
      if (activeSeat.isBot) {
        this.turnClock -= dt;
        if (this.turnClock <= 14.35) {
          this.startDiceRoll();
        }
      } else {
        this.turnClock -= dt;
        if (this.turnClock <= 0) {
          this.startDiceRoll();
        }
      }
    } else if (this.phase === 'DICE_ROLLING') {
      this.phaseTimer -= dt;
      this.diceDisplay = 1 + Math.floor(Math.random() * 6);
      if (this.phaseTimer <= 0) {
        this.finishDiceRoll();
      }
    } else if (this.phase === 'TURN_PICK_TOKEN') {
      this.turnClock -= dt;
      if (this.turnClock <= 0 && this.validMoves.length > 0) {
        this.executeMove(this.pickBestMoveForBot(this.validMoves));
      }
    } else if (this.phase === 'TOKEN_MOVING' && this.movingAnim) {
      this.movingAnim.stepTimer -= dt;
      if (this.movingAnim.stepTimer <= 0) {
        const nextStep = this.movingAnim.steps[this.movingAnim.stepIdx];
        this.seats[this.movingAnim.seatIdx].tokens[this.movingAnim.tokenIndex] = nextStep;
        this.movingAnim.stepIdx += 1;
        this.movingAnim.stepTimer = 0.11;

        if (this.movingAnim.stepIdx >= this.movingAnim.steps.length) {
          this.completeMove();
        }
      }
    } else if (this.phase === 'PAUSE_NEXT') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.advanceTurn();
      }
    }
  }

  getCellCenter(col, row) {
    return {
      x: this.boardX + (col + 0.5) * this.cell,
      y: this.boardY + (row + 0.5) * this.cell,
    };
  }

  getTokenGridPos(seatIdx, tokenIndex, step) {
    if (step === -1) return BASE_TOKEN_SLOTS[seatIdx][tokenIndex];
    if (step <= 50) return MAIN_TRACK[this.getTrackIndex(seatIdx, step)];
    if (step <= 55) return HOME_STRETCHES[seatIdx][step - 51];
    return FINISH_COORDS[seatIdx];
  }

  renderBoard() {
    const { ctx, boardX: bx, boardY: by, cell: c } = this;
    const size = c * 15;

    // Outer frame
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(bx - 6, by - 6, size + 12, size + 12, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draw 52 main track tiles
    for (let i = 0; i < 52; i++) {
      const [col, row] = MAIN_TRACK[i];
      const x = bx + col * c;
      const y = by + row * c;

      let fill = '#1e293b';
      if (i === 0) fill = SEAT_THEMES[0].color;
      else if (i === 13) fill = SEAT_THEMES[1].color;
      else if (i === 26) fill = SEAT_THEMES[2].color;
      else if (i === 39) fill = SEAT_THEMES[3].color;

      ctx.fillStyle = fill;
      ctx.fillRect(x, y, c, c);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, c, c);

      if (STAR_TRACK_INDICES.has(i)) {
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', x + c / 2, y + c / 2 + 1);
      } else if (i === 0 || i === 13 || i === 26 || i === 39) {
        ctx.fillStyle = '#090d16';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', x + c / 2, y + c / 2 + 1);
      }
    }

    // Draw 4 Home Stretches
    for (let s = 0; s < 4; s++) {
      for (const [col, row] of HOME_STRETCHES[s]) {
        const x = bx + col * c;
        const y = by + row * c;
        ctx.fillStyle = SEAT_THEMES[s].color;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(x, y, c, c);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#0f172a';
        ctx.strokeRect(x, y, c, c);
      }
    }

    // Draw 4 Corner Bases (6x6)
    const baseBoxes = [
      { col: 0, row: 9, theme: SEAT_THEMES[0] }, // P1
      { col: 0, row: 0, theme: SEAT_THEMES[1] }, // P2
      { col: 9, row: 0, theme: SEAT_THEMES[2] }, // P3
      { col: 9, row: 9, theme: SEAT_THEMES[3] }, // P4
    ];

    baseBoxes.forEach((b, seatIdx) => {
      const x = bx + b.col * c;
      const y = by + b.row * c;
      const w = 6 * c;

      ctx.fillStyle = b.theme.dark;
      ctx.fillRect(x, y, w, w);
      ctx.strokeStyle = b.theme.color;
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 2, y + 2, w - 4, w - 4);

      // Inner white-tinted yard
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.roundRect(x + c * 0.85, y + c * 0.85, w - c * 1.7, w - c * 1.7, 16);
      ctx.fill();

      // 4 token circles in base
      for (const [sc, sr] of BASE_TOKEN_SLOTS[seatIdx]) {
        const center = this.getCellCenter(sc, sr);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.arc(center.x, center.y, c * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = b.theme.color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });

    // Center 3x3 Finish Triangles
    const cx = bx + 7.5 * c;
    const cy = by + 7.5 * c;
    const left = bx + 6 * c;
    const right = bx + 9 * c;
    const top = by + 6 * c;
    const bottom = by + 9 * c;

    const tris = [
      { pts: [[left, bottom], [right, bottom], [cx, cy]], color: SEAT_THEMES[0].color }, // P1 Bottom
      { pts: [[left, top], [left, bottom], [cx, cy]], color: SEAT_THEMES[1].color },    // P2 Left
      { pts: [[left, top], [right, top], [cx, cy]], color: SEAT_THEMES[2].color },      // P3 Top
      { pts: [[right, top], [right, bottom], [cx, cy]], color: SEAT_THEMES[3].color },  // P4 Right
    ];

    for (const t of tris) {
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.moveTo(t.pts[0][0], t.pts[0][1]);
      ctx.lineTo(t.pts[1][0], t.pts[1][1]);
      ctx.lineTo(t.pts[2][0], t.pts[2][1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Center Trophy Emblem
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏆', cx, cy + 1);
  }

  renderTokens() {
    const { ctx, cell: c } = this;
    // Group tokens by visual grid key so overlapping tokens offset neatly
    const groups = new Map();

    for (const seat of this.seats) {
      for (let t = 0; t < 4; t++) {
        const step = seat.tokens[t];
        const [gx, gy] = this.getTokenGridPos(seat.seatIdx, t, step);
        const key = step === -1 ? `base-${seat.seatIdx}-${t}` : `${gx.toFixed(1)},${gy.toFixed(1)}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push({ seat, tokenIndex: t, gx, gy, step });
      }
    }

    for (const list of groups.values()) {
      const count = list.length;
      const radius = count > 1 ? c * 0.25 : c * 0.36;

      list.forEach((item, idx) => {
        const center = this.getCellCenter(item.gx, item.gy);
        let ox = 0;
        let oy = 0;
        if (count > 1) {
          const angle = (Math.PI * 2 * idx) / count;
          ox = Math.cos(angle) * (c * 0.2);
          oy = Math.sin(angle) * (c * 0.2);
        }

        const px = center.x + ox;
        const py = center.y + oy;
        const isMovable =
          this.phase === 'TURN_PICK_TOKEN' &&
          item.seat.seatIdx === this.turnSeat &&
          this.validMoves.some((m) => m.tokenIndex === item.tokenIndex);

        // Highlight ring for selectable tokens
        if (isMovable) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(px, py, radius + 5, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Token shadow + body
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.arc(px, py + 3, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = item.seat.color;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Token number
        ctx.fillStyle = '#090d16';
        ctx.font = `900 ${count > 1 ? 11 : 14}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(item.tokenIndex + 1), px, py + 1);
      });
    }
  }

  renderDice(x, y, size, value, color) {
    const { ctx } = this;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, 16);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();

    const pipOffsets = {
      1: [[0.5, 0.5]],
      2: [[0.28, 0.28], [0.72, 0.72]],
      3: [[0.28, 0.28], [0.5, 0.5], [0.72, 0.72]],
      4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
      5: [[0.28, 0.28], [0.72, 0.28], [0.5, 0.5], [0.28, 0.72], [0.72, 0.72]],
      6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
    };

    ctx.fillStyle = '#0f172a';
    for (const [px, py] of pipOffsets[value] || pipOffsets[1]) {
      ctx.beginPath();
      ctx.arc(x + px * size, y + py * size, size * 0.085, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  renderHud() {
    const { ctx } = this;
    const hudX = 720;
    const hudW = 528;

    // Header
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('🎲 LUDO PARTY (4P)', hudX, 34);

    // 4 Player Cards
    const cardH = 82;
    for (let i = 0; i < 4; i++) {
      const seat = this.seats[i];
      const y = 84 + i * (cardH + 12);
      const isTurn = i === this.turnSeat && this.phase !== 'GAME_OVER';
      const finCount = seat.tokens.filter((t) => t === 56).length;

      ctx.fillStyle = isTurn ? 'rgba(30, 41, 59, 0.95)' : 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(hudX, y, hudW, cardH, 16);
      ctx.fill();

      ctx.strokeStyle = isTurn ? seat.color : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = isTurn ? 3 : 1.5;
      ctx.stroke();

      // Avatar circle
      ctx.fillStyle = seat.color;
      ctx.beginPath();
      ctx.roundRect(hudX + 14, y + 15, 52, 52, 12);
      ctx.fill();
      ctx.fillStyle = '#090d16';
      ctx.font = '900 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`P${i + 1}`, hudX + 40, y + 41);

      // Name & Tag
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(seat.nickname, hudX + 82, y + 29);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 13px sans-serif';
      ctx.fillText(
        `Finish: ${finCount}/4  •  Skor: ${seat.score}${seat.isBot ? '  •  AI BOT' : ''}`,
        hudX + 82,
        y + 54
      );

      if (isTurn) {
        ctx.fillStyle = seat.color;
        ctx.beginPath();
        ctx.roundRect(hudX + hudW - 104, y + 24, 88, 32, 16);
        ctx.fill();
        ctx.fillStyle = '#090d16';
        ctx.font = '900 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GILIRAN', hudX + hudW - 60, y + 41);
      }

      // Emote Bubble
      const emote = this.seatEmotes.get(i);
      if (emote) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(hudX + hudW - 58, y - 14, 46, 34, 17);
        ctx.fill();
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(emote.emoji, hudX + hudW - 35, y + 4);
      }
    }

    // Dice & Activity Box
    const boxY = 472;
    const boxH = 218;
    const activeSeat = this.seats[this.turnSeat];

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(hudX, boxY, hudW, boxH, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    this.renderDice(hudX + 24, boxY + 26, 92, this.phase === 'DICE_ROLLING' ? this.diceDisplay : this.dice, activeSeat.color);

    ctx.fillStyle = activeSeat.color;
    ctx.font = '900 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`GILIRAN: ${activeSeat.nickname.toUpperCase()}`, hudX + 138, boxY + 30);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px sans-serif';
    ctx.fillText(this.ticker.slice(0, 42), hudX + 138, boxY + 58);
    if (this.ticker.length > 42) {
      ctx.fillText(this.ticker.slice(42, 84), hudX + 138, boxY + 80);
    }

    // Turn countdown bar
    if (this.phase === 'TURN_WAIT_ROLL' || this.phase === 'TURN_PICK_TOKEN') {
      const pct = Math.max(0, Math.min(1, this.turnClock / 15));
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(hudX + 24, boxY + 144, hudW - 48, 12, 6);
      ctx.fill();
      ctx.fillStyle = activeSeat.color;
      ctx.beginPath();
      ctx.roundRect(hudX + 24, boxY + 144, (hudW - 48) * pct, 12, 6);
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 12px sans-serif';
      ctx.fillText(`Timer giliran: ${Math.ceil(Math.max(0, this.turnClock))} detik`, hudX + 24, boxY + 168);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 13px sans-serif';
      ctx.fillText('Kirim emote dari HP kapan saja! 😂 😭 🔥 👏', hudX + 24, boxY + 166);
    }
  }

  renderVictoryOverlay() {
    if (this.phase !== 'GAME_OVER') return;
    const { ctx, width, height } = this;
    const winner = this.seats[this.winnerSeat];

    ctx.fillStyle = 'rgba(7, 11, 20, 0.82)';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 280, height / 2 - 170, 560, 340, 28);
    ctx.fill();
    ctx.strokeStyle = winner.color;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '48px sans-serif';
    ctx.fillText('🏆', width / 2, height / 2 - 96);

    ctx.fillStyle = winner.color;
    ctx.font = '900 32px sans-serif';
    ctx.fillText(`${winner.nickname} MENANG!`, width / 2, height / 2 - 32);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 16px sans-serif';
    ctx.fillText(`4/4 Bidak Finish • Skor Akhir: ${winner.score}`, width / 2, height / 2 + 16);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 15px sans-serif';
    ctx.fillText('Player 1 dapat menekan MAIN LAGI atau KEMBALI KE STORE di HP', width / 2, height / 2 + 92);
  }

  render() {
    const { ctx, width, height } = this;

    // Couch-party indigo/purple canvas backdrop
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#1e1b4b');
    grad.addColorStop(0.5, '#0f172a');
    grad.addColorStop(1, '#3b0764');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    this.renderBoard();
    this.renderTokens();

    // Particles
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.renderHud();
    this.renderVictoryOverlay();
  }
}
