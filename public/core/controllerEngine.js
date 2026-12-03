import { ACTION, ACTION_BY_NAME, EMOTES, MSG, encodeClientEmote, encodeClientInput } from '/shared/protocol.js';

const joinScreen = document.getElementById('join-screen');
const waitingScreen = document.getElementById('waiting-screen');
const controllerScreen = document.getElementById('controller-screen');

const joinForm = document.getElementById('join-form');
const roomInput = document.getElementById('room-input');
const nicknameInput = document.getElementById('nickname-input');
const joinError = document.getElementById('join-error');

const waitingPlayerCard = document.getElementById('waiting-player-card');
const waitingSlotLabel = document.getElementById('waiting-slot-label');
const leaderBadge = document.getElementById('leader-badge');
const playerAvatar = document.getElementById('player-avatar');
const playerNameBadge = document.getElementById('player-name-badge');
const waitingGameName = document.getElementById('waiting-game-name');

const p1StoreControls = document.getElementById('p1-store-controls');
const guestWaitingBox = document.getElementById('guest-waiting-box');
const storePrevBtn = document.getElementById('store-prev-btn');
const storeNextBtn = document.getElementById('store-next-btn');
const p1GameTitle = document.getElementById('p1-game-title');
const p1GameDesc = document.getElementById('p1-game-desc');
const p1StartBtn = document.getElementById('p1-start-btn');

const waitingEmoteBar = document.getElementById('waiting-emote-bar');
const ctrlEmoteBar = document.getElementById('ctrl-emote-bar');

const ctrlColorDot = document.getElementById('ctrl-color-dot');
const ctrlPlayerName = document.getElementById('ctrl-player-name');
const ctrlGameName = document.getElementById('ctrl-game-name');

const standardPad = document.getElementById('standard-pad');
const dynamicPad = document.getElementById('dynamic-pad');
const dpadContainer = document.getElementById('dpad-container');
const actionsContainer = document.getElementById('actions-container');

// Pre-fill room code from URL (?room=XXXX)
const params = new URLSearchParams(location.search);
if (params.get('room')) {
  roomInput.value = params.get('room').toUpperCase().slice(0, 4);
}

const wsProtocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
const ws = new WebSocket(`${wsProtocol}//${location.host}`);
ws.binaryType = 'arraybuffer';

let myPlayer = null;
let currentGame = null;
let availableGames = [];
let ludoState = { phase: 'WAIT', message: 'Memuat permainan...' };
let draftNickname = '';
let dismissedReactionId = null;
let reactionHideTimeout = null;
const cooldownUntil = new Map();
let lastEmoteAt = 0;

function showScreen(screen) {
  joinScreen.classList.add('hidden');
  waitingScreen.classList.add('hidden');
  controllerScreen.classList.add('hidden');
  screen.classList.remove('hidden');
}

function sendJson(payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function sendPlayerAction(payload) {
  sendJson({ type: MSG.PLAYER_TO_HOST, payload });
}

function sendBinaryInput(actionNameOrCode, pressed) {
  if (ws.readyState !== WebSocket.OPEN) return;
  const code = typeof actionNameOrCode === 'number' ? actionNameOrCode : ACTION_BY_NAME[actionNameOrCode];
  if (!code) return;
  ws.send(encodeClientInput(code, pressed ? 1 : 0));
}

function sendEmote(emoteId) {
  const now = performance.now();
  if (now - lastEmoteAt < 350) return;
  lastEmoteAt = now;
  if (ws.readyState === WebSocket.OPEN) {
    navigator.vibrate?.(14);
    ws.send(encodeClientEmote(emoteId));
  }
}

function renderEmoteButtons(container, compact = false) {
  container.innerHTML = '';
  EMOTES.slice(0, 4).forEach((emoji, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = compact
      ? 'w-9 h-9 rounded-xl bg-white/10 active:scale-90 border border-white/15 text-base flex items-center justify-center transition'
      : 'w-10 h-10 rounded-xl bg-white/10 active:scale-90 border border-white/15 text-lg flex items-center justify-center transition';
    btn.textContent = emoji;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sendEmote(idx);
    });
    container.appendChild(btn);
  });
}

renderEmoteButtons(waitingEmoteBar, false);
renderEmoteButtons(ctrlEmoteBar, true);

function updatePlayerHeaderUI() {
  if (!myPlayer) return;
  waitingPlayerCard.style.borderColor = myPlayer.color;
  waitingSlotLabel.textContent = `P${myPlayer.slot + 1}`;
  playerAvatar.style.background = myPlayer.color;
  playerAvatar.textContent = (myPlayer.nickname || 'P').charAt(0).toUpperCase();
  playerNameBadge.textContent = myPlayer.nickname;

  ctrlColorDot.style.background = myPlayer.color;
  ctrlPlayerName.textContent = myPlayer.nickname;
}

function updateWaitingStoreUI() {
  const isLeader = Boolean(myPlayer?.isLeader);
  if (isLeader) {
    leaderBadge.classList.remove('hidden');
    p1StoreControls.classList.remove('hidden');
    guestWaitingBox.classList.add('hidden');
  } else {
    leaderBadge.classList.add('hidden');
    p1StoreControls.classList.add('hidden');
    guestWaitingBox.classList.remove('hidden');
  }

  const gameName = currentGame?.name || 'Menunggu...';
  waitingGameName.textContent = gameName;
  p1GameTitle.textContent = `${currentGame?.icon ? currentGame.icon + ' ' : ''}${gameName}`;
  p1GameDesc.textContent = currentGame?.description || '';
}

function cycleGame(delta) {
  if (!myPlayer?.isLeader || availableGames.length === 0) return;
  const idx = availableGames.findIndex((g) => g.id === currentGame?.id);
  const nextIdx = ((idx === -1 ? 0 : idx) + delta + availableGames.length) % availableGames.length;
  const nextGame = availableGames[nextIdx];
  currentGame = nextGame;
  updateWaitingStoreUI();
  navigator.vibrate?.(10);
  sendJson({ type: MSG.SELECT_GAME, gameId: nextGame.id });
}

storePrevBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  cycleGame(-1);
});

storeNextBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  cycleGame(1);
});

p1StartBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (!myPlayer?.isLeader) return;
  navigator.vibrate?.(20);
  sendJson({ type: MSG.START_GAME });
});

function bindHoldButton(btn, actionName) {
  let activePointerId = null;

  const release = (e) => {
    if (activePointerId === null || e.pointerId !== activePointerId) return;
    activePointerId = null;
    btn.classList.remove('translate-y-1', 'brightness-125', 'border-amber-400');
    sendBinaryInput(actionName, 0);
  };

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (activePointerId !== null) return;
    activePointerId = e.pointerId;
    btn.setPointerCapture?.(e.pointerId);
    btn.classList.add('translate-y-1', 'brightness-125', 'border-amber-400');
    navigator.vibrate?.(10);
    sendBinaryInput(actionName, 1);
  });

  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
}

function bindTriggerButton(btn, actionCfg) {
  const { action, cooldownMs = 0 } = actionCfg;
  const bar = btn.querySelector('.cooldown-bar');

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const now = performance.now();
    const until = cooldownUntil.get(action) || 0;
    if (now < until) return;

    if (cooldownMs > 0) {
      cooldownUntil.set(action, now + cooldownMs);
      if (bar) {
        bar.style.transition = 'none';
        bar.style.width = '100%';
        void bar.offsetWidth;
        bar.style.transition = `width ${cooldownMs}ms linear`;
        bar.style.width = '0%';
      }
    }

    btn.classList.add('translate-y-1', 'brightness-110');
    setTimeout(() => btn.classList.remove('translate-y-1', 'brightness-110'), 100);
    navigator.vibrate?.(18);
    sendBinaryInput(action, 1);
  });
}

