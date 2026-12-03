import { ACTION, BIN_OP, EMOTES, MSG } from '/shared/protocol.js';
import { soundFx } from '/core/soundFx.js';
import { getGameLogoSvg } from '/core/gameBranding.js';

const lobbyScreen = document.getElementById('lobby-screen');
const gameScreen = document.getElementById('game-screen');
const roomCodeEl = document.getElementById('room-code');
const hudRoomCodeEl = document.getElementById('hud-room-code');
const hudGameNameEl = document.getElementById('hud-game-name');
const qrImg = document.getElementById('qr-img');
const joinUrlEl = document.getElementById('join-url');
const gameListEl = document.getElementById('game-list');
const selectedGameTitleEl = document.getElementById('selected-game-title');
const selectedGameDescEl = document.getElementById('selected-game-desc');
const selectedGameIconEl = document.getElementById('selected-game-icon');
const partyLeaderBannerEl = document.getElementById('party-leader-banner');
const playerListEl = document.getElementById('player-list');
const playerCountEl = document.getElementById('player-count');
const startBtn = document.getElementById('start-btn');
const backLobbyBtn = document.getElementById('back-lobby-btn');
const qualityToggleBtn = document.getElementById('quality-toggle-btn');
const soundToggleBtn = document.getElementById('sound-toggle-btn');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const webglCanvas = document.getElementById('webgl-canvas');
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const players = new Map(); // slot -> player
const lobbyEmotes = new Map(); // slot -> { emoji, expiresAt }
const partyScores = new Map(); // slot -> { trophies, points }
let leaderSlot = 0;
let availableGames = [];
let selectedGameId = null;
let activeGameModule = null;
let rafId = null;
let qualityMode = 'high'; // 'high' | 'lite'
const heldKeyboardCodes = new Set();

const wsProtocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
const ws = new WebSocket(`${wsProtocol}//${location.host}`);
ws.binaryType = 'arraybuffer';

