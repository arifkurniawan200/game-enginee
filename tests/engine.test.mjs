import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { register } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import WebSocket from 'ws';

register(pathToFileURL(path.join(import.meta.dirname, 'loader.mjs')).href);

const ROOT = path.resolve(import.meta.dirname, '..');
const { MSG, ACTION } = await import(pathToFileURL(path.join(ROOT, 'src/shared/protocol.js')).href);
const { RoomManager } = await import(pathToFileURL(path.join(ROOT, 'src/core/roomManager.js')).href);
const { soundFx } = await import(pathToFileURL(path.join(ROOT, 'public/core/soundFx.js')).href);
const { GAME_BRANDS, getGameLogoSvg, renderNeoArcadeTitleScreen } = await import(
  pathToFileURL(path.join(ROOT, 'public/core/gameBranding.js')).href
);

const { default: AntiGravityHost } = await import(pathToFileURL(path.join(ROOT, 'public/games/anti-gravity/host.js')).href);
const { default: LudoPartyHost } = await import(pathToFileURL(path.join(ROOT, 'public/games/ludo/host.js')).href);
const { default: TurboKartHost } = await import(pathToFileURL(path.join(ROOT, 'public/games/turbo-kart/host.js')).href);
const { default: HotPotatoHost } = await import(pathToFileURL(path.join(ROOT, 'public/games/hot-potato/host.js')).href);
const { default: ReactionDuelHost } = await import(pathToFileURL(path.join(ROOT, 'public/games/reaction-duel/host.js')).href);
const { default: DrawGuessHost } = await import(pathToFileURL(path.join(ROOT, 'public/games/draw-guess/host.js')).href);
const { default: TriviaChaosHost } = await import(pathToFileURL(path.join(ROOT, 'public/games/trivia-chaos/host.js')).href);
const { default: BumperSoccerHost } = await import(pathToFileURL(path.join(ROOT, 'public/games/bumper-soccer/host.js')).href);

function makeMockWs() {
  const sent = [];
  return {
    readyState: 1,
    sent,
    send(data) {
      sent.push(typeof data === 'string' ? JSON.parse(data) : data);
    },
    close() {
      this.readyState = 3;
    },
  };
}

function makeMockCanvas(w = 1280, h = 720) {
  const ctx = {
    clearRect() {},
    fillRect() {},
    strokeRect() {},
    rect() {},
    clip() {},
    beginPath() {},
    roundRect() {},
    arc() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    fill() {},
    stroke() {},
    fillText() {},
    strokeText() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    createLinearGradient() {
      return { addColorStop() {} };
    },
    createRadialGradient() {
      return { addColorStop() {} };
    },
  };
  return { canvas: { width: w, height: h }, ctx };
}

function makeSpyEngineApi() {
  const calls = {
    reports: [],
    states: [],
    tempos: [],
    engines: [],
    stopEngines: 0,
    victory: 0,
    horns: 0,
    rouletteTicks: 0,
    corrects: 0,
    wrongs: 0,
  };
  return {
    calls,
    api: {
      webglCanvas: null,
      getQualityMode() {
        return 'high';
      },
      sfx: {
        countdown() {},
        boost() {},
        driftSpark() {},
        itemPickup() {},
        jump() {},
        hit() {},
        bombExplode() {},
        dice() {},
        step() {},
        capture() {},
        powerup() {},
        tick() {},
        greenLight() {},
        horn() {
          calls.horns += 1;
        },
        rouletteTick() {
          calls.rouletteTicks += 1;
        },
        correct() {
          calls.corrects += 1;
        },
        wrong() {
          calls.wrongs += 1;
        },
        victory() {
          calls.victory += 1;
        },
        setBgmTempo(m) {
          calls.tempos.push(m);
        },
        updateEngine(s) {
          calls.engines.push(s);
        },
        stopEngine() {
          calls.stopEngines += 1;
        },
      },
      sendToPlayer(slot, payload) {
        calls.states.push({ slot, ...(payload && typeof payload === 'object' ? payload : {}) });
      },
      getLeaderSlot() {
        return 0;
      },
      reportMatchResult(standings) {
        calls.reports.push(standings);
      },
      returnToLobby() {},
    },
  };
}