function renderLudoPad() {
  const state = ludoState || {};
  const isLeader = Boolean(myPlayer?.isLeader);

  // Sync top header dot with chosen Ludo color
  if (state.myColor && myPlayer) {
    myPlayer.color = state.myColor;
    ctrlColorDot.style.background = state.myColor;
  }
  if (state.myNickname && myPlayer && state.myNickname !== myPlayer.nickname) {
    myPlayer.nickname = state.myNickname;
    updatePlayerHeaderUI();
  }

  // Preserve nickname input focus/selection during MATCH_SETUP re-renders
  const activeEl = document.activeElement;
  const wasEditingName = activeEl && activeEl.id === 'setup-name-input';
  const selStart = wasEditingName ? activeEl.selectionStart : null;
  const selEnd = wasEditingName ? activeEl.selectionEnd : null;

  dynamicPad.innerHTML = '';
  const playerColor = state.myColor || myPlayer?.color || '#22d3ee';

  // 1. LUDO MAIN MENU
  if (state.phase === 'MAIN_MENU') {
    const card = document.createElement('div');
    card.className = 'bg-slate-950/75 border border-white/15 rounded-3xl p-5 space-y-3.5 text-center shadow-2xl';
    card.innerHTML = `
      <div class="text-4xl">🎲</div>
      <div>
        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 uppercase">Ludo Main Menu</span>
        <h2 class="text-2xl font-black text-white mt-1.5">LUDO PARTY</h2>
      </div>
    `;

    if (isLeader) {
      const btnPlay = document.createElement('button');
      btnPlay.type = 'button';
      btnPlay.className =
        'w-full py-3.5 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-[0_4px_0_#b45309] active:translate-y-0.5 transition';
      btnPlay.textContent = '▶ MAIN SEKARANG (ATUR MATCH)';
      btnPlay.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(15);
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'SETUP' });
      });

      const btnRules = document.createElement('button');
      btnRules.type = 'button';
      btnRules.className =
        'w-full py-3 rounded-2xl font-bold text-sm bg-white/10 border border-white/20 text-white active:scale-95 transition';
      btnRules.textContent = '📜 ATURAN & CARA MAIN';
      btnRules.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(10);
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'RULES' });
      });

      const btnStore = document.createElement('button');
      btnStore.type = 'button';
      btnStore.className =
        'w-full py-2.5 rounded-2xl font-bold text-xs bg-rose-500/20 border border-rose-400/40 text-rose-200 active:scale-95 transition';
      btnStore.textContent = '🏠 KEMBALI KE STORE GAME';
      btnStore.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendJson({ type: MSG.RETURN_TO_LOBBY });
      });

      card.append(btnPlay, btnRules, btnStore);
    } else {
      const waitNote = document.createElement('p');
      waitNote.className = 'text-xs text-indigo-200 bg-white/5 border border-white/10 rounded-2xl p-3.5';
      waitNote.innerHTML = 'Menunggu <strong>Player 1</strong> memilih menu di layar TV...<br/>Kirim emote di kanan atas kapan saja!';
      card.appendChild(waitNote);
    }

    dynamicPad.appendChild(card);
    return;
  }

  // 2. RULES OVERLAY
  if (state.phase === 'RULES') {
    const card = document.createElement('div');
    card.className = 'bg-slate-950/80 border border-white/15 rounded-3xl p-5 space-y-3 shadow-2xl';
    card.innerHTML = `
      <h2 class="text-lg font-black text-amber-300 text-center">📜 Cara Main Ludo Party</h2>
      <ul class="text-xs text-slate-200 space-y-2 list-disc pl-4">
        <li>Lempar angka <strong>6</strong> untuk mengeluarkan bidak dari Base.</li>
        <li>Dapat <strong>6</strong> atau <strong>tendang lawan (+50)</strong> = Bonus lempar lagi!</li>
        <li>Petak bertanda <strong>★</strong> adalah <strong>Zona Aman</strong> (tidak bisa ditendang).</li>
        <li>Masukkan seluruh bidak ke tengah (<strong>+100</strong>) untuk menjadi Juara!</li>
      </ul>
    `;
    if (isLeader) {
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className =
        'w-full py-3 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-[0_4px_0_#b45309] active:translate-y-0.5';
      backBtn.textContent = '◀ KEMBALI KE MAIN MENU';
      backBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(12);
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'MAIN_MENU' });
      });
      card.appendChild(backBtn);
    }
    dynamicPad.appendChild(card);
    return;
  }

  // 3. MATCH SETUP LOUNGE
  if (state.phase === 'MATCH_SETUP') {
    if (!wasEditingName) {
      draftNickname = state.myNickname || myPlayer?.nickname || '';
    }

    // Section A: Player Color + Nickname + Ready (All Players)
    const playerBox = document.createElement('div');
    playerBox.className = 'bg-slate-950/75 border border-white/15 rounded-3xl p-4 space-y-3 shadow-xl';

    const titleRow = document.createElement('div');
    titleRow.className = 'flex items-center justify-between';
    titleRow.innerHTML = `
      <span class="text-xs font-black uppercase tracking-wider text-amber-300">Atur Pemain Kamu</span>
      <span class="text-[11px] font-bold ${state.myReady ? 'text-emerald-300' : 'text-slate-400'}">
        ${state.myReady ? '✓ SIAP' : 'Belum Siap'}
      </span>
    `;
    playerBox.appendChild(titleRow);

    // Color picker (4 Ludo colors)
    const colorGrid = document.createElement('div');
    colorGrid.className = 'grid grid-cols-4 gap-2';
    for (const c of state.colors || []) {
      const isMine = c.seatIdx === state.mySeatIdx;
      const isTakenByOther = c.ownerSlot !== null && c.ownerSlot !== myPlayer?.slot;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.disabled = isTakenByOther;
      btn.className = `p-2 rounded-2xl border-2 flex flex-col items-center gap-1 transition ${
        isMine
          ? 'bg-white/15 scale-[1.02] shadow-lg'
          : isTakenByOther
          ? 'bg-white/5 opacity-35 cursor-not-allowed'
          : 'bg-slate-900/70 active:scale-95'
      }`;
      btn.style.borderColor = isMine ? '#ffffff' : c.color;
      btn.innerHTML = `
        <span class="w-6 h-6 rounded-full shadow" style="background:${c.color}"></span>
        <span class="text-[11px] font-black text-white">${c.name}</span>
        <span class="text-[9px] truncate w-full text-center ${isMine ? 'text-amber-300 font-bold' : 'text-slate-300'}">
          ${isMine ? 'KAMU' : isTakenByOther ? c.ownerName : 'Pilih'}
        </span>
      `;
      if (!isTakenByOther) {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          navigator.vibrate?.(12);
          sendPlayerAction({ kind: 'SET_COLOR', seatIdx: c.seatIdx });
        });
      }
      colorGrid.appendChild(btn);
    }
    playerBox.appendChild(colorGrid);

    // Nickname Editor
    const nameRow = document.createElement('form');
    nameRow.className = 'flex items-center gap-2';
    nameRow.innerHTML = `
      <input
        id="setup-name-input"
        type="text"
        maxlength="16"
        placeholder="Ganti nama..."
        class="flex-1 min-w-0 bg-slate-900 border border-white/20 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
      />
      <button type="submit" class="px-3.5 py-2 rounded-xl text-xs font-black bg-white/15 border border-white/20 text-white active:scale-95 shrink-0">
        Simpan
      </button>
    `;
    const nameInputEl = nameRow.querySelector('#setup-name-input');
    nameInputEl.value = draftNickname;
    nameInputEl.addEventListener('input', (e) => {
      draftNickname = e.target.value;
    });
    nameRow.addEventListener('submit', (e) => {
      e.preventDefault();
      const clean = draftNickname.trim().slice(0, 16);
      if (!clean) return;
      nameInputEl.blur();
      navigator.vibrate?.(12);
      sendPlayerAction({ kind: 'SET_NAME', nickname: clean });
    });
    playerBox.appendChild(nameRow);

    // Custom Token Shape Picker
    const shapeWrap = document.createElement('div');
    shapeWrap.className = 'space-y-1.5';
    shapeWrap.innerHTML = `<span class="block text-[10px] font-bold uppercase tracking-widest text-indigo-200">Bentuk Bidak</span>`;
    const shapeRow = document.createElement('div');
    shapeRow.className = 'grid grid-cols-5 gap-1.5';
    const shapes = [
      { id: 'classic', label: '●', title: 'Bulat' },
      { id: 'pawn', label: '♟', title: 'Pion' },
      { id: 'star', label: '★', title: 'Bintang' },
      { id: 'diamond', label: '◆', title: 'Berlian' },
      { id: 'hex', label: '⬡', title: 'Hex' },
    ];
    for (const sh of shapes) {
      const active = (state.myTokenShape || 'classic') === sh.id;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `py-1.5 rounded-xl border text-center transition ${
        active
          ? 'bg-amber-400 text-slate-950 border-amber-200 font-black'
          : 'bg-white/5 text-slate-200 border-white/15 active:scale-95'
      }`;
      b.innerHTML = `<div class="text-sm leading-none">${sh.label}</div><div class="text-[9px] mt-0.5">${sh.title}</div>`;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(10);
        sendPlayerAction({ kind: 'SET_TOKEN_STYLE', shape: sh.id });
      });
      shapeRow.appendChild(b);
    }
    shapeWrap.appendChild(shapeRow);
    playerBox.appendChild(shapeWrap);

    // Custom Token Icon / Character Picker
    const iconWrap = document.createElement('div');
    iconWrap.className = 'space-y-1.5';
    iconWrap.innerHTML = `<span class="block text-[10px] font-bold uppercase tracking-widest text-indigo-200">Ikon Bidak</span>`;
    const iconRow = document.createElement('div');
    iconRow.className = 'grid grid-cols-5 gap-1.5';
    const icons = [
      { id: 'number', label: '123' },
      { id: '🚀', label: '🚀' },
      { id: '🐱', label: '🐱' },
      { id: '🦊', label: '🦊' },
      { id: '🤖', label: '🤖' },
      { id: '👾', label: '👾' },
      { id: '👑', label: '👑' },
      { id: '⚡', label: '⚡' },
      { id: '🔥', label: '🔥' },
      { id: '💎', label: '💎' },
    ];
    for (const ic of icons) {
      const active = (state.myTokenIcon || 'number') === ic.id;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `py-1.5 rounded-xl border text-sm font-black transition ${
        active
          ? 'bg-white text-slate-950 border-amber-300 shadow'
          : 'bg-white/5 text-slate-200 border-white/15 active:scale-95'
      }`;
      b.textContent = ic.label;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(10);
        sendPlayerAction({ kind: 'SET_TOKEN_STYLE', icon: ic.id });
      });
      iconRow.appendChild(b);
    }
    iconWrap.appendChild(iconRow);
    playerBox.appendChild(iconWrap);

    // Ready Toggle Button
    const readyBtn = document.createElement('button');
    readyBtn.type = 'button';
    readyBtn.className = state.myReady
      ? 'w-full py-2.5 rounded-2xl font-black text-xs bg-emerald-400 text-slate-950 shadow-[0_3px_0_#047857] active:translate-y-0.5'
      : 'w-full py-2.5 rounded-2xl font-black text-xs bg-white/10 border border-white/20 text-white active:scale-95';
    readyBtn.textContent = state.myReady ? '✓ KAMU SUDAH SIAP (TAP BATAL)' : 'TANDAI SIAP ✓';
    readyBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      navigator.vibrate?.(14);
      sendPlayerAction({ kind: 'TOGGLE_READY' });
    });
    playerBox.appendChild(readyBtn);

    dynamicPad.appendChild(playerBox);

    // Section B: Leader Arena Settings (P1 Only)
    if (isLeader) {
      const arenaBox = document.createElement('div');
      arenaBox.className = 'bg-slate-950/80 border-2 border-amber-400/50 rounded-3xl p-4 space-y-3 shadow-2xl';
      arenaBox.innerHTML = `<span class="block text-xs font-black uppercase tracking-wider text-amber-300">Pengaturan Papan &amp; Match (P1)</span>`;

      // Board Themes
      const themeRow = document.createElement('div');
      themeRow.className = 'grid grid-cols-3 gap-2';
      const themes = [
        { id: 'neon', label: '⚡ Neon' },
        { id: 'classic', label: '🪵 Klasik' },
        { id: 'candy', label: '🍬 Candy' },
      ];
      for (const th of themes) {
        const active = state.boardTheme === th.id;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `py-2 px-2 rounded-xl text-xs font-black border transition ${
          active
            ? 'bg-amber-400 text-slate-950 border-amber-300'
            : 'bg-white/5 text-slate-200 border-white/15 active:scale-95'
        }`;
        b.textContent = th.label;
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          navigator.vibrate?.(10);
          sendPlayerAction({ kind: 'SET_THEME', theme: th.id });
        });
        themeRow.appendChild(b);
      }
      arenaBox.appendChild(themeRow);

      // Mode & Bot Toggle Row
      const optRow = document.createElement('div');
      optRow.className = 'grid grid-cols-2 gap-2';

      const modeBtn = document.createElement('button');
      modeBtn.type = 'button';
      modeBtn.className = 'py-2 px-3 rounded-xl text-xs font-bold bg-white/10 border border-white/20 text-white active:scale-95';
      modeBtn.textContent = state.gameMode === 'quick' ? 'Mode: ⚡ Quick (2 Bidak)' : 'Mode: 🎲 Classic (4 Bidak)';
      modeBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(10);
        sendPlayerAction({ kind: 'SET_MODE', mode: state.gameMode === 'quick' ? 'classic' : 'quick' });
      });

      const botBtn = document.createElement('button');
      botBtn.type = 'button';
      botBtn.className = `py-2 px-3 rounded-xl text-xs font-bold border active:scale-95 ${
        state.fillBots
          ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
          : 'bg-white/10 border-white/20 text-slate-200'
      }`;
      botBtn.textContent = state.fillBots ? '🤖 AI Bot: ON' : '🤖 AI Bot: OFF';
      botBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(10);
        sendPlayerAction({ kind: 'TOGGLE_BOTS' });
      });

      optRow.append(modeBtn, botBtn);
      arenaBox.appendChild(optRow);

      if (state.startWarning) {
        const warn = document.createElement('p');
        warn.className = 'text-[11px] font-bold text-rose-300 text-center';
        warn.textContent = state.startWarning;
        arenaBox.appendChild(warn);
      }

      // Action buttons: Back to Main Menu + Start Match
      const footerRow = document.createElement('div');
      footerRow.className = 'flex items-center gap-2 pt-1';

      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'px-4 py-3 rounded-2xl text-xs font-bold bg-white/10 border border-white/20 text-white active:scale-95';
      backBtn.textContent = '◀ Menu';
      backBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'MAIN_MENU' });
      });

      const startMatchBtn = document.createElement('button');
      startMatchBtn.type = 'button';
      startMatchBtn.disabled = !state.canStart;
      startMatchBtn.className =
        'flex-1 py-3 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-[0_4px_0_#b45309] active:translate-y-0.5 disabled:opacity-40 disabled:shadow-none';
      startMatchBtn.textContent = 'MULAI PERTANDINGAN ▶';
      startMatchBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!state.canStart) return;
        navigator.vibrate?.(22);
        sendPlayerAction({ kind: 'START_MATCH' });
      });

      footerRow.append(backBtn, startMatchBtn);
      arenaBox.appendChild(footerRow);
      dynamicPad.appendChild(arenaBox);
    }

    if (wasEditingName) {
      const freshInput = document.getElementById('setup-name-input');
      if (freshInput) {
        freshInput.focus();
        if (selStart !== null && selEnd !== null) {
          freshInput.setSelectionRange(selStart, selEnd);
        }
      }
    }
    return;
  }

  // Helper: Contextual Quick-Reaction Banner when player eats an opponent, gets eaten, or escapes!
  const prompt = state.reactionPrompt;
  if (prompt && prompt.id && prompt.id !== dismissedReactionId) {
    const banner = document.createElement('div');
    const borderClass =
      prompt.kind === 'CAPTURE'
        ? 'border-amber-400 bg-amber-500/20'
        : prompt.kind === 'VICTIM'
        ? 'border-rose-400 bg-rose-500/20'
        : 'border-cyan-400 bg-cyan-500/20';

    banner.className = `rounded-3xl border-2 ${borderClass} p-3.5 space-y-2.5 shadow-2xl`;
    banner.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-black text-white">${prompt.title}</span>
        <button type="button" class="dismiss-btn text-[10px] font-bold text-slate-300 px-2 py-0.5 rounded-lg bg-white/10">Tutup</button>
      </div>
      <div class="grid grid-cols-4 gap-2 emote-prompt-grid"></div>
    `;

    banner.querySelector('.dismiss-btn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dismissedReactionId = prompt.id;
      renderLudoPad();
    });

    const emoteGrid = banner.querySelector('.emote-prompt-grid');
    for (const emoteId of prompt.emoteIds || [0, 1, 2, 3]) {
      const emoji = EMOTES[emoteId];
      if (!emoji) continue;
      const eb = document.createElement('button');
      eb.type = 'button';
      eb.className =
        'py-2 rounded-2xl bg-slate-950/75 border border-white/25 text-2xl active:scale-90 transition shadow';
      eb.textContent = emoji;
      eb.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendEmote(emoteId);
        dismissedReactionId = prompt.id;
        renderLudoPad();
      });
      emoteGrid.appendChild(eb);
    }

    if (reactionHideTimeout) clearTimeout(reactionHideTimeout);
    reactionHideTimeout = setTimeout(() => {
      dismissedReactionId = prompt.id;
      if (currentGame?.controllerType === 'ludo-pad') renderLudoPad();
    }, 5500);

    dynamicPad.appendChild(banner);
  }

  // 4. GAMEPLAY: ROLL DICE
  if (state.phase === 'ROLL') {
    const info = document.createElement('div');
    info.className = 'text-center space-y-1';
    info.innerHTML = `
      <span class="inline-block px-3 py-1 rounded-full text-xs font-black bg-emerald-400 text-slate-950 uppercase">Giliran Kamu!</span>
      <p class="text-xs text-indigo-200">${state.hint || 'Ketuk untuk melempar dadu'}</p>
    `;

    const rollBtn = document.createElement('button');
    rollBtn.type = 'button';
    rollBtn.className =
      'w-full h-44 rounded-3xl border-2 border-white/40 text-slate-950 shadow-[0_8px_0_rgba(15,23,42,0.6)] active:translate-y-1 flex flex-col items-center justify-center gap-2 transition';
    rollBtn.style.background = playerColor;
    rollBtn.innerHTML = `
      <span class="text-5xl">🎲</span>
      <span class="text-2xl font-black tracking-wide">LEMPAR DADU</span>
      <span class="text-xs font-extrabold opacity-80">Tap Sekarang!</span>
    `;
    rollBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      navigator.vibrate?.(20);
      sendBinaryInput(ACTION.ACTION, 1);
    });

    dynamicPad.appendChild(info);
    dynamicPad.appendChild(rollBtn);
    return;
  }

  // 5. GAMEPLAY: PICK TOKEN
  if (state.phase === 'PICK_TOKEN') {
    const header = document.createElement('div');
    header.className = 'flex items-center justify-between bg-slate-950/70 border border-white/15 rounded-2xl px-4 py-2.5';
    header.innerHTML = `
      <span class="text-xs font-black text-amber-300">DADU: ${state.dice} • PILIH BIDAK</span>
      <span class="text-xs text-indigo-200">${state.dice === 6 ? 'Bonus Lempar!' : 'Pilih langkah'}</span>
    `;
    dynamicPad.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-2 gap-3';

    const movesByIndex = new Map((state.validMoves || []).map((m) => [m.tokenIndex, m]));
    const tokenActions = [ACTION.TOKEN_0, ACTION.TOKEN_1, ACTION.TOKEN_2, ACTION.TOKEN_3];
    const tokenCount = state.tokenCount || 4;
    const customIcon = state.myTokenIcon && state.myTokenIcon !== 'number' ? state.myTokenIcon : null;

    for (let i = 0; i < tokenCount; i++) {
      const move = movesByIndex.get(i);
      const btn = document.createElement('button');
      btn.type = 'button';

      if (move) {
        btn.className =
          'p-4 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 shadow-[0_4px_0_rgba(15,23,42,0.7)] active:translate-y-0.5 transition bg-slate-950/80 text-white';
        btn.style.borderColor = move.captures ? '#fbbf24' : playerColor;
        btn.innerHTML = `
          <span class="w-9 h-9 rounded-full flex items-center justify-center font-black text-base text-slate-950" style="background:${playerColor}">
            ${customIcon || i + 1}
          </span>
          <span class="text-sm font-black mt-1">Bidak #${i + 1}</span>
          <span class="text-xs font-bold ${move.captures ? 'text-amber-300' : 'text-cyan-300'}">${move.label}</span>
        `;
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          navigator.vibrate?.(16);
          sendBinaryInput(tokenActions[i], 1);
        });
      } else {
        btn.disabled = true;
        btn.className =
          'p-4 rounded-2xl border border-white/10 bg-white/5 opacity-40 flex flex-col items-center justify-center gap-1';
        btn.innerHTML = `
          <span class="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm bg-slate-800 text-slate-400">
            ${customIcon || i + 1}
          </span>
          <span class="text-sm font-bold text-slate-400 mt-1">Bidak #${i + 1}</span>
          <span class="text-xs text-slate-500">Tidak bisa jalan</span>
        `;
      }
      grid.appendChild(btn);
    }

    dynamicPad.appendChild(grid);
    return;
  }

  // 6. VICTORY PODIUM
  if (state.phase === 'GAME_OVER') {
    const isWinner = state.winnerSlot === myPlayer?.slot;
    const card = document.createElement('div');
    card.className = 'bg-slate-950/80 border-2 border-amber-400 rounded-3xl p-5 text-center space-y-3 shadow-2xl';
    card.innerHTML = `
      <div class="text-4xl">${isWinner ? '🏆' : '🎉'}</div>
      <h2 class="text-xl font-black text-white">${isWinner ? 'KAMU MENANG!' : `${state.winnerName} Menang!`}</h2>
      <p class="text-xs text-indigo-200">${state.rankText || 'Pertandingan Ludo selesai'}</p>
    `;

    if (isLeader) {
      const rematchBtn = document.createElement('button');
      rematchBtn.type = 'button';
      rematchBtn.className =
        'w-full py-3 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-[0_4px_0_#b45309] active:translate-y-0.5';
      rematchBtn.textContent = '🔁 MAIN LAGI (REMATCH)';
      rematchBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendBinaryInput(ACTION.REMATCH, 1);
      });

      const setupBtn = document.createElement('button');
      setupBtn.type = 'button';
      setupBtn.className =
        'w-full py-2.5 rounded-2xl font-bold text-xs bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 active:scale-95';
      setupBtn.textContent = '🎨 UBAH SETUP (WARNA / PAPAN)';
      setupBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'SETUP' });
      });

      const menuBtn = document.createElement('button');
      menuBtn.type = 'button';
      menuBtn.className =
        'w-full py-2.5 rounded-2xl font-bold text-xs bg-white/10 border border-white/20 text-white active:scale-95';
      menuBtn.textContent = '📋 MAIN MENU LUDO';
      menuBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'MAIN_MENU' });
      });

      card.append(rematchBtn, setupBtn, menuBtn);
    }

    dynamicPad.appendChild(card);
    return;
  }

  // 7. DEFAULT WAIT SCREEN
  const waitCard = document.createElement('div');
  waitCard.className = 'bg-slate-950/70 border border-white/15 rounded-3xl p-6 text-center space-y-3 shadow-xl';
  waitCard.innerHTML = `
    <div class="text-3xl">${state.dice ? '🎲' : '⏳'}</div>
    <p class="text-xs font-bold uppercase tracking-widest text-indigo-200">${state.turnTitle || 'Menunggu Giliran'}</p>
    <p class="text-base font-black text-white">${state.message || 'Perhatikan layar TV...'}</p>
    ${state.dice ? `<span class="inline-block px-3 py-1 rounded-full text-xs font-black bg-white/10 text-amber-300">Dadu: ${state.dice}</span>` : ''}
    <p class="text-[11px] text-slate-400 pt-1">Gunakan tombol emoji di kanan atas untuk bereaksi!</p>
  `;
  dynamicPad.appendChild(waitCard);
}

function updateKartRaceHudInPlace(state) {
  const posEl = document.getElementById('kart-hud-pos');
  const lapEl = document.getElementById('kart-hud-lap');
  const roundEl = document.getElementById('kart-hud-round');
  const itemBtn = document.getElementById('kart-item-btn');
  const itemIconEl = document.getElementById('kart-item-icon');
  const itemLabelEl = document.getElementById('kart-item-label');
  const reactSlot = document.getElementById('kart-reaction-slot');

  if (posEl) posEl.textContent = state.posLabel || '#1';
  if (lapEl) lapEl.textContent = state.lapLabel || 'LAP 1/3';
  if (roundEl) {
    roundEl.textContent = state.roundLabel || 'QUICK RACE';
  }

  if (itemBtn && itemIconEl && itemLabelEl) {
    const item = state.item || null;
    if (item) {
      itemBtn.disabled = false;
      itemBtn.className =
        'flex-1 rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 border-2 border-amber-200 text-slate-950 font-black flex flex-col items-center justify-center shadow-[0_6px_0_#b45309] active:translate-y-1 transition';
      itemIconEl.textContent = item.icon;
      itemLabelEl.textContent = item.name;
    } else {
      itemBtn.disabled = true;
      itemBtn.className =
        'flex-1 rounded-3xl bg-slate-950/60 border-2 border-white/15 text-slate-400 font-bold flex flex-col items-center justify-center opacity-60 transition';
      itemIconEl.textContent = '🎁';
      itemLabelEl.textContent = 'AMBIL BOX ?';
    }
  }

  // Contextual reaction strip above racing controls
  if (reactSlot) {
    const prompt = state.reactionPrompt;
    if (prompt && prompt.id && prompt.id !== dismissedReactionId) {
      if (reactSlot.dataset.promptId !== String(prompt.id)) {
        reactSlot.dataset.promptId = String(prompt.id);
        reactSlot.innerHTML = `
          <div class="flex items-center justify-between gap-2 bg-amber-500/20 border border-amber-400/70 rounded-2xl px-3 py-1.5">
            <span class="text-[11px] font-black text-white truncate">${prompt.title}</span>
            <div class="flex items-center gap-1.5 shrink-0 kart-react-btns"></div>
          </div>
        `;
        const box = reactSlot.querySelector('.kart-react-btns');
        for (const eid of prompt.emoteIds || [4, 0, 2, 1]) {
          const emoji = EMOTES[eid];
          if (!emoji) continue;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'w-9 h-9 rounded-xl bg-slate-950/80 border border-white/25 text-lg active:scale-90';
          b.textContent = emoji;
          b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            sendEmote(eid);
            dismissedReactionId = prompt.id;
            reactSlot.innerHTML = '';
          });
          box.appendChild(b);
        }
        if (reactionHideTimeout) clearTimeout(reactionHideTimeout);
        reactionHideTimeout = setTimeout(() => {
          dismissedReactionId = prompt.id;
          const slot = document.getElementById('kart-reaction-slot');
          if (slot) slot.innerHTML = '';
        }, 5000);
      }
    } else if (reactSlot.innerHTML !== '') {
      reactSlot.innerHTML = '';
      reactSlot.dataset.promptId = '';
    }
  }
}

function renderKartPad() {
  const state = ludoState || {};
  const isLeader = Boolean(myPlayer?.isLeader);

  if (state.myColor && myPlayer) {
    myPlayer.color = state.myColor;
    ctrlColorDot.style.background = state.myColor;
  }
  if (state.myNickname && myPlayer && state.myNickname !== myPlayer.nickname) {
    myPlayer.nickname = state.myNickname;
    updatePlayerHeaderUI();
  }

  // Fast-path during COUNTDOWN / RACING: never destroy buttons while fingers hold steering/drift!
  if (state.phase === 'RACING' || state.phase === 'COUNTDOWN') {
    const existingRacePad = document.getElementById('kart-race-pad');
    if (existingRacePad) {
      updateKartRaceHudInPlace(state);
      return;
    }

    dynamicPad.className = 'flex-1 flex flex-col justify-between w-full max-w-2xl mx-auto gap-3 py-1';
    dynamicPad.innerHTML = `
      <div id="kart-race-pad" class="flex-1 flex flex-col justify-between gap-3">
        <div class="flex items-center justify-between gap-2 bg-slate-950/80 border border-white/15 rounded-2xl px-3.5 py-2 text-xs">
          <div class="flex items-center gap-2.5">
            <span id="kart-hud-pos" class="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-black">#1</span>
            <span id="kart-hud-lap" class="font-black text-white">LAP 1/3</span>
          </div>
          <span id="kart-hud-round" class="font-bold text-cyan-300">QUICK RACE</span>
          <span class="text-[10px] font-black text-emerald-300">AUTO-GAS</span>
        </div>

        <div id="kart-reaction-slot" class="min-h-[4px]"></div>

        <div class="flex-1 grid grid-cols-12 gap-3 items-stretch min-h-[190px] max-h-[260px]">
          <div class="col-span-6 grid grid-cols-2 gap-2.5">
            <button id="kart-left-btn" type="button" class="rounded-3xl bg-slate-950/85 border-2 border-white/25 text-4xl font-black text-white flex items-center justify-center shadow-[0_6px_0_#090d16] transition-transform">◀</button>
            <button id="kart-right-btn" type="button" class="rounded-3xl bg-slate-950/85 border-2 border-white/25 text-4xl font-black text-white flex items-center justify-center shadow-[0_6px_0_#090d16] transition-transform">▶</button>
          </div>
          <div class="col-span-6 flex flex-col gap-2.5">
            <button id="kart-item-btn" type="button" disabled class="flex-1 rounded-3xl bg-slate-950/60 border-2 border-white/15 text-slate-400 font-bold flex flex-col items-center justify-center opacity-60 transition">
              <span id="kart-item-icon" class="text-3xl leading-none">🎁</span>
              <span id="kart-item-label" class="text-xs font-black mt-1 tracking-wide">AMBIL BOX ?</span>
            </button>
            <button id="kart-drift-btn" type="button" class="h-16 rounded-3xl bg-gradient-to-r from-fuchsia-600 to-purple-600 border-2 border-fuchsia-300/60 text-white font-black text-sm flex items-center justify-center gap-1.5 shadow-[0_5px_0_#4c1d95] transition-transform">
              <span>🔥</span><span>TAHAN DRIFT</span>
            </button>
          </div>
        </div>
      </div>
    `;

    bindHoldButton(document.getElementById('kart-left-btn'), 'LEFT');
    bindHoldButton(document.getElementById('kart-right-btn'), 'RIGHT');
    bindHoldButton(document.getElementById('kart-drift-btn'), 'JUMP');

    document.getElementById('kart-item-btn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      navigator.vibrate?.(18);
      sendBinaryInput(ACTION.ACTION, 1);
    });

    updateKartRaceHudInPlace(state);
    return;
  }

  // Reset normal centered width for menus/setup
  dynamicPad.className = 'flex-1 flex flex-col justify-center max-w-md w-full mx-auto gap-3 py-1';

  const activeEl = document.activeElement;
  const wasEditingName = activeEl && activeEl.id === 'kart-name-input';
  const selStart = wasEditingName ? activeEl.selectionStart : null;
  const selEnd = wasEditingName ? activeEl.selectionEnd : null;

  dynamicPad.innerHTML = '';

  // 1. MAIN MENU
  if (state.phase === 'MAIN_MENU') {
    const card = document.createElement('div');
    card.className = 'bg-slate-950/80 border border-white/15 rounded-3xl p-5 space-y-3 text-center shadow-2xl';
    card.innerHTML = `
      <div class="text-4xl">🏎️</div>
      <div>
        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 uppercase">3D WebGL Split-Screen</span>
        <h2 class="text-2xl font-black text-white mt-1.5">TURBO KART 3D</h2>
      </div>
    `;

    if (isLeader) {
      const btnQuick = document.createElement('button');
      btnQuick.type = 'button';
      btnQuick.className =
        'w-full py-3.5 rounded-2xl font-black text-sm bg-cyan-400 text-slate-950 shadow-[0_4px_0_#0e7490] active:translate-y-0.5 transition';
      btnQuick.textContent = '⚡ QUICK RACE (1 BALAPAN)';
      btnQuick.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(14);
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'QUICK_RACE' });
      });

      const btnTourney = document.createElement('button');
      btnTourney.type = 'button';
      btnTourney.className =
        'w-full py-3.5 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-[0_4px_0_#b45309] active:translate-y-0.5 transition';
      btnTourney.textContent = '🏆 TURNAMEN (CUSTOM RULES)';
      btnTourney.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(16);
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'TOURNAMENT' });
      });

      const btnRules = document.createElement('button');
      btnRules.type = 'button';
      btnRules.className =
        'w-full py-2.5 rounded-2xl font-bold text-xs bg-white/10 border border-white/20 text-white active:scale-95';
      btnRules.textContent = '📜 CARA MAIN, DRIFT & ITEM';
      btnRules.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'RULES' });
      });

      const btnStore = document.createElement('button');
      btnStore.type = 'button';
      btnStore.className =
        'w-full py-2.5 rounded-2xl font-bold text-xs bg-rose-500/20 border border-rose-400/40 text-rose-200 active:scale-95';
      btnStore.textContent = '🏠 KEMBALI KE STORE GAME';
      btnStore.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendJson({ type: MSG.RETURN_TO_LOBBY });
      });

      card.append(btnQuick, btnTourney, btnRules, btnStore);
    } else {
      const note = document.createElement('p');
      note.className = 'text-xs text-indigo-200 bg-white/5 border border-white/10 rounded-2xl p-3.5';
      note.innerHTML = 'Menunggu <strong>Player 1</strong> memilih <strong>Quick Race</strong> atau <strong>Turnamen</strong> di layar TV...';
      card.appendChild(note);
    }

    dynamicPad.appendChild(card);
    return;
  }

  // 2. RULES SCREEN
  if (state.phase === 'RULES') {
    const card = document.createElement('div');
    card.className = 'bg-slate-950/85 border border-white/15 rounded-3xl p-5 space-y-3 shadow-2xl';
    card.innerHTML = `
      <h2 class="text-lg font-black text-amber-300 text-center">📜 Kontrol &amp; Item Turbo Kart 3D</h2>
      <ul class="text-xs text-slate-200 space-y-1.5 list-disc pl-4">
        <li><strong>Auto-Gas</strong> aktif otomatis! Fokus setir <strong>◀ / ▶</strong> di sisi kiri.</li>
        <li>Tahan <strong>🔥 DRIFT</strong> saat belok untuk charge percikan api lalu lepas untuk <strong>Mini-Turbo!</strong></li>
        <li>Tabrak kotak <strong>?</strong> untuk dapat: <strong>🍄 Boost</strong>, <strong>🍌 Pisang</strong>, <strong>🚀 Roket</strong>, atau <strong>🛡️ Shield</strong>.</li>
        <li>Di mode <strong>Turnamen</strong>, Player 1 bebas atur jumlah ronde, CC, item, dan sistem skor!</li>
      </ul>
    `;
    if (isLeader) {
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className =
        'w-full py-3 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-[0_4px_0_#b45309]';
      backBtn.textContent = '◀ KEMBALI KE MAIN MENU';
      backBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'MAIN_MENU' });
      });
      card.appendChild(backBtn);
    }
    dynamicPad.appendChild(card);
    return;
  }

  // 3. GARAGE SETUP & CUSTOM RULES
  if (state.phase === 'GARAGE_SETUP') {
    if (!wasEditingName) {
      draftNickname = state.myNickname || myPlayer?.nickname || '';
    }

    const isTourney = state.raceMode === 'tournament';

    // Player Kart Customization Box (All Players)
    const pBox = document.createElement('div');
    pBox.className = 'bg-slate-950/80 border border-white/15 rounded-3xl p-4 space-y-3 shadow-xl';
    pBox.innerHTML = `
      <div class="flex items-center justify-between">
        <span class="text-xs font-black uppercase tracking-wider text-cyan-300">Garage Kart Kamu</span>
        <span class="text-[11px] font-bold ${state.myReady ? 'text-emerald-300' : 'text-slate-400'}">
          ${state.myReady ? '✓ SIAP' : 'Atur Kart'}
        </span>
      </div>
    `;

    // Exclusive Color Picker
    const colorGrid = document.createElement('div');
    colorGrid.className = 'grid grid-cols-4 gap-2';
    for (const c of state.colors || []) {
      const isMine = c.seatIdx === state.mySeatIdx;
      const taken = c.ownerSlot !== null && c.ownerSlot !== myPlayer?.slot;
      const b = document.createElement('button');
      b.type = 'button';
      b.disabled = taken;
      b.className = `p-2 rounded-2xl border-2 flex flex-col items-center gap-0.5 transition ${
        isMine ? 'bg-white/15 shadow' : taken ? 'bg-white/5 opacity-35' : 'bg-slate-900/70 active:scale-95'
      }`;
      b.style.borderColor = isMine ? '#ffffff' : c.color;
      b.innerHTML = `
        <span class="w-5 h-5 rounded-full" style="background:${c.color}"></span>
        <span class="text-[10px] font-black text-white">${c.name}</span>
        <span class="text-[9px] truncate w-full text-center ${isMine ? 'text-amber-300 font-bold' : 'text-slate-300'}">${
          isMine ? 'KAMU' : taken ? c.ownerName : 'Pilih'
        }</span>
      `;
      if (!taken) {
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          navigator.vibrate?.(10);
          sendPlayerAction({ kind: 'SET_COLOR', seatIdx: c.seatIdx });
        });
      }
      colorGrid.appendChild(b);
    }
    pBox.appendChild(colorGrid);

    // Nickname Editor
    const nameForm = document.createElement('form');
    nameForm.className = 'flex items-center gap-2';
    nameForm.innerHTML = `
      <input id="kart-name-input" type="text" maxlength="16" placeholder="Nama pembalap..." class="flex-1 min-w-0 bg-slate-900 border border-white/20 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none focus:border-amber-400" />
      <button type="submit" class="px-3.5 py-2 rounded-xl text-xs font-black bg-white/15 border border-white/20 text-white shrink-0">Simpan</button>
    `;
    const nInput = nameForm.querySelector('#kart-name-input');
    nInput.value = draftNickname;
    nInput.addEventListener('input', (e) => {
      draftNickname = e.target.value;
    });
    nameForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const clean = draftNickname.trim().slice(0, 16);
      if (!clean) return;
      nInput.blur();
      sendPlayerAction({ kind: 'SET_NAME', nickname: clean });
    });
    pBox.appendChild(nameForm);

    // Kart Type Picker
    const typeRow = document.createElement('div');
    typeRow.className = 'grid grid-cols-3 gap-1.5';
    const kartTypes = [
      { id: 'balanced', label: '⚖️ Balanced' },
      { id: 'speedster', label: '⚡ Speedster' },
      { id: 'drifter', label: '🌀 Drifter' },
    ];
    for (const kt of kartTypes) {
      const on = (state.myKartType || 'balanced') === kt.id;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `py-2 rounded-xl text-[11px] font-black border transition ${
        on ? 'bg-amber-400 text-slate-950 border-amber-200' : 'bg-white/5 text-slate-200 border-white/15 active:scale-95'
      }`;
      b.textContent = kt.label;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(10);
        sendPlayerAction({ kind: 'SET_KART_STYLE', kartType: kt.id });
      });
      typeRow.appendChild(b);
    }
    pBox.appendChild(typeRow);

    // Avatar Picker
    const avRow = document.createElement('div');
    avRow.className = 'grid grid-cols-4 gap-1.5';
    for (const av of ['🏎️', '🐱', '🦊', '🤖', '👑', '🦖', '👾', '⚡']) {
      const on = (state.myAvatar || '🏎️') === av;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `py-1.5 rounded-xl text-base border transition ${
        on ? 'bg-white text-slate-950 border-amber-300 shadow' : 'bg-white/5 border-white/15 active:scale-95'
      }`;
      b.textContent = av;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(10);
        sendPlayerAction({ kind: 'SET_KART_STYLE', avatar: av });
      });
      avRow.appendChild(b);
    }
    pBox.appendChild(avRow);

    // Ready Toggle
    const readyBtn = document.createElement('button');
    readyBtn.type = 'button';
    readyBtn.className = state.myReady
      ? 'w-full py-2.5 rounded-2xl font-black text-xs bg-emerald-400 text-slate-950 shadow-[0_3px_0_#047857]'
      : 'w-full py-2.5 rounded-2xl font-black text-xs bg-white/10 border border-white/20 text-white';
    readyBtn.textContent = state.myReady ? '✓ SIAP BALAPAN (TAP BATAL)' : 'TANDAI SIAP ✓';
    readyBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      navigator.vibrate?.(12);
      sendPlayerAction({ kind: 'TOGGLE_READY' });
    });
    pBox.appendChild(readyBtn);
    dynamicPad.appendChild(pBox);

    // Leader Rules / Track Settings Box (P1 Only)
    if (isLeader) {
      const rBox = document.createElement('div');
      rBox.className = 'bg-slate-950/85 border-2 border-amber-400/55 rounded-3xl p-4 space-y-2.5 shadow-2xl';
      rBox.innerHTML = `
        <span class="block text-xs font-black uppercase tracking-wider text-amber-300">
          ${isTourney ? '🏆 Custom Rules Turnamen (P1)' : '⚡ Pengaturan Quick Race (P1)'}
        </span>
      `;

      const rules = state.rules || {};

      // Quick Race track picker OR Tournament rounds + track order
      if (!isTourney) {
        const trackRow = document.createElement('div');
        trackRow.className = 'grid grid-cols-3 gap-1.5';
        for (const tr of [
          { id: 'metro', label: '🏙️ Metro' },
          { id: 'sunset', label: '🌴 Sunset' },
          { id: 'cyber', label: '🌋 Cyber' },
        ]) {
          const on = rules.trackId === tr.id;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `py-2 rounded-xl text-xs font-black border ${
            on ? 'bg-amber-400 text-slate-950 border-amber-200' : 'bg-white/5 text-slate-200 border-white/15'
          }`;
          b.textContent = tr.label;
          b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            sendPlayerAction({ kind: 'SET_RULE', key: 'trackId', value: tr.id });
          });
          trackRow.appendChild(b);
        }
        rBox.appendChild(trackRow);
      } else {
        const tRow = document.createElement('div');
        tRow.className = 'grid grid-cols-2 gap-1.5';

        const roundsBtn = document.createElement('button');
        roundsBtn.type = 'button';
        roundsBtn.className = 'py-2 px-2.5 rounded-xl text-xs font-bold bg-white/10 border border-white/20 text-white';
        roundsBtn.textContent = `Ronde: ${rules.rounds || 3} Seri`;
        roundsBtn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          const next = rules.rounds === 3 ? 4 : rules.rounds === 4 ? 5 : 3;
          sendPlayerAction({ kind: 'SET_RULE', key: 'rounds', value: next });
        });

        const orderBtn = document.createElement('button');
        orderBtn.type = 'button';
        orderBtn.className = 'py-2 px-2.5 rounded-xl text-xs font-bold bg-white/10 border border-white/20 text-white';
        orderBtn.textContent = rules.trackOrder === 'random' ? 'Trek: 🔀 Acak' : 'Trek: 📋 Berurutan';
        orderBtn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          sendPlayerAction({
            kind: 'SET_RULE',
            key: 'trackOrder',
            value: rules.trackOrder === 'random' ? 'sequential' : 'random',
          });
        });

        tRow.append(roundsBtn, orderBtn);
        rBox.appendChild(tRow);
      }

      // Common Rules Grid: Laps, CC, Item Rule, AI Bots
      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-2 gap-1.5';

      const lapBtn = document.createElement('button');
      lapBtn.type = 'button';
      lapBtn.className = 'py-2 px-2.5 rounded-xl text-xs font-bold bg-white/10 border border-white/20 text-white';
      lapBtn.textContent = `Lap: ${rules.laps || 3} Lap`;
      lapBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const next = rules.laps === 2 ? 3 : rules.laps === 3 ? 5 : 2;
        sendPlayerAction({ kind: 'SET_RULE', key: 'laps', value: next });
      });

      const ccBtn = document.createElement('button');
      ccBtn.type = 'button';
      ccBtn.className = 'py-2 px-2.5 rounded-xl text-xs font-bold bg-cyan-500/20 border border-cyan-400/40 text-cyan-200';
      ccBtn.textContent = `Kelas: ${rules.speedClass || '150cc'}`;
      ccBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const next = rules.speedClass === '100cc' ? '150cc' : rules.speedClass === '150cc' ? '200cc' : '100cc';
        sendPlayerAction({ kind: 'SET_RULE', key: 'speedClass', value: next });
      });

      const itemBtn = document.createElement('button');
      itemBtn.type = 'button';
      itemBtn.className = 'py-2 px-2.5 rounded-xl text-xs font-bold bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200';
      const itemText =
        rules.itemRule === 'turbo' ? 'Item: 🍄 Turbo' : rules.itemRule === 'none' ? 'Item: 🚫 Off' : 'Item: 🎁 Chaos';
      itemBtn.textContent = itemText;
      itemBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const next = rules.itemRule === 'chaos' ? 'turbo' : rules.itemRule === 'turbo' ? 'none' : 'chaos';
        sendPlayerAction({ kind: 'SET_RULE', key: 'itemRule', value: next });
      });

      const botBtn = document.createElement('button');
      botBtn.type = 'button';
      botBtn.className = 'py-2 px-2.5 rounded-xl text-xs font-bold bg-white/10 border border-white/20 text-white';
      botBtn.textContent = rules.fillBots ? '🤖 AI Bot: ON' : '🤖 AI Bot: OFF';
      botBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'SET_RULE', key: 'fillBots', value: !rules.fillBots });
      });

      grid.append(lapBtn, ccBtn, itemBtn, botBtn);
      rBox.appendChild(grid);

      // Tournament Scoring + Fastest Lap Bonus
      if (isTourney) {
        const sRow = document.createElement('div');
        sRow.className = 'grid grid-cols-2 gap-1.5';

        const scoreBtn = document.createElement('button');
        scoreBtn.type = 'button';
        scoreBtn.className = 'py-2 px-2 rounded-xl text-[11px] font-bold bg-emerald-500/20 border border-emerald-400/40 text-emerald-200';
        scoreBtn.textContent = rules.scoringRule === 'winner' ? 'Poin: 15-5-2-0' : 'Poin: 10-6-4-2';
        scoreBtn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          sendPlayerAction({
            kind: 'SET_RULE',
            key: 'scoringRule',
            value: rules.scoringRule === 'winner' ? 'standard' : 'winner',
          });
        });

        const fastBtn = document.createElement('button');
        fastBtn.type = 'button';
        fastBtn.className = 'py-2 px-2 rounded-xl text-[11px] font-bold bg-white/10 border border-white/20 text-amber-200';
        fastBtn.textContent = rules.fastestLapBonus ? '⚡ FastLap: +2' : '⚡ FastLap: OFF';
        fastBtn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          sendPlayerAction({ kind: 'SET_RULE', key: 'fastestLapBonus', value: !rules.fastestLapBonus });
        });

        sRow.append(scoreBtn, fastBtn);
        rBox.appendChild(sRow);
      }

      if (state.startWarning) {
        const warn = document.createElement('p');
        warn.className = 'text-[11px] font-bold text-rose-300 text-center';
        warn.textContent = state.startWarning;
        rBox.appendChild(warn);
      }

      const foot = document.createElement('div');
      foot.className = 'flex items-center gap-2 pt-1';

      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'px-4 py-3 rounded-2xl text-xs font-bold bg-white/10 border border-white/20 text-white';
      backBtn.textContent = '◀ Menu';
      backBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'MAIN_MENU' });
      });

      const startBtnEl = document.createElement('button');
      startBtnEl.type = 'button';
      startBtnEl.disabled = !state.canStart;
      startBtnEl.className =
        'flex-1 py-3 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-[0_4px_0_#b45309] active:translate-y-0.5 disabled:opacity-40';
      startBtnEl.textContent = isTourney ? 'MULAI TURNAMEN ▶' : 'MULAI BALAPAN ▶';
      startBtnEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!state.canStart) return;
        navigator.vibrate?.(22);
        sendPlayerAction({ kind: 'START_RACE' });
      });

      foot.append(backBtn, startBtnEl);
      rBox.appendChild(foot);
      dynamicPad.appendChild(rBox);
    }

    if (wasEditingName) {
      const fresh = document.getElementById('kart-name-input');
      if (fresh) {
        fresh.focus();
        if (selStart !== null && selEnd !== null) fresh.setSelectionRange(selStart, selEnd);
      }
    }
    return;
  }

  // 4. ROUND STANDINGS (Between Tournament Races)
  if (state.phase === 'ROUND_STANDINGS') {
    const card = document.createElement('div');
    card.className = 'bg-slate-950/85 border-2 border-amber-400 rounded-3xl p-5 text-center space-y-3 shadow-2xl';
    card.innerHTML = `
      <span class="px-3 py-1 rounded-full text-xs font-black bg-amber-400 text-slate-950">RONDE ${state.roundNumber}/${state.totalRounds} SELESAI</span>
      <h2 class="text-xl font-black text-white">Finis ${state.myRoundRank || '#1'} • Total ${state.myTotalPoints ?? 0} PTS</h2>
      <p class="text-xs text-cyan-300">Ronde Berikutnya: <strong>${state.nextTrackName || 'Sirkuit Berikutnya'}</strong></p>
    `;
    if (isLeader) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className =
        'w-full py-3.5 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-[0_4px_0_#b45309] active:translate-y-0.5';
      nextBtn.textContent = `LANJUT RONDE ${(state.roundNumber || 1) + 1} ▶`;
      nextBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(20);
        sendPlayerAction({ kind: 'NEXT_ROUND' });
      });
      card.appendChild(nextBtn);
    } else {
      const waitNote = document.createElement('p');
      waitNote.className = 'text-xs text-slate-300';
      waitNote.textContent = 'Menunggu Player 1 melanjutkan ronde berikutnya...';
      card.appendChild(waitNote);
    }
    dynamicPad.appendChild(card);
    return;
  }

  // 5. PODIUM / GAME_OVER
  if (state.phase === 'GAME_OVER') {
    const isWinner = state.winnerSlot === myPlayer?.slot;
    const card = document.createElement('div');
    card.className = 'bg-slate-950/85 border-2 border-amber-400 rounded-3xl p-5 text-center space-y-3 shadow-2xl';
    card.innerHTML = `
      <div class="text-4xl">${isWinner ? '🏆' : '🏁'}</div>
      <h2 class="text-xl font-black text-white">${isWinner ? 'KAMU JUARA #1!' : `${state.winnerName} Juara!`}</h2>
      <p class="text-xs text-indigo-200">${state.rankText || 'Balapan selesai!'}</p>
    `;
    if (isLeader) {
      const rematchBtn = document.createElement('button');
      rematchBtn.type = 'button';
      rematchBtn.className =
        'w-full py-3 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-[0_4px_0_#b45309]';
      rematchBtn.textContent = '🔁 MAIN LAGI (REMATCH)';
      rematchBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'START_RACE' });
      });

      const garageBtn = document.createElement('button');
      garageBtn.type = 'button';
      garageBtn.className =
        'w-full py-2.5 rounded-2xl font-bold text-xs bg-cyan-500/20 border border-cyan-400/40 text-cyan-200';
      garageBtn.textContent = '⚙️ UBAH RULES / GARAGE';
      garageBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'MENU_SELECT', target: state.raceMode === 'tournament' ? 'TOURNAMENT' : 'QUICK_RACE' });
      });

      const menuBtn = document.createElement('button');
      menuBtn.type = 'button';
      menuBtn.className =
        'w-full py-2.5 rounded-2xl font-bold text-xs bg-white/10 border border-white/20 text-white';
      menuBtn.textContent = '📋 MAIN MENU KART';
      menuBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'MAIN_MENU' });
      });

      card.append(rematchBtn, garageBtn, menuBtn);
    }
    dynamicPad.appendChild(card);
    return;
  }

  // Fallback waiting state
  const wait = document.createElement('div');
  wait.className = 'bg-slate-950/75 border border-white/15 rounded-3xl p-6 text-center space-y-2';
  wait.innerHTML = `<div class="text-3xl">🏎️</div><p class="text-sm font-black text-white">${state.message || 'Menyiapkan lintasan 3D...'}</p>`;
  dynamicPad.appendChild(wait);
}

function renderControllerLayout(game) {
  ctrlGameName.textContent = game?.name || 'Game';

  if (game?.controllerType === 'ludo-pad') {
    standardPad.classList.add('hidden');
    dynamicPad.classList.remove('hidden');
    renderLudoPad();
    return;
  }

  if (game?.controllerType === 'kart-pad') {
    standardPad.classList.add('hidden');
    dynamicPad.classList.remove('hidden');
    renderKartPad();
    return;
  }

  dynamicPad.classList.add('hidden');
  standardPad.classList.remove('hidden');
  dpadContainer.innerHTML = '';
  actionsContainer.innerHTML = '';

  const layout = game?.controllerLayout || {
    dpad: [
      { action: 'LEFT', label: '◀' },
      { action: 'RIGHT', label: '▶' },
    ],
    actions: [{ action: 'ACTION', label: 'ACTION' }],
  };

  for (const pad of layout.dpad || []) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', pad.ariaLabel || pad.action);
    btn.className =
      'w-20 h-36 sm:w-28 sm:h-44 rounded-3xl bg-slate-950/80 border-2 border-white/20 text-3xl sm:text-4xl font-black text-white flex items-center justify-center shadow-[0_6px_0_rgba(15,23,42,0.9)] transition-transform';
    btn.textContent = pad.label;
    bindHoldButton(btn, pad.action);
    dpadContainer.appendChild(btn);
  }

  for (const act of layout.actions || []) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isGravity = act.variant === 'anti-gravity';
    btn.className = `relative overflow-hidden w-full max-w-[260px] h-40 sm:h-48 rounded-3xl border-2 flex flex-col items-center justify-center px-4 text-center transition-transform ${
      isGravity
        ? 'bg-gradient-to-br from-fuchsia-500 to-cyan-500 border-white/40 text-white shadow-[0_6px_0_#4c1d95]'
        : 'bg-gradient-to-r from-amber-400 to-orange-400 border-amber-200 text-slate-950 shadow-[0_6px_0_#b45309]'
    }`;
    btn.innerHTML = `
      <span class="text-xl sm:text-2xl font-black tracking-wide leading-tight">${act.label}</span>
      ${act.sublabel ? `<span class="text-[11px] font-extrabold opacity-90 mt-1 tracking-widest">${act.sublabel}</span>` : ''}
      <div class="cooldown-bar absolute bottom-0 left-0 h-2.5 bg-white/85 w-0"></div>
    `;
    bindTriggerButton(btn, act);
    actionsContainer.appendChild(btn);
  }
}

joinForm.addEventListener('submit', (e) => {
  e.preventDefault();
  joinError.classList.add('hidden');
  sendJson({
    type: MSG.JOIN_ROOM,
    roomId: roomInput.value.trim().toUpperCase(),
    nickname: nicknameInput.value.trim(),
  });
});

ws.addEventListener('message', (event) => {
  if (event.data instanceof ArrayBuffer) return;

  const msg = JSON.parse(event.data);
  switch (msg.type) {
    case MSG.JOIN_ERROR:
      joinError.textContent = msg.error;
      joinError.classList.remove('hidden');
      break;

    case MSG.JOIN_OK:
      myPlayer = msg.player;
      currentGame = msg.game;
      availableGames = msg.games || [];
      draftNickname = myPlayer.nickname;

      updatePlayerHeaderUI();
      updateWaitingStoreUI();

      if (msg.phase === 'PLAYING' && currentGame) {
        renderControllerLayout(currentGame);
        showScreen(controllerScreen);
      } else {
        showScreen(waitingScreen);
      }
      break;

    case MSG.LEADER_CHANGED:
      if (myPlayer && myPlayer.slot === msg.leaderSlot) {
        myPlayer.isLeader = true;
        updateWaitingStoreUI();
        if (currentGame?.controllerType === 'ludo-pad') renderLudoPad();
        else if (currentGame?.controllerType === 'kart-pad') renderKartPad();
      }
      break;

    case MSG.GAME_SELECTED:
      currentGame = msg.game;
      updateWaitingStoreUI();
      break;

    case MSG.GAME_STARTED:
      currentGame = msg.game;
      ludoState = { phase: 'MAIN_MENU' };
      renderControllerLayout(currentGame);
      showScreen(controllerScreen);
      break;

    case MSG.HOST_STATE:
      if (msg.vibrateMs > 0) {
        navigator.vibrate?.(msg.vibrateMs);
      }
      ludoState = msg.state || {};
      if (currentGame?.controllerType === 'ludo-pad') {
        renderLudoPad();
      } else if (currentGame?.controllerType === 'kart-pad') {
        renderKartPad();
      }
      break;

    case MSG.LOBBY_STATE:
      showScreen(waitingScreen);
      break;

    case MSG.HOST_DISCONNECTED:
      alert('Host menutup room.');
      showScreen(joinScreen);
      break;
  }
});