function sendJson(payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderGames() {
  const activeGame = availableGames.find((g) => g.id === selectedGameId) || availableGames[0];
  selectedGameTitleEl.textContent = activeGame ? activeGame.name : 'Belum ada game';
  selectedGameDescEl.textContent = activeGame?.description || '';
  if (selectedGameIconEl) {
    selectedGameIconEl.innerHTML = activeGame ? getGameLogoSvg(activeGame.id, 'w-11 h-11') : '🎮';
  }

  gameListEl.innerHTML = '';
  for (const game of availableGames) {
    const isSelected = game.id === selectedGameId;
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-2 ${
      isSelected
        ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
        : 'bg-white/5 text-indigo-100 border-white/15 hover:bg-white/10'
    }`;
    pill.innerHTML = `${getGameLogoSvg(game.id, 'w-5 h-5 shrink-0')}<span>${escapeHtml(game.name)}</span>`;
    pill.addEventListener('click', () => {
      selectedGameId = game.id;
      sendJson({ type: MSG.SELECT_GAME, gameId: game.id });
      renderGames();
      renderPlayers();
    });
    gameListEl.appendChild(pill);
  }
}

function renderPartyLeaderBanner(connectedList) {
  if (!partyLeaderBannerEl) return;
  const ranked = connectedList
    .map((p) => {
      const score = partyScores.get(p.slot) || { trophies: 0, points: 0 };
      return { player: p, ...score };
    })
    .filter((entry) => entry.points > 0 || entry.trophies > 0)
    .sort((a, b) => b.trophies - a.trophies || b.points - a.points || a.player.slot - b.player.slot);

  if (ranked.length === 0) {
    partyLeaderBannerEl.classList.add('hidden');
    partyLeaderBannerEl.classList.remove('flex');
    partyLeaderBannerEl.innerHTML = '';
    return;
  }

  const king = ranked[0];
  const runnerUps = ranked
    .slice(1, 3)
    .map((r, idx) => `#${idx + 2} ${escapeHtml(r.player.nickname)} (${r.points}p)`)
    .join(' · ');

  partyLeaderBannerEl.classList.remove('hidden');
  partyLeaderBannerEl.classList.add('flex');
  partyLeaderBannerEl.innerHTML = `
    <div class="flex items-center gap-2 min-w-0">
      <span class="text-base">👑</span>
      <span class="text-amber-300 uppercase tracking-wider text-[11px]">Raja Pesta:</span>
      <span class="text-white font-black truncate">${escapeHtml(king.player.nickname)}</span>
      <span class="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
        🏆 ${king.trophies} · ${king.points} PTS
      </span>
    </div>
    ${runnerUps ? `<span class="hidden sm:inline text-[11px] font-semibold text-amber-100/80 truncate">${runnerUps}</span>` : ''}
  `;
}

function renderPlayers() {
  playerCountEl.textContent = String(players.size);
  const selectedGame = availableGames.find((g) => g.id === selectedGameId);
  const minPlayers = selectedGame?.minPlayers ?? 1;
  startBtn.disabled = players.size < minPlayers || !selectedGameId;

  const connectedList = Array.from(players.values()).sort((a, b) => a.slot - b.slot);
  renderPartyLeaderBanner(connectedList);
  const totalSlots = Math.max(8, Math.ceil(connectedList.length / 4) * 4);

  playerListEl.innerHTML = '';

  for (let i = 0; i < totalSlots; i++) {
    const p = connectedList[i];
    if (p) {
      const card = document.createElement('div');
      card.className = `player-card-enter relative rounded-2xl p-3.5 bg-slate-950/65 backdrop-blur-sm border-2 shadow-lg flex flex-col items-center text-center gap-2 min-h-[136px] justify-center transition-opacity ${
        p.offline ? 'opacity-65' : ''
      }`;
      card.style.borderColor = p.color;

      const initial = escapeHtml((p.nickname || 'P').charAt(0).toUpperCase());
      const safeName = escapeHtml(p.nickname);
      const isLeader = p.slot === leaderSlot;
      const emote = lobbyEmotes.get(p.slot);
      const showEmote = emote && emote.expiresAt > Date.now();
      const score = partyScores.get(p.slot) || { trophies: 0, points: 0 };
      const hasScore = score.points > 0 || score.trophies > 0;

      const statusDotClass = p.offline
        ? 'bg-amber-400 animate-pulse shadow-[0_0_8px_#fbbf24]'
        : 'bg-emerald-400 shadow-[0_0_6px_#34d399]';

      const statusBadge = p.offline
        ? `<span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/25 text-amber-200 border border-amber-400/50">Reconnecting...</span>`
        : `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
            isLeader ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-indigo-100'
          }">${isLeader ? 'Remote Store' : 'Controller Siap'}</span>`;

      card.innerHTML = `
        <span class="absolute top-2 left-2.5 text-[11px] font-black opacity-85">P${p.slot + 1}${isLeader ? ' ★' : ''}</span>
        <span class="absolute top-2.5 right-2.5 w-2 h-2 rounded-full ${statusDotClass}"></span>
        ${
          showEmote
            ? `<div class="absolute -top-3 right-2 px-2 py-0.5 rounded-full bg-white text-base shadow-lg animate-bounce">${emote.emoji}</div>`
            : ''
        }
        <div class="w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-black text-slate-950 mt-1 shadow-md" style="background:${p.color}">
          ${initial}
        </div>
        <span class="font-extrabold text-sm text-white truncate w-full px-1">${safeName}</span>
        ${
          hasScore
            ? `<div class="flex items-center gap-1.5 text-[10px] font-black text-amber-300 bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 rounded-full">
                <span>🏆 ${score.trophies}</span>
                <span class="opacity-50">·</span>
                <span>${score.points} PTS</span>
              </div>`
            : ''
        }
        ${statusBadge}
        <div class="flex items-center gap-1 mt-0.5">
          ${
            !isLeader
              ? `<button type="button" data-promote-slot="${p.slot}" class="px-2 py-0.5 rounded-lg text-[9px] font-bold bg-amber-400/15 hover:bg-amber-400/30 text-amber-200 border border-amber-400/30 transition cursor-pointer" title="Jadikan Remote Store Leader">★ Leader</button>`
              : ''
          }
          <button type="button" data-kick-slot="${p.slot}" class="px-2 py-0.5 rounded-lg text-[9px] font-bold bg-rose-500/15 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 transition cursor-pointer" title="Keluarkan pemain ini">✕ Kick</button>
        </div>
      `;
      card.querySelector('[data-promote-slot]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        sendJson({ type: MSG.TRANSFER_LEADER, targetSlot: p.slot });
      });
      card.querySelector('[data-kick-slot]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        sendJson({ type: MSG.KICK_PLAYER, targetSlot: p.slot });
      });
      playerListEl.appendChild(card);
    } else {
      const empty = document.createElement('div');
      empty.className =
        'rounded-2xl p-3.5 border-2 border-dashed border-white/15 bg-white/5 flex flex-col items-center justify-center text-center gap-1 min-h-[136px]';
      empty.innerHTML = `
        <span class="text-xl font-light text-white/30">+</span>
        <span class="text-xs font-semibold text-indigo-200/60">Slot P${i + 1}</span>
      `;
      playerListEl.appendChild(empty);
    }
  }
}