test('RoomManager handles 20s grace reconnect, leader transfer, and kick', async () => {
  const games = [{ id: 'ludo', name: 'Ludo Party', minPlayers: 1, maxPlayers: 4 }];
  const mockRegistry = {
    listManifests: () => games,
    get: (id) => {
      const m = games.find((g) => g.id === id);
      return m ? { manifest: m, serverHooks: {} } : null;
    },
  };
  const rm = new RoomManager(mockRegistry, { graceMs: 80 });
  const hostWs = makeMockWs();
  const room = rm.createRoom(hostWs, 'http://localhost:3000');

  const p1WsA = makeMockWs();
  const p2Ws = makeMockWs();
  rm.joinRoom(p1WsA, room.id, 'Arif');
  rm.joinRoom(p2Ws, room.id, 'Budi');

  const p1JoinOk = p1WsA.sent.find((m) => m.type === MSG.JOIN_OK);
  assert.ok(p1JoinOk?.reconnectToken);
  assert.equal(p1JoinOk.player.slot, 0);
  assert.equal(p1JoinOk.player.isLeader, true);

  rm.startGame(hostWs);
  rm.relayHostToPlayer(hostWs, { targetSlot: 0, state: { phase: 'PICK_TOKEN', dice: 6 }, vibrateMs: 25 });

  // Disconnect P1 -> PLAYER_OFFLINE without immediate PLAYER_LEFT
  rm.handleDisconnect(p1WsA);
  assert.ok(hostWs.sent.some((m) => m.type === MSG.PLAYER_OFFLINE && m.slot === 0));
  assert.equal(hostWs.sent.some((m) => m.type === MSG.PLAYER_LEFT && m.player?.slot === 0), false);

  // Reconnect P1 with valid token
  const p1WsB = makeMockWs();
  rm.joinRoom(p1WsB, room.id, 'Arif', p1JoinOk.reconnectToken);
  const p1RejoinOk = p1WsB.sent.find((m) => m.type === MSG.JOIN_OK);
  assert.equal(p1RejoinOk.player.slot, 0);
  assert.equal(p1RejoinOk.player.isLeader, true);
  assert.deepEqual(p1RejoinOk.lastHostState, { phase: 'PICK_TOKEN', dice: 6 });
  assert.ok(hostWs.sent.some((m) => m.type === MSG.PLAYER_RECONNECTED && m.player?.slot === 0));

  // Stale socket close must be ignored
  const offBefore = hostWs.sent.filter((m) => m.type === MSG.PLAYER_OFFLINE).length;
  rm.handleDisconnect(p1WsA);
  assert.equal(hostWs.sent.filter((m) => m.type === MSG.PLAYER_OFFLINE).length, offBefore);

  // Transfer leader to P2 (slot 1)
  assert.equal(rm.transferLeader(hostWs, 1), true);
  assert.equal(room.leaderSlot, 1);
  assert.ok(p2Ws.sent.some((m) => m.type === MSG.LEADER_CHANGED && m.leaderSlot === 1));

  // Kick P1 -> notifies P1 with KICKED and emits PLAYER_LEFT
  assert.equal(rm.kickPlayer(hostWs, 0), true);
  assert.ok(p1WsB.sent.some((m) => m.type === MSG.KICKED));
  assert.ok(hostWs.sent.some((m) => m.type === MSG.PLAYER_LEFT && m.player?.slot === 0));

  // Wait beyond grace window when P2 disconnects -> room cleans up cleanly
  rm.handleDisconnect(p2Ws);
  await new Promise((r) => setTimeout(r, 120));
  assert.ok(hostWs.sent.some((m) => m.type === MSG.PLAYER_LEFT && m.player?.slot === 1));
});

test('soundFx headless BGM, engine, horn, roulette, and trivia chimes do not throw', () => {
  soundFx.startBgm('lobby', 1.0);
  soundFx.startBgm('party', 1.0);
  soundFx.startBgm('race', 1.0);
  soundFx.setBgmTempo(1.16);
  soundFx.updateEngine(0.85);
  soundFx.horn();
  soundFx.rouletteTick();
  soundFx.correct();
  soundFx.wrong();
  soundFx.stopEngine();
  soundFx.stopBgm();
  assert.equal(soundFx.toggleMute(), true);
  assert.equal(soundFx.toggleMute(), false);
});

