import { ACTION_BY_NAME, MSG, encodeClientInput } from '/shared/protocol.js';

const joinScreen = document.getElementById('join-screen');
const waitingScreen = document.getElementById('waiting-screen');
const controllerScreen = document.getElementById('controller-screen');

const joinForm = document.getElementById('join-form');
const roomInput = document.getElementById('room-input');
const nicknameInput = document.getElementById('nickname-input');
const joinError = document.getElementById('join-error');

const waitingPlayerCard = document.getElementById('waiting-player-card');
const waitingSlotLabel = document.getElementById('waiting-slot-label');
const playerAvatar = document.getElementById('player-avatar');
const playerNameBadge = document.getElementById('player-name-badge');
const waitingGameName = document.getElementById('waiting-game-name');

const ctrlColorDot = document.getElementById('ctrl-color-dot');
const ctrlPlayerName = document.getElementById('ctrl-player-name');
const ctrlGameName = document.getElementById('ctrl-game-name');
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
const cooldownUntil = new Map();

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

function sendBinaryInput(actionName, pressed) {
  if (ws.readyState !== WebSocket.OPEN) return;
  const code = ACTION_BY_NAME[actionName];
  if (!code) return;
  ws.send(encodeClientInput(code, pressed ? 1 : 0));
}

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

function renderControllerLayout(game) {
  ctrlGameName.textContent = game?.name || 'Game';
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
      waitingPlayerCard.style.borderColor = myPlayer.color;
      waitingSlotLabel.textContent = `P${myPlayer.slot + 1}`;
      playerAvatar.style.background = myPlayer.color;
      playerAvatar.textContent = (myPlayer.nickname || 'P').charAt(0).toUpperCase();
      playerNameBadge.textContent = myPlayer.nickname;

      ctrlColorDot.style.background = myPlayer.color;
      ctrlPlayerName.textContent = myPlayer.nickname;
      waitingGameName.textContent = currentGame?.name || 'Menunggu...';

      if (msg.phase === 'PLAYING' && currentGame) {
        renderControllerLayout(currentGame);
        showScreen(controllerScreen);
      } else {
        showScreen(waitingScreen);
      }
      break;

    case MSG.GAME_SELECTED:
      currentGame = msg.game;
      waitingGameName.textContent = currentGame?.name || 'Menunggu...';
      break;

    case MSG.GAME_STARTED:
      currentGame = msg.game;
      renderControllerLayout(currentGame);
      showScreen(controllerScreen);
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
