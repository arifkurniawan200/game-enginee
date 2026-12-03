import { ACTION } from '/shared/protocol.js';

const BOARD_THEMES = {
  neon: {
    id: 'neon',
    label: 'Cyber Neon',
    bgStops: ['#1e1b4b', '#0f172a', '#3b0764'],
    frameBg: '#0f172a',
    frameBorder: 'rgba(255,255,255,0.22)',
    tileBg: '#1e293b',
    tileStroke: '#334155',
    starColor: '#fde047',
    yardBg: 'rgba(255,255,255,0.08)',
    slotBg: 'rgba(0,0,0,0.45)',
    seats: [
      { name: 'Biru', color: '#22d3ee', dark: '#083344', startTrack: 0 },
      { name: 'Merah', color: '#f43f5e', dark: '#4c0519', startTrack: 13 },
      { name: 'Hijau', color: '#a3e635', dark: '#1a2e05', startTrack: 26 },
      { name: 'Kuning', color: '#facc15', dark: '#451a03', startTrack: 39 },
    ],
  },
  classic: {
    id: 'classic',
    label: 'Kayu Klasik',
    bgStops: ['#451a03', '#29150a', '#713f12'],
    frameBg: '#fef3c7',
    frameBorder: '#92400e',
    tileBg: '#fffbeb',
    tileStroke: '#d6d3d1',
    starColor: '#d97706',
    yardBg: 'rgba(255,255,255,0.85)',
    slotBg: 'rgba(0,0,0,0.12)',
    seats: [
      { name: 'Biru', color: '#2563eb', dark: '#1e3a8a', startTrack: 0 },
      { name: 'Merah', color: '#dc2626', dark: '#7f1d1d', startTrack: 13 },
      { name: 'Hijau', color: '#16a34a', dark: '#14532d', startTrack: 26 },
      { name: 'Kuning', color: '#eab308', dark: '#854d0e', startTrack: 39 },
    ],
  },
  candy: {
    id: 'candy',
    label: 'Candy Arcade',
    bgStops: ['#4c1d95', '#701a75', '#1e3a8a'],
    frameBg: '#fdf2f8',
    frameBorder: '#f472b6',
    tileBg: '#ffffff',
    tileStroke: '#f5d0fe',
    starColor: '#ec4899',
    yardBg: 'rgba(255,255,255,0.85)',
    slotBg: 'rgba(15,23,42,0.12)',
    seats: [
      { name: 'Biru', color: '#38bdf8', dark: '#0284c7', startTrack: 0 },
      { name: 'Merah', color: '#fb7185', dark: '#e11d48', startTrack: 13 },
      { name: 'Hijau', color: '#4ade80', dark: '#16a34a', startTrack: 26 },
      { name: 'Kuning', color: '#fbbf24', dark: '#d97706', startTrack: 39 },
    ],
  },
};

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

const SAFE_TRACK_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const STAR_TRACK_INDICES = new Set([8, 21, 34, 47]);
const POWER_TRACK_INDICES = new Set([4, 17, 30, 43]);
const TURN_CLOCK_SECONDS = 12;

const HOME_STRETCHES = [
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
];

const BASE_TOKEN_SLOTS = [
  [[1.8, 10.8], [3.6, 10.8], [1.8, 12.6], [3.6, 12.6]],
  [[1.8, 1.8], [3.6, 1.8], [1.8, 3.6], [3.6, 3.6]],
  [[10.8, 1.8], [12.6, 1.8], [10.8, 3.6], [12.6, 3.6]],
  [[10.8, 10.8], [12.6, 10.8], [10.8, 12.6], [12.6, 12.6]],
];

const FINISH_COORDS = [
  [7.0, 8.15],
  [5.85, 7.0],
  [7.0, 5.85],
  [8.15, 7.0],
];

export default class LudoPartyHost {
  constructor(canvas, ctx, initialPlayers, engineApi) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
    this.engineApi = engineApi;

    this.boardX = 32;
    this.boardY = 30;
    this.cell = 44; // 15 * 44 = 660px

    this.animTime = 0;
    this.particles = [];
    this.slotEmotes = new Map(); // playerSlot -> { emoji, timer }
    this.boardPopups = []; // { x, y, emoji, caption, color, life, maxLife }
    this.reactionPrompts = new Map(); // playerSlot -> { id, kind, title, emoteIds, expiresAt }
    this.reactionSeq = 1;

    // Pre-game setup state
    this.screen = 'MAIN_MENU'; // MAIN_MENU | RULES | MATCH_SETUP | PLAYING | GAME_OVER
    this.boardTheme = 'neon';
    this.gameMode = 'classic'; // classic (4 tokens) | quick (2 tokens, 1 starts out)
    this.fillBots = true;
    this.chaosMode = true;
    this.confetti = [];
    this.lastClockBeep = 4;

    // Human roster (up to 4 seats)
    this.humans = new Map(); // slot -> { slot, nickname, seatIdx, ready, tokenShape, tokenIcon }
    const sorted = [...(initialPlayers || [])].sort((a, b) => a.slot - b.slot);
    sorted.forEach((p, idx) => {
      if (idx < 4) {
        this.humans.set(p.slot, {
          slot: p.slot,
          nickname: p.nickname,
          seatIdx: idx,
          ready: false,
          tokenShape: 'classic',
          tokenIcon: 'number',
        });
      }
    });

    // Gameplay state placeholders
    this.seats = [];
    this.slotToSeat = new Map();
    this.tokenCount = 4;
    this.turnSeat = 0;
    this.phase = 'TURN_WAIT_ROLL';
    this.dice = 1;
    this.diceDisplay = 1;
    this.phaseTimer = 0;
    this.turnClock = TURN_CLOCK_SECONDS;
    this.validMoves = [];
    this.movingAnim = null;
    this.ticker = '';
    this.winnerSeat = null;