test('Turbo Kart 3D supports 6 longer circuits, kart variants, coins, roulette, horn, and podium', () => {
  const players = [
    { slot: 0, nickname: 'P1', color: '#22d3ee' },
    { slot: 1, nickname: 'P2', color: '#f43f5e' },
  ];
  const { canvas, ctx } = makeMockCanvas();
  const { api, calls } = makeSpyEngineApi();
  const kart = new TurboKartHost(canvas, ctx, players, api);

  for (const variant of ['balanced', 'speedster', 'drifter']) {
    const mesh = kart.createKartMesh(0x22d3ee, variant);
    assert.ok(mesh.userData.bodyRoot);
    assert.ok(mesh.userData.driverGroup);
    assert.ok(mesh.userData.steerWheel);
    assert.ok(Array.isArray(mesh.userData.smokes));
    assert.equal(mesh.userData.wheels.length, 4);
  }

  // Verify all 6 longer circuits load cleanly (>= 1000 units)
  kart.onPlayerAction(0, { kind: 'MENU_SELECT', target: 'QUICK_RACE' });
  for (const tid of ['metro', 'sunset', 'cyber', 'alpine', 'sakura', 'rainbow']) {
    kart.onPlayerAction(0, { kind: 'SET_RULE', key: 'trackId', value: tid });
    assert.equal(kart.activeTrackId, tid);
    assert.equal(kart.trackSamples.length, 360);
    assert.ok(kart.trackLength >= 1000, `${tid} length should be >= 1000`);
  }

  kart.startNewSeries();
  kart.screen = 'RACING';
  assert.equal(kart.coins.length, 21);
  assert.equal(kart.itemBoxes.length, 18);

  const r0 = kart.racers[0];
  r0.lap = kart.rules.laps - 1;
  r0.maxSector = 3;
  r0.lastT = 0.95;
  const s = kart.getTrackSampleAt(0.02);
  r0.x = s.pos.x;
  r0.z = s.pos.z;
  r0.speed = 48;
  kart.update(1 / 60);
  assert.ok(calls.tempos.includes(1.16));
  assert.ok(calls.engines.length > 0);

  // Coin collection + spring suspension
  const c0 = kart.coins[0];
  r0.x = c0.x;
  r0.z = c0.z;
  r0.suspVy = -1.2;
  kart.update(1 / 60);
  assert.equal(r0.coins, 1);
  assert.notEqual(r0.suspY, 0);

  // Item roulette & Horn
  kart.onPlayerAction(0, { kind: 'HORN' });
  assert.equal(calls.horns, 1);
  r0.pendingItem = { id: 'mushroom', icon: '🍄', name: 'TURBO' };
  r0.itemRouletteTimer = 0.05;
  kart.update(0.1);
  assert.equal(r0.item.id, 'mushroom');

  kart.renderGarageHud();
  kart.renderRaceHud();
  kart.finishCurrentRound();
  assert.equal(kart.screen, 'GAME_OVER');
  assert.equal(calls.reports.length, 1);
  kart.renderStandingsOrPodiumHud();
  kart.destroy();
});

