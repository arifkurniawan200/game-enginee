import { BIN_OP, MSG } from '/shared/protocol.js';

const lobbyScreen = document.getElementById('lobby-screen');
const gameScreen = document.getElementById('game-screen');
const roomCodeEl = document.getElementById('room-code');
const hudRoomCodeEl = document.getElementById('hud-room-code');
const hudGameNameEl = document.getElementById('hud-game-name');
const qrImg = document.getElementById('qr-img');
const joinUrlEl = document.getElementById('join-url');
const gameListEl = document.getElementById('game-list');
const playerListEl = document.getElementById('player-list');
const playerCountEl = document.getElementById('player-count');
const startBtn = document.getElementById('start-btn');
const backLobbyBtn = document.getElementById('back-lobby-btn');
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const players = new Map(); // slot -> player
let availableGames = [];
let selectedGameId = null;
let activeGameModule = null;
let rafId = null;

const wsProtocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
const ws = new WebSocket(`${wsProtocol}//${location.host}`);
ws.binaryType = 'arraybuffer';

function sendJson(payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function renderGames() {
  gameListEl.innerHTML = '';
  for (const game of availableGames) {
    const isSelected = game.id === selectedGameId;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `text-left p-4 rounded-2xl border transition cursor-pointer ${
      isSelected
        ? 'bg-cyan-500/15 border-cyan-400 shadow-lg shadow-cyan-500/10'
        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
    }`;
    card.innerHTML = `
      <div class="flex items-center justify-between mb-1">
        <span class="font-bold text-slate-100">${game.name}</span>
        ${isSelected ? '<span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-cyan-400 text-slate-950">Dipilih</span>' : ''}
      </div>
      <p class="text-xs text-slate-400 leading-relaxed">${game.description || ''}</p>
    `;
    card.addEventListener('click', () => {
      selectedGameId = game.id;
      sendJson({ type: MSG.SELECT_GAME, gameId: game.id });
      renderGames();
    });
    gameListEl.appendChild(card);
  }
}

function renderPlayers() {
  playerCountEl.textContent = String(players.size);
  const selectedGame = availableGames.find((g) => g.id === selectedGameId);
  const minPlayers = selectedGame?.minPlayers ?? 1;
  startBtn.disabled = players.size < minPlayers || !selectedGameId;

  if (players.size === 0) {
    playerListEl.innerHTML = '<p class="text-slate-500 text-sm italic">Menunggu pemain scan QR code...</p>';
    return;
  }

  playerListEl.innerHTML = '';
  for (const p of players.values()) {
    const pill = document.createElement('div');
    pill.className = 'flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-slate-950 border border-slate-800';
    pill.innerHTML = `
      <span class="w-3 h-3 rounded-full shrink-0" style="background:${p.color}"></span>
      <span class="font-semibold text-sm text-slate-100">${p.nickname}</span>
    `;
    playerListEl.appendChild(pill);
  }
}

async function startGameLoop(gameManifest, playersList) {
  stopGameLoop();

  lobbyScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  hudGameNameEl.textContent = gameManifest.name;

  const mod = await import(`/games/${gameManifest.id}/host.js?t=${Date.now()}`);
  activeGameModule = new mod.default(canvas, ctx, playersList);
  if (typeof activeGameModule.init === 'function') {
    activeGameModule.init();
  }

  // Fixed-timestep 60Hz accumulator loop
  const FIXED_DT = 1 / 60;
  let lastTime = performance.now();
  let accumulator = 0;

  function frame(now) {
    const frameDt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    accumulator += frameDt;

    while (accumulator >= FIXED_DT) {
      activeGameModule.update(FIXED_DT);
      accumulator -= FIXED_DT;
    }

    activeGameModule.render();
    rafId = requestAnimationFrame(frame);
  }

  rafId = requestAnimationFrame(frame);
}

function stopGameLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (activeGameModule && typeof activeGameModule.destroy === 'function') {
    activeGameModule.destroy();
  }
  activeGameModule = null;
}

ws.addEventListener('open', () => {
  sendJson({ type: MSG.CREATE_ROOM });
});

ws.addEventListener('message', (event) => {
  // Fast path: 4-byte Binary input from Server -> Host
  if (event.data instanceof ArrayBuffer) {
    const buf = new Uint8Array(event.data);
    if (buf.length >= 4 && buf[0] === BIN_OP.PLAYER_INPUT && activeGameModule) {
      const playerSlot = buf[1];
      const actionCode = buf[2];
      const pressed = buf[3] === 1;
      activeGameModule.onInput(playerSlot, actionCode, pressed);
    }
    return;
  }

  const msg = JSON.parse(event.data);
  switch (msg.type) {
    case MSG.ROOM_CREATED:
      roomCodeEl.textContent = msg.roomId;
      hudRoomCodeEl.textContent = msg.roomId;
      joinUrlEl.textContent = msg.joinUrl;
      qrImg.src = `/api/qr?url=${encodeURIComponent(msg.joinUrl)}`;
      availableGames = msg.games || [];
      selectedGameId = msg.selectedGameId;
      renderGames();
      renderPlayers();
      break;

    case MSG.GAME_SELECTED:
      selectedGameId = msg.game.id;
      renderGames();
      renderPlayers();
      break;

    case MSG.PLAYER_JOINED:
      players.set(msg.player.slot, msg.player);
      renderPlayers();
      if (activeGameModule?.onPlayerJoined) {
        activeGameModule.onPlayerJoined(msg.player);
      }
      break;

    case MSG.PLAYER_LEFT:
      players.delete(msg.player.slot);
      renderPlayers();
      if (activeGameModule?.onPlayerLeft) {
        activeGameModule.onPlayerLeft(msg.player.slot);
      }
      break;

    case MSG.GAME_STARTED:
      startGameLoop(msg.game, msg.players);
      break;

    case MSG.LOBBY_STATE:
      stopGameLoop();
      gameScreen.classList.add('hidden');
      lobbyScreen.classList.remove('hidden');
      break;
  }
});

startBtn.addEventListener('click', () => {
  sendJson({ type: MSG.START_GAME });
});

backLobbyBtn.addEventListener('click', () => {
  sendJson({ type: MSG.RETURN_TO_LOBBY });
});