function recordPartyMatchResult(standings) {
  if (!Array.isArray(standings)) return;
  const seen = new Set();
  const valid = [];
  for (const entry of standings) {
    const slot = entry?.slot;
    if (Number.isInteger(slot) && slot >= 0 && !seen.has(slot)) {
      seen.add(slot);
      valid.push(slot);
    }
  }
  const rewardPoints = [100, 60, 40];
  valid.forEach((slot, rank) => {
    const prev = partyScores.get(slot) || { trophies: 0, points: 0 };
    const bonusPts = rank < rewardPoints.length ? rewardPoints[rank] : 20;
    const trophyDelta = rank === 0 ? 1 : 0;
    partyScores.set(slot, {
      trophies: prev.trophies + trophyDelta,
      points: prev.points + bonusPts,
    });
  });
  renderPlayers();
}

async function startGameLoop(gameManifest, playersList) {
  stopGameLoop();

  lobbyScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  hudGameNameEl.textContent = gameManifest.name;

  const isWebGL = gameManifest.renderer === 'webgl';
  if (webglCanvas) {
    webglCanvas.classList.toggle('hidden', !isWebGL);
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const engineApi = {
    webglCanvas,
    sfx: soundFx,
    getQualityMode() {
      return qualityMode;
    },
    sendToPlayer(targetSlot, state, vibrateMs = 0) {
      sendJson({
        type: MSG.HOST_TO_PLAYER,
        targetSlot,
        state,
        vibrateMs,
      });
    },
    getLeaderSlot() {
      return leaderSlot;
    },
    reportMatchResult(standings) {
      recordPartyMatchResult(standings);
    },
    returnToLobby() {
      sendJson({ type: MSG.RETURN_TO_LOBBY });
    },
  };

  soundFx.unlock();
  soundFx.startBgm(gameManifest.id === 'turbo-kart' ? 'race' : 'party', 1.0);

  const mod = await import(`/games/${gameManifest.id}/host.js?t=${Date.now()}`);
  activeGameModule = new mod.default(canvas, ctx, playersList, engineApi);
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
  heldKeyboardCodes.clear();
  soundFx.stopEngine?.();
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (activeGameModule && typeof activeGameModule.destroy === 'function') {
    activeGameModule.destroy();
  }
  activeGameModule = null;
  if (webglCanvas) {
    webglCanvas.classList.add('hidden');
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

ws.addEventListener('open', () => {
  sendJson({ type: MSG.CREATE_ROOM });
});

ws.addEventListener('message', (event) => {
  // Fast path: Binary frames from Server -> Host
  if (event.data instanceof ArrayBuffer) {
    const buf = new Uint8Array(event.data);
    if (buf.length >= 4 && buf[0] === BIN_OP.PLAYER_INPUT && activeGameModule) {
      const playerSlot = buf[1];
      const actionCode = buf[2];
      const pressed = buf[3] === 1;
      activeGameModule.onInput(playerSlot, actionCode, pressed);
    } else if (buf.length >= 3 && buf[0] === BIN_OP.PLAYER_EMOTE) {
      const playerSlot = buf[1];
      const emoteId = buf[2];
      const emoji = EMOTES[emoteId];
      if (!emoji) return;

      if (activeGameModule?.onEmote) {
        activeGameModule.onEmote(playerSlot, emoji);
      } else {
        lobbyEmotes.set(playerSlot, { emoji, expiresAt: Date.now() + 2200 });
        renderPlayers();
        setTimeout(renderPlayers, 2250);
      }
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
      if (msg.player.isLeader) {
        leaderSlot = msg.player.slot;
      }
      players.set(msg.player.slot, { ...msg.player, offline: false });
      renderPlayers();
      if (activeGameModule?.onPlayerJoined) {
        activeGameModule.onPlayerJoined(msg.player);
      }
      break;

    case MSG.PLAYER_OFFLINE: {
      const slot = msg.player?.slot ?? msg.slot;
      const existing = players.get(slot);
      if (existing) {
        existing.offline = true;
        renderPlayers();
      }
      break;
    }

    case MSG.PLAYER_RECONNECTED: {
      const player = msg.player;
      if (player) {
        if (player.isLeader) {
          leaderSlot = player.slot;
        }
        players.set(player.slot, { ...player, offline: false });
        renderPlayers();
      }
      break;
    }

    case MSG.LEADER_CHANGED:
      leaderSlot = msg.leaderSlot;
      renderPlayers();
      if (activeGameModule?.onLeaderChanged) {
        activeGameModule.onLeaderChanged(leaderSlot);
      }
      break;

    case MSG.PLAYER_LEFT:
      players.delete(msg.player.slot);
      partyScores.delete(msg.player.slot);
      renderPlayers();
      if (activeGameModule?.onPlayerLeft) {
        activeGameModule.onPlayerLeft(msg.player.slot);
      }
      break;

    case MSG.PLAYER_ACTION: {
      const p = players.get(msg.fromSlot);
      if (p && msg.payload?.kind === 'SET_NAME' && typeof msg.payload.nickname === 'string') {
        const clean = msg.payload.nickname.trim().slice(0, 16);
        if (clean) {
          p.nickname = clean;
          renderPlayers();
        }
      }
      if (activeGameModule?.onPlayerAction) {
        activeGameModule.onPlayerAction(msg.fromSlot, msg.payload || {});
      }
      break;
    }

    case MSG.GAME_STARTED:
      startGameLoop(msg.game, msg.players);
      break;

    case MSG.LOBBY_STATE:
      stopGameLoop();
      gameScreen.classList.add('hidden');
      lobbyScreen.classList.remove('hidden');
      soundFx.startBgm('lobby', 1.0);
      renderPlayers();
      break;
  }
});

// Keyboard Host Test Controls (P1 on TV/Laptop)
const KEY_TO_ACTION = {
  ArrowLeft: ACTION.LEFT,
  KeyA: ACTION.LEFT,
  ArrowRight: ACTION.RIGHT,
  KeyD: ACTION.RIGHT,
  ArrowUp: ACTION.UP,
  KeyW: ACTION.UP,
  ArrowDown: ACTION.DOWN,
  KeyS: ACTION.DOWN,
  ShiftLeft: ACTION.JUMP,
  ShiftRight: ACTION.JUMP,
  Space: ACTION.ACTION,
  Enter: ACTION.ACTION,
  KeyG: ACTION.TOGGLE_GRAVITY,
  Digit1: ACTION.TOKEN_0,
  Digit2: ACTION.TOKEN_1,
  Digit3: ACTION.TOKEN_2,
  Digit4: ACTION.TOKEN_3,
  KeyR: ACTION.REMATCH,
};

function isTypingFocus() {
  const tag = document.activeElement?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

window.addEventListener('keydown', (e) => {
  if (!activeGameModule || isTypingFocus()) return;
  const actionCode = KEY_TO_ACTION[e.code];
  if (!actionCode) return;
  if (e.repeat) {
    e.preventDefault();
    return;
  }
  e.preventDefault();
  heldKeyboardCodes.add(e.code);
  activeGameModule.onInput?.(leaderSlot, actionCode, true);
});

window.addEventListener('keyup', (e) => {
  if (!activeGameModule || isTypingFocus()) return;
  const actionCode = KEY_TO_ACTION[e.code];
  if (!actionCode) return;
  e.preventDefault();
  heldKeyboardCodes.delete(e.code);
  activeGameModule.onInput?.(leaderSlot, actionCode, false);
});

window.addEventListener('blur', () => {
  if (!activeGameModule || heldKeyboardCodes.size === 0) return;
  for (const code of heldKeyboardCodes) {
    const actionCode = KEY_TO_ACTION[code];
    if (actionCode) activeGameModule.onInput?.(leaderSlot, actionCode, false);
  }
  heldKeyboardCodes.clear();
});

startBtn.addEventListener('click', () => {
  soundFx.unlock();
  sendJson({ type: MSG.START_GAME });
});

backLobbyBtn.addEventListener('click', () => {
  sendJson({ type: MSG.RETURN_TO_LOBBY });
});

qualityToggleBtn?.addEventListener('click', () => {
  qualityMode = qualityMode === 'high' ? 'lite' : 'high';
  qualityToggleBtn.textContent = qualityMode === 'high' ? '🖥️ HD' : '⚡ LITE';
  qualityToggleBtn.className =
    qualityMode === 'high'
      ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition cursor-pointer'
      : 'px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/50 transition cursor-pointer';
  activeGameModule?.onQualityChanged?.(qualityMode);
});

soundToggleBtn?.addEventListener('click', () => {
  soundFx.unlock();
  const muted = soundFx.toggleMute();
  if (!muted && !activeGameModule) {
    soundFx.startBgm('lobby', 1.0);
  }
  soundToggleBtn.textContent = muted ? '🔇 Muted' : '🔊 Suara ON';
  soundToggleBtn.className = muted
    ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-400 border border-slate-700 transition cursor-pointer'
    : 'px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 transition cursor-pointer';
});

window.addEventListener(
  'pointerdown',
  () => {
    soundFx.unlock();
    if (!activeGameModule) {
      soundFx.startBgm('lobby', 1.0);
    }
  },
  { once: true }
);

fullscreenBtn?.addEventListener('click', () => {
  soundFx.unlock();
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});