test('All competitive party games report match results once on GAME_OVER and reset on rematch', () => {
  const players = [
    { slot: 0, nickname: 'P1', color: '#22d3ee' },
    { slot: 1, nickname: 'P2', color: '#f43f5e' },
  ];

  // Ludo
  {
    const { canvas, ctx } = makeMockCanvas();
    const { api, calls } = makeSpyEngineApi();
    const ludo = new LudoPartyHost(canvas, ctx, players, api);
    ludo.startMatch();
    ludo.seats[0].tokens = ludo.seats[0].tokens.map(() => 56);
    ludo.seats[0].tokens[0] = 55;
    ludo.dice = 1;
    ludo.movingAnim = {
      seatIdx: 0,
      tokenIndex: 0,
      fromStep: 55,
      toStep: 56,
      elapsed: 0.2,
      duration: 0.2,
      chasersBefore: [],
      passedOpponents: [],
    };
    ludo.completeMove();
    assert.equal(ludo.screen, 'GAME_OVER');
    assert.equal(calls.reports.length, 1);
  }

  // Hot Potato
  {
    const { canvas, ctx } = makeMockCanvas();
    const { api, calls } = makeSpyEngineApi();
    const hp = new HotPotatoHost(canvas, ctx, players, api);
    assert.equal(hp.phase, 'MAIN_MENU');
    hp.render();
    hp.onPlayerAction(0, { kind: 'START_MATCH' });
    assert.equal(hp.phase, 'PLAYING');
    hp.finishMatch(hp.players[0]);
    hp.finishMatch(hp.players[0]);
    assert.equal(calls.reports.length, 1);
    hp.onPlayerAction(0, { kind: 'REMATCH' });
    hp.finishMatch(hp.players[1]);
    assert.equal(calls.reports.length, 2);
  }

  // Reaction Duel
  {
    const { canvas, ctx } = makeMockCanvas();
    const { api, calls } = makeSpyEngineApi();
    const rd = new ReactionDuelHost(canvas, ctx, players, api);
    assert.equal(rd.phase, 'MAIN_MENU');
    rd.render();
    rd.onPlayerAction(0, { kind: 'START_MATCH' });
    assert.notEqual(rd.phase, 'MAIN_MENU');
    rd.players[1].score = 500;
    rd.finishMatch();
    assert.equal(calls.reports.length, 1);
    assert.deepEqual(calls.reports[0], [{ slot: 1 }, { slot: 0 }]);
  }

  // Draw Guess
  {
    const { canvas, ctx } = makeMockCanvas();
    const { api, calls } = makeSpyEngineApi();
    const dg = new DrawGuessHost(canvas, ctx, players, api);
    assert.equal(dg.phase, 'MAIN_MENU');
    dg.render();
    dg.onPlayerAction(0, { kind: 'START_MATCH' });
    assert.equal(dg.phase, 'DRAWING');
    dg.onPlayerAction(0, { kind: 'DRAW_STROKE', x0: 0.1, y0: 0.1, x1: 0.5, y1: 0.5, color: '#22d3ee', size: 6 });
    assert.equal(dg.strokes.length, 1);
    dg.submitGuess(1, dg.secretWord);
    assert.ok(dg.players[1].score > 0);
    dg.finishMatch();
    assert.equal(calls.reports.length, 1);
    dg.render();
    dg.onPlayerAction(0, { kind: 'REMATCH' });
    dg.finishMatch();
    assert.equal(calls.reports.length, 2);
  }

  // Trivia Chaos
  {
    const { canvas, ctx } = makeMockCanvas();
    const { api, calls } = makeSpyEngineApi();
    const tc = new TriviaChaosHost(canvas, ctx, players, api);
    assert.equal(tc.phase, 'MAIN_MENU');
    tc.render();
    tc.onPlayerAction(0, { kind: 'START_MATCH' });
    assert.equal(tc.phase, 'QUESTION');
    tc.onPlayerAction(0, { kind: 'ANSWER', choice: tc.question.ans });
    assert.ok(tc.players[0].score > 0);
    tc.finishMatch();
    assert.equal(calls.reports.length, 1);
    tc.render();
    tc.onPlayerAction(0, { kind: 'REMATCH' });
    tc.finishMatch();
    assert.equal(calls.reports.length, 2);
  }

  // Bumper Soccer
  {
    const { canvas, ctx } = makeMockCanvas();
    const { api, calls } = makeSpyEngineApi();
    const bs = new BumperSoccerHost(canvas, ctx, players, api);
    assert.equal(bs.phase, 'MAIN_MENU');
    bs.render();
    bs.onPlayerAction(0, { kind: 'START_MATCH' });
    assert.equal(bs.phase, 'PLAYING');
    bs.scoreGoal(0);
    assert.equal(bs.scores[0], 1);
    bs.finishMatch();
    assert.equal(calls.reports.length, 1);
    bs.render();
    bs.onPlayerAction(0, { kind: 'REMATCH' });
    bs.finishMatch();
    assert.equal(calls.reports.length, 2);
  }
});

test('All 8 games expose 3D Glossy SVG badges and render Opsi B Neo-Arcade MAIN_MENU screens', () => {
  const expectedIds = [
    'turbo-kart',
    'ludo',
    'anti-gravity',
    'hot-potato',
    'reaction-duel',
    'draw-guess',
    'trivia-chaos',
    'bumper-soccer',
  ];

  const { canvas, ctx } = makeMockCanvas();
  const players = [
    { slot: 0, name: 'P1', color: '#ef4444' },
    { slot: 1, name: 'P2', color: '#3b82f6' },
  ];

  for (const gameId of expectedIds) {
    const brand = GAME_BRANDS[gameId];
    assert.ok(brand, `Missing brand for ${gameId}`);
    assert.equal(brand.cards.length, 3);
    const svg = getGameLogoSvg(gameId);
    assert.ok(svg.includes('<svg') && svg.includes('<circle'), `Invalid SVG logo for ${gameId}`);
    renderNeoArcadeTitleScreen(ctx, canvas.width, canvas.height, gameId, {
      players,
      connectedCount: players.length,
      nowMs: 1200,
    });
  }

  const { api, calls } = makeSpyEngineApi();
  const ag = new AntiGravityHost(canvas, ctx, players, api);
  assert.equal(ag.phase, 'MAIN_MENU');
  ag.render();
  ag.onPlayerAction(0, { kind: 'START_MATCH' });
  assert.equal(ag.phase, 'PLAYING');
  ag.update(0.016);
  ag.render();
  assert.ok(calls.states.some((s) => s.phase === 'MAIN_MENU'));
  assert.ok(calls.states.some((s) => s.phase === 'PLAYING'));
});