    this.syncAllPhones();
  }

  get theme() {
    return BOARD_THEMES[this.boardTheme] || BOARD_THEMES.neon;
  }

  getLeaderSlot() {
    if (this.engineApi?.getLeaderSlot) {
      return this.engineApi.getLeaderSlot();
    }
    const first = Array.from(this.humans.values()).sort((a, b) => a.slot - b.slot)[0];
    return first ? first.slot : 0;
  }

  isLeader(slot) {
    return slot === this.getLeaderSlot();
  }

  findFreeSeatIdx() {
    const taken = new Set(Array.from(this.humans.values()).map((h) => h.seatIdx));
    for (let i = 0; i < 4; i++) {
      if (!taken.has(i)) return i;
    }
    return null;
  }

  getHumanAtSeat(seatIdx) {
    for (const h of this.humans.values()) {
      if (h.seatIdx === seatIdx) return h;
    }
    return null;
  }

  canStartMatch() {
    if (this.humans.size === 0) return false;
    return this.fillBots || this.humans.size >= 2;
  }

  onLeaderChanged() {
    this.syncAllPhones();
  }

  onPlayerJoined(player) {
    if (this.humans.has(player.slot)) return;
    const freeSeat = this.findFreeSeatIdx();
    if (freeSeat === null) return;

    this.humans.set(player.slot, {
      slot: player.slot,
      nickname: player.nickname,
      seatIdx: freeSeat,
      ready: false,
      tokenShape: 'classic',
      tokenIcon: 'number',
    });

    if (this.screen === 'PLAYING') {
      const seat = this.seats[freeSeat];
      if (seat && (seat.isBot || !seat.active)) {
        seat.active = true;
        seat.isBot = false;
        seat.humanSlot = player.slot;
        seat.nickname = player.nickname;
        seat.tokenShape = 'classic';
        seat.tokenIcon = 'number';
        this.slotToSeat.set(player.slot, seat.seatIdx);
        this.ticker = `${player.nickname} masuk ke kursi ${this.theme.seats[freeSeat].name}!`;
      }
    }
    this.syncAllPhones();
  }

  onPlayerLeft(playerSlot) {
    this.humans.delete(playerSlot);
    this.reactionPrompts.delete(playerSlot);
    if (this.screen === 'PLAYING') {
      const seatIdx = this.slotToSeat.get(playerSlot);
      if (seatIdx !== undefined) {
        this.slotToSeat.delete(playerSlot);
        const seat = this.seats[seatIdx];
        const st = this.theme.seats[seatIdx];
        seat.isBot = true;
        seat.humanSlot = null;
        seat.nickname = `Bot ${st.name}`;
        seat.tokenShape = 'pawn';
        seat.tokenIcon = '🤖';
        this.ticker = `Pemain keluar — diambil alih oleh ${seat.nickname}.`;
      }
    }
    this.syncAllPhones();
  }

  spawnBoardPopup(x, y, emoji, caption, color) {
    // Keep popup comfortably inside the board frame
    const clampedX = Math.max(this.boardX + 75, Math.min(this.boardX + this.cell * 15 - 75, x));
    const clampedY = Math.max(this.boardY + 60, Math.min(this.boardY + this.cell * 15 - 30, y));
    this.boardPopups.push({
      x: clampedX,
      y: clampedY,
      emoji,
      caption: caption || '',
      color: color || '#ffffff',
      life: 2.5,
      maxLife: 2.5,
    });
  }

  getSeatPopupAnchor(seat) {
    // Anchor popup over the player's last moved token, or any active token on board
    const idx = seat.lastMovedToken ?? 0;
    const step = seat.tokens[idx] ?? -1;
    const [gx, gy] = this.getTokenGridPos(seat.seatIdx, idx, step);
    return this.getCellCenter(gx, gy);
  }

  onEmote(playerSlot, emoji) {
    this.slotEmotes.set(playerSlot, { emoji, timer: 2.6 });

    if (this.screen === 'PLAYING') {
      const seatIdx = this.slotToSeat.get(playerSlot);
      if (seatIdx !== undefined) {
        const seat = this.seats[seatIdx];
        const anchor = this.getSeatPopupAnchor(seat);
        this.spawnBoardPopup(anchor.x, anchor.y - 16, emoji, seat.nickname, seat.color);
      }
    }
  }

  onPlayerAction(playerSlot, payload) {
    if (!payload || !payload.kind) return;
    const leader = this.isLeader(playerSlot);

    switch (payload.kind) {
      case 'MENU_SELECT': {
        if (!leader) return;
        if (payload.target === 'SETUP') {
          this.screen = 'MATCH_SETUP';
          for (const h of this.humans.values()) h.ready = false;
          this.syncAllPhones();
        } else if (payload.target === 'RULES') {
          this.screen = 'RULES';
          this.syncAllPhones();
        } else if (payload.target === 'MAIN_MENU') {
          this.screen = 'MAIN_MENU';
          this.syncAllPhones();
        }
        break;
      }

      case 'SET_COLOR': {
        if (this.screen !== 'MATCH_SETUP') return;
        const targetSeat = Number(payload.seatIdx);
        if (targetSeat < 0 || targetSeat > 3) return;
        const human = this.humans.get(playerSlot);
        if (!human) return;
        const existing = this.getHumanAtSeat(targetSeat);
        if (existing && existing.slot !== playerSlot) return;
        human.seatIdx = targetSeat;
        this.syncAllPhones();
        break;
      }

      case 'SET_NAME': {
        if (this.screen !== 'MATCH_SETUP') return;
        const human = this.humans.get(playerSlot);
        if (!human) return;
        const clean = String(payload.nickname || '').trim().slice(0, 16);
        if (!clean) return;
        human.nickname = clean;
        this.syncAllPhones();
        break;
      }

      case 'SET_TOKEN_STYLE': {
        if (this.screen !== 'MATCH_SETUP') return;
        const human = this.humans.get(playerSlot);
        if (!human) return;
        const validShapes = new Set(['classic', 'pawn', 'star', 'diamond', 'hex']);
        const validIcons = new Set(['number', '🚀', '🐱', '🦊', '🤖', '👾', '👑', '⚡', '🔥', '💎']);
        if (payload.shape && validShapes.has(payload.shape)) {
          human.tokenShape = payload.shape;
        }
        if (payload.icon && validIcons.has(payload.icon)) {
          human.tokenIcon = payload.icon;
        }
        this.syncAllPhones();
        break;
      }

      case 'TOGGLE_READY': {
        if (this.screen !== 'MATCH_SETUP') return;
        const human = this.humans.get(playerSlot);
        if (!human) return;
        human.ready = !human.ready;
        this.syncAllPhones();
        break;
      }

      case 'SET_THEME': {
        if (!leader || this.screen !== 'MATCH_SETUP') return;
        if (BOARD_THEMES[payload.theme]) {
          this.boardTheme = payload.theme;
          this.syncAllPhones();
        }
        break;
      }

      case 'SET_MODE': {
        if (!leader || this.screen !== 'MATCH_SETUP') return;
        if (payload.mode === 'classic' || payload.mode === 'quick') {
          this.gameMode = payload.mode;
          this.syncAllPhones();
        }
        break;
      }

      case 'TOGGLE_BOTS': {
        if (!leader || this.screen !== 'MATCH_SETUP') return;
        this.fillBots = !this.fillBots;
        this.syncAllPhones();
        break;
      }

      case 'TOGGLE_CHAOS': {
        if (!leader || this.screen !== 'MATCH_SETUP') return;
        this.chaosMode = !this.chaosMode;
        this.syncAllPhones();
        break;
      }

      case 'START_MATCH': {
        if (!leader || this.screen !== 'MATCH_SETUP') return;
        if (!this.canStartMatch()) return;
        this.startMatch();
        break;
      }
    }
  }

  startMatch() {
    this.slotToSeat.clear();
    this.reactionPrompts.clear();
    this.boardPopups = [];
    this.confetti = [];
    this.seats = [];
    this.tokenCount = this.gameMode === 'quick' ? 2 : 4;

    const themeSeats = this.theme.seats;
    for (let seatIdx = 0; seatIdx < 4; seatIdx++) {
      const st = themeSeats[seatIdx];
      const human = this.getHumanAtSeat(seatIdx);
      const active = Boolean(human) || this.fillBots;

      if (human) {
        this.slotToSeat.set(human.slot, seatIdx);
      }

      const initialTokens = this.gameMode === 'quick' ? [0, -1] : [-1, -1, -1, -1];
      this.seats.push({
        seatIdx,
        active,
        humanSlot: human ? human.slot : null,
        isBot: !human && active,
        nickname: human ? human.nickname : `Bot ${st.name}`,
        color: st.color,
        dark: st.dark,
        startTrack: st.startTrack,
        tokenShape: human ? human.tokenShape : 'pawn',
        tokenIcon: human ? human.tokenIcon : '🤖',
        lastMovedToken: 0,
        score: 0,
        consecutiveSixes: 0,
        tokens: initialTokens,
        shields: initialTokens.map(() => false),
      });
    }

    // Start on leader's chosen seat if present, otherwise first active seat
    const leaderHuman = this.humans.get(this.getLeaderSlot());
    const firstActive = this.seats.find((s) => s.active);
    this.turnSeat = leaderHuman ? leaderHuman.seatIdx : firstActive ? firstActive.seatIdx : 0;

    this.screen = 'PLAYING';
    this.phase = 'TURN_WAIT_ROLL';
    this.dice = 1;
    this.diceDisplay = 1;
    this.phaseTimer = 0;
    this.turnClock = TURN_CLOCK_SECONDS;
    this.lastClockBeep = 4;
    this.validMoves = [];
    this.movingAnim = null;
    this.winnerSeat = null;
    this._reportedMatchResult = false;
    this.ticker = `${this.seats[this.turnSeat].nickname} memulai permainan!`;

    this.syncAllPhones();
  }

  onInput(playerSlot, actionCode, pressed) {
    if (!pressed) return;

    if (this.screen === 'GAME_OVER' && actionCode === ACTION.REMATCH) {
      if (this.isLeader(playerSlot)) {
        this.startMatch();
      }
      return;
    }

    if (this.screen !== 'PLAYING') return;
    const seatIdx = this.slotToSeat.get(playerSlot);
    if (seatIdx === undefined || seatIdx !== this.turnSeat) return;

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

  setReactionPrompt(playerSlot, kind, title, emoteIds) {
    if (playerSlot === null || playerSlot === undefined) return;
    this.reactionPrompts.set(playerSlot, {
      id: this.reactionSeq++,
      kind,
      title,
      emoteIds,
      timer: 5.5,
    });
  }

  getActiveReactionPrompt(playerSlot) {
    const p = this.reactionPrompts.get(playerSlot);
    if (!p || p.timer <= 0) return null;
    return { id: p.id, kind: p.kind, title: p.title, emoteIds: p.emoteIds };
  }

  syncAllPhones(vibrateMap = {}) {
    if (!this.engineApi?.sendToPlayer) return;
    const themeSeats = this.theme.seats;

    if (this.screen === 'MAIN_MENU' || this.screen === 'RULES') {
      for (const h of this.humans.values()) {
        this.engineApi.sendToPlayer(h.slot, {
          phase: this.screen,
          myColor: themeSeats[h.seatIdx].color,
          myNickname: h.nickname,
        });
      }
      return;
    }

    if (this.screen === 'MATCH_SETUP') {
      const colorsPayload = themeSeats.map((st, idx) => {
        const owner = this.getHumanAtSeat(idx);
        return {
          seatIdx: idx,
          name: st.name,
          color: st.color,
          ownerSlot: owner ? owner.slot : null,
          ownerName: owner ? owner.nickname : null,
        };
      });
      const canStart = this.canStartMatch();
      const startWarning = canStart ? '' : 'Aktifkan AI Bot atau ajak minimal 2 pemain untuk mulai.';

      for (const h of this.humans.values()) {
        this.engineApi.sendToPlayer(h.slot, {
          phase: 'MATCH_SETUP',
          mySeatIdx: h.seatIdx,
          myColor: themeSeats[h.seatIdx].color,
          myNickname: h.nickname,
          myReady: h.ready,
          myTokenShape: h.tokenShape,
          myTokenIcon: h.tokenIcon,
          colors: colorsPayload,
          boardTheme: this.boardTheme,
          gameMode: this.gameMode,
          fillBots: this.fillBots,
          chaosMode: this.chaosMode,
          canStart,
          startWarning,
        });
      }
      return;
    }

    // PLAYING or GAME_OVER
    const activeSeat = this.seats[this.turnSeat];
    for (const seat of this.seats) {
      if (seat.humanSlot === null) continue;
      const vib = vibrateMap[seat.humanSlot] || 0;
      const reactionPrompt = this.getActiveReactionPrompt(seat.humanSlot);

      if (this.screen === 'GAME_OVER') {
        const winner = this.seats[this.winnerSeat];
        const sorted = this.seats
          .filter((s) => s.active)
          .sort((a, b) => {
            const finA = a.tokens.filter((t) => t === 56).length;
            const finB = b.tokens.filter((t) => t === 56).length;
            return finB - finA || b.score - a.score;
          });
        const rank = sorted.findIndex((s) => s.seatIdx === seat.seatIdx) + 1;
        this.engineApi.sendToPlayer(
          seat.humanSlot,
          {
            phase: 'GAME_OVER',
            myColor: seat.color,
            myNickname: seat.nickname,
            myTokenIcon: seat.tokenIcon,
            winnerSlot: winner.humanSlot,
            winnerName: winner.nickname,
            rankText: `Peringkat #${rank} • Skor ${seat.score}`,
            reactionPrompt,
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
              myColor: seat.color,
              myTokenIcon: seat.tokenIcon,
              hint: seat.consecutiveSixes > 0 ? 'Bonus lempar angka 6!' : 'Ketuk untuk melempar dadu',
              reactionPrompt,
            },
            vib
          );
        } else if (this.phase === 'TURN_PICK_TOKEN') {
          this.engineApi.sendToPlayer(
            seat.humanSlot,
            {
              phase: 'PICK_TOKEN',
              myColor: seat.color,
              myTokenIcon: seat.tokenIcon,
              dice: this.dice,
              tokenCount: this.tokenCount,
              validMoves: this.validMoves,
              reactionPrompt,
            },
            vib
          );
        } else {
          this.engineApi.sendToPlayer(
            seat.humanSlot,
            {
              phase: 'WAIT',
              myColor: seat.color,
              myTokenIcon: seat.tokenIcon,
              turnTitle: 'Giliran Kamu',
              message: this.phase === 'DICE_ROLLING' ? 'Mengocok dadu...' : 'Menggerakkan bidak...',
              dice: this.phase === 'DICE_ROLLING' ? null : this.dice,
              reactionPrompt,
            },
            vib
          );
        }
      } else {
        this.engineApi.sendToPlayer(
          seat.humanSlot,
          {
            phase: 'WAIT',
            myColor: seat.color,
            myTokenIcon: seat.tokenIcon,
            turnTitle: `Giliran ${themeSeats[activeSeat.seatIdx].name}`,
            message: `${activeSeat.nickname} sedang bermain...`,
            dice: this.phase === 'TURN_PICK_TOKEN' || this.phase === 'TOKEN_MOVING' ? this.dice : null,
            reactionPrompt,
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

    for (let i = 0; i < seat.tokens.length; i++) {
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
        if (captures) label = `⚔️ Tendang ${this.theme.seats[opponents[0].seatIdx].name}!`;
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
      if (!other.active || other.seatIdx === mySeatIdx) continue;
      for (let t = 0; t < other.tokens.length; t++) {
        if (this.getTrackIndex(other.seatIdx, other.tokens[t]) === trackIdx) {
          hits.push({ seatIdx: other.seatIdx, tokenIndex: t });
        }
      }
    }
    return hits;
  }

  /**
   * Returns opponent seat indices whose token is 1..6 tiles behind our token on a vulnerable square.
   */
  findThreateningOpponents(mySeatIdx, step) {
    if (step < 0 || step > 50) return [];
    const myTrack = this.getTrackIndex(mySeatIdx, step);
    if (SAFE_TRACK_INDICES.has(myTrack)) return [];

    const chasers = new Set();
    for (const other of this.seats) {
      if (!other.active || other.seatIdx === mySeatIdx) continue;
      for (let t = 0; t < other.tokens.length; t++) {
        const otherStep = other.tokens[t];
        if (otherStep < 0 || otherStep > 50) continue;
        const otherTrack = this.getTrackIndex(other.seatIdx, otherStep);
        const distBehind = (myTrack - otherTrack + 52) % 52;
        if (distBehind >= 1 && distBehind <= 6) {
          chasers.add(other.seatIdx);
        }
      }
    }
    return Array.from(chasers);
  }

  /**
   * Returns opponent seat indices whose token we jumped over during fromStep -> toStep.
   */
  findPassedOpponents(mySeatIdx, fromStep, toStep) {
    if (fromStep < 0 || toStep <= fromStep + 1) return [];
    const passed = new Set();
    const maxStep = Math.min(toStep - 1, 50);

    for (let s = fromStep + 1; s <= maxStep; s++) {
      const trackIdx = this.getTrackIndex(mySeatIdx, s);
      for (const other of this.seats) {
        if (!other.active || other.seatIdx === mySeatIdx) continue;
        for (let t = 0; t < other.tokens.length; t++) {
          if (this.getTrackIndex(other.seatIdx, other.tokens[t]) === trackIdx) {
            passed.add(other.seatIdx);
          }
        }
      }
    }
    return Array.from(passed);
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
    this.engineApi?.sfx?.dice?.();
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
    this.turnClock = TURN_CLOCK_SECONDS;
    this.lastClockBeep = 4;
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

    const chasersBefore = this.findThreateningOpponents(this.turnSeat, move.fromStep);
    const passedOpponents = this.findPassedOpponents(this.turnSeat, move.fromStep, move.toStep);

    this.movingAnim = {
      seatIdx: this.turnSeat,
      tokenIndex: move.tokenIndex,
      steps,
      stepIdx: 0,
      stepTimer: 0.11,
      fromStep: move.fromStep,
      toStep: move.toStep,
      chasersBefore,
      passedOpponents,
    };

    this.ticker = `${seat.nickname} menggerakkan Bidak #${move.tokenIndex + 1}...`;
    this.syncAllPhones();
  }

  triggerChaosPower(seat, tokenIndex, trackIdx, vibrateMap) {
    const coords = this.getCellCenter(MAIN_TRACK[trackIdx][0], MAIN_TRACK[trackIdx][1]);
    this.engineApi?.sfx?.powerup?.();
    this.spawnBurst(coords.x, coords.y, '#fbbf24');

    // Collect swap candidates on main track (not safe tile, not shielded)
    const swapTargets = [];
    for (const other of this.seats) {
      if (!other.active || other.seatIdx === seat.seatIdx) continue;
      for (let ti = 0; ti < other.tokens.length; ti++) {
        const oStep = other.tokens[ti];
        if (oStep >= 1 && oStep <= 49 && !other.shields?.[ti]) {
          swapTargets.push({ other, tokenIndex: ti, oStep });
        }
      }
    }

    const roll = Math.random();
    if (roll < 0.28) {
      // +4 Langkah Warp!
      const curStep = seat.tokens[tokenIndex];
      const nextStep = Math.min(50, curStep + 4);
      seat.tokens[tokenIndex] = nextStep;
      seat.score += 20;
      this.spawnBoardPopup(coords.x, coords.y - 18, '⚡', 'CHAOS +4!', '#22d3ee');
      this.ticker = `⚡ CHAOS TILE! ${seat.nickname} melesat +4 langkah!`;
      return false;
    }

    if (roll < 0.56) {
      // Shield anti-capture!
      seat.shields[tokenIndex] = true;
      seat.score += 15;
      this.spawnBoardPopup(coords.x, coords.y - 18, '🛡️', 'PERISAI!', '#38bdf8');
      this.ticker = `🛡️ CHAOS TILE! Bidak ${seat.nickname} dapat PERISAI anti-tendang!`;
      return false;
    }

    if (roll < 0.8 && swapTargets.length > 0) {
      const target = swapTargets[Math.floor(Math.random() * swapTargets.length)];
      const myTrack = this.getTrackIndex(seat.seatIdx, seat.tokens[tokenIndex]);
      const theirTrack = this.getTrackIndex(target.other.seatIdx, target.oStep);
      // Convert global track back to relative steps cleanly inside 0..50
      const myNewStep = (theirTrack - seat.startTrack + 52) % 52;
      const theirNewStep = (myTrack - target.other.startTrack + 52) % 52;
      if (myNewStep <= 50 && theirNewStep <= 50) {
        seat.tokens[tokenIndex] = myNewStep;
        target.other.tokens[target.tokenIndex] = theirNewStep;
        this.spawnBoardPopup(coords.x, coords.y - 18, '🔀', 'TUKAR!', '#e879f9');
        if (target.other.humanSlot !== null) vibrateMap[target.other.humanSlot] = 140;
        this.ticker = `🔀 CHAOS SWAP! ${seat.nickname} bertukar posisi dengan ${target.other.nickname}!`;
        return false;
      }
    }

    // Extra Roll!
    seat.score += 25;
    this.spawnBoardPopup(coords.x, coords.y - 18, '🎲', 'BONUS ROLL!', '#fbbf24');
    this.ticker = `🎲 CHAOS TILE! ${seat.nickname} dapat bonus lempar dadu lagi!`;
    return true;
  }

  completeMove() {
    const anim = this.movingAnim;
    this.movingAnim = null;
    const seat = this.seats[anim.seatIdx];
    const finalStep = anim.toStep;
    seat.tokens[anim.tokenIndex] = finalStep;
    seat.lastMovedToken = anim.tokenIndex;
    seat.score += anim.fromStep === -1 ? 10 : this.dice * 2;

    const vibrateMap = {};
    let didCapture = false;
    let chaosExtraRoll = false;

    if (finalStep <= 50) {
      const trackIdx = this.getTrackIndex(seat.seatIdx, finalStep);
      const hits = this.findOpponentsAtTrack(seat.seatIdx, trackIdx);
      if (hits.length > 0) {
        const coords = this.getCellCenter(MAIN_TRACK[trackIdx][0], MAIN_TRACK[trackIdx][1]);
        const victimNames = [];
        for (const h of hits) {
          const victim = this.seats[h.seatIdx];
          if (victim.shields?.[h.tokenIndex]) {
            victim.shields[h.tokenIndex] = false;
            this.spawnBurst(coords.x, coords.y, '#38bdf8');
            this.spawnBoardPopup(coords.x, coords.y - 18, '🛡️', 'PERISAI HANCUR!', '#38bdf8');
            this.engineApi?.sfx?.powerup?.();
            this.ticker = `🛡️ Perisai ${victim.nickname} menahan serangan ${seat.nickname}!`;
            continue;
          }

          didCapture = true;
          seat.score += 50;
          victim.tokens[h.tokenIndex] = -1;
          victim.shields[h.tokenIndex] = false;
          victimNames.push(victim.nickname);
          if (victim.humanSlot !== null) {
            vibrateMap[victim.humanSlot] = 220;
            this.setReactionPrompt(
              victim.humanSlot,
              'VICTIM',
              `💀 Bidakmu dimakan ${seat.nickname}! Balas emote:`,
              [1, 7, 8, 0] // 😭 😡 😱 😂
            );
          } else {
            const vAnchor = this.getSeatPopupAnchor(victim);
            this.spawnBoardPopup(vAnchor.x, vAnchor.y - 12, '😭', victim.nickname, victim.color);
          }
        }

        if (didCapture) {
          this.engineApi?.sfx?.capture?.();
          this.spawnBurst(coords.x, coords.y, seat.color);
          this.spawnBoardPopup(coords.x, coords.y - 18, '💥', `${seat.nickname} MAKAN!`, seat.color);

          if (seat.humanSlot !== null) {
            vibrateMap[seat.humanSlot] = 45;
            this.setReactionPrompt(
              seat.humanSlot,
              'CAPTURE',
              `⚔️ Kamu makan ${victimNames[0]}! Kirim emote:`,
              [4, 0, 2, 9] // 😈 😂 🔥 👋
            );
          } else {
            this.spawnBoardPopup(coords.x + 28, coords.y - 44, '😈', seat.nickname, seat.color);
          }

          this.ticker = `⚔️ ${seat.nickname} memakan bidak ${victimNames[0]}! (+50 & Bonus)`;
        }
      } else if (this.chaosMode && POWER_TRACK_INDICES.has(trackIdx) && anim.fromStep >= 0) {
        chaosExtraRoll = this.triggerChaosPower(seat, anim.tokenIndex, trackIdx, vibrateMap);
      }
    }

    // Detect ESCAPE / DODGE (escaped from chasers 1..6 tiles behind into safety, or jumped over an opponent!)
    if (!didCapture && !chaosExtraRoll && anim.fromStep >= 0) {
      const chasersAfter = this.findThreateningOpponents(seat.seatIdx, finalStep);
      const escapedChaser =
        anim.chasersBefore.length > 0 &&
        (finalStep > 50 ||
          SAFE_TRACK_INDICES.has(this.getTrackIndex(seat.seatIdx, finalStep)) ||
          chasersAfter.length === 0);
      const jumpedOpponent = anim.passedOpponents.length > 0;

      if (escapedChaser || jumpedOpponent) {
        const rivalSeatIdx = escapedChaser ? anim.chasersBefore[0] : anim.passedOpponents[0];
        const rival = this.seats[rivalSeatIdx];
        const [gx, gy] = this.getTokenGridPos(seat.seatIdx, anim.tokenIndex, finalStep);
        const pos = this.getCellCenter(gx, gy);

        this.spawnBoardPopup(pos.x, pos.y - 18, '💨', `${seat.nickname} LOLOS!`, seat.color);

        if (seat.humanSlot !== null) {
          this.setReactionPrompt(
            seat.humanSlot,
            'ESCAPE',
            `💨 Nyaris! Lolos dari ${rival.nickname}! Kirim emote:`,
            [5, 6, 0, 8] // 😎 😜 😂 😱
          );
        } else {
          this.spawnBoardPopup(pos.x + 26, pos.y - 42, '😎', seat.nickname, seat.color);
        }

        if (rival.humanSlot !== null) {
          this.setReactionPrompt(
            rival.humanSlot,
            'ESCAPE_MISS',
            `😤 ${seat.nickname} lolos dari bidakmu! Kirim emote:`,
            [7, 1, 8, 3] // 😡 😭 😱 👏
          );
        }

        this.ticker = `💨 ${seat.nickname} berhasil lolos dari kejaran ${rival.nickname}!`;
      }
    }

    if (finalStep === 56) {
      seat.score += 100;
      seat.shields[anim.tokenIndex] = false;
      const fCoord = FINISH_COORDS[seat.seatIdx];
      const pt = this.getCellCenter(fCoord[0], fCoord[1]);
      this.spawnBurst(pt.x, pt.y, seat.color);
      this.spawnBoardPopup(pt.x, pt.y - 16, '🏁', `${seat.nickname} +100`, seat.color);
      this.engineApi?.sfx?.powerup?.();
      this.ticker = `🏁 Bidak #${anim.tokenIndex + 1} milik ${seat.nickname} masuk FINISH! (+100)`;
    }

    const finishedCount = seat.tokens.filter((t) => t === 56).length;
    if (finishedCount === this.tokenCount) {
      this.winnerSeat = seat.seatIdx;
      this.screen = 'GAME_OVER';
      this.phase = 'GAME_OVER';
      this.ticker = `🏆 ${seat.nickname} MENANG!`;
      this.engineApi?.sfx?.victory?.();
      if (!this._reportedMatchResult) {
        this._reportedMatchResult = true;
        const standings = this.seats
          .filter((s) => s.active)
          .sort((a, b) => {
            const finA = a.tokens.filter((t) => t === 56).length;
            const finB = b.tokens.filter((t) => t === 56).length;
            return finB - finA || b.score - a.score;
          })
          .filter((s) => Number.isInteger(s.humanSlot))
          .map((s) => ({ slot: s.humanSlot }));
        this.engineApi?.reportMatchResult?.(standings);
      }
      this.spawnConfetti();
      this.syncAllPhones(vibrateMap);
      return;
    }

    if (this.dice === 6 || didCapture || chaosExtraRoll) {
      seat.consecutiveSixes = this.dice === 6 ? seat.consecutiveSixes + 1 : 0;
      this.phase = 'TURN_WAIT_ROLL';
      this.turnClock = TURN_CLOCK_SECONDS;
      this.lastClockBeep = 4;
      if (!didCapture && !chaosExtraRoll) {
        this.ticker = `🎲 ${seat.nickname} dapat 6 — bonus lempar lagi!`;
      }
      this.syncAllPhones(vibrateMap);
      return;
    }

    seat.consecutiveSixes = 0;
    this.advanceTurn(vibrateMap);
  }

  spawnConfetti() {
    const cols = ['#fbbf24', '#22d3ee', '#f43f5e', '#a3e635', '#e879f9', '#ffffff'];
    this.confetti = Array.from({ length: 70 }, () => ({
      x: Math.random() * this.width,
      y: -Math.random() * this.height * 0.6,
      vx: (Math.random() - 0.5) * 90,
      vy: 90 + Math.random() * 140,
      size: 6 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 6,
      color: cols[Math.floor(Math.random() * cols.length)],
    }));
  }

  advanceTurn(vibrateMap = {}) {
    for (let offset = 1; offset <= 4; offset++) {
      const next = (this.turnSeat + offset) % 4;
      if (this.seats[next]?.active) {
        this.turnSeat = next;
        break;
      }
    }
    this.phase = 'TURN_WAIT_ROLL';
    this.turnClock = TURN_CLOCK_SECONDS;
    this.lastClockBeep = 4;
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
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.boardPopups.length - 1; i >= 0; i--) {
      const bp = this.boardPopups[i];
      bp.life -= dt;
      bp.y -= 14 * dt;
      if (bp.life <= 0) this.boardPopups.splice(i, 1);
    }

    for (const [slot, em] of this.slotEmotes.entries()) {
      em.timer -= dt;
      if (em.timer <= 0) this.slotEmotes.delete(slot);
    }

    for (const [slot, rp] of this.reactionPrompts.entries()) {
      rp.timer -= dt;
      if (rp.timer <= 0) this.reactionPrompts.delete(slot);
    }

    if (this.screen !== 'PLAYING') return;

    const activeSeat = this.seats[this.turnSeat];
    if (!activeSeat || !activeSeat.active) return;

    if (this.phase === 'TURN_WAIT_ROLL') {
      if (activeSeat.isBot) {
        this.turnClock -= dt;
        if (this.turnClock <= TURN_CLOCK_SECONDS - 0.65) {
          this.startDiceRoll();
        }
      } else {
        this.turnClock -= dt;
        const secCeil = Math.ceil(this.turnClock);
        if (secCeil >= 1 && secCeil <= 3 && secCeil < this.lastClockBeep) {
          this.lastClockBeep = secCeil;
          this.engineApi?.sfx?.tick?.();
        }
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
      const secCeil = Math.ceil(this.turnClock);
      if (secCeil >= 1 && secCeil <= 3 && secCeil < this.lastClockBeep) {
        this.lastClockBeep = secCeil;
        this.engineApi?.sfx?.tick?.();
      }
      if (this.turnClock <= 0 && this.validMoves.length > 0) {
        this.executeMove(this.pickBestMoveForBot(this.validMoves));
      }
    } else if (this.phase === 'TOKEN_MOVING' && this.movingAnim) {
      this.movingAnim.stepTimer -= dt;
      if (this.movingAnim.stepTimer <= 0) {
        const nextStep = this.movingAnim.steps[this.movingAnim.stepIdx];
        this.seats[this.movingAnim.seatIdx].tokens[this.movingAnim.tokenIndex] = nextStep;
        this.engineApi?.sfx?.step?.();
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

  getCellCenter(col, row, bx = this.boardX, by = this.boardY, c = this.cell) {
    return {
      x: bx + (col + 0.5) * c,
      y: by + (row + 0.5) * c,
    };
  }

  getTokenGridPos(seatIdx, tokenIndex, step) {
    if (step === -1) return BASE_TOKEN_SLOTS[seatIdx][tokenIndex];
    if (step <= 50) return MAIN_TRACK[this.getTrackIndex(seatIdx, step)];
    if (step <= 55) return HOME_STRETCHES[seatIdx][step - 51];
    return FINISH_COORDS[seatIdx];
  }

  renderBackdrop() {
    const { ctx, width, height } = this;
    const stops = this.theme.bgStops;
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, stops[0]);
    grad.addColorStop(0.5, stops[1]);
    grad.addColorStop(1, stops[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  renderBoardAt(bx, by, c, themeObj) {
    const { ctx } = this;
    const size = c * 15;
    const tSeats = themeObj.seats;

    ctx.fillStyle = themeObj.frameBg;
    ctx.beginPath();
    ctx.roundRect(bx - 6, by - 6, size + 12, size + 12, 16);
    ctx.fill();
    ctx.strokeStyle = themeObj.frameBorder;
    ctx.lineWidth = 3;
    ctx.stroke();

    // 52 main track tiles
    for (let i = 0; i < 52; i++) {
      const [col, row] = MAIN_TRACK[i];
      const x = bx + col * c;
      const y = by + row * c;

      let fill = themeObj.tileBg;
      if (i === 0) fill = tSeats[0].color;
      else if (i === 13) fill = tSeats[1].color;
      else if (i === 26) fill = tSeats[2].color;
      else if (i === 39) fill = tSeats[3].color;

      ctx.fillStyle = fill;
      ctx.fillRect(x, y, c, c);
      ctx.strokeStyle = themeObj.tileStroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, c, c);

      if (this.chaosMode && POWER_TRACK_INDICES.has(i)) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
        ctx.fillRect(x + 2, y + 2, c - 4, c - 4);
      }

      if (c >= 20) {
        if (STAR_TRACK_INDICES.has(i)) {
          ctx.fillStyle = themeObj.starColor;
          ctx.font = `bold ${Math.round(c * 0.45)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('★', x + c / 2, y + c / 2 + 1);
        } else if (this.chaosMode && POWER_TRACK_INDICES.has(i)) {
          ctx.fillStyle = '#fbbf24';
          ctx.font = `bold ${Math.round(c * 0.46)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚡', x + c / 2, y + c / 2 + 1);
        } else if (i === 0 || i === 13 || i === 26 || i === 39) {
          ctx.fillStyle = '#090d16';
          ctx.font = `bold ${Math.round(c * 0.36)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('★', x + c / 2, y + c / 2 + 1);
        }
      }
    }

    // 4 Home stretches
    for (let s = 0; s < 4; s++) {
      for (const [col, row] of HOME_STRETCHES[s]) {
        const x = bx + col * c;
        const y = by + row * c;
        ctx.fillStyle = tSeats[s].color;
        ctx.globalAlpha = 0.78;
        ctx.fillRect(x, y, c, c);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = themeObj.tileStroke;
        ctx.strokeRect(x, y, c, c);
      }
    }

    // 4 Corner Bases (6x6)
    const baseBoxes = [
      { col: 0, row: 9, st: tSeats[0] },
      { col: 0, row: 0, st: tSeats[1] },
      { col: 9, row: 0, st: tSeats[2] },
      { col: 9, row: 9, st: tSeats[3] },
    ];

    baseBoxes.forEach((b, seatIdx) => {
      const x = bx + b.col * c;
      const y = by + b.row * c;
      const w = 6 * c;

      ctx.fillStyle = b.st.dark;
      ctx.fillRect(x, y, w, w);
      ctx.strokeStyle = b.st.color;
      ctx.lineWidth = Math.max(2, c * 0.09);
      ctx.strokeRect(x + 2, y + 2, w - 4, w - 4);

      ctx.fillStyle = themeObj.yardBg;
      ctx.beginPath();
      ctx.roundRect(x + c * 0.85, y + c * 0.85, w - c * 1.7, w - c * 1.7, Math.max(8, c * 0.36));
      ctx.fill();

      for (const [sc, sr] of BASE_TOKEN_SLOTS[seatIdx]) {
        const center = this.getCellCenter(sc, sr, bx, by, c);
        ctx.fillStyle = themeObj.slotBg;
        ctx.beginPath();
        ctx.arc(center.x, center.y, c * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = b.st.color;
        ctx.lineWidth = Math.max(1.5, c * 0.05);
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
      { pts: [[left, bottom], [right, bottom], [cx, cy]], color: tSeats[0].color },
      { pts: [[left, top], [left, bottom], [cx, cy]], color: tSeats[1].color },
      { pts: [[left, top], [right, top], [cx, cy]], color: tSeats[2].color },
      { pts: [[right, top], [right, bottom], [cx, cy]], color: tSeats[3].color },
    ];

    for (const t of tris) {
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.moveTo(t.pts[0][0], t.pts[0][1]);
      ctx.lineTo(t.pts[1][0], t.pts[1][1]);
      ctx.lineTo(t.pts[2][0], t.pts[2][1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = themeObj.frameBg;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(10, c * 0.4), 0, Math.PI * 2);
    ctx.fill();
    if (c >= 20) {
      ctx.font = `${Math.round(c * 0.42)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🏆', cx, cy + 1);
    }
  }

  renderMainMenu() {
    const { ctx, width, height } = this;
    this.renderBackdrop();

    // Floating decorative dice / tokens
    const floatColors = this.theme.seats.map((s) => s.color);
    for (let i = 0; i < 8; i++) {
      const fx = 110 + i * 150;
      const fy = 120 + Math.sin(this.animTime * 1.5 + i * 1.1) * 28 + (i % 2) * 440;
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = floatColors[i % 4];
      ctx.beginPath();
      ctx.arc(fx, fy, 34 + (i % 3) * 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Center Title Banner
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 120, 74, 240, 32, 16);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 13px sans-serif';
    ctx.fillText('COUCH PARTY EDITION', width / 2, 91);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 68px sans-serif';
    ctx.fillText('🎲 LUDO PARTY', width / 2, 168);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('Pilih menu langsung dari HP Player 1', width / 2, 218);

    // 3 Console Menu Cards
    const menuItems = [
      { title: '▶  MAIN SEKARANG', sub: 'Atur warna Ludo, nama pemain, tema papan & mode', primary: true },
      { title: '📜  ATURAN & CARA MAIN', sub: 'Panduan singkat lempar dadu, zona aman & tendang lawan', primary: false },
      { title: '🏠  KEMBALI KE STORE GAME', sub: 'Pilih cartridge game lain di lobby utama', primary: false },
    ];

    menuItems.forEach((item, idx) => {
      const y = 276 + idx * 96;
      const w = 560;
      const h = 78;
      const x = width / 2 - w / 2;

      ctx.fillStyle = item.primary ? 'rgba(251, 191, 36, 0.18)' : 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 20);
      ctx.fill();

      ctx.strokeStyle = item.primary ? '#fbbf24' : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = item.primary ? 3 : 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = item.primary ? '#fde047' : '#ffffff';
      ctx.font = '900 22px sans-serif';
      ctx.fillText(item.title, x + 28, y + 30);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 14px sans-serif';
      ctx.fillText(item.sub, x + 28, y + 56);
    });

    // Bottom Connected Players Strip + Emotes
    const humanList = Array.from(this.humans.values()).sort((a, b) => a.slot - b.slot);
    const pillW = 240;
    const gap = 18;
    const totalW = humanList.length * pillW + Math.max(0, humanList.length - 1) * gap;
    let startX = width / 2 - totalW / 2;

    for (const h of humanList) {
      const st = this.theme.seats[h.seatIdx];
      const py = height - 92;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(startX, py, pillW, 56, 16);
      ctx.fill();
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(startX + 28, py + 28, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 16px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(h.nickname, startX + 52, py + 28);

      const em = this.slotEmotes.get(h.slot);
      if (em) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(startX + pillW - 50, py - 20, 42, 32, 16);
        ctx.fill();
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(em.emoji, startX + pillW - 29, py - 3);
      }

      startX += pillW + gap;
    }
  }

  renderRulesScreen() {
    const { ctx, width, height } = this;
    this.renderBackdrop();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(140, 70, width - 280, height - 140, 28);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 36px sans-serif';
    ctx.fillText('📜 ATURAN & CARA MAIN LUDO PARTY', width / 2, 134);

    const rules = [
      ['🎲 Keluar dari Base', 'Lempar dadu angka 6 untuk mengeluarkan bidak ke petak start warna kamu.'],
      ['⚡ Bonus Lempar Lagi', 'Dapat angka 6 (maks. 3x beruntun) atau menendang bidak lawan memberi bonus lempar!'],
      ['★ 8 Zona Aman', 'Petak start warna dan petak bertanda bintang ★ aman — bidak di sana tidak bisa ditendang.'],
      ['⚔️ Tendang Lawan (+50)', 'Mendarat di petak lawan di luar zona aman mengirim bidak lawan balik ke base + HP lawan bergetar!'],
      ['🏆 Menang (+100/Bidak)', 'Masukkan seluruh bidak (4 di Classic / 2 di Quick Party) dengan angka pas ke tengah arena!'],
    ];

    rules.forEach(([title, desc], idx) => {
      const y = 200 + idx * 80;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(190, y, width - 380, 66, 16);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#38bdf8';
      ctx.font = '800 18px sans-serif';
      ctx.fillText(title, 216, y + 23);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '500 15px sans-serif';
      ctx.fillText(desc, 216, y + 47);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 16px sans-serif';
    ctx.fillText('Tekan "◀ KEMBALI KE MAIN MENU" di HP Player 1', width / 2, height - 102);
  }

  renderMatchSetup() {
    const { ctx, width } = this;
    this.renderBackdrop();

    // Header
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px sans-serif';
    ctx.fillText('🎨 PERSIAPAN MATCH — LUDO PARTY', 48, 32);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('Semua pemain: pilih warna & atur nama di HP  •  Player 1: pilih tema papan, mode & mulai!', 48, 76);

    // Left Zone: 4 Color Seat Cards (2x2 grid)
    const cardW = 340;
    const cardH = 220;
    const startX = 48;
    const startY = 126;

    this.theme.seats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * (cardW + 24);
      const y = startY + row * (cardH + 24);
      const human = this.getHumanAtSeat(idx);

      ctx.fillStyle = human ? 'rgba(15, 23, 42, 0.9)' : 'rgba(15, 23, 42, 0.55)';
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 22);
      ctx.fill();

      ctx.strokeStyle = human ? st.color : 'rgba(255,255,255,0.16)';
      ctx.lineWidth = human ? 3.5 : 2;
      ctx.stroke();

      // Custom Token Live Preview inside the Setup Card
      const previewShape = human ? human.tokenShape : 'pawn';
      const previewIcon = human ? human.tokenIcon : this.fillBots ? '🤖' : 'number';
      this.drawStyledToken(x + 48, y + 48, 25, st.color, previewShape, previewIcon, `P${idx + 1}`, false);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = st.color;
      ctx.font = '800 13px sans-serif';
      ctx.fillText(`WARNA ${st.name.toUpperCase()}`, x + 90, y + 32);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 24px sans-serif';
      const displayName = human
        ? human.nickname
        : this.fillBots
        ? `🤖 Bot ${st.name}`
        : 'Kursi Kosong';
      ctx.fillText(displayName.slice(0, 14), x + 90, y + 60);

      // Status pill
      const pillY = y + 122;
      if (human) {
        const isReady = human.ready;
        ctx.fillStyle = isReady ? '#34d399' : 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.roundRect(x + 18, pillY, cardW - 36, 40, 12);
        ctx.fill();

        ctx.fillStyle = isReady ? '#090d16' : '#e2e8f0';
        ctx.font = '900 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isReady ? '✓ SIAP BERMAIN' : 'Sedang mengatur di HP...', x + cardW / 2, pillY + 21);

        if (this.isLeader(human.slot)) {
          ctx.fillStyle = '#fbbf24';
          ctx.font = '800 12px sans-serif';
          ctx.fillText('★ PLAYER 1 (PENGATUR MATCH)', x + cardW / 2, y + 186);
        }

        const em = this.slotEmotes.get(human.slot);
        if (em) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.roundRect(x + cardW - 60, y - 16, 48, 36, 18);
          ctx.fill();
          ctx.font = '22px sans-serif';
          ctx.fillText(em.emoji, x + cardW - 36, y + 3);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.roundRect(x + 18, pillY, cardW - 36, 40, 12);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          this.fillBots ? 'Diisi otomatis oleh Smart AI Bot' : 'Tidak ikut (AI Bot OFF)',
          x + cardW / 2,
          pillY + 21
        );
      }
    });

    // Right Zone: Live Board Theme Preview + Match Settings Summary
    const rightX = 788;
    const rightW = width - rightX - 48;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(rightX, 126, rightW, 540, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 14px sans-serif';
    ctx.fillText('LIVE PREVIEW PAPAN', rightX + rightW / 2, 146);

    // Render scaled 15x15 mini board (15 * 20 = 300px)
    const miniCell = 20;
    const miniX = rightX + (rightW - miniCell * 15) / 2;
    const miniY = 178;
    this.renderBoardAt(miniX, miniY, miniCell, this.theme);

    // Settings summary badges below preview
    const infoY = 502;
    const items = [
      ['Tema Papan', this.theme.label],
      ['Mode', this.gameMode === 'quick' ? '⚡ Quick Party (2 Bidak)' : '🎲 Classic (4 Bidak)'],
      ['Pengisi Kursi', this.fillBots ? '🤖 Auto AI Bot (4 Pemain)' : '👥 Manusia Saja'],
    ];

    items.forEach(([k, v], i) => {
      const ry = infoY + i * 44;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(rightX + 24, ry, rightW - 48, 36, 10);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 13px sans-serif';
      ctx.fillText(k, rightX + 38, ry + 18);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 14px sans-serif';
      ctx.fillText(v, rightX + rightW - 38, ry + 18);
    });
  }

  traceTokenShapePath(px, py, r, shape) {
    const { ctx } = this;
    ctx.beginPath();

    if (shape === 'diamond') {
      ctx.moveTo(px, py - r * 1.15);
      ctx.lineTo(px + r * 1.05, py);
      ctx.lineTo(px, py + r * 1.15);
      ctx.lineTo(px - r * 1.05, py);
      ctx.closePath();
      return;
    }

    if (shape === 'hex') {
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const vx = px + Math.cos(a) * r * 1.08;
        const vy = py + Math.sin(a) * r * 1.08;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      return;
    }

    if (shape === 'star') {
      const spikes = 5;
      const outer = r * 1.18;
      const inner = r * 0.62;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const a = (Math.PI * i) / spikes - Math.PI / 2;
        const vx = px + Math.cos(a) * rad;
        const vy = py + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      return;
    }

    if (shape === 'pawn') {
      // Board-game pawn pin silhouette
      ctx.arc(px, py - r * 0.35, r * 0.62, Math.PI * 0.85, Math.PI * 0.15, false);
      ctx.lineTo(px + r * 0.88, py + r * 0.92);
      ctx.quadraticCurveTo(px, py + r * 1.12, px - r * 0.88, py + r * 0.92);
      ctx.closePath();
      return;
    }

    // Default: classic circle
    ctx.arc(px, py, r, 0, Math.PI * 2);
  }

  drawStyledToken(px, py, radius, color, shape, icon, numLabel, compact = false) {
    const { ctx } = this;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    this.traceTokenShapePath(px, py + 3, radius, shape);
    ctx.fill();

    // Main body
    ctx.fillStyle = color;
    this.traceTokenShapePath(px, py, radius, shape);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = compact ? 1.8 : 2.5;
    ctx.stroke();

    // Content (custom emoji icon or number)
    const hasCustomIcon = icon && icon !== 'number';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (hasCustomIcon) {
      ctx.font = `${Math.round(radius * (compact ? 1.05 : 1.15))}px sans-serif`;
      ctx.fillText(icon, px, py + (shape === 'pawn' ? 2 : 1));

      // Small corner badge showing token number (1..4) so picking from phone stays clear
      if (!compact && numLabel && numLabel.length === 1) {
        const bx = px + radius * 0.68;
        const by = py + radius * 0.62;
        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 10px sans-serif';
        ctx.fillText(numLabel, bx, by + 0.5);
      }
    } else {
      ctx.fillStyle = '#090d16';
      ctx.font = `900 ${Math.round(radius * (compact ? 0.95 : 0.9))}px sans-serif`;
      ctx.fillText(String(numLabel), px, py + (shape === 'pawn' ? 2 : 1));
    }
  }

  renderTokens() {
    const { ctx, cell: c } = this;
    const groups = new Map();

    for (const seat of this.seats) {
      if (!seat.active) continue;
      for (let t = 0; t < seat.tokens.length; t++) {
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

        if (isMovable) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(px, py, radius + 6, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (item.seat.shields?.[item.tokenIndex]) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(px, py, radius + 4, 0, Math.PI * 2);
          ctx.stroke();
        }

        this.drawStyledToken(
          px,
          py,
          radius,
          item.seat.color,
          item.seat.tokenShape || 'classic',
          item.seat.tokenIcon || 'number',
          String(item.tokenIndex + 1),
          count > 1
        );
      });
    }
  }

  renderBoardPopups() {
    const { ctx } = this;
    for (const bp of this.boardPopups) {
      const alpha = Math.min(1, bp.life / 0.55);
      const progress = 1 - bp.life / bp.maxLife;
      const scale = progress < 0.12 ? 0.7 + (progress / 0.12) * 0.38 : 1;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(bp.x, bp.y);
      ctx.scale(scale, scale);

      const hasCap = Boolean(bp.caption);
      const boxW = hasCap ? Math.max(108, bp.caption.length * 8.5 + 54) : 64;
      const boxH = 44;

      // Speech bubble card
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-boxW / 2, -boxH, boxW, boxH, 22);
      ctx.fill();
      ctx.strokeStyle = bp.color;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Tail pointer
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 9);
      ctx.closePath();
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (hasCap) {
        ctx.font = '24px sans-serif';
        ctx.fillText(bp.emoji, -boxW / 2 + 24, -boxH / 2 + 1);
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(bp.caption.slice(0, 16), -boxW / 2 + 44, -boxH / 2 + 1);
      } else {
        ctx.font = '26px sans-serif';
        ctx.fillText(bp.emoji, 0, -boxH / 2 + 1);
      }

      ctx.restore();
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

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 24px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      `🎲 LUDO PARTY  •  ${this.gameMode === 'quick' ? 'QUICK' : 'CLASSIC'}${this.chaosMode ? '  •  ⚡ CHAOS' : ''}`,
      hudX,
      34
    );

    const cardH = 82;
    for (let i = 0; i < 4; i++) {
      const seat = this.seats[i];
      const y = 84 + i * (cardH + 12);
      const isTurn = seat.active && i === this.turnSeat && this.screen !== 'GAME_OVER';
      const finCount = seat.tokens.filter((t) => t === 56).length;

      ctx.globalAlpha = seat.active ? 1 : 0.4;
      ctx.fillStyle = isTurn ? 'rgba(30, 41, 59, 0.95)' : 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(hudX, y, hudW, cardH, 16);
      ctx.fill();

      ctx.strokeStyle = isTurn ? seat.color : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = isTurn ? 3 : 1.5;
      ctx.stroke();

      // Custom token mini icon in HUD avatar
      this.drawStyledToken(
        hudX + 40,
        y + 41,
        22,
        seat.color,
        seat.tokenShape || 'classic',
        seat.tokenIcon || 'number',
        `P${i + 1}`,
        false
      );

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(seat.active ? seat.nickname : 'Tidak Aktif', hudX + 82, y + 29);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 13px sans-serif';
      ctx.fillText(
        seat.active
          ? `Finish: ${finCount}/${this.tokenCount}  •  Skor: ${seat.score}${seat.isBot ? '  •  AI BOT' : ''}`
          : 'Kursi kosong (Bot OFF)',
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

      if (seat.humanSlot !== null) {
        const emote = this.slotEmotes.get(seat.humanSlot);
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
      ctx.globalAlpha = 1;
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

    this.renderDice(
      hudX + 24,
      boxY + 26,
      92,
      this.phase === 'DICE_ROLLING' ? this.diceDisplay : this.dice,
      activeSeat.color
    );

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

    if (this.phase === 'TURN_WAIT_ROLL' || this.phase === 'TURN_PICK_TOKEN') {
      const pct = Math.max(0, Math.min(1, this.turnClock / TURN_CLOCK_SECONDS));
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(hudX + 24, boxY + 144, hudW - 48, 12, 6);
      ctx.fill();
      ctx.fillStyle = this.turnClock <= 3 ? '#f43f5e' : activeSeat.color;
      ctx.beginPath();
      ctx.roundRect(hudX + 24, boxY + 144, (hudW - 48) * pct, 12, 6);
      ctx.fill();

      ctx.fillStyle = this.turnClock <= 3 ? '#fda4af' : '#94a3b8';
      ctx.font = '600 12px sans-serif';
      ctx.fillText(`Shot Clock: ${Math.ceil(Math.max(0, this.turnClock))} detik`, hudX + 24, boxY + 168);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 13px sans-serif';
      ctx.fillText('Makan atau lolos dari lawan untuk kirim reaksi instan! 😈 😎', hudX + 24, boxY + 166);
    }
  }

  renderVictoryOverlay() {
    if (this.screen !== 'GAME_OVER') return;
    const { ctx, width, height } = this;
    const winner = this.seats[this.winnerSeat];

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

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 290, height / 2 - 175, 580, 350, 28);
    ctx.fill();
    ctx.strokeStyle = winner.color;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '48px sans-serif';
    ctx.fillText('🏆', width / 2, height / 2 - 102);

    ctx.fillStyle = winner.color;
    ctx.font = '900 32px sans-serif';
    ctx.fillText(`${winner.nickname} MENANG!`, width / 2, height / 2 - 36);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 16px sans-serif';
    ctx.fillText(`${this.tokenCount}/${this.tokenCount} Bidak Finish • Skor Akhir: ${winner.score}`, width / 2, height / 2 + 12);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 15px sans-serif';
    ctx.fillText('Player 1 dapat memilih Rematch, Ubah Setup, atau Main Menu di HP', width / 2, height / 2 + 94);
  }

  render() {
    if (this.screen === 'MAIN_MENU') {
      this.renderMainMenu();
      return;
    }
    if (this.screen === 'RULES') {
      this.renderRulesScreen();
      return;
    }
    if (this.screen === 'MATCH_SETUP') {
      this.renderMatchSetup();
      return;
    }

    this.renderBackdrop();
    this.renderBoardAt(this.boardX, this.boardY, this.cell, this.theme);
    this.renderTokens();

    const { ctx } = this;
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.renderBoardPopups();
    this.renderHud();
    this.renderVictoryOverlay();
  }
}
