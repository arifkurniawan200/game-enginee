import { ACTION, ACTION_BY_NAME, EMOTES, MSG, encodeClientEmote, encodeClientInput } from '/shared/protocol.js';
import { GAME_BRANDS, getGameLogoSvg } from '/core/gameBranding.js';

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
const p1GameLogo = document.getElementById('p1-game-logo');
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

const NICKNAME_STORAGE_KEY = 'pge_nickname';
const SESSION_STORAGE_KEY = 'pge_session_v1';

// Pre-fill room code from URL (?room=XXXX) & remembered nickname
const params = new URLSearchParams(location.search);
const urlRoomCode = (params.get('room') || '').toUpperCase().slice(0, 4);
if (urlRoomCode) {
  roomInput.value = urlRoomCode;
}
try {
  const savedNick = localStorage.getItem(NICKNAME_STORAGE_KEY);
  if (savedNick && !nicknameInput.value) {
    nicknameInput.value = savedNick;
  }
} catch {}

function loadSavedSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.roomId && parsed.reconnectToken) return parsed;
  } catch {}
  return null;
}

function saveSession(data) {
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

function clearSavedSession() {
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {}
}

const savedSession = loadSavedSession();
let joinedRoomId = savedSession && (!urlRoomCode || urlRoomCode === savedSession.roomId) ? savedSession.roomId : null;
let reconnectToken = joinedRoomId ? savedSession.reconnectToken : null;
if (joinedRoomId) {
  roomInput.value = joinedRoomId;
  if (savedSession.nickname) nicknameInput.value = savedSession.nickname;
}

const reconnectBanner = document.createElement('div');
reconnectBanner.id = 'reconnect-banner';
reconnectBanner.className =
  'hidden fixed top-2 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-amber-500 text-slate-950 font-black text-xs shadow-xl border border-amber-200 flex items-center gap-2 whitespace-nowrap';
reconnectBanner.textContent = '📡 Koneksi terputus — menyambung ulang...';
document.body.appendChild(reconnectBanner);

let wakeLock = null;
async function requestWakeLock() {
  if (!('wakeLock' in navigator) || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener?.('release', () => {
      wakeLock = null;
    });
  } catch {}
}

function releaseWakeLock() {
  if (wakeLock) {
    wakeLock.release?.().catch(() => {});
    wakeLock = null;
  }
}

const wsProtocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
let ws = null;
let reconnectTimer = null;
let isAutoReconnecting = false;

let myPlayer = null;
let currentGame = null;
let availableGames = [];
let ludoState = { phase: 'WAIT', message: 'Memuat permainan...' };
let draftNickname = savedSession?.nickname || '';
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
  if (ws && ws.readyState === WebSocket.OPEN) {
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
  if (p1GameLogo) {
    p1GameLogo.innerHTML = currentGame?.id ? getGameLogoSvg(currentGame.id, 'w-10 h-10') : '';
  }
  p1GameTitle.textContent = gameName;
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
    card.className = 'bg-slate-950/80 border border-white/15 rounded-3xl p-5 space-y-3.5 text-center shadow-2xl';
    card.innerHTML = `
      <div class="flex justify-center">${getGameLogoSvg('ludo', 'w-16 h-16')}</div>
      <div>
        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-cyan-400/15 border border-cyan-400/40 text-cyan-300 uppercase">Powered by QubaLabs</span>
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

      const chaosBtn = document.createElement('button');
      chaosBtn.type = 'button';
      chaosBtn.className = `w-full py-2 px-3 rounded-xl text-xs font-bold border active:scale-95 ${
        state.chaosMode !== false
          ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
          : 'bg-white/10 border-white/20 text-slate-300'
      }`;
      chaosBtn.textContent = state.chaosMode !== false ? '⚡ Chaos Tiles (Power-Up): ON' : '⚡ Chaos Tiles (Power-Up): OFF';
      chaosBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(10);
        sendPlayerAction({ kind: 'TOGGLE_CHAOS' });
      });
      arenaBox.appendChild(chaosBtn);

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

const KART_CTRL_STORAGE_KEY = 'turbo_kart_ctrl_prefs_v1';
const DEFAULT_KART_CTRL_PREFS = {
  swapHands: false,
  actionLayout: 'row', // 'row' (gamepad sejajar) | 'stack' (vertikal)
  buttonScale: 1.0, // 0.80 .. 1.25
  bottomOffset: 18, // 8 .. 64 px
  edgePadding: 18, // 8 .. 56 px
  buttonGap: 14, // 6 .. 32 px
  steerSensitivity: 1.0, // 0.60 .. 1.40
  forceLandscape: true, // otomatis putar 90° saat HP posisi tegak
};

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function loadKartCtrlPrefs() {
  try {
    const raw = localStorage.getItem(KART_CTRL_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_KART_CTRL_PREFS };
    const parsed = JSON.parse(raw);
    return {
      swapHands: Boolean(parsed.swapHands),
      actionLayout: parsed.actionLayout === 'stack' ? 'stack' : 'row',
      buttonScale: Math.round(clampNum(parsed.buttonScale, 0.8, 1.25, 1.0) * 100) / 100,
      bottomOffset: Math.round(clampNum(parsed.bottomOffset, 8, 64, 18)),
      edgePadding: Math.round(clampNum(parsed.edgePadding, 8, 56, 18)),
      buttonGap: Math.round(clampNum(parsed.buttonGap, 6, 32, 14)),
      steerSensitivity: Math.round(clampNum(parsed.steerSensitivity, 0.6, 1.4, 1.0) * 100) / 100,
      forceLandscape: parsed.forceLandscape !== undefined ? Boolean(parsed.forceLandscape) : true,
    };
  } catch {
    return { ...DEFAULT_KART_CTRL_PREFS };
  }
}

function saveKartCtrlPrefs() {
  try {
    localStorage.setItem(KART_CTRL_STORAGE_KEY, JSON.stringify(kartCtrlPrefs));
  } catch {
    // ignore storage quota / private mode
  }
}

let kartCtrlPrefs = loadKartCtrlPrefs();
let lastSyncedSteerSens = null;
let kartCustomModalOpen = false;

function syncKartSteerSensitivity(force = false) {
  if (currentGame?.controllerType !== 'kart-pad') return;
  const sens = Math.round(clampNum(kartCtrlPrefs.steerSensitivity, 0.6, 1.4, 1.0) * 100) / 100;
  if (!force && lastSyncedSteerSens === sens) return;
  lastSyncedSteerSens = sens;
  sendPlayerAction({ kind: 'SET_STEER_SENS', sensitivity: sens });
}

function bindKartHoldButton(btn, actionName) {
  let activePointerId = null;

  const release = (e) => {
    if (activePointerId === null || e.pointerId !== activePointerId) return;
    activePointerId = null;
    btn.classList.remove('is-pressed');
    sendBinaryInput(actionName, 0);
  };

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (activePointerId !== null) return;
    activePointerId = e.pointerId;
    btn.setPointerCapture?.(e.pointerId);
    btn.classList.add('is-pressed');
    navigator.vibrate?.(10);
    sendBinaryInput(actionName, 1);
  });

  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('lostpointercapture', () => {
    if (activePointerId === null) return;
    activePointerId = null;
    btn.classList.remove('is-pressed');
    sendBinaryInput(actionName, 0);
  });
}

function applyKartCtrlLayout() {
  const pad = document.getElementById('kart-race-pad');
  if (!pad) return;

  const isPortrait = window.innerHeight > window.innerWidth;
  const rotate90 = Boolean(kartCtrlPrefs.forceLandscape && isPortrait);
  pad.classList.toggle('is-rotated', rotate90);

  const effW = rotate90 ? window.innerHeight : window.innerWidth;
  const effH = rotate90 ? window.innerWidth : window.innerHeight;

  const { swapHands, actionLayout, buttonScale, bottomOffset, edgePadding, buttonGap, steerSensitivity } = kartCtrlPrefs;

  const steerCluster = document.getElementById('kart-steer-cluster');
  const actionCluster = document.getElementById('kart-action-cluster');
  const leftBtn = document.getElementById('kart-left-btn');
  const rightBtn = document.getElementById('kart-right-btn');
  const driftBtn = document.getElementById('kart-drift-btn');
  const itemBtn = document.getElementById('kart-item-btn');
  const telemetryPill = document.getElementById('kart-telemetry-pill');
  const portraitHint = document.getElementById('kart-portrait-hint');

  const safeClusterBudget = Math.max(140, Math.floor((effW - edgePadding * 2 - 28) / 2));
  const steerW = Math.round(Math.min(138, Math.max(66, Math.min(108 * buttonScale, (safeClusterBudget - buttonGap) / 2))));
  const steerH = Math.round(Math.min(168, Math.max(78, Math.min(124 * buttonScale, effH - bottomOffset - 86))));

  const bottomCss = rotate90 ? `${bottomOffset}px` : `calc(${bottomOffset}px + env(safe-area-inset-bottom, 0px))`;
  const leftEdgeCss = rotate90 ? `${edgePadding}px` : `calc(${edgePadding}px + env(safe-area-inset-left, 0px))`;
  const rightEdgeCss = rotate90 ? `${edgePadding}px` : `calc(${edgePadding}px + env(safe-area-inset-right, 0px))`;

  if (steerCluster) {
    steerCluster.style.bottom = bottomCss;
    steerCluster.style.gap = `${buttonGap}px`;
    if (swapHands) {
      steerCluster.style.left = 'auto';
      steerCluster.style.right = rightEdgeCss;
    } else {
      steerCluster.style.left = leftEdgeCss;
      steerCluster.style.right = 'auto';
    }
  }

  if (leftBtn && rightBtn) {
    leftBtn.style.width = `${steerW}px`;
    leftBtn.style.height = `${steerH}px`;
    rightBtn.style.width = `${steerW}px`;
    rightBtn.style.height = `${steerH}px`;
    const arrowSize = Math.round(Math.max(26, Math.min(46, steerW * 0.4)));
    leftBtn.style.fontSize = `${arrowSize}px`;
    rightBtn.style.fontSize = `${arrowSize}px`;
  }

  if (actionCluster && driftBtn && itemBtn) {
    actionCluster.style.bottom = bottomCss;
    if (swapHands) {
      actionCluster.style.left = leftEdgeCss;
      actionCluster.style.right = 'auto';
    } else {
      actionCluster.style.left = 'auto';
      actionCluster.style.right = rightEdgeCss;
    }

    if (actionLayout === 'stack') {
      actionCluster.style.flexDirection = 'column';
      const stackGap = Math.max(8, Math.round(buttonGap * 0.7));
      actionCluster.style.gap = `${stackGap}px`;
      const stackW = Math.round(Math.min(safeClusterBudget, Math.max(132, 174 * buttonScale)));
      const stackH = Math.round(Math.min(92, Math.max(54, Math.floor((effH - bottomOffset - 92 - stackGap) / 2))));
      itemBtn.style.order = '1';
      driftBtn.style.order = '2';
      itemBtn.style.width = `${stackW}px`;
      itemBtn.style.height = `${stackH}px`;
      driftBtn.style.width = `${stackW}px`;
      driftBtn.style.height = `${stackH}px`;
    } else {
      actionCluster.style.flexDirection = 'row';
      actionCluster.style.gap = `${buttonGap}px`;
      // Side-by-side horizontal gamepad: inner button Drift, outer button Item
      driftBtn.style.order = swapHands ? '2' : '1';
      itemBtn.style.order = swapHands ? '1' : '2';
      driftBtn.style.width = `${steerW}px`;
      driftBtn.style.height = `${steerH}px`;
      itemBtn.style.width = `${steerW}px`;
      itemBtn.style.height = `${steerH}px`;
    }
  }

  if (telemetryPill) {
    telemetryPill.textContent = `AUTO-GAS • BELOK ${steerSensitivity.toFixed(2)}× • ${swapHands ? 'KIDAL' : 'NORMAL'}`;
  }

  if (portraitHint) {
    const showHint = isPortrait && !kartCtrlPrefs.forceLandscape;
    portraitHint.classList.toggle('hidden', !showHint);
  }
}

function closeKartCustomModal() {
  const wasOpen = kartCustomModalOpen;
  kartCustomModalOpen = false;
  const existing = document.getElementById('kart-custom-modal');
  if (existing) existing.remove();
  if (wasOpen && !document.getElementById('kart-race-pad') && currentGame?.controllerType === 'kart-pad' && ludoState?.phase === 'GARAGE_SETUP') {
    renderKartPad();
  }
}

function openKartCustomModal() {
  closeKartCustomModal();
  kartCustomModalOpen = true;

  const racePad = document.getElementById('kart-race-pad');
  const inRace = Boolean(racePad);
  const hostEl = inRace ? racePad : document.body;

  const modal = document.createElement('div');
  modal.id = 'kart-custom-modal';
  modal.className = inRace
    ? 'absolute inset-0 z-30 flex items-start justify-center pt-12 px-3 bg-slate-950/45'
    : 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm';

  const card = document.createElement('div');
  card.className = inRace
    ? 'w-full max-w-[540px] max-h-[calc(100%-64px)] overflow-y-auto bg-slate-950/92 backdrop-blur-md border-2 border-amber-400/70 rounded-2xl p-3 shadow-2xl space-y-2'
    : 'w-full max-w-md max-h-[88dvh] overflow-y-auto bg-slate-950/95 border-2 border-amber-400/70 rounded-3xl p-4 shadow-2xl space-y-3';

  function renderModalContents() {
    const p = kartCtrlPrefs;
    const sensLabel = p.steerSensitivity <= 0.85 ? 'Halus' : p.steerSensitivity >= 1.15 ? 'Tajam' : 'Normal';

    card.innerHTML = `
      <div class="flex items-center justify-between gap-2 pb-1 border-b border-white/10">
        <div>
          <h3 class="text-xs sm:text-sm font-black text-amber-300 uppercase tracking-wide">⚙️ Custom Controller Kart</h3>
          <p class="text-[10px] text-slate-300">${inRace ? 'Perubahan posisi tombol langsung terlihat di belakang' : 'Tersimpan otomatis di HP kamu'}</p>
        </div>
        <button type="button" data-act="close" class="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs active:scale-95">Selesai ✓</button>
      </div>

      <!-- Sensitivitas Belok -->
      <div class="bg-white/5 border border-white/10 rounded-xl p-2 space-y-1.5">
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-bold text-cyan-200">Sensitivitas Belok</span>
          <span class="font-black text-white">${p.steerSensitivity.toFixed(2)}× (${sensLabel})</span>
        </div>
        <div class="grid grid-cols-5 gap-1.5">
          <button type="button" data-act="sens-dec" class="py-1.5 rounded-lg bg-white/10 border border-white/15 font-black text-sm">−</button>
          <button type="button" data-act="sens-set" data-val="0.75" class="py-1.5 rounded-lg text-[11px] font-black border ${Math.abs(p.steerSensitivity - 0.75) < 0.03 ? 'bg-cyan-400 text-slate-950 border-cyan-200' : 'bg-white/5 text-slate-200 border-white/15'}">Halus</button>
          <button type="button" data-act="sens-set" data-val="1.0" class="py-1.5 rounded-lg text-[11px] font-black border ${Math.abs(p.steerSensitivity - 1.0) < 0.03 ? 'bg-cyan-400 text-slate-950 border-cyan-200' : 'bg-white/5 text-slate-200 border-white/15'}">Normal</button>
          <button type="button" data-act="sens-set" data-val="1.25" class="py-1.5 rounded-lg text-[11px] font-black border ${Math.abs(p.steerSensitivity - 1.25) < 0.03 ? 'bg-cyan-400 text-slate-950 border-cyan-200' : 'bg-white/5 text-slate-200 border-white/15'}">Tajam</button>
          <button type="button" data-act="sens-inc" class="py-1.5 rounded-lg bg-white/10 border border-white/15 font-black text-sm">+</button>
        </div>
      </div>

      <!-- Mode Tangan, Layout Kanan & Orientasi -->
      <div class="grid grid-cols-3 gap-1.5">
        <button type="button" data-act="toggle-swap" class="p-2 rounded-xl border text-left transition ${p.swapHands ? 'bg-fuchsia-500/25 border-fuchsia-400 text-white' : 'bg-white/5 border-white/15 text-slate-200'}">
          <div class="text-[10px] font-bold text-slate-300">Posisi Setir</div>
          <div class="text-xs font-black mt-0.5">${p.swapHands ? '🔄 Kanan (Kidal)' : '◀▶ Kiri (Normal)'}</div>
        </button>
        <button type="button" data-act="toggle-layout" class="p-2 rounded-xl border text-left transition bg-white/5 border-white/15 text-slate-200">
          <div class="text-[10px] font-bold text-slate-300">Tombol Aksi</div>
          <div class="text-xs font-black mt-0.5">${p.actionLayout === 'stack' ? '⬛ Vertikal' : '⬜⬜ Sejajar'}</div>
        </button>
        <button type="button" data-act="toggle-rot" class="p-2 rounded-xl border text-left transition ${p.forceLandscape ? 'bg-emerald-500/20 border-emerald-400 text-white' : 'bg-white/5 border-white/15 text-slate-200'}">
          <div class="text-[10px] font-bold text-slate-300">Orientasi</div>
          <div class="text-xs font-black mt-0.5">${p.forceLandscape ? '📱 Paksa 90°' : '🔄 Auto HP'}</div>
        </button>
      </div>

      <!-- Ukuran & Posisi Fixed -->
      <div class="grid grid-cols-2 gap-1.5">
        <div class="bg-white/5 border border-white/10 rounded-xl p-2 flex items-center justify-between gap-1">
          <div>
            <div class="text-[10px] font-bold text-slate-300">Ukuran Tombol</div>
            <div class="text-xs font-black text-white">${Math.round(p.buttonScale * 100)}%</div>
          </div>
          <div class="flex items-center gap-1">
            <button type="button" data-act="scale-dec" class="w-8 h-8 rounded-lg bg-white/10 border border-white/20 font-black">−</button>
            <button type="button" data-act="scale-inc" class="w-8 h-8 rounded-lg bg-white/10 border border-white/20 font-black">+</button>
          </div>
        </div>

        <div class="bg-white/5 border border-white/10 rounded-xl p-2 flex items-center justify-between gap-1">
          <div>
            <div class="text-[10px] font-bold text-slate-300">Tinggi Bawah</div>
            <div class="text-xs font-black text-white">${p.bottomOffset}px</div>
          </div>
          <div class="flex items-center gap-1">
            <button type="button" data-act="bottom-dec" class="w-8 h-8 rounded-lg bg-white/10 border border-white/20 font-black">−</button>
            <button type="button" data-act="bottom-inc" class="w-8 h-8 rounded-lg bg-white/10 border border-white/20 font-black">+</button>
          </div>
        </div>

        <div class="bg-white/5 border border-white/10 rounded-xl p-2 flex items-center justify-between gap-1">
          <div>
            <div class="text-[10px] font-bold text-slate-300">Jarak Tepi</div>
            <div class="text-xs font-black text-white">${p.edgePadding}px</div>
          </div>
          <div class="flex items-center gap-1">
            <button type="button" data-act="edge-dec" class="w-8 h-8 rounded-lg bg-white/10 border border-white/20 font-black">−</button>
            <button type="button" data-act="edge-inc" class="w-8 h-8 rounded-lg bg-white/10 border border-white/20 font-black">+</button>
          </div>
        </div>

        <div class="bg-white/5 border border-white/10 rounded-xl p-2 flex items-center justify-between gap-1">
          <div>
            <div class="text-[10px] font-bold text-slate-300">Spasi Tombol</div>
            <div class="text-xs font-black text-white">${p.buttonGap}px</div>
          </div>
          <div class="flex items-center gap-1">
            <button type="button" data-act="gap-dec" class="w-8 h-8 rounded-lg bg-white/10 border border-white/20 font-black">−</button>
            <button type="button" data-act="gap-inc" class="w-8 h-8 rounded-lg bg-white/10 border border-white/20 font-black">+</button>
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between pt-1">
        <button type="button" data-act="reset" class="px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-bold active:scale-95">↺ Reset Default</button>
        <span class="text-[10px] text-slate-400 font-semibold">Posisi terkunci &amp; tidak bergeser saat balapan</span>
      </div>
    `;

    card.querySelectorAll('button[data-act]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        navigator.vibrate?.(8);
        const act = btn.dataset.act;
        if (act === 'close') {
          closeKartCustomModal();
          return;
        }
        if (act === 'reset') {
          kartCtrlPrefs = { ...DEFAULT_KART_CTRL_PREFS };
        } else if (act === 'toggle-swap') {
          kartCtrlPrefs.swapHands = !kartCtrlPrefs.swapHands;
        } else if (act === 'toggle-layout') {
          kartCtrlPrefs.actionLayout = kartCtrlPrefs.actionLayout === 'stack' ? 'row' : 'stack';
        } else if (act === 'toggle-rot') {
          kartCtrlPrefs.forceLandscape = !kartCtrlPrefs.forceLandscape;
        } else if (act === 'scale-dec') {
          kartCtrlPrefs.buttonScale = Math.round(clampNum(kartCtrlPrefs.buttonScale - 0.05, 0.8, 1.25, 1.0) * 100) / 100;
        } else if (act === 'scale-inc') {
          kartCtrlPrefs.buttonScale = Math.round(clampNum(kartCtrlPrefs.buttonScale + 0.05, 0.8, 1.25, 1.0) * 100) / 100;
        } else if (act === 'bottom-dec') {
          kartCtrlPrefs.bottomOffset = clampNum(kartCtrlPrefs.bottomOffset - 6, 8, 64, 18);
        } else if (act === 'bottom-inc') {
          kartCtrlPrefs.bottomOffset = clampNum(kartCtrlPrefs.bottomOffset + 6, 8, 64, 18);
        } else if (act === 'edge-dec') {
          kartCtrlPrefs.edgePadding = clampNum(kartCtrlPrefs.edgePadding - 6, 8, 56, 18);
        } else if (act === 'edge-inc') {
          kartCtrlPrefs.edgePadding = clampNum(kartCtrlPrefs.edgePadding + 6, 8, 56, 18);
        } else if (act === 'gap-dec') {
          kartCtrlPrefs.buttonGap = clampNum(kartCtrlPrefs.buttonGap - 4, 6, 32, 14);
        } else if (act === 'gap-inc') {
          kartCtrlPrefs.buttonGap = clampNum(kartCtrlPrefs.buttonGap + 4, 6, 32, 14);
        } else if (act === 'sens-dec') {
          kartCtrlPrefs.steerSensitivity = Math.round(clampNum(kartCtrlPrefs.steerSensitivity - 0.05, 0.6, 1.4, 1.0) * 100) / 100;
        } else if (act === 'sens-inc') {
          kartCtrlPrefs.steerSensitivity = Math.round(clampNum(kartCtrlPrefs.steerSensitivity + 0.05, 0.6, 1.4, 1.0) * 100) / 100;
        } else if (act === 'sens-set') {
          kartCtrlPrefs.steerSensitivity = clampNum(btn.dataset.val, 0.6, 1.4, 1.0);
        }

        saveKartCtrlPrefs();
        syncKartSteerSensitivity(true);
        applyKartCtrlLayout();
        renderModalContents();
      });
    });
  }

  renderModalContents();
  modal.appendChild(card);
  modal.addEventListener('pointerdown', (e) => {
    if (e.target === modal) {
      e.preventDefault();
      closeKartCustomModal();
    }
  });
  hostEl.appendChild(modal);
}

function unmountKartRacePad() {
  const pad = document.getElementById('kart-race-pad');
  if (pad) {
    pad.remove();
    try {
      screen.orientation?.unlock?.();
    } catch {
      // ignore unsupported orientation unlock
    }
  }
  if (kartCustomModalOpen && !document.getElementById('kart-custom-modal')) {
    kartCustomModalOpen = false;
  }
}

window.addEventListener('resize', () => {
  if (document.getElementById('kart-race-pad')) {
    applyKartCtrlLayout();
  }
});
window.addEventListener('orientationchange', () => {
  setTimeout(() => {
    if (document.getElementById('kart-race-pad')) {
      applyKartCtrlLayout();
    }
  }, 120);
});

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
        'kart-pad-btn rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 border-2 border-amber-100 text-slate-950 font-black flex flex-col items-center justify-center shadow-[0_0_24px_rgba(251,191,36,0.65),0_6px_0_#b45309] animate-pulse px-2 text-center';
      itemIconEl.textContent = item.icon;
      itemLabelEl.textContent = item.name;
    } else {
      itemBtn.disabled = true;
      itemBtn.className =
        'kart-pad-btn rounded-3xl bg-slate-950/65 border-2 border-white/15 text-slate-400 font-bold flex flex-col items-center justify-center opacity-60 px-2 text-center';
      itemIconEl.textContent = '🎁';
      itemLabelEl.textContent = 'BOX ?';
    }
  }

  // Floating reaction strip (position: absolute — NEVER shifts racing controls!)
  if (reactSlot) {
    const prompt = state.reactionPrompt;
    if (prompt && prompt.id && prompt.id !== dismissedReactionId) {
      if (reactSlot.dataset.promptId !== String(prompt.id)) {
        reactSlot.dataset.promptId = String(prompt.id);
        reactSlot.innerHTML = `
          <div class="pointer-events-auto flex items-center gap-2 bg-slate-950/90 backdrop-blur-md border-2 border-amber-400/80 rounded-2xl px-3 py-1.5 shadow-2xl">
            <span class="text-[11px] font-black text-white whitespace-nowrap">${prompt.title}</span>
            <div class="flex items-center gap-1 shrink-0 kart-react-btns"></div>
          </div>
        `;
        const box = reactSlot.querySelector('.kart-react-btns');
        for (const eid of prompt.emoteIds || [4, 0, 2, 1]) {
          const emoji = EMOTES[eid];
          if (!emoji) continue;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'w-8 h-8 rounded-xl bg-white/10 border border-white/25 text-base active:scale-90';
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
        }, 4500);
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

  // Fast-path during COUNTDOWN / RACING: mount fixed horizontal non-shifting overlay once & never destroy buttons!
  if (state.phase === 'RACING' || state.phase === 'COUNTDOWN') {
    syncKartSteerSensitivity(false);

    const existingRacePad = document.getElementById('kart-race-pad');
    if (existingRacePad) {
      updateKartRaceHudInPlace(state);
      return;
    }

    // Close any pre-race Garage custom modal before entering race pad
    closeKartCustomModal();

    // Try locking native landscape orientation when supported (silently ignored otherwise)
    try {
      screen.orientation?.lock?.('landscape').catch?.(() => {});
    } catch {
      // ignore
    }

    const pad = document.createElement('div');
    pad.id = 'kart-race-pad';
    pad.className = 'kart-fixed-pad';
    pad.innerHTML = `
      <!-- Fixed Top HUD Bar (never shifts controls) -->
      <div class="absolute top-2 left-3 right-3 z-20 flex items-center justify-between gap-2 bg-slate-950/80 backdrop-blur-md border border-white/15 rounded-2xl px-3 py-1.5 text-xs">
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-3 h-3 rounded-full shrink-0" style="background:${myPlayer?.color || '#38bdf8'}"></span>
          <span id="kart-hud-pos" class="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-black">#1</span>
          <span id="kart-hud-lap" class="font-black text-white whitespace-nowrap">LAP 1/3</span>
          <span id="kart-hud-round" class="hidden sm:inline font-bold text-cyan-300 truncate">QUICK RACE</span>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <div id="kart-race-emotes" class="flex items-center gap-1"></div>
          <button id="kart-horn-btn" type="button" class="px-2.5 py-1.5 rounded-xl bg-amber-400/20 border border-amber-300/40 text-[11px] font-black text-amber-200 active:scale-95" title="Bunyikan Klakson">
            📣
          </button>
          <button id="kart-custom-btn" type="button" class="px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/20 text-[11px] font-black text-amber-300 active:scale-95">
            ⚙️ Custom
          </button>
        </div>
      </div>

      <!-- Optional Portrait Orientation Hint (only shown if forceLandscape is OFF while phone is vertical) -->
      <div id="kart-portrait-hint" class="hidden absolute top-14 left-1/2 -translate-x-1/2 z-20">
        <button id="kart-enable-rot-btn" type="button" class="px-3 py-1 rounded-full bg-cyan-500/25 border border-cyan-300/60 text-[11px] font-black text-cyan-100 shadow-lg">
          🔄 Putar Controller Horizontal (90°)
        </button>
      </div>

      <!-- Floating Reaction Banner (absolute overlay — ZERO layout shift) -->
      <div id="kart-reaction-slot" class="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-20 max-w-[92%]"></div>

      <!-- Center Telemetry Watermark (non-interactive) -->
      <div class="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-0.5 opacity-60">
        <span id="kart-telemetry-pill" class="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-extrabold tracking-wider text-indigo-200 whitespace-nowrap">
          AUTO-GAS • BELOK 1.00× • NORMAL
        </span>
      </div>

      <!-- Fixed Steer Cluster -->
      <div id="kart-steer-cluster" class="absolute z-10 flex items-center">
        <button id="kart-left-btn" type="button" aria-label="Belok Kiri" class="kart-pad-btn rounded-3xl bg-slate-950/90 border-2 border-white/25 font-black text-white flex items-center justify-center shadow-[0_6px_0_#090d16]">◀</button>
        <button id="kart-right-btn" type="button" aria-label="Belok Kanan" class="kart-pad-btn rounded-3xl bg-slate-950/90 border-2 border-white/25 font-black text-white flex items-center justify-center shadow-[0_6px_0_#090d16]">▶</button>
      </div>

      <!-- Fixed Action Cluster (Drift + Item) -->
      <div id="kart-action-cluster" class="absolute z-10 flex items-center">
        <button id="kart-drift-btn" type="button" aria-label="Drift" class="kart-pad-btn rounded-3xl bg-gradient-to-br from-fuchsia-600 to-purple-700 border-2 border-fuchsia-300/70 text-white font-black flex flex-col items-center justify-center gap-0.5 shadow-[0_6px_0_#4c1d95] px-2 text-center">
          <span class="text-2xl leading-none">🔥</span>
          <span class="text-xs font-black tracking-wide">DRIFT</span>
        </button>
        <button id="kart-item-btn" type="button" disabled aria-label="Pakai Item" class="kart-pad-btn rounded-3xl bg-slate-950/65 border-2 border-white/15 text-slate-400 font-bold flex flex-col items-center justify-center opacity-60 px-2 text-center">
          <span id="kart-item-icon" class="text-2xl leading-none">🎁</span>
          <span id="kart-item-label" class="text-[11px] font-black mt-0.5 tracking-wide">BOX ?</span>
        </button>
      </div>
    `;

    document.body.appendChild(pad);

    renderEmoteButtons(pad.querySelector('#kart-race-emotes'), true);
    pad.querySelectorAll('#kart-race-emotes button').forEach((eb) => {
      eb.className = 'w-8 h-8 rounded-lg bg-white/10 active:scale-90 border border-white/15 text-sm flex items-center justify-center';
    });

    bindKartHoldButton(pad.querySelector('#kart-left-btn'), 'LEFT');
    bindKartHoldButton(pad.querySelector('#kart-right-btn'), 'RIGHT');
    bindKartHoldButton(pad.querySelector('#kart-drift-btn'), 'JUMP');

    pad.querySelector('#kart-item-btn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      navigator.vibrate?.(18);
      sendBinaryInput(ACTION.ACTION, 1);
    });

    pad.querySelector('#kart-horn-btn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      navigator.vibrate?.(20);
      sendPlayerAction({ kind: 'HORN' });
    });

    pad.querySelector('#kart-custom-btn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      navigator.vibrate?.(10);
      if (kartCustomModalOpen) closeKartCustomModal();
      else openKartCustomModal();
    });

    pad.querySelector('#kart-enable-rot-btn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      kartCtrlPrefs.forceLandscape = true;
      saveKartCtrlPrefs();
      applyKartCtrlLayout();
    });

    applyKartCtrlLayout();
    updateKartRaceHudInPlace(state);
    return;
  }

  // Leaving race phase: unmount fixed horizontal race overlay cleanly
  unmountKartRacePad();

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
      <div class="flex justify-center">${getGameLogoSvg('turbo-kart', 'w-16 h-16')}</div>
      <div>
        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-cyan-400/15 border border-cyan-400/40 text-cyan-300 uppercase">Powered by QubaLabs</span>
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

      const btnBumper = document.createElement('button');
      btnBumper.type = 'button';
      btnBumper.className =
        'w-full py-3.5 rounded-2xl font-black text-sm bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-[0_4px_0_#9f1239] active:translate-y-0.5 transition';
      btnBumper.textContent = '🥊 BUMPER ARENA (SUMO 3D)';
      btnBumper.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(16);
        sendPlayerAction({ kind: 'MENU_SELECT', target: 'BUMPER_ARENA' });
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

      card.append(btnQuick, btnTourney, btnBumper, btnRules, btnStore);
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
        <li><strong>Auto-Gas</strong> aktif otomatis! Fokus setir <strong>◀ / ▶</strong> di sisi kiri (bisa di-custom lewat <strong>⚙️ Custom</strong>).</li>
        <li>Tahan <strong>🔥 DRIFT</strong> saat belok untuk percikan api biru/oranye/ungu lalu lepas untuk <strong>Mini-Turbo!</strong></li>
        <li>Lewati <strong>Tanjakan Emas</strong> untuk melompat &amp; membuntuti lawan untuk <strong>Slipstream Boost!</strong></li>
        <li>Item Box <strong>?</strong>: <strong>🍄 Boost</strong>, <strong>🍌 Pisang</strong>, <strong>🚀 Roket</strong>, <strong>🛡️ Shield</strong>, <strong>🔵 Blue Shell</strong>, &amp; <strong>⚡ Shockwave</strong>.</li>
        <li><strong>🥊 Bumper Arena</strong>: mode Sumo 3D! Tabrak lawan keluar ring hingga tersisa 1 pemenang.</li>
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

    // Custom Controller Settings Button (Layout, Size, Position, Sensitivity)
    syncKartSteerSensitivity(false);
    const customCtrlBtn = document.createElement('button');
    customCtrlBtn.type = 'button';
    customCtrlBtn.className =
      'w-full py-2 rounded-2xl font-bold text-xs bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 active:scale-95 transition';
    customCtrlBtn.textContent = `⚙️ Custom Controller (Belok ${kartCtrlPrefs.steerSensitivity.toFixed(2)}× • ${kartCtrlPrefs.swapHands ? 'Kidal' : 'Normal'})`;
    customCtrlBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      navigator.vibrate?.(10);
      openKartCustomModal();
    });
    pBox.appendChild(customCtrlBtn);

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
      const isBumper = state.raceMode === 'bumper';
      const rBox = document.createElement('div');
      rBox.className = 'bg-slate-950/85 border-2 border-amber-400/55 rounded-3xl p-4 space-y-2.5 shadow-2xl';
      rBox.innerHTML = `
        <span class="block text-xs font-black uppercase tracking-wider text-amber-300">
          ${isTourney ? '🏆 Custom Rules Turnamen (P1)' : isBumper ? '🥊 Pengaturan Bumper Arena (P1)' : '⚡ Pengaturan Quick Race (P1)'}
        </span>
      `;

      const rules = state.rules || {};

      const trackList =
        Array.isArray(state.tracks) && state.tracks.length > 0
          ? state.tracks
          : [
              { id: 'metro', name: '🏙️ Metro Grand Prix', lengthLabel: '1.25 km' },
              { id: 'sunset', name: '🌴 Sunset Archipelago', lengthLabel: '1.36 km' },
              { id: 'cyber', name: '🌋 Cyber Neon Canyon', lengthLabel: '1.51 km' },
              { id: 'alpine', name: '❄️ Alpine Snow Peak', lengthLabel: '1.41 km' },
              { id: 'sakura', name: '🌸 Sakura Temple', lengthLabel: '1.44 km' },
              { id: 'rainbow', name: '🌈 Cosmic Rainbow', lengthLabel: '1.49 km' },
            ];

      const buildTrackGrid = (captionText) => {
        const wrap = document.createElement('div');
        wrap.className = 'space-y-1.5';
        if (captionText) {
          const cap = document.createElement('span');
          cap.className = 'block text-[10px] font-bold uppercase tracking-wider text-slate-300';
          cap.textContent = captionText;
          wrap.appendChild(cap);
        }
        const trackRow = document.createElement('div');
        trackRow.className = 'grid grid-cols-2 gap-1.5';
        for (const tr of trackList) {
          const on = rules.trackId === tr.id;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `px-2.5 py-2 rounded-xl border text-left transition flex items-center justify-between gap-1 ${
            on
              ? 'bg-amber-400 text-slate-950 border-amber-200 shadow'
              : 'bg-white/5 text-slate-200 border-white/15 active:scale-95'
          }`;
          const nameSpan = document.createElement('span');
          nameSpan.className = 'text-[11px] font-black truncate';
          nameSpan.textContent = tr.name;
          const lenSpan = document.createElement('span');
          lenSpan.className = `text-[9px] font-bold shrink-0 px-1.5 py-0.5 rounded-full ${
            on ? 'bg-slate-950/20 text-slate-950' : 'bg-white/10 text-cyan-300'
          }`;
          lenSpan.textContent = tr.lengthLabel || '';
          b.append(nameSpan, lenSpan);
          b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            navigator.vibrate?.(10);
            sendPlayerAction({ kind: 'SET_RULE', key: 'trackId', value: tr.id });
          });
          trackRow.appendChild(b);
        }
        wrap.appendChild(trackRow);
        return wrap;
      };

      // Quick Race track picker OR Tournament rounds + track order + starting track
      if (isBumper) {
        const note = document.createElement('p');
        note.className = 'text-[11px] text-rose-200 bg-rose-500/10 border border-rose-400/30 rounded-xl px-3 py-2';
        note.textContent = 'Arena lingkaran Sumo 3D! Tabrak lawan keluar arena hingga tersisa 1 pemenang.';
        rBox.appendChild(note);
      } else if (!isTourney) {
        rBox.appendChild(buildTrackGrid('🏁 Pilih Sirkuit 3D (6 Lintasan Panjang)'));
      } else {
        const tRow = document.createElement('div');
        tRow.className = 'grid grid-cols-2 gap-1.5';

        const roundsBtn = document.createElement('button');
        roundsBtn.type = 'button';
        roundsBtn.className = 'py-2 px-2.5 rounded-xl text-xs font-bold bg-white/10 border border-white/20 text-white';
        roundsBtn.textContent = `Ronde: ${rules.rounds || 3} Seri`;
        roundsBtn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          const next = rules.rounds === 3 ? 4 : rules.rounds === 4 ? 5 : rules.rounds === 5 ? 6 : 3;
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
        if (rules.trackOrder !== 'random') {
          rBox.appendChild(buildTrackGrid('🏁 Sirkuit Pembuka Seri'));
        }
      }

      // Common Rules Grid: CC, AI Bots (+ Laps/Item if not Bumper Arena)
      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-2 gap-1.5';

      const ccBtn = document.createElement('button');
      ccBtn.type = 'button';
      ccBtn.className = 'py-2 px-2.5 rounded-xl text-xs font-bold bg-cyan-500/20 border border-cyan-400/40 text-cyan-200';
      ccBtn.textContent = `Kelas: ${rules.speedClass || '150cc'}`;
      ccBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const next = rules.speedClass === '100cc' ? '150cc' : rules.speedClass === '150cc' ? '200cc' : '100cc';
        sendPlayerAction({ kind: 'SET_RULE', key: 'speedClass', value: next });
      });

      const botBtn = document.createElement('button');
      botBtn.type = 'button';
      botBtn.className = 'py-2 px-2.5 rounded-xl text-xs font-bold bg-white/10 border border-white/20 text-white';
      botBtn.textContent = rules.fillBots ? '🤖 AI Bot: ON' : '🤖 AI Bot: OFF';
      botBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'SET_RULE', key: 'fillBots', value: !rules.fillBots });
      });

      if (!isBumper) {
        const lapBtn = document.createElement('button');
        lapBtn.type = 'button';
        lapBtn.className = 'py-2 px-2.5 rounded-xl text-xs font-bold bg-white/10 border border-white/20 text-white';
        lapBtn.textContent = `Lap: ${rules.laps || 3} Lap`;
        lapBtn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          const next = rules.laps === 2 ? 3 : rules.laps === 3 ? 5 : 2;
          sendPlayerAction({ kind: 'SET_RULE', key: 'laps', value: next });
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

        grid.append(lapBtn, ccBtn, itemBtn, botBtn);
      } else {
        grid.append(ccBtn, botBtn);
      }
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
      startBtnEl.textContent = isTourney ? 'MULAI TURNAMEN ▶' : isBumper ? 'MULAI SUMO 3D ▶' : 'MULAI BALAPAN ▶';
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
        const target =
          state.raceMode === 'tournament' ? 'TOURNAMENT' : state.raceMode === 'bumper' ? 'BUMPER_ARENA' : 'QUICK_RACE';
        sendPlayerAction({ kind: 'MENU_SELECT', target });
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

function renderPartyTitlePad(gameId) {
  const brand = GAME_BRANDS[gameId] || GAME_BRANDS['hot-potato'];
  const isLeader = Boolean(myPlayer?.isLeader);
  dynamicPad.className = 'flex-1 flex flex-col justify-center max-w-md w-full mx-auto gap-3 py-1';
  dynamicPad.innerHTML = '';

  const card = document.createElement('div');
  card.className = 'bg-slate-950/85 border-2 border-cyan-400/45 rounded-3xl p-5 space-y-3.5 text-center shadow-2xl';
  card.innerHTML = `
    <div class="flex justify-center">${getGameLogoSvg(gameId, 'w-20 h-20')}</div>
    <div>
      <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-cyan-400/15 border border-cyan-400/40 text-cyan-300 uppercase">Powered by QubaLabs</span>
      <h2 class="text-2xl font-black text-white mt-1.5">${brand.name}</h2>
      <p class="text-xs text-slate-300 mt-1">${brand.subtitle}</p>
    </div>
  `;

  if (isLeader) {
    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className =
      'w-full py-3.5 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-[0_4px_0_#b45309] active:translate-y-0.5 transition';
    startBtn.textContent = '▶ MULAI GAME SEKARANG!';
    startBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      navigator.vibrate?.(20);
      sendPlayerAction({ kind: 'START_MATCH' });
    });

    const storeBtn = document.createElement('button');
    storeBtn.type = 'button';
    storeBtn.className =
      'w-full py-2.5 rounded-2xl font-bold text-xs bg-rose-500/20 border border-rose-400/40 text-rose-200 active:scale-95';
    storeBtn.textContent = '🏠 KEMBALI KE STORE GAME';
    storeBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sendJson({ type: MSG.RETURN_TO_LOBBY });
    });

    card.append(startBtn, storeBtn);
  } else {
    const waitNote = document.createElement('p');
    waitNote.className = 'text-xs text-indigo-200 bg-white/5 border border-white/10 rounded-2xl p-3.5';
    waitNote.innerHTML = 'Menunggu <strong>Player 1</strong> menekan Mulai di HP-nya...<br/>Kirim emote kapan saja!';
    card.appendChild(waitNote);
  }

  dynamicPad.appendChild(card);
}

function renderPotatoPad() {
  const state = ludoState || {};
  if (state.phase === 'MAIN_MENU') {
    renderPartyTitlePad('hot-potato');
    return;
  }
  const isLeader = Boolean(myPlayer?.isLeader);
  dynamicPad.className = 'flex-1 flex flex-col justify-center max-w-md w-full mx-auto gap-3 py-1';
  dynamicPad.innerHTML = '';

  if (state.phase === 'GAME_OVER') {
    const isWin = state.winnerSlot === myPlayer?.slot;
    const card = document.createElement('div');
    card.className = 'bg-slate-950/85 border-2 border-amber-400 rounded-3xl p-5 text-center space-y-3 shadow-2xl';
    card.innerHTML = `
      <div class="text-4xl">${isWin ? '🏆' : '💣'}</div>
      <h2 class="text-xl font-black text-white">${isWin ? 'KAMU SELAMAT!' : `${state.winnerName} Menang!`}</h2>
      <p class="text-xs text-slate-300">Pertarungan Oper Bom selesai</p>
    `;
    if (isLeader) {
      const rematchBtn = document.createElement('button');
      rematchBtn.type = 'button';
      rematchBtn.className = 'w-full py-3.5 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950';
      rematchBtn.textContent = '🔁 MAIN LAGI (REMATCH)';
      rematchBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'REMATCH' });
      });

      const storeBtn = document.createElement('button');
      storeBtn.type = 'button';
      storeBtn.className = 'w-full py-2.5 rounded-2xl font-bold text-xs bg-white/10 border border-white/20 text-white';
      storeBtn.textContent = '🏠 KEMBALI KE STORE GAME';
      storeBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendJson({ type: MSG.RETURN_TO_LOBBY });
      });
      card.append(rematchBtn, storeBtn);
    }
    dynamicPad.appendChild(card);
    return;
  }

  const livesStr = state.eliminated ? '💀 TERELIMINASI' : `${'❤️'.repeat(Math.max(0, state.myLives ?? 3))}`;
  const statusBar = document.createElement('div');
  statusBar.className = 'flex items-center justify-between bg-slate-950/80 border border-white/15 rounded-2xl px-4 py-2.5 text-xs';
  statusBar.innerHTML = `<span class="font-black text-amber-300">OPER BOM 8P</span><span class="font-black text-white">${livesStr}</span>`;
  dynamicPad.appendChild(statusBar);

  if (state.eliminated) {
    const outCard = document.createElement('div');
    outCard.className = 'bg-slate-950/75 border border-rose-400/40 rounded-3xl p-6 text-center space-y-2';
    outCard.innerHTML = '<div class="text-4xl">👻</div><p class="font-black text-white">Kamu sudah meledak! Kirim emote di atas untuk ganggu temanmu!</p>';
    dynamicPad.appendChild(outCard);
    return;
  }

  if (state.hasBomb) {
    const alertCard = document.createElement('div');
    alertCard.className = 'bg-rose-500/20 border-2 border-rose-400 rounded-3xl p-4 space-y-3 text-center shadow-2xl';
    alertCard.innerHTML = '<p class="text-lg font-black text-rose-200 animate-pulse">💣 BOM DI TANGANMU! CEPAT LEMPAR!</p>';

    const quickBtn = document.createElement('button');
    quickBtn.type = 'button';
    quickBtn.className =
      'w-full py-4 rounded-2xl font-black text-base bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-[0_5px_0_#b45309] active:translate-y-1';
    quickBtn.textContent = '⚡ LEMPAR CEPAT SEBELAH!';
    quickBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      navigator.vibrate?.(18);
      sendBinaryInput(ACTION.ACTION, 1);
    });
    alertCard.appendChild(quickBtn);

    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-2 gap-2';
    for (const t of state.targets || []) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'p-3 rounded-2xl bg-slate-950/85 border-2 text-left flex items-center justify-between active:scale-95 transition';
      b.style.borderColor = t.color;
      b.innerHTML = `<span class="font-black text-sm text-white truncate">${t.nickname}</span><span class="text-xs">${'❤️'.repeat(t.lives)}</span>`;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(18);
        sendPlayerAction({ kind: 'PASS_BOMB', targetIdx: t.idx });
      });
      grid.appendChild(b);
    }
    alertCard.appendChild(grid);
    dynamicPad.appendChild(alertCard);
    return;
  }

  const safeCard = document.createElement('div');
  safeCard.className = 'bg-slate-950/75 border border-emerald-400/40 rounded-3xl p-6 text-center space-y-2';
  safeCard.innerHTML = `
    <div class="text-4xl">😅</div>
    <p class="text-sm font-black text-emerald-300">AMAN SEMENTARA</p>
    <p class="text-xs text-slate-300">Bom sekarang di tangan <strong>${state.holderName || 'lawan'}</strong>...</p>
  `;
  dynamicPad.appendChild(safeCard);
}

function renderReactionPad() {
  const state = ludoState || {};
  if (state.phase === 'MAIN_MENU') {
    renderPartyTitlePad('reaction-duel');
    return;
  }
  const isLeader = Boolean(myPlayer?.isLeader);
  dynamicPad.className = 'flex-1 flex flex-col justify-center max-w-md w-full mx-auto gap-3 py-1';
  dynamicPad.innerHTML = '';

  if (state.phase === 'GAME_OVER') {
    const isWin = state.winnerSlot === myPlayer?.slot;
    const card = document.createElement('div');
    card.className = 'bg-slate-950/85 border-2 border-amber-400 rounded-3xl p-5 text-center space-y-3 shadow-2xl';
    card.innerHTML = `
      <div class="text-4xl">${isWin ? '⚡🏆' : '🏁'}</div>
      <h2 class="text-xl font-black text-white">${isWin ? 'KAMU PALING KILAT!' : `${state.winnerName} Menang!`}</h2>
      <p class="text-xs text-amber-300 font-bold">Total Skor Kamu: ${state.myScore ?? 0} PTS</p>
    `;
    if (isLeader) {
      const rematchBtn = document.createElement('button');
      rematchBtn.type = 'button';
      rematchBtn.className = 'w-full py-3.5 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950';
      rematchBtn.textContent = '🔁 DUEL ULANG (REMATCH)';
      rematchBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'REMATCH' });
      });

      const storeBtn = document.createElement('button');
      storeBtn.type = 'button';
      storeBtn.className = 'w-full py-2.5 rounded-2xl font-bold text-xs bg-white/10 border border-white/20 text-white';
      storeBtn.textContent = '🏠 KEMBALI KE STORE GAME';
      storeBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendJson({ type: MSG.RETURN_TO_LOBBY });
      });
      card.append(rematchBtn, storeBtn);
    }
    dynamicPad.appendChild(card);
    return;
  }

  const hud = document.createElement('div');
  hud.className = 'flex items-center justify-between bg-slate-950/80 border border-white/15 rounded-2xl px-4 py-2.5 text-xs';
  hud.innerHTML = `<span class="font-black text-cyan-300">RONDE ${state.round || 1}/${state.maxRounds || 5}</span><span class="font-black text-amber-300">${state.myScore ?? 0} PTS</span>`;
  dynamicPad.appendChild(hud);

  const tapBtn = document.createElement('button');
  tapBtn.type = 'button';
  const isFalse = state.roundStatus === 'FALSE_START';
  const isTapped = state.roundStatus === 'TAPPED';

  if (isFalse) {
    tapBtn.disabled = true;
    tapBtn.className = 'w-full h-56 rounded-3xl bg-rose-950/70 border-2 border-rose-500 text-rose-200 flex flex-col items-center justify-center gap-2';
    tapBtn.innerHTML = '<span class="text-5xl">🚫</span><span class="text-xl font-black">FALSE START (-150)</span><span class="text-xs">Tunggu ronde berikutnya...</span>';
  } else if (isTapped) {
    tapBtn.disabled = true;
    tapBtn.className = 'w-full h-56 rounded-3xl bg-emerald-950/70 border-2 border-emerald-400 text-emerald-200 flex flex-col items-center justify-center gap-2';
    tapBtn.innerHTML = `<span class="text-5xl">⚡</span><span class="text-2xl font-black">${state.reactionMs} ms!</span><span class="text-xs">Mantap! Tunggu pemain lain...</span>`;
  } else {
    tapBtn.className =
      'w-full h-56 rounded-3xl bg-gradient-to-br from-slate-800 to-slate-900 border-4 border-amber-400 text-white shadow-[0_8px_0_#090d16] active:translate-y-1 flex flex-col items-center justify-center gap-2';
    tapBtn.innerHTML = '<span class="text-5xl">👀</span><span class="text-2xl font-black">TAP SAAT TV HIJAU!</span><span class="text-xs text-amber-300">Awas jebakan warna lain</span>';
    tapBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      navigator.vibrate?.(16);
      sendBinaryInput(ACTION.ACTION, 1);
    });
  }
  dynamicPad.appendChild(tapBtn);
}

function renderDrawPad() {
  const state = ludoState || {};
  if (state.phase === 'MAIN_MENU') {
    renderPartyTitlePad('draw-guess');
    return;
  }
  const isLeader = Boolean(myPlayer?.isLeader);

  if (state.phase === 'GAME_OVER') {
    const isWin = state.winnerSlot === myPlayer?.slot;
    dynamicPad.className = 'flex-1 flex flex-col justify-center max-w-md w-full mx-auto gap-3 py-1';
    dynamicPad.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'bg-slate-950/85 border-2 border-amber-400 rounded-3xl p-5 text-center space-y-3 shadow-2xl';
    card.innerHTML = `
      <div class="text-4xl">${isWin ? '🎨🏆' : '🏁'}</div>
      <h2 class="text-xl font-black text-white">${isWin ? 'JUARA TEBAK GAMBAR!' : `${state.winnerName} Menang!`}</h2>
      <p class="text-xs text-amber-300 font-bold">Total Skor Kamu: ${state.myScore ?? 0} PTS</p>
    `;
    if (isLeader) {
      const rematchBtn = document.createElement('button');
      rematchBtn.type = 'button';
      rematchBtn.className = 'w-full py-3.5 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950';
      rematchBtn.textContent = '🔁 MAIN LAGI (REMATCH)';
      rematchBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'REMATCH' });
      });
      const storeBtn = document.createElement('button');
      storeBtn.type = 'button';
      storeBtn.className = 'w-full py-2.5 rounded-2xl font-bold text-xs bg-white/10 border border-white/20 text-white';
      storeBtn.textContent = '🏠 KEMBALI KE STORE GAME';
      storeBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendJson({ type: MSG.RETURN_TO_LOBBY });
      });
      card.append(rematchBtn, storeBtn);
    }
    dynamicPad.appendChild(card);
    return;
  }

  if (state.phase === 'ROUND_END') {
    dynamicPad.className = 'flex-1 flex flex-col justify-center max-w-md w-full mx-auto gap-3 py-1';
    dynamicPad.innerHTML = `
      <div class="bg-slate-950/85 border-2 border-cyan-400 rounded-3xl p-6 text-center space-y-2 shadow-xl">
        <p class="text-xs font-black text-cyan-300">RONDE ${state.round || 1}/${state.maxRounds || 4} SELESAI</p>
        <p class="text-2xl font-black text-amber-300">${state.secretWord || '---'}</p>
        <p class="text-xs text-slate-300">Skor Kamu: <strong>${state.myScore ?? 0} PTS</strong></p>
      </div>
    `;
    return;
  }

  // Artist Touch Canvas (preserve strokes on score updates!)
  if (state.isArtist) {
    const existing = document.getElementById('draw-artist-pad');
    if (existing && existing.dataset.round === String(state.round || 1)) {
      const scEl = document.getElementById('draw-artist-score');
      if (scEl) scEl.textContent = `${state.myScore ?? 0} PTS`;
      return;
    }

    dynamicPad.className = 'flex-1 flex flex-col justify-between max-w-md w-full mx-auto gap-2 py-1';
    dynamicPad.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.id = 'draw-artist-pad';
    wrap.dataset.round = String(state.round || 1);
    wrap.className = 'flex-1 flex flex-col gap-2';
    wrap.innerHTML = `
      <div class="flex items-center justify-between bg-slate-950/85 border border-amber-400/50 rounded-2xl px-3.5 py-2 text-xs">
        <span>🎨 GAMBAR: <strong class="text-amber-300 text-sm">${state.secretWord || '...'}</strong></span>
        <span id="draw-artist-score" class="font-black text-cyan-300">${state.myScore ?? 0} PTS</span>
      </div>
      <canvas id="draw-touch-canvas" width="480" height="320" class="w-full flex-1 min-h-[210px] rounded-2xl bg-slate-950 border-2 border-cyan-400/60 touch-none"></canvas>
      <div class="flex items-center justify-between gap-2">
        <div id="draw-color-swatches" class="flex items-center gap-1.5"></div>
        <button id="draw-clear-btn" type="button" class="px-3.5 py-2 rounded-xl text-xs font-black bg-rose-500/20 border border-rose-400/50 text-rose-200">🗑️ Hapus</button>
      </div>
    `;
    dynamicPad.appendChild(wrap);

    const drawCanvas = wrap.querySelector('#draw-touch-canvas');
    const dCtx = drawCanvas.getContext('2d');
    let brushColor = '#22d3ee';
    const colors = ['#22d3ee', '#f43f5e', '#a3e635', '#facc15', '#ffffff'];
    const swatchBox = wrap.querySelector('#draw-color-swatches');
    colors.forEach((col, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `w-8 h-8 rounded-full border-2 ${i === 0 ? 'border-white scale-110' : 'border-white/30'}`;
      b.style.background = col;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        brushColor = col;
        swatchBox.querySelectorAll('button').forEach((x) => {
          x.classList.remove('border-white', 'scale-110');
          x.classList.add('border-white/30');
        });
        b.classList.add('border-white', 'scale-110');
      });
      swatchBox.appendChild(b);
    });

    wrap.querySelector('#draw-clear-btn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
      sendPlayerAction({ kind: 'DRAW_CLEAR' });
    });

    let drawing = false;
    let lastPt = null;
    const getNorm = (e) => {
      const rect = drawCanvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
        y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
      };
    };
    drawCanvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      drawCanvas.setPointerCapture?.(e.pointerId);
      drawing = true;
      lastPt = getNorm(e);
    });
    drawCanvas.addEventListener('pointermove', (e) => {
      if (!drawing || !lastPt) return;
      e.preventDefault();
      const pt = getNorm(e);
      dCtx.strokeStyle = brushColor;
      dCtx.lineWidth = 4;
      dCtx.lineCap = 'round';
      dCtx.beginPath();
      dCtx.moveTo(lastPt.x * drawCanvas.width, lastPt.y * drawCanvas.height);
      dCtx.lineTo(pt.x * drawCanvas.width, pt.y * drawCanvas.height);
      dCtx.stroke();
      sendPlayerAction({ kind: 'DRAW_STROKE', x0: lastPt.x, y0: lastPt.y, x1: pt.x, y1: pt.y, color: brushColor, size: 7 });
      lastPt = pt;
    });
    const endDraw = () => {
      drawing = false;
      lastPt = null;
    };
    drawCanvas.addEventListener('pointerup', endDraw);
    drawCanvas.addEventListener('pointercancel', endDraw);
    return;
  }

  // Guesser View (preserve input focus across updates)
  const existingG = document.getElementById('draw-guesser-pad');
  if (
    existingG &&
    existingG.dataset.round === String(state.round || 1) &&
    existingG.dataset.showChoices === String(Boolean(state.showChoices)) &&
    existingG.dataset.guessed === String(Boolean(state.alreadyGuessed))
  ) {
    const scEl = document.getElementById('draw-guesser-score');
    if (scEl) scEl.textContent = `${state.myScore ?? 0} PTS`;
    return;
  }

  dynamicPad.className = 'flex-1 flex flex-col justify-center max-w-md w-full mx-auto gap-3 py-1';
  dynamicPad.innerHTML = '';
  const gWrap = document.createElement('div');
  gWrap.id = 'draw-guesser-pad';
  gWrap.dataset.round = String(state.round || 1);
  gWrap.dataset.showChoices = String(Boolean(state.showChoices));
  gWrap.dataset.guessed = String(Boolean(state.alreadyGuessed));
  gWrap.className = 'bg-slate-950/85 border border-white/15 rounded-3xl p-5 space-y-3 shadow-xl';

  if (state.alreadyGuessed) {
    gWrap.innerHTML = `
      <div class="text-center space-y-2 py-4">
        <div class="text-4xl">🎉</div>
        <p class="text-lg font-black text-emerald-300">TEBAKAN KAMU BENAR!</p>
        <p id="draw-guesser-score" class="text-xs font-black text-amber-300">${state.myScore ?? 0} PTS</p>
      </div>
    `;
    dynamicPad.appendChild(gWrap);
    return;
  }

  gWrap.innerHTML = `
    <div class="flex items-center justify-between text-xs">
      <span class="font-bold text-cyan-300">🎨 ${state.artistName || 'Pelukis'} Menggambar (${state.wordLength || '?'} huruf)</span>
      <span id="draw-guesser-score" class="font-black text-amber-300">${state.myScore ?? 0} PTS</span>
    </div>
    <form id="draw-guess-form" class="flex items-center gap-2">
      <input id="draw-guess-input" type="text" maxlength="24" placeholder="Ketik tebakan..." class="flex-1 min-w-0 bg-slate-900 border border-white/25 rounded-2xl px-3.5 py-3 text-sm font-bold text-white uppercase focus:outline-none focus:border-amber-400" />
      <button type="submit" class="px-4 py-3 rounded-2xl font-black text-xs bg-amber-400 text-slate-950 shrink-0">TEBAK</button>
    </form>
  `;
  const form = gWrap.querySelector('#draw-guess-form');
  const inp = gWrap.querySelector('#draw-guess-input');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = inp.value.trim();
    if (!val) return;
    sendPlayerAction({ kind: 'GUESS', text: val });
    inp.value = '';
  });

  if (state.showChoices && Array.isArray(state.choices) && state.choices.length > 0) {
    const cGrid = document.createElement('div');
    cGrid.className = 'grid grid-cols-2 gap-2 pt-1';
    for (const word of state.choices) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'py-3 px-2 rounded-2xl text-xs font-black bg-white/10 border border-cyan-400/40 text-cyan-100 active:scale-95';
      b.textContent = word;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(14);
        sendPlayerAction({ kind: 'GUESS', text: word });
      });
      cGrid.appendChild(b);
    }
    gWrap.appendChild(cGrid);
  }
  dynamicPad.appendChild(gWrap);
}

function renderTriviaPad() {
  const state = ludoState || {};
  if (state.phase === 'MAIN_MENU') {
    renderPartyTitlePad('trivia-chaos');
    return;
  }
  const isLeader = Boolean(myPlayer?.isLeader);
  dynamicPad.className = 'flex-1 flex flex-col justify-center max-w-md w-full mx-auto gap-3 py-1';
  dynamicPad.innerHTML = '';

  if (state.phase === 'GAME_OVER') {
    const isWin = state.winnerSlot === myPlayer?.slot;
    const card = document.createElement('div');
    card.className = 'bg-slate-950/85 border-2 border-amber-400 rounded-3xl p-5 text-center space-y-3 shadow-2xl';
    card.innerHTML = `
      <div class="text-4xl">${isWin ? '🧠🏆' : '🏁'}</div>
      <h2 class="text-xl font-black text-white">${isWin ? 'KAMU PALING JENIUS!' : `${state.winnerName} Juara Kuis!`}</h2>
      <p class="text-xs text-amber-300 font-bold">Total Skor Kamu: ${state.myScore ?? 0} PTS</p>
    `;
    if (isLeader) {
      const rematchBtn = document.createElement('button');
      rematchBtn.type = 'button';
      rematchBtn.className = 'w-full py-3.5 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950';
      rematchBtn.textContent = '🔁 KUIS ULANG (REMATCH)';
      rematchBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'REMATCH' });
      });
      const storeBtn = document.createElement('button');
      storeBtn.type = 'button';
      storeBtn.className = 'w-full py-2.5 rounded-2xl font-bold text-xs bg-white/10 border border-white/20 text-white';
      storeBtn.textContent = '🏠 KEMBALI KE STORE GAME';
      storeBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendJson({ type: MSG.RETURN_TO_LOBBY });
      });
      card.append(rematchBtn, storeBtn);
    }
    dynamicPad.appendChild(card);
    return;
  }

  const hud = document.createElement('div');
  hud.className = 'flex items-center justify-between bg-slate-950/80 border border-white/15 rounded-2xl px-4 py-2.5 text-xs';
  hud.innerHTML = `
    <span class="font-black text-cyan-300">SOAL ${state.round || 1}/${state.maxRounds || 7}</span>
    <span class="font-black text-amber-300">${state.myScore ?? 0} PTS ${state.myStreak >= 2 ? `🔥×${state.myStreak}` : ''}</span>
  `;
  dynamicPad.appendChild(hud);

  if (state.phase === 'REVEAL') {
    const right = state.myChoice !== null && state.myChoice === state.correctAns;
    const box = document.createElement('div');
    box.className = `rounded-3xl p-6 text-center space-y-2 border-2 ${right ? 'bg-emerald-950/80 border-emerald-400' : 'bg-rose-950/80 border-rose-400'}`;
    box.innerHTML = `
      <div class="text-4xl">${right ? '✅' : '❌'}</div>
      <p class="text-lg font-black text-white">${right ? `BENAR! +${state.lastGain || 0} PTS` : 'KURANG TEPAT!'}</p>
      <p class="text-xs text-slate-200">Bersiap ke soal berikutnya...</p>
    `;
    dynamicPad.appendChild(box);
    return;
  }

  const optColors = [
    'from-rose-500 to-rose-700 border-rose-300',
    'from-sky-500 to-blue-700 border-sky-300',
    'from-amber-400 to-amber-600 border-amber-200 text-slate-950',
    'from-emerald-500 to-emerald-700 border-emerald-300',
  ];
  const letters = ['A', 'B', 'C', 'D'];
  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-2 gap-3';
  (state.opts || ['A', 'B', 'C', 'D']).forEach((opt, i) => {
    const chosen = state.myChoice === i;
    const locked = state.myChoice !== null && state.myChoice !== undefined;
    const b = document.createElement('button');
    b.type = 'button';
    b.disabled = locked;
    b.className = `h-32 rounded-3xl bg-gradient-to-br ${optColors[i]} border-2 font-black flex flex-col items-center justify-center p-2 text-center shadow-lg transition ${
      chosen ? 'ring-4 ring-white scale-95' : locked ? 'opacity-35' : 'active:scale-95'
    }`;
    b.innerHTML = `<span class="text-2xl font-black">${letters[i]}</span><span class="text-xs font-extrabold line-clamp-2 mt-1">${opt}</span>`;
    if (!locked) {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        navigator.vibrate?.(16);
        sendPlayerAction({ kind: 'ANSWER', choice: i });
      });
    }
    grid.appendChild(b);
  });
  dynamicPad.appendChild(grid);
}

function renderSoccerPad() {
  const state = ludoState || {};
  if (state.phase === 'MAIN_MENU') {
    renderPartyTitlePad('bumper-soccer');
    return;
  }
  const isLeader = Boolean(myPlayer?.isLeader);

  if (state.phase === 'GAME_OVER') {
    const win = state.winTeam === state.myTeam;
    dynamicPad.className = 'flex-1 flex flex-col justify-center max-w-md w-full mx-auto gap-3 py-1';
    dynamicPad.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'bg-slate-950/85 border-2 border-amber-400 rounded-3xl p-5 text-center space-y-3 shadow-2xl';
    card.innerHTML = `
      <div class="text-4xl">${win ? '⚽🏆' : '🏁'}</div>
      <h2 class="text-xl font-black text-white">${win ? 'TIM KAMU MENANG!' : 'PERTANDINGAN SELESAI!'}</h2>
      <p class="text-xs text-cyan-300 font-bold">BIRU ${state.scoreCyan ?? 0} – ${state.scoreRose ?? 0} MERAH</p>
    `;
    if (isLeader) {
      const rematchBtn = document.createElement('button');
      rematchBtn.type = 'button';
      rematchBtn.className = 'w-full py-3.5 rounded-2xl font-black text-sm bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950';
      rematchBtn.textContent = '🔁 TANDING ULANG (REMATCH)';
      rematchBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendPlayerAction({ kind: 'REMATCH' });
      });
      const storeBtn = document.createElement('button');
      storeBtn.type = 'button';
      storeBtn.className = 'w-full py-2.5 rounded-2xl font-bold text-xs bg-white/10 border border-white/20 text-white';
      storeBtn.textContent = '🏠 KEMBALI KE STORE GAME';
      storeBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sendJson({ type: MSG.RETURN_TO_LOBBY });
      });
      card.append(rematchBtn, storeBtn);
    }
    dynamicPad.appendChild(card);
    return;
  }

  const existing = document.getElementById('soccer-pad-mounted');
  if (existing) {
    const sc = document.getElementById('soccer-hud-score');
    if (sc) sc.textContent = `🔵 ${state.scoreCyan ?? 0} – ${state.scoreRose ?? 0} 🔴 • ⏱ ${state.clock ?? 0}s`;
    const dashBtn = document.getElementById('soccer-dash-btn');
    if (dashBtn) {
      dashBtn.classList.toggle('opacity-50', !state.dashReady);
    }
    return;
  }

  dynamicPad.className = 'flex-1 flex flex-col justify-between max-w-md w-full mx-auto gap-3 py-2';
  dynamicPad.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.id = 'soccer-pad-mounted';
  wrap.className = 'flex-1 flex flex-col justify-between gap-3';
  wrap.innerHTML = `
    <div class="flex items-center justify-between bg-slate-950/85 border border-white/15 rounded-2xl px-4 py-2 text-xs">
      <span class="font-black ${state.myTeam === 0 ? 'text-cyan-300' : 'text-rose-300'}">${state.myTeam === 0 ? 'TIM BIRU' : 'TIM MERAH'}</span>
      <span id="soccer-hud-score" class="font-black text-white">🔵 ${state.scoreCyan ?? 0} – ${state.scoreRose ?? 0} 🔴 • ⏱ ${state.clock ?? 0}s</span>
    </div>
    <div class="flex-1 flex items-center justify-between gap-4 px-1">
      <div class="grid grid-cols-3 gap-1.5 w-44 h-44">
        <div></div>
        <button id="soc-up" type="button" class="rounded-2xl bg-slate-950/85 border-2 border-white/25 text-2xl font-black">▲</button>
        <div></div>
        <button id="soc-left" type="button" class="rounded-2xl bg-slate-950/85 border-2 border-white/25 text-2xl font-black">◀</button>
        <div class="rounded-2xl bg-white/5 border border-white/10"></div>
        <button id="soc-right" type="button" class="rounded-2xl bg-slate-950/85 border-2 border-white/25 text-2xl font-black">▶</button>
        <div></div>
        <button id="soc-down" type="button" class="rounded-2xl bg-slate-950/85 border-2 border-white/25 text-2xl font-black">▼</button>
        <div></div>
      </div>
      <button id="soccer-dash-btn" type="button" class="flex-1 h-40 rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 border-2 border-amber-200 text-slate-950 font-black flex flex-col items-center justify-center shadow-[0_6px_0_#b45309] active:translate-y-1">
        <span class="text-3xl">⚽⚡</span>
        <span class="text-sm font-black mt-1">TENDANG!</span>
      </button>
    </div>
  `;
  dynamicPad.appendChild(wrap);

  bindHoldButton(wrap.querySelector('#soc-up'), 'UP');
  bindHoldButton(wrap.querySelector('#soc-down'), 'DOWN');
  bindHoldButton(wrap.querySelector('#soc-left'), 'LEFT');
  bindHoldButton(wrap.querySelector('#soc-right'), 'RIGHT');
  wrap.querySelector('#soccer-dash-btn').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    navigator.vibrate?.(18);
    sendBinaryInput(ACTION.ACTION, 1);
  });
}

function renderControllerLayout(game) {
  ctrlGameName.textContent = game?.name || 'Game';

  if (game?.controllerType !== 'kart-pad') {
    unmountKartRacePad();
    closeKartCustomModal();
  }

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

  if (game?.controllerType === 'potato-pad') {
    standardPad.classList.add('hidden');
    dynamicPad.classList.remove('hidden');
    renderPotatoPad();
    return;
  }

  if (game?.controllerType === 'reaction-pad') {
    standardPad.classList.add('hidden');
    dynamicPad.classList.remove('hidden');
    renderReactionPad();
    return;
  }

  if (game?.controllerType === 'draw-pad') {
    standardPad.classList.add('hidden');
    dynamicPad.classList.remove('hidden');
    renderDrawPad();
    return;
  }

  if (game?.controllerType === 'trivia-pad') {
    standardPad.classList.add('hidden');
    dynamicPad.classList.remove('hidden');
    renderTriviaPad();
    return;
  }

  if (game?.controllerType === 'soccer-pad') {
    standardPad.classList.add('hidden');
    dynamicPad.classList.remove('hidden');
    renderSoccerPad();
    return;
  }

  if (ludoState?.phase === 'MAIN_MENU' && game?.id) {
    standardPad.classList.add('hidden');
    dynamicPad.classList.remove('hidden');
    renderPartyTitlePad(game.id);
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
  const roomId = roomInput.value.trim().toUpperCase();
  const nickname = nicknameInput.value.trim();
  joinedRoomId = roomId;
  draftNickname = nickname;
  try {
    if (nickname) localStorage.setItem(NICKNAME_STORAGE_KEY, nickname);
  } catch {}
  if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
    connectWs();
    return;
  }
  if (ws.readyState === WebSocket.OPEN) {
    isAutoReconnecting = false;
    sendJson({
      type: MSG.JOIN_ROOM,
      roomId,
      nickname,
      reconnectToken: savedSession?.roomId === roomId ? reconnectToken : undefined,
    });
  }
});

function handleWsMessage(event) {
  if (event.data instanceof ArrayBuffer) return;

  const msg = JSON.parse(event.data);
  switch (msg.type) {
    case MSG.JOIN_ERROR:
      if (isAutoReconnecting) {
        isAutoReconnecting = false;
        reconnectToken = null;
        joinedRoomId = null;
        clearSavedSession();
        reconnectBanner.classList.add('hidden');
        showScreen(joinScreen);
      }
      joinError.textContent = msg.error;
      joinError.classList.remove('hidden');
      break;

    case MSG.JOIN_OK:
      isAutoReconnecting = false;
      reconnectBanner.classList.add('hidden');
      myPlayer = msg.player;
      currentGame = msg.game;
      availableGames = msg.games || [];
      draftNickname = myPlayer.nickname;
      joinedRoomId = msg.roomId || roomInput.value.trim().toUpperCase();
      reconnectToken = msg.reconnectToken || reconnectToken;
      lastSyncedSteerSens = null;

      saveSession({
        roomId: joinedRoomId,
        nickname: myPlayer.nickname,
        reconnectToken,
      });
      try {
        localStorage.setItem(NICKNAME_STORAGE_KEY, myPlayer.nickname);
      } catch {}

      updatePlayerHeaderUI();
      updateWaitingStoreUI();
      requestWakeLock();

      if (msg.phase === 'PLAYING' && currentGame) {
        if (msg.lastHostState && typeof msg.lastHostState === 'object') {
          ludoState = msg.lastHostState;
        }
        renderControllerLayout(currentGame);
        showScreen(controllerScreen);
      } else {
        unmountKartRacePad();
        closeKartCustomModal();
        showScreen(waitingScreen);
      }
      break;

    case MSG.LEADER_CHANGED:
      if (myPlayer) {
        myPlayer.isLeader = myPlayer.slot === msg.leaderSlot;
        updatePlayerHeaderUI();
        updateWaitingStoreUI();
        if (currentGame?.controllerType === 'ludo-pad') renderLudoPad();
        else if (currentGame?.controllerType === 'kart-pad') renderKartPad();
        else if (currentGame?.controllerType === 'potato-pad') renderPotatoPad();
        else if (currentGame?.controllerType === 'reaction-pad') renderReactionPad();
        else if (currentGame?.controllerType === 'draw-pad') renderDrawPad();
        else if (currentGame?.controllerType === 'trivia-pad') renderTriviaPad();
        else if (currentGame?.controllerType === 'soccer-pad') renderSoccerPad();
        else if (ludoState?.phase === 'MAIN_MENU' && currentGame) renderControllerLayout(currentGame);
      }
      break;

    case MSG.GAME_SELECTED:
      currentGame = msg.game;
      updateWaitingStoreUI();
      break;

    case MSG.GAME_STARTED:
      currentGame = msg.game;
      ludoState = { phase: 'MAIN_MENU' };
      lastSyncedSteerSens = null;
      unmountKartRacePad();
      closeKartCustomModal();
      renderControllerLayout(currentGame);
      showScreen(controllerScreen);
      requestWakeLock();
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
      } else if (currentGame?.controllerType === 'potato-pad') {
        renderPotatoPad();
      } else if (currentGame?.controllerType === 'reaction-pad') {
        renderReactionPad();
      } else if (currentGame?.controllerType === 'draw-pad') {
        renderDrawPad();
      } else if (currentGame?.controllerType === 'trivia-pad') {
        renderTriviaPad();
      } else if (currentGame?.controllerType === 'soccer-pad') {
        renderSoccerPad();
      } else if (currentGame) {
        renderControllerLayout(currentGame);
      }
      break;

    case MSG.LOBBY_STATE:
      unmountKartRacePad();
      closeKartCustomModal();
      showScreen(waitingScreen);
      break;

    case MSG.KICKED:
      unmountKartRacePad();
      closeKartCustomModal();
      myPlayer = null;
      joinedRoomId = null;
      reconnectToken = null;
      clearSavedSession();
      releaseWakeLock();
      reconnectBanner.classList.add('hidden');
      joinError.textContent = msg.reason || 'Kamu dikeluarkan dari room oleh host.';
      joinError.classList.remove('hidden');
      showScreen(joinScreen);
      break;

    case MSG.HOST_DISCONNECTED:
      unmountKartRacePad();
      closeKartCustomModal();
      myPlayer = null;
      joinedRoomId = null;
      reconnectToken = null;
      clearSavedSession();
      releaseWakeLock();
      reconnectBanner.classList.add('hidden');
      alert('Host menutup room.');
      showScreen(joinScreen);
      break;
  }
}

function connectWs() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  const socket = new WebSocket(`${wsProtocol}//${location.host}`);
  socket.binaryType = 'arraybuffer';
  ws = socket;

  socket.addEventListener('open', () => {
    if (joinedRoomId && reconnectToken) {
      isAutoReconnecting = true;
      sendJson({
        type: MSG.JOIN_ROOM,
        roomId: joinedRoomId,
        nickname: draftNickname || myPlayer?.nickname || nicknameInput.value.trim(),
        reconnectToken,
      });
    } else if (joinedRoomId && !myPlayer) {
      sendJson({
        type: MSG.JOIN_ROOM,
        roomId: joinedRoomId,
        nickname: draftNickname || nicknameInput.value.trim(),
      });
    }
  });

  socket.addEventListener('message', handleWsMessage);

  socket.addEventListener('close', () => {
    if (myPlayer && joinedRoomId && reconnectToken) {
      reconnectBanner.classList.remove('hidden');
      reconnectTimer = setTimeout(connectWs, 1200);
    }
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && (myPlayer || (joinedRoomId && reconnectToken))) {
    requestWakeLock();
    if (!ws || ws.readyState === WebSocket.CLOSED) {
      connectWs();
    }
  }
});

connectWs();