test('Live server serves 8 games, PWA manifest, and supports WS reconnect/transfer/kick E2E', async () => {
  const PORT = 3497;
  const child = spawn('node', ['src/core/server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Server startup timeout')), 5000);
    child.stdout.on('data', (chunk) => {
      if (String(chunk).includes(`:${PORT}`)) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.stderr.on('data', (chunk) => process.stderr.write(chunk));
  });

  try {
    const health = await fetch(`http://127.0.0.1:${PORT}/health`).then((r) => r.json());
    assert.equal(health.status, 'ok');
    assert.equal(health.games, 8);

    const manifestRes = await fetch(`http://127.0.0.1:${PORT}/manifest.webmanifest`);
    assert.equal(manifestRes.status, 200);
    const manifestJson = await manifestRes.json();
    assert.equal(manifestJson.display, 'standalone');

    const logoRes = await fetch(`http://127.0.0.1:${PORT}/assets/qubalabs_logo.png`);
    assert.equal(logoRes.status, 200);
    assert.ok((logoRes.headers.get('content-type') || '').includes('image/png'));

    const connectWs = () =>
      new Promise((resolve) => {
        const ws = new WebSocket(`ws://127.0.0.1:${PORT}`);
        const queue = [];
        ws.on('message', (data, isBinary) => {
          if (!isBinary) queue.push(JSON.parse(data.toString()));
        });
        ws.nextMsg = (pred, timeoutMs = 3000) =>
          new Promise((res, rej) => {
            const start = Date.now();
            const poll = () => {
              const idx = queue.findIndex(pred);
              if (idx >= 0) return res(queue.splice(idx, 1)[0]);
              if (Date.now() - start > timeoutMs) return rej(new Error('WS msg timeout'));
              setTimeout(poll, 15);
            };
            poll();
          });
        ws.on('open', () => resolve(ws));
      });

    const host = await connectWs();
    host.send(JSON.stringify({ type: MSG.CREATE_ROOM }));
    const created = await host.nextMsg((m) => m.type === MSG.ROOM_CREATED);

    const p1 = await connectWs();
    p1.send(JSON.stringify({ type: MSG.JOIN_ROOM, roomId: created.roomId, nickname: 'Alice' }));
    const join1 = await p1.nextMsg((m) => m.type === MSG.JOIN_OK);
    await host.nextMsg((m) => m.type === MSG.PLAYER_JOINED);

    const p2 = await connectWs();
    p2.send(JSON.stringify({ type: MSG.JOIN_ROOM, roomId: created.roomId, nickname: 'Bob' }));
    await p2.nextMsg((m) => m.type === MSG.JOIN_OK);
    await host.nextMsg((m) => m.type === MSG.PLAYER_JOINED);

    host.send(JSON.stringify({ type: MSG.START_GAME }));
    await host.nextMsg((m) => m.type === MSG.GAME_STARTED);
    await p1.nextMsg((m) => m.type === MSG.GAME_STARTED);

    host.send(JSON.stringify({ type: MSG.HOST_TO_PLAYER, targetSlot: 0, state: { phase: 'ROLL', hint: 'E2E' } }));
    await p1.nextMsg((m) => m.type === MSG.HOST_STATE);

    p1.close();
    const offlineMsg = await host.nextMsg((m) => m.type === MSG.PLAYER_OFFLINE);
    assert.equal(offlineMsg.slot, 0);

    const p1b = await connectWs();
    p1b.send(
      JSON.stringify({
        type: MSG.JOIN_ROOM,
        roomId: created.roomId,
        nickname: 'Alice',
        reconnectToken: join1.reconnectToken,
      })
    );
    const rejoin = await p1b.nextMsg((m) => m.type === MSG.JOIN_OK);
    assert.deepEqual(rejoin.lastHostState, { phase: 'ROLL', hint: 'E2E' });
    await host.nextMsg((m) => m.type === MSG.PLAYER_RECONNECTED);

    host.send(JSON.stringify({ type: MSG.TRANSFER_LEADER, targetSlot: 1 }));
    const leaderP2 = await p2.nextMsg((m) => m.type === MSG.LEADER_CHANGED);
    assert.equal(leaderP2.leaderSlot, 1);

    host.send(JSON.stringify({ type: MSG.KICK_PLAYER, targetSlot: 0 }));
    await p1b.nextMsg((m) => m.type === MSG.KICKED);
    const leftMsg = await host.nextMsg((m) => m.type === MSG.PLAYER_LEFT);
    assert.equal(leftMsg.player.slot, 0);

    host.close();
    p2.close();
    p1b.close();
  } finally {
    child.kill('SIGTERM');
  }
});
