import * as THREE from '/vendor/three/three.module.js';
import { ACTION } from '/shared/protocol.js';

const SEAT_COLORS = [
  { name: 'Biru', hex: '#22d3ee', int: 0x22d3ee },
  { name: 'Merah', hex: '#f43f5e', int: 0xf43f5e },
  { name: 'Hijau', hex: '#a3e635', int: 0xa3e635 },
  { name: 'Kuning', hex: '#facc15', int: 0xfacc15 },
];

const KART_STATS = {
  balanced: { label: 'Balanced', maxSpeed: 42, accel: 26, turn: 2.35 },
  speedster: { label: 'Speedster', maxSpeed: 46, accel: 23, turn: 2.05 },
  drifter: { label: 'Drifter', maxSpeed: 39.5, accel: 30, turn: 2.75 },
};

const CC_MULTIPLIER = {
  '100cc': 0.84,
  '150cc': 1.0,
  '200cc': 1.2,
};

const ITEM_DEFS = {
  mushroom: { id: 'mushroom', icon: '🍄', name: 'TURBO BOOST' },
  banana: { id: 'banana', icon: '🍌', name: 'PISANG' },
  rocket: { id: 'rocket', icon: '🚀', name: 'ROKET' },
  shield: { id: 'shield', icon: '🛡️', name: 'PERISAI' },
  blueShell: { id: 'blueShell', icon: '🔵', name: 'BLUE SHELL' },
  shockwave: { id: 'shockwave', icon: '⚡', name: 'SHOCKWAVE' },
};

const TRACK_DEFS = {
  metro: {
    id: 'metro',
    name: '🏙️ Metro Grand Prix',
    lengthLabel: '1.25 km',
    tagline: 'Kota Neon • Chicane Ganda',
    skyColor: 0x38bdf8,
    fogColor: 0x7dd3fc,
    groundColor: 0x15803d,
    roadColor: 0x1e293b,
    roadTint: 0x334155,
    curbA: 0xef4444,
    curbB: 0xffffff,
    boostColor: 0x22d3ee,
    propType: 'building',
    roadWidth: 17,
    points: [
      [0, 0, -155], [85, 0, -155], [160, 0, -125], [185, 0, -60],
      [145, 0, -5], [180, 0, 58], [150, 0, 125], [75, 0, 152],
      [10, 0, 112], [-45, 0, 152], [-125, 0, 140], [-178, 0, 88],
      [-142, 0, 24], [-185, 0, -38], [-162, 0, -108], [-95, 0, -155],
    ],
    boostTs: [0.12, 0.39, 0.64, 0.87],
    rampTs: [0.24, 0.54, 0.78],
    itemTs: [0.08, 0.27, 0.46, 0.61, 0.75, 0.91],
    coinTs: [0.05, 0.19, 0.34, 0.49, 0.67, 0.81, 0.94],
  },
  sunset: {
    id: 'sunset',
    name: '🌴 Sunset Archipelago',
    lengthLabel: '1.36 km',
    tagline: 'Pulau Tropis • Tikungan Pantai',
    skyColor: 0xfb923c,
    fogColor: 0xfdba74,
    groundColor: 0xeab308,
    roadColor: 0x334155,
    roadTint: 0x475569,
    curbA: 0xf97316,
    curbB: 0xfef3c7,
    boostColor: 0x2dd4bf,
    propType: 'palm',
    roadWidth: 18,
    points: [
      [0, 0, -162], [92, 0, -162], [174, 0, -120], [194, 0, -44],
      [122, 0, -4], [190, 0, 52], [166, 0, 130], [88, 0, 162],
      [8, 0, 136], [-64, 0, 162], [-152, 0, 134], [-192, 0, 62],
      [-138, 0, 4], [-188, 0, -58], [-156, 0, -130], [-84, 0, -162],
    ],
    boostTs: [0.14, 0.41, 0.66, 0.89],
    rampTs: [0.26, 0.56, 0.81],
    itemTs: [0.09, 0.28, 0.45, 0.62, 0.77, 0.92],
    coinTs: [0.06, 0.2, 0.35, 0.51, 0.68, 0.83, 0.95],
  },
  cyber: {
    id: 'cyber',
    name: '🌋 Cyber Neon Canyon',
    lengthLabel: '1.51 km',
    tagline: 'Ngarai Laser • Zig-Zag Ekstrem',
    skyColor: 0x090d16,
    fogColor: 0x2e1065,
    groundColor: 0x1e1b4b,
    roadColor: 0x0f172a,
    roadTint: 0x1e293b,
    curbA: 0xe879f9,
    curbB: 0x22d3ee,
    boostColor: 0xf43f5e,
    propType: 'pylon',
    roadWidth: 16,
    points: [
      [0, 0, -168], [105, 0, -168], [188, 0, -118], [176, 0, -42],
      [102, 0, -10], [184, 0, 48], [168, 0, 132], [86, 0, 168],
      [12, 0, 102], [-66, 0, 168], [-164, 0, 136], [-192, 0, 54],
      [-108, 0, 4], [-190, 0, -56], [-166, 0, -134], [-94, 0, -168],
    ],
    boostTs: [0.11, 0.36, 0.6, 0.85],
    rampTs: [0.23, 0.52, 0.76],
    itemTs: [0.08, 0.25, 0.44, 0.62, 0.78, 0.91],
    coinTs: [0.05, 0.18, 0.33, 0.49, 0.66, 0.81, 0.94],
  },
  alpine: {
    id: 'alpine',
    name: '❄️ Alpine Snow Peak',
    lengthLabel: '1.41 km',
    tagline: 'Lembah Salju • Hairpin Cepat',
    skyColor: 0x7dd3fc,
    fogColor: 0xbae6fd,
    groundColor: 0xe2e8f0,
    roadColor: 0x334155,
    roadTint: 0x475569,
    curbA: 0x0284c7,
    curbB: 0xf8fafc,
    boostColor: 0x38bdf8,
    propType: 'snow',
    roadWidth: 17,
    points: [
      [0, 0, -160], [96, 0, -160], [180, 0, -128], [196, 0, -52],
      [134, 0, 10], [190, 0, 82], [136, 0, 152], [44, 0, 158],
      [-18, 0, 96], [-88, 0, 156], [-174, 0, 126], [-192, 0, 44],
      [-124, 0, -14], [-184, 0, -78], [-146, 0, -142], [-76, 0, -160],
    ],
    boostTs: [0.13, 0.38, 0.65, 0.88],
    rampTs: [0.25, 0.55, 0.79],
    itemTs: [0.08, 0.27, 0.46, 0.61, 0.76, 0.91],
    coinTs: [0.05, 0.19, 0.34, 0.5, 0.67, 0.82, 0.95],
  },
  sakura: {
    id: 'sakura',
    name: '🌸 Sakura Temple',
    lengthLabel: '1.44 km',
    tagline: 'Kuil Merah • Gerbang Torii',
    skyColor: 0xfda4af,
    fogColor: 0xfecdd3,
    groundColor: 0x166534,
    roadColor: 0x3f3f46,
    roadTint: 0x52525b,
    curbA: 0xe11d48,
    curbB: 0xfff1f2,
    boostColor: 0xf472b6,
    propType: 'sakura',
    roadWidth: 17,
    points: [
      [0, 0, -165], [100, 0, -165], [182, 0, -124], [195, 0, -40],
      [126, 0, 8], [86, 0, 62], [168, 0, 108], [138, 0, 165],
      [48, 0, 162], [-24, 0, 114], [-98, 0, 160], [-176, 0, 118],
      [-188, 0, 32], [-128, 0, -24], [-182, 0, -92], [-116, 0, -165],
    ],
    boostTs: [0.12, 0.37, 0.63, 0.86],
    rampTs: [0.24, 0.53, 0.77],
    itemTs: [0.08, 0.26, 0.44, 0.6, 0.75, 0.91],
    coinTs: [0.05, 0.18, 0.33, 0.49, 0.66, 0.81, 0.94],
  },
  rainbow: {
    id: 'rainbow',
    name: '🌈 Cosmic Rainbow',
    lengthLabel: '1.49 km',
    tagline: 'Luar Angkasa • Super Panjang',
    skyColor: 0x050816,
    fogColor: 0x0f172a,
    groundColor: 0x020617,
    roadColor: 0x1e293b,
    roadTint: 0xffffff,
    curbA: 0xe879f9,
    curbB: 0xfacc15,
    boostColor: 0x22d3ee,
    propType: 'rainbow',
    roadWidth: 17,
    points: [
      [0, 0, -176], [115, 0, -176], [198, 0, -126], [208, 0, -38],
      [148, 0, 36], [198, 0, 112], [142, 0, 174], [52, 0, 154],
      [0, 0, 96], [-56, 0, 158], [-148, 0, 172], [-204, 0, 104],
      [-156, 0, 26], [-206, 0, -54], [-174, 0, -138], [-98, 0, -176],
    ],
    boostTs: [0.11, 0.35, 0.59, 0.84],
    rampTs: [0.22, 0.49, 0.74],
    itemTs: [0.08, 0.27, 0.45, 0.62, 0.78, 0.91],
    coinTs: [0.05, 0.19, 0.33, 0.48, 0.65, 0.8, 0.94],
  },
};

const TRACK_IDS = ['metro', 'sunset', 'cyber', 'alpine', 'sakura', 'rainbow'];

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function createQuestionTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#facc15';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 10;
  g.strokeRect(5, 5, 118, 118);
  g.fillStyle = '#0f172a';
  g.font = '900 84px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('?', 64, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheckerTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 32;
  const g = c.getContext('2d');
  const sq = 16;
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#090d16';
      g.fillRect(x * sq, y * sq, sq, sq);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAsphaltTexture(baseHex = '#cbd5e1') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 240; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.16)';
    g.fillRect((i * 37) % 128, (i * 53) % 128, 3, 3);
  }
  // Subtle shoulder lines
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.fillRect(4, 0, 3, 128);
  g.fillRect(121, 0, 3, 128);
  // Crisp dashed center lane line
  g.fillStyle = 'rgba(248, 250, 252, 0.78)';
  g.fillRect(61, 14, 6, 44);
  g.fillRect(61, 78, 6, 44);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRainbowRoadTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  const bands = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#22d3ee', '#818cf8', '#e879f9'];
  const bw = 256 / bands.length;
  bands.forEach((col, i) => {
    g.fillStyle = col;
    g.fillRect(i * bw, 0, bw + 1, 128);
  });
  g.fillStyle = 'rgba(9, 13, 22, 0.48)';
  g.fillRect(16, 0, 224, 128);
  g.fillStyle = 'rgba(255, 255, 255, 0.85)';
  g.fillRect(124, 14, 8, 44);
  g.fillRect(124, 78, 8, 44);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.fillRect((i * 53) % 240 + 8, (i * 37) % 128, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWindowTexture(accent = '#38bdf8') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#0f172a';
  g.fillRect(0, 0, 64, 128);
  for (let y = 8; y < 120; y += 14) {
    for (let x = 8; x < 56; x += 14) {
      const lit = ((x * 7 + y * 13) % 5) !== 0;
      g.fillStyle = lit ? ((x + y) % 28 === 0 ? '#fde047' : accent) : '#1e293b';
      g.fillRect(x, y, 9, 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBillboardTexture(label, bg = '#0f172a', fg = '#fbbf24') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = fg;
  g.lineWidth = 6;
  g.strokeRect(4, 4, 248, 56);
  g.fillStyle = fg;
  g.font = '900 30px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChevronTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#0f172a';
  g.fillRect(0, 0, 128, 64);
  g.strokeStyle = '#fbbf24';
  g.lineWidth = 10;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const cx of [36, 82]) {
    g.beginPath();
    g.moveTo(cx - 14, 14);
    g.lineTo(cx + 12, 32);
    g.lineTo(cx - 14, 50);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let _sharedKartGeo = null;
function getSharedKartGeometries() {
  if (_sharedKartGeo) return _sharedKartGeo;

  // Sculpted tapered pipe-frame hull profile (extruded smoothly)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.82, -1.65);
  hullShape.lineTo(0.82, -1.65);
  hullShape.lineTo(0.95, -0.35);
  hullShape.lineTo(0.76, 1.35);
  hullShape.quadraticCurveTo(0.45, 2.15, 0, 2.25);
  hullShape.quadraticCurveTo(-0.45, 2.15, -0.76, 1.35);
  hullShape.lineTo(-0.95, -0.35);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  hullGeo.rotateX(Math.PI / 2);

  const railGeo = new THREE.CylinderGeometry(0.11, 0.11, 3.35, 8);
  railGeo.rotateX(Math.PI / 2);

  const bumperGeo = new THREE.CylinderGeometry(0.12, 0.12, 2.0, 10);
  bumperGeo.rotateZ(Math.PI / 2);

  const suspArmGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.3, 8);
  suspArmGeo.rotateZ(Math.PI / 2);

  const wheelFrontGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.44, 14);
  wheelFrontGeo.rotateZ(Math.PI / 2);

  const wheelRearGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.62, 16);
  wheelRearGeo.rotateZ(Math.PI / 2);

  const rimFrontGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.47, 10);
  rimFrontGeo.rotateZ(Math.PI / 2);

  const rimRearGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.65, 12);
  rimRearGeo.rotateZ(Math.PI / 2);

  const pipeShaftGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.72, 10);
  pipeShaftGeo.rotateX(Math.PI / 2);

  const trumpetGeo = new THREE.CylinderGeometry(0.26, 0.14, 0.34, 14, 1, true);
  trumpetGeo.rotateX(Math.PI / 2);

  const exhaustRimGeo = new THREE.TorusGeometry(0.25, 0.045, 8, 16);

  const flameGeo = new THREE.ConeGeometry(0.28, 1.35, 8);
  flameGeo.rotateX(-Math.PI / 2);

  const sparkGeo = new THREE.OctahedronGeometry(0.38, 0);

  const coinGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.18, 16);
  coinGeo.rotateX(Math.PI / 2);

  _sharedKartGeo = {
    hullGeo,
    railGeo,
    bumperGeo,
    suspArmGeo,
    wheelFrontGeo,
    wheelRearGeo,
    rimFrontGeo,
    rimRearGeo,
    pipeShaftGeo,
    trumpetGeo,
    exhaustRimGeo,
    flameGeo,
    sparkGeo,
    coinGeo,
    engineBlockGeo: new THREE.BoxGeometry(0.84, 0.56, 0.85),
    diffuserGeo: new THREE.BoxGeometry(1.18, 0.36, 0.48),
    seatBackGeo: new THREE.BoxGeometry(0.88, 0.58, 0.2),
    steerWheelGeo: new THREE.TorusGeometry(0.24, 0.045, 8, 14),
    steerColGeo: new THREE.CylinderGeometry(0.045, 0.055, 0.65, 8),
    torsoGeo: new THREE.CylinderGeometry(0.36, 0.44, 0.68, 12),
    armGeo: new THREE.CylinderGeometry(0.11, 0.1, 0.68, 8),
    headGeo: new THREE.SphereGeometry(0.46, 16, 14),
    capDomeGeo: new THREE.SphereGeometry(0.49, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    capBrimGeo: new THREE.CylinderGeometry(0.48, 0.52, 0.08, 12, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
    balGeo: new THREE.SphereGeometry(0.45, 10, 8),
    shieldGeo: new THREE.SphereGeometry(2.55, 18, 14),
    sidepodGeo: new THREE.BoxGeometry(0.36, 0.34, 1.85),
    wingPostGeo: new THREE.BoxGeometry(0.14, 0.52, 0.32),
    wingTopGeo: new THREE.BoxGeometry(2.35, 0.14, 0.56),
    hoverRingGeo: new THREE.TorusGeometry(0.58, 0.075, 8, 18),
    smokeGeo: new THREE.SphereGeometry(0.32, 8, 8),
  };
  return _sharedKartGeo;
}

export default class TurboKart3DHost {
  constructor(canvas, ctx, initialPlayers, engineApi) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
    this.engineApi = engineApi || {};
    this.webglCanvas = this.engineApi.webglCanvas || null;

    this.animTime = 0;
    this.screen = 'MAIN_MENU'; // MAIN_MENU | RULES | GARAGE_SETUP | COUNTDOWN | RACING | ROUND_STANDINGS | GAME_OVER
    this.raceMode = 'quick'; // quick | tournament

    // Customizable Rules (for Quick Race & Tournament)
    this.rules = {
      trackId: 'metro',
      rounds: 3,
      trackOrder: 'sequential', // sequential | random
      laps: 3,
      speedClass: '150cc', // 100cc | 150cc | 200cc
      itemRule: 'chaos', // chaos | turbo | none
      scoringRule: 'standard', // standard (10-6-4-2) | winner (15-5-2-0)
      fastestLapBonus: true,
      fillBots: true,
    };

    // Human roster (up to 4)
    this.humans = new Map();
    const sorted = [...(initialPlayers || [])].sort((a, b) => a.slot - b.slot);
    sorted.forEach((p, idx) => {
      if (idx < 4) {
        this.humans.set(p.slot, {
          slot: p.slot,
          nickname: p.nickname,
          seatIdx: idx,
          ready: false,
          kartType: 'balanced',
          avatar: ['🏎️', '🐱', '🦊', '👑'][idx % 4],
        });
      }
    });

    // Tournament state
    this.tourneySchedule = [];
    this.currentRoundIdx = 0;
    this.tourneyPoints = [0, 0, 0, 0];
    this.lastRoundSummary = [];
    this.lastFastestSeat = null;

    // Race entities
    this.racers = [];
    this.slotToSeat = new Map();
    this.itemBoxes = [];
    this.coins = [];
    this.bananas = [];
    this.rockets = [];
    this.blueShells = [];
    this.ramps = [];
    this.startLights = [];
    this.arenaRadius = 46;
    this.countdownTimer = 0;
    this.lastCountdownStep = 4;
    this.raceTime = 0;
    this.finishGraceTimer = 0;
    this.hudSyncAccum = 0;
    this.shakeTimer = 0;
    this.shockwaveFlash = 0;
    this.confetti = [];
    this.ticker = '';
    this.finalLapTempoSet = false;
    this._reportedMatchResult = false;

    // Emotes & Reaction prompts
    this.slotEmotes = new Map();
    this.seatEmotes = new Map(); // seatIdx -> { emoji, timer }
    this.reactionPrompts = new Map();
    this.reactionSeq = 1;

    // Track spline cache
    this.activeTrackId = 'metro';
    this.spline = null;
    this.trackSamples = [];
    this.trackLength = 0;
    this.trackBounds = { minX: -200, maxX: 200, minZ: -175, maxZ: 175 };

    // Three.js WebGL objects
    this.renderer = null;
    this.scene = null;
    this.worldGroup = null;
    this.entityGroup = null;
    this.garageScene = null;
    this.garageKartMesh = null;
    this.garageKartType = 'balanced';
    this.garageCamera = null;
    this.podiumScene = null;
    this.podiumCamera = null;
    this.podiumKarts = [];
    this.cameras = [];
    this.animatedScenery = [];
    this.questionTex = createQuestionTexture();
    this.checkerTex = createCheckerTexture();
    this.asphaltTex = createAsphaltTexture();
    this.rainbowTex = createRainbowRoadTexture();
    this.windowTexCyan = createWindowTexture('#38bdf8');
    this.windowTexWarm = createWindowTexture('#fde047');
    this.chevronTex = createChevronTexture();
    this.billboardTexs = [
      createBillboardTexture('TURBO KART 3D', '#0f172a', '#fbbf24'),
      createBillboardTexture('HOLD DRIFT!', '#3b0764', '#e879f9'),
      createBillboardTexture('NITRO BOOST >>', '#083344', '#22d3ee'),
    ];

    this.initThree();
    this.loadTrack(this.rules.trackId);
    this.syncAllPhones();
  }

  onQualityChanged(mode) {
    if (!this.renderer) return;
    this.renderer.setPixelRatio(mode === 'lite' ? 0.72 : 1);
  }

  initThree() {
    if (!this.webglCanvas || typeof window === 'undefined') return;
    const isLite = this.engineApi?.getQualityMode?.() === 'lite';
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.webglCanvas,
        antialias: !isLite,
        powerPreference: 'high-performance',
      });
      this.renderer.setSize(this.width, this.height, false);
      this.renderer.setPixelRatio(isLite ? 0.72 : 1);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch (err) {
      console.warn('[TurboKart3D] WebGL unavailable:', err.message);
      this.renderer = null;
      return;
    }

    // Main Race Scene
    this.scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, 1.15);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(60, 120, 40);
    this.scene.add(sun);

    this.worldGroup = new THREE.Group();
    this.entityGroup = new THREE.Group();
    this.scene.add(this.worldGroup, this.entityGroup);

    // 4 Chase Cameras for adaptive 1P / 2P / 4P split-screen
    for (let i = 0; i < 4; i++) {
      this.cameras.push(new THREE.PerspectiveCamera(65, 16 / 9, 0.5, 950));
    }

    // Dedicated 3D Showroom Garage Scene
    this.garageScene = new THREE.Scene();
    this.garageScene.background = new THREE.Color(0x13112b);
    this.garageScene.add(new THREE.HemisphereLight(0xffffff, 0x1e1b4b, 1.3));
    const gSpot = new THREE.DirectionalLight(0xffffff, 1.4);
    gSpot.position.set(8, 12, 10);
    this.garageScene.add(gSpot);

    // Turntable pedestal
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.7, 0.5, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.3 })
    );
    ped.position.set(0, -0.35, 0);
    this.garageScene.add(ped);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.3, 0.1, 12, 48),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, -0.08, 0);
    this.garageScene.add(ring);
    this.garageRing = ring;

    this.garageKartType = 'balanced';
    this.garageKartMesh = this.createKartMesh(SEAT_COLORS[0].int, this.garageKartType);
    this.garageScene.add(this.garageKartMesh);

    this.garageCamera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 100);
    this.garageCamera.position.set(2.8, 3.6, 8.8);
    this.garageCamera.lookAt(1.6, 0.7, 0);

    // Dedicated 3D Victory Podium Scene
    this.podiumScene = new THREE.Scene();
    this.podiumScene.background = new THREE.Color(0x0b1120);
    this.podiumScene.add(new THREE.HemisphereLight(0xffffff, 0x1e293b, 1.35));
    const pSpot = new THREE.DirectionalLight(0xfef08a, 1.5);
    pSpot.position.set(6, 14, 10);
    this.podiumScene.add(pSpot);
    this.podiumCamera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 100);
    this.podiumCamera.position.set(0, 5.2, 13.5);
    this.podiumCamera.lookAt(0, 2.0, 0);
  }

  createKartMesh(colorInt, kartType = 'balanced') {
    const geo = getSharedKartGeometries();
    const group = new THREE.Group();
    const bodyRoot = new THREE.Group(); // Spring-suspended body + driver
    group.add(bodyRoot);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: colorInt,
      roughness: 0.28,
      metalness: 0.22,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.72 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.26, metalness: 0.75 });
    const overallsMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 });
    const engineMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
    const coilMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.4 });
    const hoverMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

    // Sculpted Pipe-Frame Chassis Hull
    const hull = new THREE.Mesh(geo.hullGeo, bodyMat);
    hull.position.set(0, 0.76, 0);
    bodyRoot.add(hull);

    // Speedster Variant: GT Aerodynamic Sidepods & Rear Twin Wing Spoiler
    if (kartType === 'speedster') {
      for (const side of [-1, 1]) {
        const pod = new THREE.Mesh(geo.sidepodGeo, bodyMat);
        pod.position.set(side * 1.06, 0.58, 0.05);
        const post = new THREE.Mesh(geo.wingPostGeo, darkMat);
        post.position.set(side * 0.74, 1.32, -1.62);
        bodyRoot.add(pod, post);
      }
      const wingTop = new THREE.Mesh(geo.wingTopGeo, bodyMat);
      wingTop.position.set(0, 1.62, -1.64);
      const brakeLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.14, 0.12),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      );
      brakeLed.position.set(0, 0.68, -1.94);
      bodyRoot.add(wingTop, brakeLed);
    }

    // Side Tubular Roll Rails & Front Chrome Bumper Bar
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(geo.railGeo, chromeMat);
      rail.position.set(side * 1.0, 0.52, 0.05);
      bodyRoot.add(rail);

      const suspFront = new THREE.Mesh(geo.suspArmGeo, engineMat);
      suspFront.position.set(side * 0.68, 0.48, 1.28);
      const suspRear = new THREE.Mesh(geo.suspArmGeo, engineMat);
      suspRear.position.set(side * 0.72, 0.54, -1.24);
      bodyRoot.add(suspFront, suspRear);
    }

    const frontBumper = new THREE.Mesh(geo.bumperGeo, chromeMat);
    frontBumper.position.set(0, 0.46, 2.32);
    bodyRoot.add(frontBumper);

    // Rear Blue Diffuser & V-Twin Engine Block (visible from chase cam!)
    const diffuser = new THREE.Mesh(geo.diffuserGeo, overallsMat);
    diffuser.position.set(0, 0.44, -1.68);
    const engineBlock = new THREE.Mesh(geo.engineBlockGeo, engineMat);
    engineBlock.position.set(0, 0.92, -1.36);
    const engineCoil = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.48), coilMat);
    engineCoil.position.set(0, 1.05, -1.56);
    const seatBack = new THREE.Mesh(geo.seatBackGeo, darkMat);
    seatBack.position.set(0, 1.08, -0.78);
    seatBack.rotation.x = -0.18;
    bodyRoot.add(diffuser, engineBlock, engineCoil, seatBack);

    // Dual Angled Gold Trumpet Exhausts (MK8 signature rear silhouette)
    const flames = [];
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (const side of [-1, 1]) {
      const exGroup = new THREE.Group();
      exGroup.position.set(side * 0.62, 1.06, -1.52);
      exGroup.rotation.x = -0.34;
      exGroup.rotation.y = side * 0.24;

      const shaft = new THREE.Mesh(geo.pipeShaftGeo, engineMat);
      shaft.position.z = -0.15;
      const bell = new THREE.Mesh(geo.trumpetGeo, goldMat);
      bell.position.z = -0.62;
      const lip = new THREE.Mesh(geo.exhaustRimGeo, goldMat);
      lip.position.z = -0.78;
      const bore = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12), darkMat);
      bore.rotation.y = Math.PI;
      bore.position.z = -0.77;

      const flame = new THREE.Mesh(geo.flameGeo, flameMat);
      flame.position.set(0, 0, -1.35);
      flame.visible = false;
      flames.push(flame);

      exGroup.add(shaft, bell, lip, bore, flame);
      bodyRoot.add(exGroup);
    }

    // Steering Column & Interactive Steering Wheel
    const steerCol = new THREE.Mesh(geo.steerColGeo, chromeMat);
    steerCol.position.set(0, 1.05, 0.66);
    steerCol.rotation.x = -0.55;
    const steerWheel = new THREE.Group();
    steerWheel.position.set(0, 1.28, 0.48);
    steerWheel.rotation.x = -0.45;
    const steerRim = new THREE.Mesh(geo.steerWheelGeo, darkMat);
    const steerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), bodyMat);
    steerHub.rotation.x = Math.PI / 2;
    steerWheel.add(steerRim, steerHub);
    bodyRoot.add(steerCol, steerWheel);

    // Leaning Driver Group (overalls, jersey, reaching arms, head + sporty racing cap)
    const driverGroup = new THREE.Group();
    driverGroup.position.set(0, 0.92, -0.24);
    const torso = new THREE.Mesh(geo.torsoGeo, overallsMat);
    torso.position.y = 0.36;
    const jersey = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.3, 12), bodyMat);
    jersey.position.y = 0.56;

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(geo.armGeo, bodyMat);
      arm.position.set(side * 0.34, 0.56, 0.34);
      arm.rotation.x = 1.05;
      arm.rotation.z = side * 0.28;
      driverGroup.add(arm);
    }

    const head = new THREE.Mesh(geo.headGeo, skinMat);
    head.position.set(0, 1.06, 0.02);
    const capDome = new THREE.Mesh(geo.capDomeGeo, bodyMat);
    capDome.position.set(0, 1.12, 0.02);
    const capBrim = new THREE.Mesh(geo.capBrimGeo, bodyMat);
    capBrim.position.set(0, 1.14, 0.14);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.22), darkMat);
    hairBack.position.set(0, 0.96, -0.34);
    driverGroup.add(torso, jersey, head, capDome, capBrim, hairBack);
    bodyRoot.add(driverGroup);

    // 4 Ground-Hugging Wide Wheels with Colored Alloy Rims (+ Hover Rings for Drifter)
    const wheelPositions = [
      [-1.18, 0.44, 1.28, false, -1],
      [1.18, 0.44, 1.28, false, 1],
      [-1.32, 0.56, -1.24, true, -1],
      [1.32, 0.56, -1.24, true, 1],
    ];
    const wheels = [];
    for (const [wx, wy, wz, isRear, side] of wheelPositions) {
      const wPivot = new THREE.Group();
      wPivot.rotation.order = 'YXZ';
      wPivot.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(isRear ? geo.wheelRearGeo : geo.wheelFrontGeo, darkMat);
      const rim = new THREE.Mesh(isRear ? geo.rimRearGeo : geo.rimFrontGeo, bodyMat);
      wPivot.add(tire, rim);
      if (kartType === 'drifter') {
        wPivot.rotation.z = side * 0.28;
        const hRing = new THREE.Mesh(geo.hoverRingGeo, hoverMat);
        hRing.rotation.y = Math.PI / 2;
        hRing.position.x = side * (isRear ? 0.28 : 0.2);
        wPivot.add(hRing);
      }
      group.add(wPivot);
      wheels.push(wPivot);
    }

    // Drift Tire Sparks (rear left & right)
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const sparkL = new THREE.Mesh(geo.sparkGeo, sparkMat);
    sparkL.position.set(-1.44, 0.35, -1.78);
    sparkL.visible = false;
    const sparkR = new THREE.Mesh(geo.sparkGeo, sparkMat);
    sparkR.position.set(1.44, 0.35, -1.78);
    sparkR.visible = false;
    group.add(sparkL, sparkR);

    // Drift Smoke Puffs (rear left & right)
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.55 });
    const smokeL = new THREE.Mesh(geo.smokeGeo, smokeMat);
    smokeL.position.set(-1.35, 0.48, -2.05);
    smokeL.visible = false;
    const smokeR = new THREE.Mesh(geo.smokeGeo, smokeMat);
    smokeR.position.set(1.35, 0.48, -2.05);
    smokeR.visible = false;
    group.add(smokeL, smokeR);

    // 3 Bumper Arena Balloons above driver cap
    const balloons = [];
    const balMat = new THREE.MeshStandardMaterial({ color: colorInt, emissive: colorInt, emissiveIntensity: 0.35 });
    for (let b = 0; b < 3; b++) {
      const bm = new THREE.Mesh(geo.balGeo, balMat);
      bm.position.set((b - 1) * 0.85, 3.25 + (b === 1 ? 0.35 : 0), -0.6);
      bm.visible = false;
      bodyRoot.add(bm);
      balloons.push(bm);
    }

    // Translucent Shield Bubble
    const shield = new THREE.Mesh(
      geo.shieldGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, wireframe: true })
    );
    shield.position.set(0, 1.1, 0);
    shield.visible = false;
    bodyRoot.add(shield);

    group.userData = {
      bodyMat,
      bodyRoot,
      driverGroup,
      steerWheel,
      wheels,
      flames,
      flameMat,
      sparks: [sparkL, sparkR],
      sparkMat,
      smokes: [smokeL, smokeR],
      balloons,
      shield,
    };
    return group;
  }

  loadTrack(trackId) {
    const def = TRACK_DEFS[trackId] || TRACK_DEFS.metro;
    this.activeTrackId = def.id;

    // Build smooth closed 3D spline
    const pts = def.points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    this.spline = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.45);
    this.trackLength = Math.round(this.spline.getLength());

    // Sample 360 evenly spaced points for ultra-fast nearest-track queries & AI on long circuits
    this.trackSamples = [];
    const sampleCount = 360;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < sampleCount; i++) {
      const t = i / sampleCount;
      const pos = this.spline.getPointAt(t);
      const tangent = this.spline.getTangentAt(t).normalize();
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      this.trackSamples.push({ t, pos, tangent, right });
      if (pos.x < minX) minX = pos.x;
      if (pos.x > maxX) maxX = pos.x;
      if (pos.z < minZ) minZ = pos.z;
      if (pos.z > maxZ) maxZ = pos.z;
    }
    this.trackBounds = { minX, maxX, minZ, maxZ };

    if (!this.scene || !this.worldGroup) return;

    // Clear previous 3D world geometry
    this.animatedScenery = [];
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }

    this.scene.background = new THREE.Color(def.skyColor);
    this.scene.fog = new THREE.Fog(def.fogColor, 220, 720);

    // Ground Plane (or Deep Space Void for Cosmic Rainbow)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, 1400),
      new THREE.MeshLambertMaterial({ color: def.groundColor })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = def.id === 'rainbow' ? -36 : -0.08;
    this.worldGroup.add(ground);

    // Ocean ring for Sunset Archipelago
    if (def.id === 'sunset') {
      const sea = new THREE.Mesh(
        new THREE.RingGeometry(240, 700, 56),
        new THREE.MeshLambertMaterial({ color: 0x0284c7 })
      );
      sea.rotation.x = -Math.PI / 2;
      sea.position.y = -0.02;
      this.worldGroup.add(sea);
    }

    // Build Textured Ribbon Road + Left/Right Curbs along spline
    const halfW = def.roadWidth / 2;
    const curbW = 1.65;
    const roadVerts = [];
    const roadUvs = [];
    const curbAVerts = [];
    const curbBVerts = [];
    const tileRepeats = Math.max(24, Math.round(this.trackLength / 10));

    for (let i = 0; i < sampleCount; i++) {
      const s0 = this.trackSamples[i];
      const s1 = this.trackSamples[(i + 1) % sampleCount];

      const pushQuad = (arr, a, b, c, d) => {
        arr.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
        arr.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
      };

      const l0 = s0.pos.clone().addScaledVector(s0.right, -halfW);
      const r0 = s0.pos.clone().addScaledVector(s0.right, halfW);
      const l1 = s1.pos.clone().addScaledVector(s1.right, -halfW);
      const r1 = s1.pos.clone().addScaledVector(s1.right, halfW);
      l0.y = r0.y = l1.y = r1.y = 0.02;
      pushQuad(roadVerts, l0, r0, r1, l1);

      const v0 = (i / sampleCount) * tileRepeats;
      const v1 = ((i + 1) / sampleCount) * tileRepeats;
      roadUvs.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);

      // Curbs (alternating colors every 2 segments)
      const targetCurb = Math.floor(i / 2) % 2 === 0 ? curbAVerts : curbBVerts;
      const cl0 = s0.pos.clone().addScaledVector(s0.right, -(halfW + curbW));
      const cl1 = s1.pos.clone().addScaledVector(s1.right, -(halfW + curbW));
      const cr0 = s0.pos.clone().addScaledVector(s0.right, halfW + curbW);
      const cr1 = s1.pos.clone().addScaledVector(s1.right, halfW + curbW);
      cl0.y = cl1.y = cr0.y = cr1.y = 0.05;
      pushQuad(targetCurb, cl0, l0, l1, cl1);
      pushQuad(targetCurb, r0, cr0, cr1, r1);
    }

    const makeRibbon = (verts, color, uvs = null, tex = null) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      if (uvs) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return new THREE.Mesh(
        geo,
        new THREE.MeshLambertMaterial({ color, map: tex || null, side: THREE.DoubleSide })
      );
    };

    const roadTex = def.id === 'rainbow' ? this.rainbowTex || this.asphaltTex : this.asphaltTex;
    const roadMatColor = def.id === 'rainbow' ? 0xffffff : roadTex ? def.roadTint || 0x475569 : def.roadColor;

    this.worldGroup.add(
      makeRibbon(roadVerts, roadMatColor, roadUvs, roadTex),
      makeRibbon(curbAVerts, def.curbA),
      makeRibbon(curbBVerts, def.curbB)
    );

    // Start/Finish Checkered Line & Grand Stadium Gantry Arch with 3D Start Lights at t = 0
    const startSample = this.trackSamples[0];
    const startAngle = Math.atan2(startSample.tangent.x, startSample.tangent.z);

    const startLine = new THREE.Mesh(
      new THREE.PlaneGeometry(def.roadWidth, 4.2),
      new THREE.MeshBasicMaterial({ map: this.checkerTex || null, color: 0xffffff })
    );
    startLine.rotation.x = -Math.PI / 2;
    startLine.rotation.z = -startAngle;
    startLine.position.set(startSample.pos.x, 0.08, startSample.pos.z);
    this.worldGroup.add(startLine);

    const archGroup = new THREE.Group();
    archGroup.position.copy(startSample.pos);
    archGroup.rotation.y = startAngle;
    const towerMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35, metalness: 0.25 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const pL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 11.2, 2.2), towerMat);
    pL.position.set(-halfW - 1.8, 5.6, 0);
    const pR = pL.clone();
    pR.position.x = halfW + 1.8;

    const marqueeMat = new THREE.MeshBasicMaterial({ map: this.billboardTexs[0] || null, color: 0xffffff });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(def.roadWidth + 2.6, 3.0, 1.5), trimMat);
    banner.position.set(0, 9.6, 0);
    const marqueeFront = new THREE.Mesh(new THREE.PlaneGeometry(def.roadWidth + 1.2, 2.4), marqueeMat);
    marqueeFront.position.set(0, 9.6, 0.78);
    const marqueeBack = marqueeFront.clone();
    marqueeBack.rotation.y = Math.PI;
    marqueeBack.position.z = -0.78;

    // 3 Glowing Countdown Traffic Light Pods hanging under the Start/Finish banner
    this.startLights = [];
    const podGeo = new THREE.SphereGeometry(0.58, 12, 10);
    for (let li = 0; li < 3; li++) {
      const lMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
      const lMesh = new THREE.Mesh(podGeo, lMat);
      lMesh.position.set((li - 1) * 1.9, 7.4, -0.4);
      archGroup.add(lMesh);
      this.startLights.push(lMesh);
    }

    archGroup.add(pL, pR, banner, marqueeFront, marqueeBack);
    this.worldGroup.add(archGroup);

    // 3D Boost Pads + Glowing Boost Gate Arches
    const boostMat = new THREE.MeshBasicMaterial({ color: def.boostColor });
    const boostPillarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const boostPillarGeo = new THREE.BoxGeometry(0.6, 5.2, 0.6);
    const boostCrossGeo = new THREE.BoxGeometry(8.2, 0.55, 0.7);
    for (const bt of def.boostTs) {
      const s = this.getTrackSampleAt(bt);
      const ang = Math.atan2(s.tangent.x, s.tangent.z);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.14, 7.5), boostMat);
      pad.position.set(s.pos.x, 0.08, s.pos.z);
      pad.rotation.y = ang;
      this.worldGroup.add(pad);

      const gate = new THREE.Group();
      gate.position.set(s.pos.x, 0, s.pos.z);
      gate.rotation.y = ang;
      const gpL = new THREE.Mesh(boostPillarGeo, boostPillarMat);
      gpL.position.set(-3.8, 2.6, 0);
      const gpR = new THREE.Mesh(boostPillarGeo, boostPillarMat);
      gpR.position.set(3.8, 2.6, 0);
      const gpTop = new THREE.Mesh(boostCrossGeo, boostMat);
      gpTop.position.set(0, 5.3, 0);
      gate.add(gpL, gpR, gpTop);
      this.worldGroup.add(gate);
    }

    // 3D Jump Ramps (airborne launch + mini boost on landing!)
    this.ramps = [];
    const rampMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xea580c, emissiveIntensity: 0.45 });
    const rampDeckGeo = new THREE.BoxGeometry(6.8, 0.35, 6.4);
    for (const rt of def.rampTs || []) {
      const s = this.getTrackSampleAt(rt);
      const ang = Math.atan2(s.tangent.x, s.tangent.z);
      const rampGroup = new THREE.Group();
      rampGroup.position.set(s.pos.x, 0, s.pos.z);
      rampGroup.rotation.y = ang;
      const deck = new THREE.Mesh(rampDeckGeo, rampMat);
      deck.position.set(0, 0.85, 0);
      deck.rotation.x = -0.27;
      rampGroup.add(deck);
      this.worldGroup.add(rampGroup);
      this.ramps.push({ x: s.pos.x, z: s.pos.z });
    }

    this.buildWorldScenery(def, halfW, sampleCount);
  }

  buildWorldScenery(def, halfW, sampleCount) {
    const canPlace = (px, pz, clearance = halfW + 2.4) => this.getNearestTrackInfo(px, pz).dist >= clearance;

    // Shared materials & geometries
    const poleMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    const bulbColor =
      def.id === 'cyber' || def.id === 'rainbow'
        ? 0x22d3ee
        : def.id === 'sunset'
        ? 0xfdba74
        : def.id === 'sakura'
        ? 0xf9a8d4
        : 0xfef08a;
    const bulbMat = new THREE.MeshBasicMaterial({ color: bulbColor });
    const guardRedMat = new THREE.MeshLambertMaterial({ color: def.curbA });
    const guardWhiteMat = new THREE.MeshLambertMaterial({ color: def.curbB });
    const tireDarkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const rockMat = new THREE.MeshLambertMaterial({ color: def.id === 'cyber' ? 0x1e1b4b : 0x64748b });

    const poleGeo = new THREE.CylinderGeometry(0.18, 0.24, 6.2, 6);
    const armGeo = new THREE.BoxGeometry(1.8, 0.22, 0.22);
    const bulbGeo = new THREE.BoxGeometry(0.9, 0.28, 0.45);
    const postGeo = new THREE.BoxGeometry(0.28, 1.35, 0.28);
    const railGeo = new THREE.BoxGeometry(0.32, 0.55, 3.8);
    const tireGeo = new THREE.TorusGeometry(0.55, 0.24, 6, 12);

    // 1. Track-Edge Details: Streetlamps, Corner Guardrails, Tire Stacks & Chevron Signs
    for (let i = 0; i < sampleCount; i++) {
      const s = this.trackSamples[i];
      const sPrev = this.trackSamples[(i - 5 + sampleCount) % sampleCount];
      const sNext = this.trackSamples[(i + 5) % sampleCount];
      const aPrev = Math.atan2(sPrev.tangent.x, sPrev.tangent.z);
      const aNext = Math.atan2(sNext.tangent.x, sNext.tangent.z);
      const turnDelta = normalizeAngle(aNext - aPrev);
      const trackYaw = Math.atan2(s.tangent.x, s.tangent.z);

      // Streetlamps alternating sides every 10 samples
      if (i % 10 === 2) {
        const side = Math.floor(i / 10) % 2 === 0 ? 1 : -1;
        const d = halfW + 2.6;
        const lx = s.pos.x + s.right.x * side * d;
        const lz = s.pos.z + s.right.z * side * d;
        if (canPlace(lx, lz, halfW + 1.8)) {
          const lamp = new THREE.Group();
          lamp.position.set(lx, 0, lz);
          lamp.rotation.y = trackYaw;
          const pole = new THREE.Mesh(poleGeo, poleMat);
          pole.position.y = 3.1;
          const arm = new THREE.Mesh(armGeo, poleMat);
          arm.position.set(-side * 0.85, 6.1, 0);
          const bulb = new THREE.Mesh(bulbGeo, bulbMat);
          bulb.position.set(-side * 1.45, 5.95, 0);
          lamp.add(pole, arm, bulb);
          this.worldGroup.add(lamp);
        }
      }

      // Corner Guardrails, Tire Stacks & Chevron Signs on outside of sharp curves
      if (Math.abs(turnDelta) > 0.2 && i % 3 === 0) {
        const outerSide = turnDelta > 0 ? -1 : 1;
        const gd = halfW + 2.15;
        const gx = s.pos.x + s.right.x * outerSide * gd;
        const gz = s.pos.z + s.right.z * outerSide * gd;
        if (canPlace(gx, gz, halfW + 1.6)) {
          const railGroup = new THREE.Group();
          railGroup.position.set(gx, 0, gz);
          railGroup.rotation.y = trackYaw;
          const post = new THREE.Mesh(postGeo, poleMat);
          post.position.y = 0.68;
          const rail = new THREE.Mesh(railGeo, (i / 3) % 2 === 0 ? guardRedMat : guardWhiteMat);
          rail.position.y = 0.95;
          railGroup.add(post, rail);
          this.worldGroup.add(railGroup);
        }

        if (Math.abs(turnDelta) > 0.34 && i % 9 === 0) {
          const td = halfW + 3.6;
          const tx = s.pos.x + s.right.x * outerSide * td;
          const tz = s.pos.z + s.right.z * outerSide * td;
          if (canPlace(tx, tz, halfW + 2.5)) {
            const stack = new THREE.Group();
            stack.position.set(tx, 0, tz);
            for (let k = 0; k < 3; k++) {
              const tMesh = new THREE.Mesh(tireGeo, k === 1 ? guardWhiteMat : tireDarkMat);
              tMesh.rotation.x = Math.PI / 2;
              tMesh.position.y = 0.28 + k * 0.48;
              stack.add(tMesh);
            }
            this.worldGroup.add(stack);
          }
        }

        if (i % 12 === 6 && this.chevronTex) {
          const cd = halfW + 4.3;
          const cx = s.pos.x + s.right.x * outerSide * cd;
          const cz = s.pos.z + s.right.z * outerSide * cd;
          if (canPlace(cx, cz, halfW + 2.8)) {
            const signGroup = new THREE.Group();
            signGroup.position.set(cx, 0, cz);
            signGroup.rotation.y = trackYaw + (outerSide < 0 ? 0.35 : -0.35);
            const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 6), poleMat);
            sPole.position.y = 1.6;
            const board = new THREE.Mesh(
              new THREE.BoxGeometry(3.2, 1.7, 0.25),
              new THREE.MeshBasicMaterial({ map: this.chevronTex })
            );
            board.position.y = 3.3;
            if (turnDelta < 0) board.scale.x = -1;
            signGroup.add(sPole, board);
            this.worldGroup.add(signGroup);
          }
        }
      }
    }

    // 2. Grandstands & Sponsor Billboards along long circuit
    const spectatorColors = [0xf43f5e, 0x22d3ee, 0xfacc15, 0xa3e635, 0xe879f9, 0xfb923c];
    const specMats = spectatorColors.map((c) => new THREE.MeshLambertMaterial({ color: c }));
    const standBaseMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const specGeo = new THREE.BoxGeometry(0.85, 1.1, 0.85);

    const buildGrandstand = (tVal, side, billboardIdx) => {
      const s = this.getTrackSampleAt(tVal);
      const d = halfW + 8.5;
      const gx = s.pos.x + s.right.x * side * d;
      const gz = s.pos.z + s.right.z * side * d;
      if (!canPlace(gx, gz, halfW + 4.5)) return;

      const gs = new THREE.Group();
      gs.position.set(gx, 0, gz);
      gs.rotation.y = Math.atan2(s.tangent.x, s.tangent.z) + (side > 0 ? Math.PI : 0);

      for (let tier = 0; tier < 3; tier++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3 + tier * 1.1, 18), standBaseMat);
        step.position.set(2.5 * tier, (1.3 + tier * 1.1) / 2, 0);
        gs.add(step);
        for (let z = -7.2; z <= 7.2; z += 1.8) {
          const fan = new THREE.Mesh(specGeo, specMats[(Math.abs(Math.round(z * 3)) + tier) % specMats.length]);
          fan.position.set(2.5 * tier, 1.85 + tier * 1.1, z);
          gs.add(fan);
        }
      }

      const roof = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.45, 19), poleMat);
      roof.position.set(2.5, 6.6, 0);
      gs.add(roof);

      const tex = this.billboardTexs[billboardIdx % this.billboardTexs.length];
      if (tex) {
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 2.2, 12),
          new THREE.MeshBasicMaterial({ map: tex })
        );
        sign.position.set(-1.6, 6.6, 0);
        gs.add(sign);
      }

      this.worldGroup.add(gs);
    };

    buildGrandstand(0.02, -1, 0);
    buildGrandstand(0.5, 1, 2);
    buildGrandstand(0.96, 1, 1);

    // Side Sponsor Billboards along extended track
    for (let b = 0; b < 5; b++) {
      const bt = 0.16 + b * 0.18;
      const s = this.getTrackSampleAt(bt);
      const side = b % 2 === 0 ? 1 : -1;
      const d = halfW + 4.8;
      const bx = s.pos.x + s.right.x * side * d;
      const bz = s.pos.z + s.right.z * side * d;
      const tex = this.billboardTexs[(b + 1) % this.billboardTexs.length];
      if (tex && canPlace(bx, bz, halfW + 2.8)) {
        const bb = new THREE.Group();
        bb.position.set(bx, 0, bz);
        bb.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
        const legA = new THREE.Mesh(postGeo, poleMat);
        legA.scale.y = 2.2;
        legA.position.set(0, 1.5, -3.2);
        const legB = legA.clone();
        legB.position.z = 3.2;
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.5, 9), new THREE.MeshBasicMaterial({ map: tex }));
        panel.position.set(0, 3.2, 0);
        bb.add(legA, legB, panel);
        this.worldGroup.add(bb);
      }
    }

    // 3. Layer 2 & 3 — World-Specific Roadside Props & Landmarks
    if (def.propType === 'building') {
      const bMats = [
        new THREE.MeshLambertMaterial({ color: 0x334155, map: this.windowTexCyan || null }),
        new THREE.MeshLambertMaterial({ color: 0x1e293b, map: this.windowTexWarm || null }),
        new THREE.MeshLambertMaterial({ color: 0x475569, map: this.windowTexCyan || null }),
        new THREE.MeshLambertMaterial({ color: 0x1d4ed8, map: this.windowTexWarm || null }),
      ];
      const roofNeonMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const beaconRedMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
      const leafMats = [
        new THREE.MeshLambertMaterial({ color: 0x16a34a }),
        new THREE.MeshLambertMaterial({ color: 0x22c55e }),
      ];
      const hydrantMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });

      for (let i = 0; i < sampleCount; i += 8) {
        const s = this.trackSamples[i];
        for (const side of [-1, 1]) {
          const nearDist = halfW + 5.2 + ((i * 3) % 4);
          const nx = s.pos.x + s.right.x * side * nearDist;
          const nz = s.pos.z + s.right.z * side * nearDist;
          if (canPlace(nx, nz, halfW + 3.6)) {
            if (i % 16 === 0) {
              const tree = new THREE.Group();
              tree.position.set(nx, 0, nz);
              const tTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 3.6, 6), woodMat);
              tTrunk.position.y = 1.8;
              const cMain = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), leafMats[0]);
              cMain.position.y = 4.5;
              const cSub = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), leafMats[1]);
              cSub.position.set(1.1, 3.8, 0.5);
              tree.add(tTrunk, cMain, cSub);
              this.worldGroup.add(tree);
            } else if (i % 16 === 8) {
              const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), leafMats[1]);
              bush.scale.set(1.3, 0.85, 1.1);
              bush.position.set(nx, 0.8, nz);
              this.worldGroup.add(bush);
            } else if (i % 24 === 4) {
              const hyd = new THREE.Group();
              hyd.position.set(nx, 0, nz);
              const hBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.3, 8), hydrantMat);
              hBody.position.y = 0.65;
              const hCap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), hydrantMat);
              hCap.position.y = 1.3;
              hyd.add(hBody, hCap);
              this.worldGroup.add(hyd);
            }
          }

          if (i % 16 === 0) {
            const bDist = halfW + 15 + ((i * 7) % 16);
            const px = s.pos.x + s.right.x * side * bDist;
            const pz = s.pos.z + s.right.z * side * bDist;
            if (!canPlace(px, pz, halfW + 10)) continue;

            const h = 22 + ((i * 13) % 36);
            const w = 9 + ((i * 5) % 5);
            const bGroup = new THREE.Group();
            bGroup.position.set(px, 0, pz);

            const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), bMats[(i / 16) % bMats.length]);
            body.position.y = h / 2;
            const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 3.5, w * 0.68), standBaseMat);
            crown.position.y = h + 1.75;
            const neonBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.6, w + 0.3), roofNeonMat);
            neonBand.position.y = h - 0.6;
            bGroup.add(body, crown, neonBand);

            if ((i / 16 + (side > 0 ? 1 : 0)) % 2 === 0) {
              const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 6, 5), poleMat);
              ant.position.y = h + 6.5;
              const tip = new THREE.Mesh(new THREE.SphereGeometry(0.38, 6, 6), beaconRedMat);
              tip.position.y = h + 9.6;
              bGroup.add(ant, tip);
            }
            this.worldGroup.add(bGroup);
          }
        }
      }

      // Landmarks: Twin Pedestrian Skybridges over the longer Metro circuit
      for (const st of [0.34, 0.72]) {
        const skyS = this.getTrackSampleAt(st);
        const bridge = new THREE.Group();
        bridge.position.copy(skyS.pos);
        bridge.rotation.y = Math.atan2(skyS.tangent.x, skyS.tangent.z);
        const bLegL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 9.5, 2.2), standBaseMat);
        bLegL.position.set(-halfW - 2.6, 4.75, 0);
        const bLegR = bLegL.clone();
        bLegR.position.x = halfW + 2.6;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(def.roadWidth + 7, 2.1, 3.2), standBaseMat);
        deck.position.set(0, 9.4, 0);
        const deckGlow = new THREE.Mesh(new THREE.BoxGeometry(def.roadWidth + 6.4, 0.45, 3.35), roofNeonMat);
        deckGlow.position.set(0, 9.4, 0);
        bridge.add(bLegL, bLegR, deck, deckGlow);
        this.worldGroup.add(bridge);
      }
    } else if (def.propType === 'palm') {
      const palmMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
      const leafA = new THREE.MeshLambertMaterial({ color: 0x16a34a, side: THREE.DoubleSide });
      const leafB = new THREE.MeshLambertMaterial({ color: 0x22c55e, side: THREE.DoubleSide });
      const cocoMat = new THREE.MeshLambertMaterial({ color: 0x451a03 });
      const umbMats = [
        new THREE.MeshLambertMaterial({ color: 0xf43f5e }),
        new THREE.MeshLambertMaterial({ color: 0x22d3ee }),
        new THREE.MeshLambertMaterial({ color: 0xfacc15 }),
      ];
      const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

      for (let i = 0; i < sampleCount; i += 8) {
        const s = this.trackSamples[i];
        for (const side of [-1, 1]) {
          const nearDist = halfW + 5 + ((i * 3) % 5);
          const nx = s.pos.x + s.right.x * side * nearDist;
          const nz = s.pos.z + s.right.z * side * nearDist;
          if (canPlace(nx, nz, halfW + 3.4)) {
            if (i % 16 === 0) {
              const umb = new THREE.Group();
              umb.position.set(nx, 0, nz);
              const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.4, 6), whiteMat);
              uPole.position.y = 1.7;
              const uCone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.1, 8), umbMats[(i / 16) % umbMats.length]);
              uCone.position.y = 3.4;
              umb.add(uPole, uCone);
              this.worldGroup.add(umb);
            } else if (i % 16 === 8) {
              const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 + (i % 3) * 0.45, 0), rockMat);
              rock.scale.set(1.4, 0.75, 1.1);
              rock.position.set(nx, 0.6, nz);
              this.worldGroup.add(rock);
            } else if (i % 24 === 4) {
              const board = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.4, 0.16), umbMats[1]);
              board.position.set(nx, 1.5, nz);
              board.rotation.set(0.15, i, 0.22);
              this.worldGroup.add(board);
            }
          }

          if (i % 10 === 0) {
            const dist = halfW + 10 + ((i * 7) % 14);
            const px = s.pos.x + s.right.x * side * dist;
            const pz = s.pos.z + s.right.z * side * dist;
            if (!canPlace(px, pz, halfW + 6)) continue;

            const palm = new THREE.Group();
            palm.position.set(px, 0, pz);
            palm.rotation.y = (i * 0.9 + side) % (Math.PI * 2);

            const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.65, 3.8, 6), palmMat);
            seg1.position.set(0, 1.9, 0);
            seg1.rotation.z = 0.08;
            const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 3.8, 6), palmMat);
            seg2.position.set(-0.35, 5.4, 0);
            seg2.rotation.z = 0.22;
            const seg3 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 3.6, 6), palmMat);
            seg3.position.set(-1.15, 8.6, 0);
            seg3.rotation.z = 0.38;
            palm.add(seg1, seg2, seg3);

            const topX = -1.75;
            const topY = 10.1;
            for (let c = 0; c < 3; c++) {
              const coco = new THREE.Mesh(new THREE.SphereGeometry(0.34, 6, 6), cocoMat);
              const ca = (c / 3) * Math.PI * 2;
              coco.position.set(topX + Math.cos(ca) * 0.45, topY - 0.35, Math.sin(ca) * 0.45);
              palm.add(coco);
            }
            for (let f = 0; f < 5; f++) {
              const frond = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 1.25), f % 2 === 0 ? leafA : leafB);
              const fa = (f / 5) * Math.PI * 2;
              frond.position.set(topX + Math.cos(fa) * 2.1, topY - 0.15, Math.sin(fa) * 2.1);
              frond.rotation.y = -fa;
              frond.rotation.z = -0.32;
              palm.add(frond);
            }
            this.worldGroup.add(palm);
          }
        }
      }

      // Landmark: Coastal Lighthouse with Rotating Beacon + 6 Ocean Sailboats
      const lh = new THREE.Group();
      lh.position.set(240, 0, -185);
      const redMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
      for (let t = 0; t < 4; t++) {
        const tier = new THREE.Mesh(
          new THREE.CylinderGeometry(3.8 - t * 0.5, 4.4 - t * 0.5, 6, 10),
          t % 2 === 0 ? whiteMat : redMat
        );
        tier.position.y = 3 + t * 6;
        lh.add(tier);
      }
      const beacon = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.5, 2.5), bulbMat);
      beacon.position.y = 26;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3.5, 10), tireDarkMat);
      cap.position.y = 29;
      lh.add(beacon, cap);
      this.worldGroup.add(lh);
      this.animatedScenery.push({ type: 'spinY', mesh: beacon, speed: 2.2 });

      for (let b = 0; b < 6; b++) {
        const angle = (b / 6) * Math.PI * 2 + 0.4;
        const dist = 275 + b * 22;
        const boat = new THREE.Group();
        boat.position.set(Math.cos(angle) * dist, 0.2, Math.sin(angle) * dist);
        boat.rotation.y = angle + Math.PI / 2;
        const hull = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.6, 10), umbMats[b % umbMats.length]);
        hull.position.y = 0.8;
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 9.5, 6), woodMat);
        mast.position.y = 5.75;
        const sail = new THREE.Mesh(new THREE.ConeGeometry(4.0, 8.0, 3), whiteMat);
        sail.position.set(0, 6.2, 0.6);
        boat.add(hull, mast, sail);
        this.worldGroup.add(boat);
        this.animatedScenery.push({ type: 'orbit', mesh: boat, radius: dist, angle, speed: 0.04 + b * 0.008 });
      }
    } else if (def.propType === 'pylon') {
      // CYBER CANYON: Neon Crystal Clusters + Canyon Rocks + Laser Gates + Hologram Reactor
      const crystalMats = [
        new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.75 }),
        new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xc026d3, emissiveIntensity: 0.75 }),
        new THREE.MeshStandardMaterial({ color: 0x818cf8, emissive: 0x4f46e5, emissiveIntensity: 0.6 }),
      ];
      const darkCliffMat = new THREE.MeshLambertMaterial({ color: 0x1e1b4b });
      const gateNeonMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
      const gateCyanMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

      for (let i = 0; i < sampleCount; i += 8) {
        const s = this.trackSamples[i];
        for (const side of [-1, 1]) {
          const nearDist = halfW + 4.8 + ((i * 3) % 4);
          const nx = s.pos.x + s.right.x * side * nearDist;
          const nz = s.pos.z + s.right.z * side * nearDist;
          if (canPlace(nx, nz, halfW + 3.2)) {
            if (i % 16 === 0) {
              const shard = new THREE.Mesh(
                new THREE.ConeGeometry(1.1, 4.4, 5),
                crystalMats[(i / 16 + (side > 0 ? 1 : 0)) % crystalMats.length]
              );
              shard.position.set(nx, 2.0, nz);
              shard.rotation.z = side * -0.25;
              this.worldGroup.add(shard);
            } else if (i % 16 === 8) {
              const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 0), darkCliffMat);
              boulder.scale.set(1.3, 0.85, 1.2);
              boulder.position.set(nx, 0.7, nz);
              this.worldGroup.add(boulder);
            }
          }

          if (i % 12 === 0) {
            const dist = halfW + 11 + ((i * 7) % 14);
            const px = s.pos.x + s.right.x * side * dist;
            const pz = s.pos.z + s.right.z * side * dist;
            if (!canPlace(px, pz, halfW + 6)) continue;

            const cluster = new THREE.Group();
            cluster.position.set(px, 0, pz);
            cluster.rotation.y = (i * 0.7) % (Math.PI * 2);

            const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.4, 0), darkCliffMat);
            baseRock.scale.set(1.2, 0.7, 1.2);
            baseRock.position.y = 1.4;
            cluster.add(baseRock);

            const mainH = 16 + ((i * 11) % 18);
            const c1 = new THREE.Mesh(
              new THREE.ConeGeometry(2.8, mainH, 5),
              crystalMats[(i / 12) % crystalMats.length]
            );
            c1.position.set(0, mainH / 2 + 1, 0);
            c1.rotation.z = 0.14;
            const c2 = new THREE.Mesh(
              new THREE.ConeGeometry(1.9, mainH * 0.62, 5),
              crystalMats[(i / 12 + 1) % crystalMats.length]
            );
            c2.position.set(2.1, mainH * 0.31 + 0.6, 0.8);
            c2.rotation.z = -0.35;
            const c3 = new THREE.Mesh(
              new THREE.ConeGeometry(1.6, mainH * 0.48, 5),
              crystalMats[(i / 12 + 2) % crystalMats.length]
            );
            c3.position.set(-2.0, mainH * 0.24 + 0.5, -1.0);
            c3.rotation.z = 0.38;
            cluster.add(c1, c2, c3);
            this.worldGroup.add(cluster);
          }
        }
      }

      // 6 Overhead Neon Laser Gate Tunnels on fast straights
      for (const gt of [0.18, 0.21, 0.48, 0.51, 0.8, 0.83]) {
        const s = this.getTrackSampleAt(gt);
        const gate = new THREE.Group();
        gate.position.copy(s.pos);
        gate.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
        const arch = new THREE.Mesh(new THREE.TorusGeometry(halfW + 1.8, 0.45, 6, 8, Math.PI), gateNeonMat);
        arch.position.y = 1.5;
        const inner = new THREE.Mesh(new THREE.TorusGeometry(halfW + 1.1, 0.22, 6, 8, Math.PI), gateCyanMat);
        inner.position.y = 1.5;
        gate.add(arch, inner);
        this.worldGroup.add(gate);
      }

      // Landmark: Center Floating Hologram Reactor Obelisk
      if (canPlace(0, 0, halfW + 10)) {
        const reactor = new THREE.Group();
        reactor.position.set(0, 0, 0);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(5, 8, 12, 6), darkCliffMat);
        ped.position.y = 6;
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(7, 0), crystalMats[1]);
        core.position.y = 22;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.65, 8, 24), gateCyanMat);
        ring.position.y = 22;
        ring.rotation.x = 0.55;
        reactor.add(ped, core, ring);
        this.worldGroup.add(reactor);
        this.animatedScenery.push({ type: 'spinY', mesh: core, speed: 1.4 });
        this.animatedScenery.push({ type: 'spinY', mesh: ring, speed: -1.9 });
      }
    } else if (def.propType === 'snow') {
      // ALPINE SNOW PEAK: Snow-Capped Evergreen Pines, Ice Crystals, Cabins & Giant Snowmen
      const pineMat = new THREE.MeshLambertMaterial({ color: 0x065f46 });
      const snowMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
      const iceMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 });
      const cabinWood = new THREE.MeshLambertMaterial({ color: 0x78350f });
      const cabinWin = new THREE.MeshBasicMaterial({ color: 0xfde047 });

      for (let i = 0; i < sampleCount; i += 8) {
        const s = this.trackSamples[i];
        for (const side of [-1, 1]) {
          const nearDist = halfW + 5 + ((i * 3) % 4);
          const nx = s.pos.x + s.right.x * side * nearDist;
          const nz = s.pos.z + s.right.z * side * nearDist;
          if (canPlace(nx, nz, halfW + 3.4)) {
            if (i % 16 === 0) {
              const drift = new THREE.Mesh(new THREE.SphereGeometry(1.9, 8, 6), snowMat);
              drift.scale.set(1.4, 0.55, 1.1);
              drift.position.set(nx, 0.35, nz);
              this.worldGroup.add(drift);
            } else if (i % 16 === 8) {
              const icicle = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 5), iceMat);
              icicle.position.set(nx, 2.0, nz);
              icicle.rotation.z = side * -0.18;
              this.worldGroup.add(icicle);
            }
          }

          if (i % 10 === 0) {
            const dist = halfW + 10.5 + ((i * 7) % 15);
            const px = s.pos.x + s.right.x * side * dist;
            const pz = s.pos.z + s.right.z * side * dist;
            if (!canPlace(px, pz, halfW + 6)) continue;

            if (i % 30 === 0) {
              // Cozy Alpine Wooden Cabin with Snowy Roof
              const cabin = new THREE.Group();
              cabin.position.set(px, 0, pz);
              cabin.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
              const walls = new THREE.Mesh(new THREE.BoxGeometry(6.5, 4.5, 6.5), cabinWood);
              walls.position.y = 2.25;
              const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3.6, 4), snowMat);
              roof.rotation.y = Math.PI / 4;
              roof.position.y = 6.2;
              const win = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 6.7), cabinWin);
              win.position.y = 2.4;
              cabin.add(walls, roof, win);
              this.worldGroup.add(cabin);
            } else {
              // Multi-Tier Snow-Capped Pine Tree
              const pine = new THREE.Group();
              pine.position.set(px, 0, pz);
              const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 3.2, 6), woodMat);
              trunk.position.y = 1.6;
              pine.add(trunk);
              for (let t = 0; t < 3; t++) {
                const cone = new THREE.Mesh(new THREE.ConeGeometry(3.2 - t * 0.7, 3.6, 7), pineMat);
                cone.position.y = 3.8 + t * 2.3;
                const cap = new THREE.Mesh(new THREE.ConeGeometry(2.3 - t * 0.55, 1.5, 7), snowMat);
                cap.position.y = 4.9 + t * 2.3;
                pine.add(cone, cap);
              }
              this.worldGroup.add(pine);
            }
          }
        }
      }

      // Landmark: Giant Jolly Snowman Mountain Monument at center
      if (canPlace(0, 0, halfW + 10)) {
        const sm = new THREE.Group();
        sm.position.set(0, 0, 0);
        const s1 = new THREE.Mesh(new THREE.SphereGeometry(6.5, 14, 12), snowMat);
        s1.position.y = 5.5;
        const s2 = new THREE.Mesh(new THREE.SphereGeometry(4.6, 14, 12), snowMat);
        s2.position.y = 14;
        const s3 = new THREE.Mesh(new THREE.SphereGeometry(3.2, 14, 12), snowMat);
        s3.position.y = 20.5;
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3.2, 8), new THREE.MeshLambertMaterial({ color: 0xf97316 }));
        nose.rotation.x = Math.PI / 2;
        nose.position.set(0, 20.5, 3.8);
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 3.8, 12), tireDarkMat);
        hat.position.y = 24.5;
        sm.add(s1, s2, s3, nose, hat);
        this.worldGroup.add(sm);
        this.animatedScenery.push({ type: 'spinY', mesh: sm, speed: 0.35 });
      }
    } else if (def.propType === 'sakura') {
      // SAKURA TEMPLE: Pink Cherry Blossom Trees, Stone Lanterns, Vermilion Torii Gates & Pagoda
      const blossomA = new THREE.MeshLambertMaterial({ color: 0xf472b6 });
      const blossomB = new THREE.MeshLambertMaterial({ color: 0xfbcfe8 });
      const toriiMat = new THREE.MeshLambertMaterial({ color: 0xe11d48 });
      const stoneMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
      const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const roofSlate = new THREE.MeshLambertMaterial({ color: 0x1e293b });

      for (let i = 0; i < sampleCount; i += 8) {
        const s = this.trackSamples[i];
        for (const side of [-1, 1]) {
          const nearDist = halfW + 4.8 + ((i * 3) % 4);
          const nx = s.pos.x + s.right.x * side * nearDist;
          const nz = s.pos.z + s.right.z * side * nearDist;
          if (canPlace(nx, nz, halfW + 3.4)) {
            if (i % 16 === 0) {
              // Stone Toro Lantern
              const toro = new THREE.Group();
              toro.position.set(nx, 0, nz);
              const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 2.2, 6), stoneMat);
              base.position.y = 1.1;
              const glow = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), lanternMat);
              glow.position.y = 2.55;
              const roof = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.85, 4), stoneMat);
              roof.rotation.y = Math.PI / 4;
              roof.position.y = 3.25;
              toro.add(base, glow, roof);
              this.worldGroup.add(toro);
            } else if (i % 16 === 8) {
              const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), blossomB);
              bush.scale.set(1.3, 0.85, 1.1);
              bush.position.set(nx, 0.75, nz);
              this.worldGroup.add(bush);
            }
          }

          if (i % 10 === 0) {
            const dist = halfW + 9.5 + ((i * 7) % 14);
            const px = s.pos.x + s.right.x * side * dist;
            const pz = s.pos.z + s.right.z * side * dist;
            if (!canPlace(px, pz, halfW + 6)) continue;

            const sakura = new THREE.Group();
            sakura.position.set(px, 0, pz);
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 5.2, 6), woodMat);
            trunk.position.y = 2.6;
            const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 0), blossomA);
            c1.position.set(0, 6.8, 0);
            const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 0), blossomB);
            c2.position.set(2.0, 5.9, 1.0);
            const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), blossomA);
            c3.position.set(-1.9, 5.8, -0.9);
            sakura.add(trunk, c1, c2, c3);
            this.worldGroup.add(sakura);
          }
        }
      }

      // 4 Grand Vermilion Torii Gates spanning across the road
      for (const tt of [0.2, 0.45, 0.68, 0.92]) {
        const s = this.getTrackSampleAt(tt);
        const torii = new THREE.Group();
        torii.position.copy(s.pos);
        torii.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
        const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 11.5, 10), toriiMat);
        colL.position.set(-halfW - 1.5, 5.75, 0);
        const colR = colL.clone();
        colR.position.x = halfW + 1.5;
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(def.roadWidth + 7.5, 1.3, 1.4), toriiMat);
        lintel.position.set(0, 11.2, 0);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(def.roadWidth + 9.2, 0.8, 1.7), roofSlate);
        cap.position.set(0, 12.1, 0);
        const lowerBar = new THREE.Mesh(new THREE.BoxGeometry(def.roadWidth + 4.4, 0.85, 0.9), toriiMat);
        lowerBar.position.set(0, 8.9, 0);
        torii.add(colL, colR, lintel, cap, lowerBar);
        this.worldGroup.add(torii);
      }

      // Landmark: 3-Tier Crimson Pagoda at center
      if (canPlace(0, 0, halfW + 10)) {
        const pag = new THREE.Group();
        pag.position.set(0, 0, 0);
        for (let tier = 0; tier < 3; tier++) {
          const w = 10 - tier * 2.4;
          const body = new THREE.Mesh(new THREE.BoxGeometry(w, 6.5, w), toriiMat);
          body.position.y = 3.25 + tier * 7.5;
          const eave = new THREE.Mesh(new THREE.ConeGeometry(w * 0.92, 2.8, 4), roofSlate);
          eave.rotation.y = Math.PI / 4;
          eave.position.y = 7.4 + tier * 7.5;
          pag.add(body, eave);
        }
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 5.5, 6), bulbMat);
        spire.position.y = 26.5;
        pag.add(spire);
        this.worldGroup.add(pag);
      }
    } else {
      // COSMIC RAINBOW ROAD: Floating Neon Prism Pillars, Star Arches, Twinkling Starfield & Orbiting Planets
      const rainbowMats = [0xf43f5e, 0xfacc15, 0x4ade80, 0x22d3ee, 0xe879f9].map(
        (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6 })
      );
      const starMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

      for (let i = 0; i < sampleCount; i += 10) {
        const s = this.trackSamples[i];
        for (const side of [-1, 1]) {
          const dist = halfW + 8 + ((i * 5) % 10);
          const px = s.pos.x + s.right.x * side * dist;
          const pz = s.pos.z + s.right.z * side * dist;
          if (!canPlace(px, pz, halfW + 5)) continue;

          const colIdx = (i / 10 + (side > 0 ? 2 : 0)) % rainbowMats.length;
          const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(2.4 + (i % 3), 0), rainbowMats[colIdx]);
          crystal.position.set(px, 4.5 + ((i * 3) % 8), pz);
          this.worldGroup.add(crystal);
          this.animatedScenery.push({ type: 'spinY', mesh: crystal, speed: side * 1.1 });
        }
      }

      // Rainbow Wormhole Arches over straights
      for (const [idx, rt] of [0.16, 0.42, 0.66, 0.88].entries()) {
        const s = this.getTrackSampleAt(rt);
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(halfW + 2.2, 0.55, 8, 20, Math.PI),
          rainbowMats[idx % rainbowMats.length]
        );
        arch.position.copy(s.pos);
        arch.position.y = 1.2;
        arch.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
        this.worldGroup.add(arch);
      }

      // Twinkling Cosmic Starfield Dome
      const starGeo = new THREE.OctahedronGeometry(0.85, 0);
      for (let st = 0; st < 120; st++) {
        const ang = st * 2.39996;
        const rad = 220 + (st % 5) * 35;
        const sy = 14 + (st % 9) * 14;
        const star = new THREE.Mesh(starGeo, starMat);
        star.position.set(Math.cos(ang) * rad, sy, Math.sin(ang) * rad);
        this.worldGroup.add(star);
      }

      // Orbiting Ringed Planet & Neon Moon overhead
      const planet = new THREE.Group();
      planet.position.set(0, 38, 0);
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(14, 18, 14), rainbowMats[4]);
      const pRing = new THREE.Mesh(new THREE.TorusGeometry(22, 1.4, 8, 32), rainbowMats[3]);
      pRing.rotation.x = 1.15;
      planet.add(sphere, pRing);
      this.worldGroup.add(planet);
      this.animatedScenery.push({ type: 'spinY', mesh: planet, speed: 0.45 });
    }
  }

  loadBumperArena() {
    if (!this.scene || !this.worldGroup) return;
    this.animatedScenery = [];
    this.ramps = [];
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }

    this.scene.background = new THREE.Color(0x090d16);
    this.scene.fog = new THREE.Fog(0x1e1b4b, 110, 320);

    // Ocean / Plasma Sea below floating Sumo ring
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 520),
      new THREE.MeshLambertMaterial({ color: 0x0c4a6e })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -4.5;
    this.worldGroup.add(sea);

    // Main Circular Sumo Platform
    const R = this.arenaRadius;
    const plat = new THREE.Mesh(
      new THREE.CylinderGeometry(R, R * 0.92, 4.5, 48),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
    );
    plat.position.y = -2.25;
    this.worldGroup.add(plat);

    // Inner Bullseye Stripes
    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(14, 15.6, 40),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.05;

    const dangerZone = new THREE.Mesh(
      new THREE.RingGeometry(R - 7, R - 0.5, 48),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
    );
    dangerZone.rotation.x = -Math.PI / 2;
    dangerZone.position.y = 0.04;

    const edgeRing = new THREE.Mesh(
      new THREE.TorusGeometry(R, 0.75, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    edgeRing.rotation.x = Math.PI / 2;
    edgeRing.position.y = 0.1;

    this.worldGroup.add(innerRing, dangerZone, edgeRing);

    // Outer floating neon pylons around the arena
    const pyrMat = new THREE.MeshStandardMaterial({ color: 0x312e81, emissive: 0xc026d3, emissiveIntensity: 0.65 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pylon = new THREE.Mesh(new THREE.OctahedronGeometry(4.5, 0), pyrMat);
      pylon.position.set(Math.cos(a) * (R + 22), 6 + (i % 2) * 4, Math.sin(a) * (R + 22));
      this.worldGroup.add(pylon);
      this.animatedScenery.push({ type: 'spinY', mesh: pylon, speed: 0.8 + (i % 3) * 0.3 });
    }
  }

  getTrackSampleAt(t) {
    const n = this.trackSamples.length;
    const idx = ((Math.floor(t * n) % n) + n) % n;
    return this.trackSamples[idx];
  }

  getNearestTrackInfo(x, z) {
    let bestIdx = 0;
    let bestD2 = Infinity;
    for (let i = 0; i < this.trackSamples.length; i++) {
      const p = this.trackSamples[i].pos;
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    return {
      idx: bestIdx,
      t: this.trackSamples[bestIdx].t,
      dist: Math.sqrt(bestD2),
      sample: this.trackSamples[bestIdx],
    };
  }

  getLeaderSlot() {
    if (this.engineApi?.getLeaderSlot) return this.engineApi.getLeaderSlot();
    const first = Array.from(this.humans.values()).sort((a, b) => a.slot - b.slot)[0];
    return first ? first.slot : 0;
  }

  isLeader(slot) {
    return slot === this.getLeaderSlot();
  }

  getHumanAtSeat(seatIdx) {
    for (const h of this.humans.values()) {
      if (h.seatIdx === seatIdx) return h;
    }
    return null;
  }

  findFreeSeatIdx() {
    const taken = new Set(Array.from(this.humans.values()).map((h) => h.seatIdx));
    for (let i = 0; i < 4; i++) if (!taken.has(i)) return i;
    return null;
  }

  canStartRace() {
    if (this.humans.size === 0) return false;
    return this.rules.fillBots || this.humans.size >= 2;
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
      kartType: 'balanced',
      avatar: ['🏎️', '🐱', '🦊', '👑'][freeSeat % 4],
    });
    this.syncAllPhones();
  }

  onPlayerLeft(playerSlot) {
    this.humans.delete(playerSlot);
    this.reactionPrompts.delete(playerSlot);
    const seatIdx = this.slotToSeat.get(playerSlot);
    if (seatIdx !== undefined && this.racers[seatIdx]) {
      this.slotToSeat.delete(playerSlot);
      const r = this.racers[seatIdx];
      r.isBot = true;
      r.humanSlot = null;
      r.nickname = `Bot ${SEAT_COLORS[seatIdx].name}`;
    }
    this.syncAllPhones();
  }

  onEmote(playerSlot, emoji) {
    this.slotEmotes.set(playerSlot, { emoji, timer: 2.6 });
    const seatIdx = this.slotToSeat.get(playerSlot);
    if (seatIdx !== undefined) {
      this.seatEmotes.set(seatIdx, { emoji, timer: 2.6 });
    }
  }

  setReactionPrompt(playerSlot, kind, title, emoteIds) {
    if (playerSlot === null || playerSlot === undefined) return;
    this.reactionPrompts.set(playerSlot, {
      id: this.reactionSeq++,
      kind,
      title,
      emoteIds,
      timer: 5.0,
    });
  }

  getActiveReactionPrompt(playerSlot) {
    const p = this.reactionPrompts.get(playerSlot);
    if (!p || p.timer <= 0) return null;
    return { id: p.id, kind: p.kind, title: p.title, emoteIds: p.emoteIds };
  }

  onPlayerAction(playerSlot, payload) {
    if (!payload?.kind) return;
    const leader = this.isLeader(playerSlot);

    switch (payload.kind) {
      case 'MENU_SELECT': {
        if (!leader) return;
        if (payload.target === 'QUICK_RACE') {
          this.raceMode = 'quick';
          this.screen = 'GARAGE_SETUP';
          for (const h of this.humans.values()) h.ready = false;
          this.updateGaragePreviewColor();
          this.syncAllPhones();
        } else if (payload.target === 'TOURNAMENT') {
          this.raceMode = 'tournament';
          this.screen = 'GARAGE_SETUP';
          for (const h of this.humans.values()) h.ready = false;
          this.updateGaragePreviewColor();
          this.syncAllPhones();
        } else if (payload.target === 'BUMPER_ARENA') {
          this.raceMode = 'bumper';
          this.screen = 'GARAGE_SETUP';
          for (const h of this.humans.values()) h.ready = false;
          this.updateGaragePreviewColor();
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
        if (this.screen !== 'GARAGE_SETUP') return;
        const target = Number(payload.seatIdx);
        if (target < 0 || target > 3) return;
        const h = this.humans.get(playerSlot);
        if (!h) return;
        const owner = this.getHumanAtSeat(target);
        if (owner && owner.slot !== playerSlot) return;
        h.seatIdx = target;
        this.updateGaragePreviewColor();
        this.syncAllPhones();
        break;
      }

      case 'SET_NAME': {
        if (this.screen !== 'GARAGE_SETUP') return;
        const h = this.humans.get(playerSlot);
        if (!h) return;
        const clean = String(payload.nickname || '').trim().slice(0, 16);
        if (!clean) return;
        h.nickname = clean;
        this.syncAllPhones();
        break;
      }

      case 'SET_KART_STYLE': {
        if (this.screen !== 'GARAGE_SETUP') return;
        const h = this.humans.get(playerSlot);
        if (!h) return;
        if (payload.kartType && KART_STATS[payload.kartType]) h.kartType = payload.kartType;
        if (payload.avatar) h.avatar = String(payload.avatar).slice(0, 4);
        this.updateGaragePreviewColor();
        this.syncAllPhones();
        break;
      }

      case 'HORN': {
        if (this.screen !== 'RACING' && this.screen !== 'COUNTDOWN') return;
        const seatIdx = this.slotToSeat.get(playerSlot);
        if (seatIdx === undefined) return;
        this.engineApi?.sfx?.horn?.();
        this.seatEmotes.set(seatIdx, { emoji: '📣', timer: 1.1 });
        break;
      }

      case 'SET_STEER_SENS': {
        const val = Number(payload.sensitivity);
        if (!Number.isFinite(val) || val < 0.5 || val > 1.6) return;
        const h = this.humans.get(playerSlot);
        if (h) h.steerSensitivity = val;
        const seatIdx = this.slotToSeat.get(playerSlot);
        if (seatIdx !== undefined && this.racers[seatIdx]) {
          this.racers[seatIdx].steerSensitivity = val;
        }
        break;
      }

      case 'TOGGLE_READY': {
        if (this.screen !== 'GARAGE_SETUP') return;
        const h = this.humans.get(playerSlot);
        if (!h) return;
        h.ready = !h.ready;
        this.syncAllPhones();
        break;
      }

      case 'SET_RULE': {
        if (!leader || this.screen !== 'GARAGE_SETUP') return;
        const { key, value } = payload;
        if (key === 'trackId' && TRACK_DEFS[value]) {
          this.rules.trackId = value;
          this.loadTrack(value);
        } else if (key === 'rounds' && [2, 3, 4, 5, 6].includes(Number(value))) {
          this.rules.rounds = Number(value);
        } else if (key === 'trackOrder' && ['sequential', 'random'].includes(value)) {
          this.rules.trackOrder = value;
        } else if (key === 'laps' && [2, 3, 5].includes(Number(value))) {
          this.rules.laps = Number(value);
        } else if (key === 'speedClass' && CC_MULTIPLIER[value]) {
          this.rules.speedClass = value;
        } else if (key === 'itemRule' && ['chaos', 'turbo', 'none'].includes(value)) {
          this.rules.itemRule = value;
        } else if (key === 'scoringRule' && ['standard', 'winner'].includes(value)) {
          this.rules.scoringRule = value;
        } else if (key === 'fastestLapBonus') {
          this.rules.fastestLapBonus = Boolean(value);
        } else if (key === 'fillBots') {
          this.rules.fillBots = Boolean(value);
        }
        this.syncAllPhones();
        break;
      }

      case 'START_RACE': {
        if (!leader) return;
        if (!this.canStartRace()) return;
        this.startNewSeries();
        break;
      }

      case 'NEXT_ROUND': {
        if (!leader || this.screen !== 'ROUND_STANDINGS') return;
        this.currentRoundIdx += 1;
        this.startCurrentRound();
        break;
      }
    }
  }

  updateGaragePreviewColor() {
    if (!this.garageKartMesh || !this.garageScene) return;
    const leaderH = this.humans.get(this.getLeaderSlot());
    const colorInt = SEAT_COLORS[leaderH ? leaderH.seatIdx : 0].int;
    const desiredType = leaderH?.kartType || 'balanced';
    if (this.garageKartType !== desiredType) {
      const prevY = this.garageKartMesh.rotation.y;
      this.garageScene.remove(this.garageKartMesh);
      this.garageKartType = desiredType;
      this.garageKartMesh = this.createKartMesh(colorInt, desiredType);
      this.garageKartMesh.rotation.y = prevY;
      this.garageScene.add(this.garageKartMesh);
    } else {
      this.garageKartMesh.userData.bodyMat.color.setHex(colorInt);
    }
    if (this.garageRing) this.garageRing.material.color.setHex(colorInt);
  }

  startNewSeries() {
    this.tourneyPoints = [0, 0, 0, 0];
    this.currentRoundIdx = 0;

    if (this.raceMode === 'bumper') {
      this.tourneySchedule = ['arena'];
    } else if (this.raceMode === 'quick') {
      this.tourneySchedule = [this.rules.trackId];
    } else {
      const schedule = [];
      const startIdx = Math.max(0, TRACK_IDS.indexOf(this.rules.trackId));
      for (let i = 0; i < this.rules.rounds; i++) {
        if (this.rules.trackOrder === 'random') {
          schedule.push(TRACK_IDS[Math.floor(Math.random() * TRACK_IDS.length)]);
        } else {
          schedule.push(TRACK_IDS[(startIdx + i) % TRACK_IDS.length]);
        }
      }
      this.tourneySchedule = schedule;
    }

    this.startCurrentRound();
  }

  startCurrentRound() {
    const isBumper = this.raceMode === 'bumper';
    const trackId = this.tourneySchedule[this.currentRoundIdx] || 'metro';
    if (isBumper) {
      this.loadBumperArena();
    } else {
      this.loadTrack(trackId);
    }

    // Clear previous 3D dynamic entities
    if (this.entityGroup) {
      while (this.entityGroup.children.length > 0) {
        this.entityGroup.remove(this.entityGroup.children[0]);
      }
    }

    this.slotToSeat.clear();
    this.racers = [];
    this.bananas = [];
    this.rockets = [];
    this.blueShells = [];
    this.itemBoxes = [];
    this.coins = [];
    this.confetti = [];
    this.shakeTimer = 0;
    this.shockwaveFlash = 0;
    this.seatEmotes.clear();
    this.reactionPrompts.clear();

    const startSample = this.trackSamples[0];
    const startAngle = Math.atan2(startSample.tangent.x, startSample.tangent.z);

    // Spawn 4 racer slots on starting grid (or 4 corners facing center in Bumper Arena)
    for (let seatIdx = 0; seatIdx < 4; seatIdx++) {
      const col = SEAT_COLORS[seatIdx];
      const human = this.getHumanAtSeat(seatIdx);
      const active = Boolean(human) || this.rules.fillBots;
      if (human) this.slotToSeat.set(human.slot, seatIdx);

      let spawnX = 0;
      let spawnZ = 0;
      let spawnAng = startAngle;

      if (isBumper) {
        const cornerAng = (seatIdx / 4) * Math.PI * 2 + Math.PI / 4;
        const spawnR = 26;
        spawnX = Math.cos(cornerAng) * spawnR;
        spawnZ = Math.sin(cornerAng) * spawnR;
        spawnAng = Math.atan2(-spawnX, -spawnZ);
      } else {
        const gridRow = Math.floor(seatIdx / 2);
        const gridSide = seatIdx % 2 === 0 ? -1 : 1;
        const startPos = startSample.pos
          .clone()
          .addScaledVector(startSample.tangent, -5 - gridRow * 5.2)
          .addScaledVector(startSample.right, gridSide * 3.0);
        spawnX = startPos.x;
        spawnZ = startPos.z;
      }

      const kartType = human ? human.kartType : ['balanced', 'speedster', 'drifter'][seatIdx % 3];
      let mesh = null;
      if (active && this.entityGroup) {
        mesh = this.createKartMesh(col.int, kartType);
        mesh.position.set(spawnX, 0, spawnZ);
        mesh.rotation.y = spawnAng;
        if (isBumper && mesh.userData.balloons) {
          mesh.userData.balloons.forEach((b) => (b.visible = true));
        }
        this.entityGroup.add(mesh);
      }

      const initCamX = spawnX - Math.sin(spawnAng) * 11.5;
      const initCamZ = spawnZ - Math.cos(spawnAng) * 11.5;
      this.racers.push({
        seatIdx,
        active,
        humanSlot: human ? human.slot : null,
        isBot: !human && active,
        nickname: human ? human.nickname : `Bot ${col.name}`,
        avatar: human ? human.avatar : '🤖',
        colorHex: col.hex,
        colorInt: col.int,
        kartType,
        steerSensitivity: human?.steerSensitivity ?? 1.0,
        x: spawnX,
        z: spawnZ,
        heightY: 0,
        vy: 0,
        angle: spawnAng,
        speed: 0,
        steerCurrent: 0,
        visualDriftYaw: 0,
        visualRoll: 0,
        suspY: 0,
        suspVy: 0,
        suspPitch: 0,
        coins: 0,
        camAngle: spawnAng,
        camX: initCamX,
        camZ: initCamZ,
        camFov: 64,
        left: false,
        right: false,
        drift: false,
        driftCharge: 0,
        driftTierSound: 0,
        boostTimer: 0,
        spinTimer: 0,
        shieldTimer: 0,
        slipstreamTimer: 0,
        slipstreamActive: false,
        rampCooldown: 0,
        lives: 3,
        eliminated: false,
        respawnTimer: 0,
        ramCooldown: 0,
        knockVx: 0,
        knockVz: 0,
        item: null,
        pendingItem: null,
        itemRouletteTimer: 0,
        rouletteTickAccum: 0,
        lap: 1,
        maxSector: 0, // 0 -> 1 -> 2 -> 3 checkpoint verification
        lastT: 0.98,
        progress: 0,
        rank: seatIdx + 1,
        prevRank: seatIdx + 1,
        finished: false,
        finishTime: 0,
        lapStartTime: 0,
        bestLapTime: Infinity,
        aiLaneOffset: (seatIdx - 1.5) * 1.9,
        aiItemDelay: 1.5,
        mesh,
      });
    }

    // Spawn 3D Item Boxes (?) if racing and itemRule !== 'none'
    const trackDef = TRACK_DEFS[trackId];
    if (!isBumper && this.rules.itemRule !== 'none') {
      for (const it of trackDef.itemTs) {
        const s = this.getTrackSampleAt(it);
        for (const offset of [-3.6, 0, 3.6]) {
          const pos = s.pos.clone().addScaledVector(s.right, offset);
          let mesh = null;
          if (this.entityGroup) {
            mesh = new THREE.Mesh(
              new THREE.BoxGeometry(1.9, 1.9, 1.9),
              new THREE.MeshStandardMaterial({
                map: this.questionTex || null,
                color: 0xfacc15,
                emissive: 0xca8a04,
                emissiveIntensity: 0.35,
              })
            );
            mesh.position.set(pos.x, 1.4, pos.z);
            this.entityGroup.add(mesh);
          }
          this.itemBoxes.push({ x: pos.x, z: pos.z, active: true, respawn: 0, mesh });
        }
      }
    }

    // Spawn Spinning Golden Coins along track curves (up to 10 coins = +10% top speed!)
    if (!isBumper) {
      const geo = getSharedKartGeometries();
      const coinMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.45,
        metalness: 0.65,
        roughness: 0.25,
      });
      const coinClusters = trackDef.coinTs || [0.05, 0.19, 0.34, 0.49, 0.67, 0.81, 0.94];
      coinClusters.forEach((ct, idx) => {
        const laneSide = idx % 3 === 1 ? -2.8 : idx % 3 === 2 ? 2.8 : 0;
        for (let k = 0; k < 3; k++) {
          const s = this.getTrackSampleAt((ct + k * 0.011) % 1);
          const pos = s.pos.clone().addScaledVector(s.right, laneSide);
          let mesh = null;
          if (this.entityGroup) {
            mesh = new THREE.Mesh(geo.coinGeo, coinMat);
            mesh.position.set(pos.x, 1.05, pos.z);
            this.entityGroup.add(mesh);
          }
          this.coins.push({ x: pos.x, z: pos.z, active: true, respawn: 0, mesh });
        }
      });
    }

    this.screen = 'COUNTDOWN';
    this.countdownTimer = 3.2;
    this.lastCountdownStep = 4;
    this.raceTime = 0;
    this.finishGraceTimer = 0;
    this.finalLapTempoSet = false;
    this._reportedMatchResult = false;
    this.engineApi?.sfx?.stopEngine?.();
    this.engineApi?.sfx?.setBgmTempo?.(1.0);
    this.ticker = isBumper
      ? '🥊 BUMPER ARENA — Dorong lawan keluar arena!'
      : `${trackDef.name} — Bersiap di garis start!`;
    this.syncAllPhones();
  }

  onInput(playerSlot, actionCode, pressed) {
    if (this.screen !== 'RACING' && this.screen !== 'COUNTDOWN') return;
    const seatIdx = this.slotToSeat.get(playerSlot);
    if (seatIdx === undefined) return;
    const r = this.racers[seatIdx];
    if (!r || !r.active || r.eliminated) return;

    if (actionCode === ACTION.LEFT) r.left = pressed;
    else if (actionCode === ACTION.RIGHT) r.right = pressed;
    else if (actionCode === ACTION.JUMP) {
      // Release drift after charging -> Mini-Turbo!
      if (!pressed && r.drift && r.driftCharge >= 0.75 && this.screen === 'RACING') {
        r.boostTimer = Math.max(r.boostTimer, r.driftCharge >= 1.4 ? 1.25 : 0.85);
        this.engineApi?.sfx?.boost?.();
      }
      r.drift = pressed;
      if (!pressed) {
        r.driftCharge = 0;
        r.driftTierSound = 0;
      }
    } else if (actionCode === ACTION.ACTION && pressed && this.screen === 'RACING') {
      if (this.raceMode === 'bumper') {
        if (r.ramCooldown <= 0 && r.respawnTimer <= 0) {
          r.boostTimer = 0.65;
          r.ramCooldown = 2.2;
          this.engineApi?.sfx?.boost?.();
          this.syncAllPhones();
        }
      } else {
        this.useItem(r);
      }
    }
  }

  rollRandomItem(rank) {
    if (this.rules.itemRule === 'turbo') return ITEM_DEFS.mushroom;
    if (rank >= 4) {
      const r = Math.random();
      if (r < 0.35) return ITEM_DEFS.blueShell;
      if (r < 0.65) return ITEM_DEFS.shockwave;
      return ITEM_DEFS.mushroom;
    }
    if (rank === 3) {
      const r = Math.random();
      if (r < 0.28) return ITEM_DEFS.blueShell;
      if (r < 0.52) return ITEM_DEFS.shockwave;
      if (r < 0.8) return ITEM_DEFS.mushroom;
      return ITEM_DEFS.rocket;
    }
    const pool = [ITEM_DEFS.mushroom, ITEM_DEFS.banana, ITEM_DEFS.rocket, ITEM_DEFS.shield];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  useItem(r) {
    if (!r.item || r.finished) return;
    const item = r.item;
    r.item = null;

    if (item.id === 'mushroom') {
      r.boostTimer = Math.max(r.boostTimer, 1.6);
      this.engineApi?.sfx?.boost?.();
      this.ticker = `🍄 ${r.nickname} memakai Turbo Mushroom!`;
    } else if (item.id === 'shield') {
      r.shieldTimer = 5.5;
      this.engineApi?.sfx?.powerup?.();
      this.ticker = `🛡️ ${r.nickname} mengaktifkan Perisai!`;
    } else if (item.id === 'banana') {
      const bx = r.x - Math.sin(r.angle) * 3.4;
      const bz = r.z - Math.cos(r.angle) * 3.4;
      let mesh = null;
      if (this.entityGroup) {
        mesh = new THREE.Mesh(
          new THREE.ConeGeometry(0.85, 1.4, 6),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.3 })
        );
        mesh.position.set(bx, 0.7, bz);
        this.entityGroup.add(mesh);
      }
      this.bananas.push({ x: bx, z: bz, ownerSeat: r.seatIdx, ttl: 25, mesh });
      this.engineApi?.sfx?.step?.();
      this.ticker = `🍌 ${r.nickname} menjatuhkan Kulit Pisang!`;
    } else if (item.id === 'rocket') {
      const rx = r.x + Math.sin(r.angle) * 3.2;
      const rz = r.z + Math.cos(r.angle) * 3.2;
      let mesh = null;
      if (this.entityGroup) {
        mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.55, 2.2, 8),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xef4444, emissiveIntensity: 0.6 })
        );
        mesh.rotation.x = Math.PI / 2;
        mesh.rotation.z = -r.angle;
        mesh.position.set(rx, 0.9, rz);
        this.entityGroup.add(mesh);
      }
      this.rockets.push({
        x: rx,
        z: rz,
        vx: Math.sin(r.angle) * 76,
        vz: Math.cos(r.angle) * 76,
        ownerSeat: r.seatIdx,
        ttl: 3.5,
        mesh,
      });
      this.engineApi?.sfx?.boost?.();
      this.ticker = `🚀 ${r.nickname} menembakkan Roket!`;
    } else if (item.id === 'blueShell') {
      const leaderRacer =
        this.racers.find((x) => x.active && !x.finished && x.rank === 1 && x.seatIdx !== r.seatIdx) ||
        this.racers.find((x) => x.active && !x.finished && x.seatIdx !== r.seatIdx);
      const sx = r.x + Math.sin(r.angle) * 3.4;
      const sz = r.z + Math.cos(r.angle) * 3.4;
      let mesh = null;
      if (this.entityGroup) {
        mesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.15, 0),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 })
        );
        mesh.position.set(sx, 2.0, sz);
        this.entityGroup.add(mesh);
      }
      this.blueShells.push({
        x: sx,
        z: sz,
        targetSeat: leaderRacer ? leaderRacer.seatIdx : r.seatIdx,
        ownerSeat: r.seatIdx,
        ttl: 8.0,
        mesh,
      });
      this.engineApi?.sfx?.warning?.();
      this.ticker = `🔵 AWAS! ${r.nickname} meluncurkan BLUE SHELL ke #1!`;
    } else if (item.id === 'shockwave') {
      this.shockwaveFlash = 0.55;
      this.shakeTimer = 0.35;
      this.engineApi?.sfx?.capture?.();
      for (const other of this.racers) {
        if (!other.active || other.finished || other.seatIdx === r.seatIdx) continue;
        this.applyHit(other, r.seatIdx, 'Shockwave ⚡');
      }
      this.ticker = `⚡ ${r.nickname} melepaskan SHOCKWAVE ke seluruh pembalap!`;
    }

    this.syncAllPhones();
  }

  applyHit(victim, attackerSeatIdx, weaponLabel) {
    if (victim.shieldTimer > 0) {
      victim.shieldTimer = 0;
      this.engineApi?.sfx?.powerup?.();
      this.ticker = `🛡️ Perisai ${victim.nickname} menangkis ${weaponLabel}!`;
      return;
    }

    victim.spinTimer = 1.05;
    victim.speed *= 0.25;
    this.shakeTimer = Math.max(this.shakeTimer, 0.28);
    this.engineApi?.sfx?.hit?.();
    this.seatEmotes.set(victim.seatIdx, { emoji: '💥', timer: 1.8 });

    const attacker = this.racers[attackerSeatIdx];
    const vibrateMap = {};
    if (victim.humanSlot !== null) {
      vibrateMap[victim.humanSlot] = 220;
      this.setReactionPrompt(
        victim.humanSlot,
        'VICTIM',
        `💥 Kena ${weaponLabel} ${attacker?.nickname || ''}! Reaksi:`,
        [1, 7, 8, 0]
      );
    }
    if (attacker && attacker.humanSlot !== null && attacker.seatIdx !== victim.seatIdx) {
      this.setReactionPrompt(
        attacker.humanSlot,
        'CAPTURE',
        `🎯 ${weaponLabel} mengenai ${victim.nickname}! Kirim emote:`,
        [4, 0, 2, 9]
      );
    }

    this.ticker = `💥 ${victim.nickname} terkena ${weaponLabel}!`;
    this.syncAllPhones(vibrateMap);
  }

  spawnConfetti() {
    const cols = ['#fbbf24', '#22d3ee', '#f43f5e', '#a3e635', '#e879f9', '#ffffff'];
    this.confetti = Array.from({ length: 80 }, () => ({
      x: Math.random() * this.width,
      y: -Math.random() * this.height * 0.6,
      vx: (Math.random() - 0.5) * 100,
      vy: 95 + Math.random() * 145,
      size: 6 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 6,
      color: cols[Math.floor(Math.random() * cols.length)],
    }));
  }

  finishCurrentRound() {
    const activeRacers = this.racers.filter((r) => r.active);
    if (this.raceMode === 'bumper') {
      activeRacers.sort((a, b) => {
        if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
        if (a.lives !== b.lives) return b.lives - a.lives;
        return b.progress - a.progress;
      });
    } else {
      activeRacers.sort((a, b) => {
        if (a.finished && b.finished) return a.finishTime - b.finishTime;
        if (a.finished) return -1;
        if (b.finished) return 1;
        return b.progress - a.progress;
      });
    }

    const ptsTable = this.rules.scoringRule === 'winner' ? [15, 5, 2, 0] : [10, 6, 4, 2];

    let fastestSeat = null;
    let fastestTime = Infinity;
    for (const r of activeRacers) {
      if (r.bestLapTime < fastestTime) {
        fastestTime = r.bestLapTime;
        fastestSeat = r.seatIdx;
      }
    }
    this.lastFastestSeat = fastestSeat;

    this.lastRoundSummary = activeRacers.map((r, idx) => {
      const basePts = ptsTable[idx] ?? 0;
      const bonus = this.raceMode === 'tournament' && this.rules.fastestLapBonus && r.seatIdx === fastestSeat ? 2 : 0;
      const gained = basePts + bonus;
      this.tourneyPoints[r.seatIdx] += gained;
      return {
        seatIdx: r.seatIdx,
        nickname: r.nickname,
        avatar: r.avatar,
        colorHex: r.colorHex,
        roundRank: idx + 1,
        gained,
        bonus,
        totalPoints: this.tourneyPoints[r.seatIdx],
      };
    });

    const hasMoreRounds = this.raceMode === 'tournament' && this.currentRoundIdx + 1 < this.tourneySchedule.length;
    this.screen = hasMoreRounds ? 'ROUND_STANDINGS' : 'GAME_OVER';
    this.engineApi?.sfx?.stopEngine?.();
    this.engineApi?.sfx?.setBgmTempo?.(1.0);
    if (this.screen === 'GAME_OVER') {
      this.engineApi?.sfx?.victory?.();
      const standings = this.getFinalStandings();
      if (!this._reportedMatchResult) {
        this._reportedMatchResult = true;
        this.engineApi?.reportMatchResult?.(
          standings.filter((r) => !r.isBot && Number.isInteger(r.humanSlot)).map((r) => ({ slot: r.humanSlot }))
        );
      }
      this.buildPodiumScene(standings);
      this.spawnConfetti();
    } else {
      this.engineApi?.sfx?.powerup?.();
    }
    this.syncAllPhones();
  }

  buildPodiumScene(standings) {
    if (!this.podiumScene) return;
    while (this.podiumScene.children.length > 0) {
      this.podiumScene.remove(this.podiumScene.children[0]);
    }
    this.podiumKarts = [];
    this.podiumScene.add(new THREE.HemisphereLight(0xffffff, 0x1e293b, 1.35));
    const pSpot = new THREE.DirectionalLight(0xfef08a, 1.5);
    pSpot.position.set(6, 14, 10);
    this.podiumScene.add(pSpot);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(10.5, 11.2, 0.5, 36),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.4 })
    );
    floor.position.y = -0.25;
    this.podiumScene.add(floor);

    const specs = [
      { rankIdx: 0, x: 0, h: 2.3, col: 0xfacc15 },
      { rankIdx: 1, x: -3.8, h: 1.5, col: 0xcbd5e1 },
      { rankIdx: 2, x: 3.8, h: 1.0, col: 0xd97706 },
    ];
    for (const sp of specs) {
      const ped = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, sp.h, 3.2),
        new THREE.MeshStandardMaterial({ color: sp.col, roughness: 0.3, metalness: 0.45 })
      );
      ped.position.set(sp.x, sp.h / 2, 0);
      this.podiumScene.add(ped);

      const r = standings[sp.rankIdx];
      if (r) {
        const kMesh = this.createKartMesh(r.colorInt, r.kartType || 'balanced');
        kMesh.scale.set(0.75, 0.75, 0.75);
        kMesh.position.set(sp.x, sp.h, 0);
        this.podiumScene.add(kMesh);
        this.podiumKarts.push({ mesh: kMesh, baseY: sp.h, phase: sp.rankIdx * 1.4 });
      }
    }
  }

  updateBumperArena(dt) {
    const ccMult = CC_MULTIPLIER[this.rules.speedClass] || 1.0;
    const R = this.arenaRadius;

    for (const r of this.racers) {
      if (!r.active) continue;
      if (r.eliminated) {
        if (r.mesh) r.mesh.visible = false;
        continue;
      }

      if (r.boostTimer > 0) r.boostTimer -= dt;
      if (r.ramCooldown > 0) r.ramCooldown -= dt;
      if (r.respawnTimer > 0) {
        r.respawnTimer -= dt;
        if (r.mesh) {
          r.mesh.position.y = Math.max(-6, r.mesh.position.y - 16 * dt);
          r.mesh.rotation.x += dt * 4;
        }
        if (r.respawnTimer <= 0) {
          const ang = Math.random() * Math.PI * 2;
          r.x = Math.cos(ang) * 14;
          r.z = Math.sin(ang) * 14;
          r.angle = Math.atan2(-r.x, -r.z);
          r.speed = 12;
          r.knockVx = 0;
          r.knockVz = 0;
          if (r.mesh) r.mesh.rotation.x = 0;
        }
        continue;
      }

      // AI targeting center or nearest opponent
      if (r.isBot) {
        const distC = Math.hypot(r.x, r.z);
        let tx = 0;
        let tz = 0;
        if (distC < R - 11) {
          const target = this.racers.find((o) => o.active && !o.eliminated && o.seatIdx !== r.seatIdx && o.respawnTimer <= 0);
          if (target) {
            tx = target.x;
            tz = target.z;
            if (Math.hypot(tx - r.x, tz - r.z) < 13 && r.ramCooldown <= 0) {
              r.boostTimer = 0.65;
              r.ramCooldown = 2.4;
            }
          }
        }
        const desired = Math.atan2(tx - r.x, tz - r.z);
        const diff = normalizeAngle(desired - r.angle);
        r.left = diff > 0.12;
        r.right = diff < -0.12;
        r.drift = Math.abs(diff) > 0.6;
      }

      const steerInput = (r.left ? 1 : 0) - (r.right ? 1 : 0);
      const steerAlpha = 1 - Math.exp(-(steerInput !== 0 ? 7.5 : 10.5) * dt);
      r.steerCurrent += (steerInput - r.steerCurrent) * steerAlpha;

      const stats = KART_STATS[r.kartType] || KART_STATS.balanced;
      const targetMax = stats.maxSpeed * 0.72 * ccMult * (r.boostTimer > 0 ? 1.55 : 1.0);
      r.speed = Math.min(targetMax, r.speed + stats.accel * 1.4 * dt);

      const sens = r.isBot ? 1.0 : r.steerSensitivity || 1.0;
      r.angle = normalizeAngle(r.angle + r.steerCurrent * stats.turn * 1.2 * sens * dt);

      r.x += (Math.sin(r.angle) * r.speed + r.knockVx) * dt;
      r.z += (Math.cos(r.angle) * r.speed + r.knockVz) * dt;
      r.knockVx *= Math.exp(-4.5 * dt);
      r.knockVz *= Math.exp(-4.5 * dt);

      // Ring-out check
      if (Math.hypot(r.x, r.z) > R + 0.5) {
        r.lives -= 1;
        this.shakeTimer = 0.3;
        this.engineApi?.sfx?.hit?.();
        if (r.mesh?.userData?.balloons) {
          r.mesh.userData.balloons.forEach((b, idx) => (b.visible = idx < r.lives));
        }
        if (r.lives <= 0) {
          r.eliminated = true;
          r.progress = this.raceTime;
          this.ticker = `💀 ${r.nickname} TERELIMINASI dari Bumper Arena!`;
        } else {
          r.respawnTimer = 1.25;
          this.ticker = `🌊 ${r.nickname} jatuh! Sisa ${r.lives} balon ❤️`;
        }
        if (r.humanSlot !== null) this.syncAllPhones({ [r.humanSlot]: 200 });
        continue;
      }

      // Smooth camera
      const camAngAlpha = 1 - Math.exp(-6.5 * dt);
      r.camAngle = normalizeAngle(r.camAngle + normalizeAngle(r.angle - r.camAngle) * camAngAlpha);
      r.camX += (r.x - Math.sin(r.camAngle) * 11.6 - r.camX) * (1 - Math.exp(-11 * dt));
      r.camZ += (r.z - Math.cos(r.camAngle) * 11.6 - r.camZ) * (1 - Math.exp(-11 * dt));
      r.camFov += ((r.boostTimer > 0 ? 78 : 66) - r.camFov) * (1 - Math.exp(-7 * dt));

      if (r.mesh) {
        r.mesh.position.set(r.x, 0, r.z);
        r.mesh.rotation.y = r.angle;
        r.mesh.rotation.z = -r.steerCurrent * 0.1;
        const { bodyRoot, driverGroup, steerWheel, wheels, flames, flameMat } = r.mesh.userData;
        if (bodyRoot) {
          bodyRoot.position.y = Math.sin(this.animTime * 24 + r.seatIdx) * 0.012 * Math.min(1, Math.abs(r.speed) / 30);
        }
        if (driverGroup) {
          driverGroup.rotation.z = -r.steerCurrent * 0.16;
          driverGroup.rotation.y = r.steerCurrent * 0.2;
        }
        if (steerWheel) {
          steerWheel.rotation.z = -r.steerCurrent * 0.65;
        }
        for (let w = 0; w < wheels.length; w++) {
          wheels[w].rotation.x += r.speed * dt * 0.45;
          if (w < 2) wheels[w].rotation.y = r.steerCurrent * 0.4;
        }
        if (flameMat) flameMat.color.setHex(0xf97316);
        for (const fl of flames) {
          fl.visible = r.boostTimer > 0;
          if (fl.visible) fl.scale.set(1, 1, 0.85 + Math.sin(this.animTime * 40) * 0.25);
        }
      }
    }

    // Heavy Sumo Knockback Collisions
    for (let i = 0; i < this.racers.length; i++) {
      const a = this.racers[i];
      if (!a.active || a.eliminated || a.respawnTimer > 0) continue;
      for (let j = i + 1; j < this.racers.length; j++) {
        const b = this.racers[j];
        if (!b.active || b.eliminated || b.respawnTimer > 0) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.01 && dist < 3.4) {
          const nx = dx / dist;
          const nz = dz / dist;
          const push = (3.4 - dist) * 0.6;
          a.x -= nx * push;
          a.z -= nz * push;
          b.x += nx * push;
          b.z += nz * push;

          const forceA = a.boostTimer > 0 ? 44 : 24;
          const forceB = b.boostTimer > 0 ? 44 : 24;
          b.knockVx += nx * forceA;
          b.knockVz += nz * forceA;
          a.knockVx -= nx * forceB;
          a.knockVz -= nz * forceB;
          this.engineApi?.sfx?.step?.();
        }
      }
    }

    const alive = this.racers.filter((r) => r.active && !r.eliminated);
    alive.forEach((r, idx) => (r.rank = idx + 1));
    if (alive.length <= 1) {
      if (alive[0]) alive[0].progress = 9999;
      this.finishCurrentRound();
      return;
    }

    const activeHumans = alive.filter((r) => !r.isBot);
    if (activeHumans.length > 0) {
      const avgSpeed = activeHumans.reduce((acc, r) => acc + Math.abs(r.speed || 0), 0) / activeHumans.length;
      this.engineApi?.sfx?.updateEngine?.(Math.min(1.25, avgSpeed / (52 * ccMult)));
    }

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.25) {
      this.hudSyncAccum = 0;
      this.syncAllPhones();
    }
  }

  update(dt) {
    this.animTime += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.shockwaveFlash > 0) this.shockwaveFlash = Math.max(0, this.shockwaveFlash - dt);

    for (const cf of this.confetti) {
      cf.x += cf.vx * dt;
      cf.y += cf.vy * dt;
      cf.rot += cf.vRot * dt;
      if (cf.y > this.height + 20) {
        cf.y = -15;
        cf.x = Math.random() * this.width;
      }
    }

    for (const item of this.animatedScenery) {
      if (!item.mesh) continue;
      if (item.type === 'spinY') {
        item.mesh.rotation.y += dt * item.speed;
      } else if (item.type === 'orbit') {
        item.angle += dt * item.speed;
        item.mesh.position.x = Math.cos(item.angle) * item.radius;
        item.mesh.position.z = Math.sin(item.angle) * item.radius;
        item.mesh.rotation.y = -item.angle;
      }
    }

    for (const [slot, em] of this.slotEmotes.entries()) {
      em.timer -= dt;
      if (em.timer <= 0) this.slotEmotes.delete(slot);
    }
    for (const [seatIdx, em] of this.seatEmotes.entries()) {
      em.timer -= dt;
      if (em.timer <= 0) this.seatEmotes.delete(seatIdx);
    }
    for (const [slot, rp] of this.reactionPrompts.entries()) {
      rp.timer -= dt;
      if (rp.timer <= 0) this.reactionPrompts.delete(slot);
    }

    if (this.screen === 'GARAGE_SETUP' && this.garageKartMesh) {
      this.garageKartMesh.rotation.y += dt * 0.9;
      return;
    }

    if (this.screen === 'GAME_OVER' && this.podiumKarts?.length) {
      for (const pk of this.podiumKarts) {
        pk.mesh.position.y = pk.baseY + Math.abs(Math.sin(this.animTime * 4 + pk.phase)) * 0.28;
        pk.mesh.rotation.y = Math.sin(this.animTime * 1.4 + pk.phase) * 0.35;
      }
      return;
    }

    if (this.screen === 'COUNTDOWN') {
      this.countdownTimer -= dt;
      const step = Math.ceil(this.countdownTimer);
      if (step >= 1 && step <= 3 && step < this.lastCountdownStep) {
        this.lastCountdownStep = step;
        this.engineApi?.sfx?.countdown?.(false);
        const litIdx = 3 - step; // 0, 1, 2
        this.startLights.forEach((lm, idx) => {
          lm?.material?.color?.setHex(idx <= litIdx ? 0xef4444 : 0x1e293b);
        });
      }
      if (this.countdownTimer <= 0) {
        this.screen = 'RACING';
        this.startLights.forEach((lm) => lm?.material?.color?.setHex(0x22c55e));
        this.engineApi?.sfx?.countdown?.(true);
        this.ticker = this.raceMode === 'bumper' ? 'FIGHT!! Tabrak lawan keluar arena!' : 'GO!! Balapan dimulai!';
        this.syncAllPhones();
      }
      return;
    }

    if (this.screen !== 'RACING') return;

    this.raceTime += dt;
    if (this.raceMode === 'bumper') {
      this.updateBumperArena(dt);
      return;
    }

    const trackDef = TRACK_DEFS[this.activeTrackId];
    const ccMult = CC_MULTIPLIER[this.rules.speedClass] || 1.0;

    // Spin & respawn Item Boxes
    for (const box of this.itemBoxes) {
      if (!box.active) {
        box.respawn -= dt;
        if (box.respawn <= 0) {
          box.active = true;
          if (box.mesh) box.mesh.visible = true;
        }
      } else if (box.mesh) {
        box.mesh.rotation.y += dt * 2.4;
        box.mesh.position.y = 1.4 + Math.sin(this.animTime * 3.5) * 0.25;
      }
    }

    // Spin & respawn Track Coins
    for (const c of this.coins) {
      if (!c.active) {
        c.respawn -= dt;
        if (c.respawn <= 0) {
          c.active = true;
          if (c.mesh) c.mesh.visible = true;
        }
      } else if (c.mesh) {
        c.mesh.rotation.y += dt * 3.6;
        c.mesh.position.y = 1.05 + Math.sin(this.animTime * 4 + c.x) * 0.16;
      }
    }

    // Update each racer
    for (const r of this.racers) {
      if (!r.active) continue;

      const stats = KART_STATS[r.kartType] || KART_STATS.balanced;
      if (r.boostTimer > 0) r.boostTimer -= dt;
      if (r.spinTimer > 0) r.spinTimer -= dt;
      if (r.shieldTimer > 0) r.shieldTimer -= dt;
      if (r.rampCooldown > 0) r.rampCooldown -= dt;
      if (r.itemRouletteTimer > 0) {
        r.itemRouletteTimer -= dt;
        r.rouletteTickAccum += dt;
        if (r.rouletteTickAccum >= 0.11) {
          r.rouletteTickAccum = 0;
          if (!r.isBot) this.engineApi?.sfx?.rouletteTick?.();
        }
        if (r.itemRouletteTimer <= 0) {
          r.itemRouletteTimer = 0;
          r.item = r.pendingItem || this.rollRandomItem(r.rank);
          r.pendingItem = null;
          if (!r.isBot) this.engineApi?.sfx?.itemPickup?.();
          if (r.humanSlot !== null) this.syncAllPhones({ [r.humanSlot]: 25 });
        }
      }

      // AI Bot Steering & Item Use
      if (r.isBot || r.finished) {
        const cur = this.getNearestTrackInfo(r.x, r.z);
        const lookT = (cur.t + 0.028) % 1;
        const targetSample = this.getTrackSampleAt(lookT);
        const tx = targetSample.pos.x + targetSample.right.x * r.aiLaneOffset;
        const tz = targetSample.pos.z + targetSample.right.z * r.aiLaneOffset;
        const desired = Math.atan2(tx - r.x, tz - r.z);
        const diff = normalizeAngle(desired - r.angle);
        r.left = diff > 0.1;
        r.right = diff < -0.1;
        r.drift = Math.abs(diff) > 0.45 && !r.finished;

        if (!r.finished && r.item) {
          r.aiItemDelay -= dt;
          if (r.aiItemDelay <= 0) {
            this.useItem(r);
            r.aiItemDelay = 1.4 + Math.random() * 1.4;
          }
        }
      }

      const steerInput = (r.left ? 1 : 0) - (r.right ? 1 : 0);
      const nearest = this.getNearestTrackInfo(r.x, r.z);
      const offRoad = nearest.dist > trackDef.roadWidth * 0.54 && r.heightY <= 0.2;

      // Smooth exponential steering ramp
      const steerRate = steerInput !== 0 ? 7.2 : 10.5;
      const steerAlpha = 1 - Math.exp(-steerRate * dt);
      r.steerCurrent += (steerInput - r.steerCurrent) * steerAlpha;
      if (Math.abs(r.steerCurrent) < 0.005 && steerInput === 0) r.steerCurrent = 0;

      // Drift charging & spark tier SFX
      if (r.drift && Math.abs(r.steerCurrent) > 0.25 && r.speed > 18 && r.spinTimer <= 0 && r.heightY <= 0.2) {
        r.driftCharge += dt;
        const tier = r.driftCharge >= 1.4 ? 2 : r.driftCharge >= 0.75 ? 1 : 0;
        if (tier > r.driftTierSound) {
          r.driftTierSound = tier;
          if (!r.isBot) this.engineApi?.sfx?.driftSpark?.(tier);
        }
      } else if (!r.drift) {
        r.driftCharge = 0;
        r.driftTierSound = 0;
      }

      // Slipstream Drafting behind rival ahead
      let inSlipstream = false;
      if (!r.finished && r.spinTimer <= 0 && r.boostTimer <= 0 && r.speed > 20) {
        const fx = Math.sin(r.angle);
        const fz = Math.cos(r.angle);
        for (const other of this.racers) {
          if (!other.active || other.seatIdx === r.seatIdx || other.finished) continue;
          const dx = other.x - r.x;
          const dz = other.z - r.z;
          const ahead = dx * fx + dz * fz;
          const lat = Math.abs(dx * fz - dz * fx);
          if (ahead > 4 && ahead < 20 && lat < 3.6) {
            inSlipstream = true;
            break;
          }
        }
      }
      if (inSlipstream) {
        r.slipstreamTimer += dt;
        r.slipstreamActive = r.slipstreamTimer > 0.35;
        if (r.slipstreamTimer >= 1.05) {
          r.slipstreamTimer = 0;
          r.boostTimer = Math.max(r.boostTimer, 1.05);
          if (!r.isBot) this.engineApi?.sfx?.boost?.();
          this.ticker = `💨 SLIPSTREAM! ${r.nickname} melesat menyalip!`;
        }
      } else {
        r.slipstreamTimer = Math.max(0, r.slipstreamTimer - dt * 1.5);
        r.slipstreamActive = false;
      }

      let targetMax = stats.maxSpeed * ccMult * (1 + Math.min(10, r.coins || 0) * 0.01);
      if (r.finished) targetMax *= 0.65;
      if (offRoad && r.boostTimer <= 0) targetMax *= 0.56;
      if (r.slipstreamActive) targetMax *= 1.12;
      if (r.boostTimer > 0) targetMax *= 1.38;

      if (r.spinTimer > 0) {
        r.speed = Math.max(0, r.speed - 36 * dt);
      } else if (r.speed < targetMax) {
        r.speed = Math.min(targetMax, r.speed + stats.accel * (r.boostTimer > 0 ? 2.2 : 1) * dt);
      } else {
        r.speed = Math.max(targetMax, r.speed - 28 * dt);
      }

      // Smooth progressive turn rate with per-player steerSensitivity
      const turnMult = r.drift ? 1.32 : 1.0;
      const sens = r.isBot ? 1.0 : r.steerSensitivity || 1.0;
      const speedFactor = Math.min(1, r.speed / 15);
      if (r.spinTimer <= 0) {
        r.angle = normalizeAngle(r.angle + r.steerCurrent * stats.turn * turnMult * sens * speedFactor * dt);
      }

      // Move kart (with subtle lateral slip while drifting)
      const moveAngle = r.angle - (r.drift ? r.steerCurrent * 0.14 : 0);
      r.x += Math.sin(moveAngle) * r.speed * dt;
      r.z += Math.cos(moveAngle) * r.speed * dt;

      // Vertical Jump Ramp gravity & landing mini-boost + suspension squash
      if (r.heightY > 0 || r.vy > 0) {
        r.heightY += r.vy * dt;
        r.vy -= 42 * dt;
        if (r.heightY <= 0) {
          r.heightY = 0;
          r.vy = 0;
          r.suspVy = -1.9;
          r.boostTimer = Math.max(r.boostTimer, 0.9);
          if (!r.isBot) this.engineApi?.sfx?.boost?.();
        }
      }

      // Soft outer barrier glide
      const after = this.getNearestTrackInfo(r.x, r.z);
      const maxOffset = trackDef.roadWidth * 0.85;
      if (after.dist > maxOffset) {
        const pullX = (after.sample.pos.x - r.x) / after.dist;
        const pullZ = (after.sample.pos.z - r.z) / after.dist;
        r.x = after.sample.pos.x - pullX * maxOffset;
        r.z = after.sample.pos.z - pullZ * maxOffset;
        r.speed *= 0.93;
        const trackHeading = Math.atan2(after.sample.tangent.x, after.sample.tangent.z);
        r.angle = normalizeAngle(r.angle + normalizeAngle(trackHeading - r.angle) * Math.min(1, 5 * dt));
      }

      // Smooth Chase Camera state per racer
      const camAngAlpha = 1 - Math.exp(-6.8 * dt);
      r.camAngle = normalizeAngle(r.camAngle + normalizeAngle(r.angle - r.camAngle) * camAngAlpha);
      const targetCamX = r.x - Math.sin(r.camAngle) * 11.6;
      const targetCamZ = r.z - Math.cos(r.camAngle) * 11.6;
      const camPosAlpha = 1 - Math.exp(-11 * dt);
      r.camX += (targetCamX - r.camX) * camPosAlpha;
      r.camZ += (targetCamZ - r.camZ) * camPosAlpha;
      const targetFov = r.boostTimer > 0 ? 77 : r.drift ? 68 : 64;
      r.camFov += (targetFov - r.camFov) * (1 - Math.exp(-7 * dt));

      // Boost Pads check
      if (r.heightY <= 0.25) {
        for (const bt of trackDef.boostTs) {
          const bs = this.getTrackSampleAt(bt);
          const dx = r.x - bs.pos.x;
          const dz = r.z - bs.pos.z;
          if (dx * dx + dz * dz < 16) {
            if (r.boostTimer < 0.9) {
              r.suspVy = -1.2;
              if (!r.isBot) this.engineApi?.sfx?.boost?.();
            }
            r.boostTimer = Math.max(r.boostTimer, 1.15);
          }
        }
      }

      // Jump Ramps check
      if (r.rampCooldown <= 0 && r.heightY <= 0.1) {
        for (const rmp of this.ramps) {
          const dx = r.x - rmp.x;
          const dz = r.z - rmp.z;
          if (dx * dx + dz * dz < 16) {
            r.vy = 17.5;
            r.heightY = 0.25;
            r.rampCooldown = 1.4;
            if (!r.isBot) this.engineApi?.sfx?.jump?.();
            break;
          }
        }
      }

      // Item Boxes pickup (triggers 0.72s Item Roulette!)
      if (!r.item && !r.pendingItem && !r.finished) {
        for (const box of this.itemBoxes) {
          if (!box.active) continue;
          const dx = r.x - box.x;
          const dz = r.z - box.z;
          if (dx * dx + dz * dz < 9) {
            box.active = false;
            box.respawn = 5.0;
            if (box.mesh) box.mesh.visible = false;
            r.pendingItem = this.rollRandomItem(r.rank);
            r.itemRouletteTimer = r.isBot ? 0.15 : 0.72;
            r.rouletteTickAccum = 0;
            if (!r.isBot) this.engineApi?.sfx?.rouletteTick?.();
            break;
          }
        }
      }

      // Track Coins pickup
      if (!r.finished && r.heightY <= 1.6) {
        for (const c of this.coins) {
          if (!c.active) continue;
          const dx = r.x - c.x;
          const dz = r.z - c.z;
          if (dx * dx + dz * dz < 7.5) {
            c.active = false;
            c.respawn = 12.0;
            if (c.mesh) c.mesh.visible = false;
            r.coins = Math.min(10, (r.coins || 0) + 1);
            r.suspVy = Math.min(r.suspVy, -0.45);
            if (!r.isBot) this.engineApi?.sfx?.step?.();
            break;
          }
        }
      }

      // Sector checkpoints & Lap counting
      const curT = after.t;
      const sector = Math.min(3, Math.floor(curT * 4));
      if (sector === r.maxSector + 1) {
        r.maxSector = sector;
      }
      if (r.lastT > 0.82 && curT < 0.18 && r.maxSector >= 2 && !r.finished) {
        const lapDuration = this.raceTime - r.lapStartTime;
        if (lapDuration > 3 && lapDuration < r.bestLapTime) {
          r.bestLapTime = lapDuration;
        }
        r.lapStartTime = this.raceTime;
        r.maxSector = 0;

        if (r.lap >= this.rules.laps) {
          r.finished = true;
          r.finishTime = this.raceTime;
          this.ticker = `🏁 ${r.nickname} melintasi garis FINISH!`;
        } else {
          r.lap += 1;
          this.engineApi?.sfx?.powerup?.();
          if (r.lap === this.rules.laps) {
            this.ticker = `🔥 FINAL LAP untuk ${r.nickname}!`;
            if (!this.finalLapTempoSet) {
              this.finalLapTempoSet = true;
              this.engineApi?.sfx?.setBgmTempo?.(1.16);
            }
          }
        }
      }
      r.lastT = curT;
      r.progress = r.finished ? 1000 - r.finishTime : (r.lap - 1) + curT;

      // Sync 3D Kart Mesh transforms (smooth drift yaw + spring suspension + driver lean + steering wheel)
      const targetDriftYaw = r.drift ? r.steerCurrent * 0.28 : 0;
      r.visualDriftYaw += (targetDriftYaw - r.visualDriftYaw) * (1 - Math.exp(-10 * dt));
      const targetRoll = -r.steerCurrent * (r.drift ? 0.14 : 0.08);
      r.visualRoll += (targetRoll - r.visualRoll) * (1 - Math.exp(-10 * dt));

      const springAcc = -125 * (r.suspY || 0) - 14 * (r.suspVy || 0);
      r.suspVy = (r.suspVy || 0) + springAcc * dt;
      r.suspY = Math.max(-0.22, Math.min(0.24, (r.suspY || 0) + r.suspVy * dt));
      const speedRatio = Math.min(1, Math.abs(r.speed || 0) / 55);
      const roadHum = Math.sin(this.animTime * 28 + r.seatIdx * 1.7) * 0.012 * speedRatio;
      const targetPitch = r.boostTimer > 0 ? -0.055 : (r.suspVy || 0) * 0.03;
      r.suspPitch += (targetPitch - (r.suspPitch || 0)) * (1 - Math.exp(-12 * dt));

      if (r.mesh) {
        r.mesh.position.set(r.x, r.heightY, r.z);
        const visualYaw = r.angle + (r.spinTimer > 0 ? r.spinTimer * 12 : r.visualDriftYaw);
        r.mesh.rotation.y = visualYaw;
        r.mesh.rotation.z = r.spinTimer > 0 ? 0 : r.visualRoll;
        r.mesh.rotation.x = r.heightY > 0 ? -r.vy * 0.025 : 0;

        const { bodyRoot, driverGroup, steerWheel, wheels, flames, flameMat, sparks, sparkMat, smokes, shield } =
          r.mesh.userData;
        if (bodyRoot) {
          bodyRoot.position.y = r.suspY + roadHum;
          bodyRoot.rotation.x = r.suspPitch;
        }
        if (driverGroup) {
          driverGroup.rotation.z = -r.steerCurrent * (r.drift ? 0.22 : 0.14);
          driverGroup.rotation.y = r.steerCurrent * 0.22;
        }
        if (steerWheel) {
          steerWheel.rotation.z = -r.steerCurrent * 0.72;
        }
        for (let w = 0; w < wheels.length; w++) {
          wheels[w].rotation.x += r.speed * dt * 0.45;
          if (w < 2) wheels[w].rotation.y = r.steerCurrent * 0.42;
        }
        const showFlames = r.boostTimer > 0 || r.driftCharge >= 0.75;
        if (flameMat) {
          flameMat.color.setHex(r.boostTimer > 0 || r.driftCharge >= 1.4 ? 0xf97316 : 0x38bdf8);
        }
        for (const fl of flames) {
          fl.visible = showFlames;
          if (showFlames) fl.scale.set(1, 1, 0.85 + Math.sin(this.animTime * 40) * 0.25);
        }
        const showSparks = r.drift && r.driftCharge >= 0.3 && r.heightY <= 0.1;
        if (sparkMat) {
          sparkMat.color.setHex(r.driftCharge >= 1.4 ? 0xe879f9 : r.driftCharge >= 0.75 ? 0xf97316 : 0x38bdf8);
        }
        if (sparks) {
          for (const sp of sparks) {
            sp.visible = showSparks && Math.sin(this.animTime * 55) > -0.3;
            if (sp.visible) sp.rotation.y += dt * 16;
          }
        }
        if (smokes) {
          const showSmoke = r.drift && r.speed > 18 && r.heightY <= 0.12;
          smokes.forEach((sm, idx) => {
            sm.visible = showSmoke;
            if (showSmoke) {
              const pulse = 0.75 + Math.abs(Math.sin(this.animTime * 18 + idx * 2.1)) * 0.65;
              sm.scale.set(pulse, pulse, pulse);
            }
          });
        }
        if (shield) {
          shield.visible = r.shieldTimer > 0;
          shield.rotation.y += dt * 3;
        }
      }
    }

    // Kart-to-kart gentle bump separation
    for (let i = 0; i < this.racers.length; i++) {
      const a = this.racers[i];
      if (!a.active) continue;
      for (let j = i + 1; j < this.racers.length; j++) {
        const b = this.racers[j];
        if (!b.active) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.01 && dist < 2.9 && Math.abs(a.heightY - b.heightY) < 2) {
          const push = (2.9 - dist) * 0.5;
          const nx = dx / dist;
          const nz = dz / dist;
          a.x -= nx * push;
          a.z -= nz * push;
          b.x += nx * push;
          b.z += nz * push;
        }
      }
    }

    // Banana hazards collision
    for (let i = this.bananas.length - 1; i >= 0; i--) {
      const bn = this.bananas[i];
      bn.ttl -= dt;
      let hit = bn.ttl <= 0;
      if (!hit) {
        for (const r of this.racers) {
          if (!r.active || r.finished || r.spinTimer > 0 || r.heightY > 1.2) continue;
          if (bn.ttl > 24.4 && r.seatIdx === bn.ownerSeat) continue;
          if (Math.hypot(r.x - bn.x, r.z - bn.z) < 2.3) {
            this.applyHit(r, bn.ownerSeat, 'Kulit Pisang 🍌');
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        if (bn.mesh && this.entityGroup) this.entityGroup.remove(bn.mesh);
        this.bananas.splice(i, 1);
      }
    }

    // Rockets movement & collision
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const rk = this.rockets[i];
      rk.ttl -= dt;
      rk.x += rk.vx * dt;
      rk.z += rk.vz * dt;
      if (rk.mesh) rk.mesh.position.set(rk.x, 0.9, rk.z);

      let hit = rk.ttl <= 0;
      if (!hit) {
        for (const r of this.racers) {
          if (!r.active || r.finished || r.seatIdx === rk.ownerSeat || r.heightY > 1.8) continue;
          if (Math.hypot(r.x - rk.x, r.z - rk.z) < 2.8) {
            this.applyHit(r, rk.ownerSeat, 'Roket 🚀');
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        if (rk.mesh && this.entityGroup) this.entityGroup.remove(rk.mesh);
        this.rockets.splice(i, 1);
      }
    }

    // Homing Blue Shell movement & explosion on leader
    for (let i = this.blueShells.length - 1; i >= 0; i--) {
      const bs = this.blueShells[i];
      bs.ttl -= dt;
      const leader =
        this.racers.find((x) => x.active && !x.finished && x.rank === 1 && x.seatIdx !== bs.ownerSeat) ||
        this.racers[bs.targetSeat];
      let hit = bs.ttl <= 0 || !leader || !leader.active;
      if (!hit) {
        const dx = leader.x - bs.x;
        const dz = leader.z - bs.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 3.0) {
          this.applyHit(leader, bs.ownerSeat, 'Blue Shell 🔵');
          hit = true;
        } else {
          const spd = 72;
          bs.x += (dx / dist) * spd * dt;
          bs.z += (dz / dist) * spd * dt;
          if (bs.mesh) {
            bs.mesh.position.set(bs.x, 2.1 + Math.sin(this.animTime * 10) * 0.4, bs.z);
            bs.mesh.rotation.y += dt * 10;
          }
        }
      }
      if (hit) {
        if (bs.mesh && this.entityGroup) this.entityGroup.remove(bs.mesh);
        this.blueShells.splice(i, 1);
      }
    }

    // Update live rankings (#1..#4) + detect overtaking to #1
    const ranked = this.racers
      .filter((r) => r.active)
      .sort((a, b) => b.progress - a.progress);

    ranked.forEach((r, idx) => {
      const newRank = idx + 1;
      if (newRank === 1 && r.prevRank > 1 && this.raceTime > 3 && !r.finished) {
        this.seatEmotes.set(r.seatIdx, { emoji: '👑', timer: 1.8 });
        if (r.humanSlot !== null) {
          this.setReactionPrompt(r.humanSlot, 'CAPTURE', '👑 Kamu menyalip ke Posisi #1! Emote:', [5, 4, 2, 0]);
        }
      }
      r.prevRank = r.rank;
      r.rank = newRank;
    });

    // Check race end condition
    const activeHumans = this.racers.filter((r) => r.active && !r.isBot);
    const allHumansDone = activeHumans.length > 0 && activeHumans.every((r) => r.finished);
    const allActiveDone = ranked.every((r) => r.finished);

    if (ranked[0]?.finished) {
      this.finishGraceTimer += dt;
    }
    if (allActiveDone || allHumansDone || this.finishGraceTimer >= 10) {
      this.finishCurrentRound();
      return;
    }

    if (activeHumans.length > 0) {
      const avgSpeed = activeHumans.reduce((acc, r) => acc + Math.abs(r.speed || 0), 0) / activeHumans.length;
      this.engineApi?.sfx?.updateEngine?.(Math.min(1.25, avgSpeed / (65 * ccMult)));
    }

    // Throttled HUD sync to phones (4x per second)
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.25) {
      this.hudSyncAccum = 0;
      this.syncAllPhones();
    }
  }

  syncAllPhones(vibrateMap = {}) {
    if (!this.engineApi?.sendToPlayer) return;

    if (this.screen === 'MAIN_MENU' || this.screen === 'RULES') {
      for (const h of this.humans.values()) {
        this.engineApi.sendToPlayer(h.slot, {
          phase: this.screen,
          myColor: SEAT_COLORS[h.seatIdx].hex,
          myNickname: h.nickname,
        });
      }
      return;
    }

    if (this.screen === 'GARAGE_SETUP') {
      const colors = SEAT_COLORS.map((c, idx) => {
        const owner = this.getHumanAtSeat(idx);
        return {
          seatIdx: idx,
          name: c.name,
          color: c.hex,
          ownerSlot: owner ? owner.slot : null,
          ownerName: owner ? owner.nickname : null,
        };
      });
      const canStart = this.canStartRace();
      const startWarning = canStart ? '' : 'Aktifkan AI Bot atau ajak minimal 2 pemain untuk mulai.';
      const tracks = TRACK_IDS.map((id) => ({
        id,
        name: TRACK_DEFS[id].name,
        lengthLabel: TRACK_DEFS[id].lengthLabel,
        tagline: TRACK_DEFS[id].tagline,
      }));

      for (const h of this.humans.values()) {
        this.engineApi.sendToPlayer(h.slot, {
          phase: 'GARAGE_SETUP',
          raceMode: this.raceMode,
          mySeatIdx: h.seatIdx,
          myColor: SEAT_COLORS[h.seatIdx].hex,
          myNickname: h.nickname,
          myReady: h.ready,
          myKartType: h.kartType,
          myAvatar: h.avatar,
          colors,
          tracks,
          rules: this.rules,
          canStart,
          startWarning,
        });
      }
      return;
    }

    if (this.screen === 'ROUND_STANDINGS') {
      const nextTrackId = this.tourneySchedule[this.currentRoundIdx + 1] || 'metro';
      const nextTrackName = TRACK_DEFS[nextTrackId]?.name || nextTrackId;

      for (const r of this.racers) {
        if (r.humanSlot === null) continue;
        const row = this.lastRoundSummary.find((x) => x.seatIdx === r.seatIdx);
        this.engineApi.sendToPlayer(r.humanSlot, {
          phase: 'ROUND_STANDINGS',
          myColor: r.colorHex,
          roundNumber: this.currentRoundIdx + 1,
          totalRounds: this.tourneySchedule.length,
          myRoundRank: `#${row?.roundRank || 1}`,
          myTotalPoints: row?.totalPoints ?? 0,
          nextTrackName,
        });
      }
      return;
    }

    if (this.screen === 'GAME_OVER') {
      const standings = this.getFinalStandings();
      const winner = standings[0];
      for (const r of this.racers) {
        if (r.humanSlot === null) continue;
        const myIdx = standings.findIndex((s) => s.seatIdx === r.seatIdx);
        this.engineApi.sendToPlayer(r.humanSlot, {
          phase: 'GAME_OVER',
          raceMode: this.raceMode,
          myColor: r.colorHex,
          winnerSlot: winner?.humanSlot ?? null,
          winnerName: winner?.nickname || 'Juara',
          rankText:
            this.raceMode === 'tournament'
              ? `Peringkat Akhir #${myIdx + 1} • Total ${this.tourneyPoints[r.seatIdx]} PTS`
              : `Finis Posisi #${myIdx + 1}`,
        });
      }
      return;
    }

    // COUNTDOWN or RACING
    const isBumper = this.raceMode === 'bumper';
    const roundLabel = isBumper
      ? '🥊 BUMPER ARENA'
      : this.raceMode === 'tournament'
      ? `RONDE ${this.currentRoundIdx + 1}/${this.tourneySchedule.length}`
      : TRACK_DEFS[this.activeTrackId].name;

    for (const r of this.racers) {
      if (r.humanSlot === null) continue;
      this.engineApi.sendToPlayer(
        r.humanSlot,
        {
          phase: this.screen,
          raceMode: this.raceMode,
          myColor: r.colorHex,
          posLabel: isBumper ? (r.eliminated ? '💀 OUT' : `${'❤️'.repeat(Math.max(0, r.lives))}`) : `#${r.rank}`,
          lapLabel: isBumper ? 'SUMO 3D' : `LAP ${Math.min(r.lap, this.rules.laps)}/${this.rules.laps}`,
          roundLabel,
          item: isBumper
            ? r.ramCooldown <= 0 && !r.eliminated
              ? { icon: '💥', name: 'RAM DASH!' }
              : null
            : r.item,
          reactionPrompt: this.getActiveReactionPrompt(r.humanSlot),
        },
        vibrateMap[r.humanSlot] || 0
      );
    }
  }

  getFinalStandings() {
    return this.racers
      .filter((r) => r.active)
      .sort((a, b) => {
        if (this.raceMode === 'bumper') {
          if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
          if (a.lives !== b.lives) return b.lives - a.lives;
          return b.progress - a.progress;
        }
        if (this.raceMode === 'tournament') {
          return this.tourneyPoints[b.seatIdx] - this.tourneyPoints[a.seatIdx] || a.rank - b.rank;
        }
        return a.rank - b.rank;
      });
  }

  getViewportSpecs() {
    const humanRacers = this.racers.filter((r) => r.active && !r.isBot);
    const activeRacers = this.racers.filter((r) => r.active);
    const count = humanRacers.length;

    if (count <= 1) {
      const target = humanRacers[0] || activeRacers[0];
      return target ? [{ racer: target, x: 0, y: 0, w: this.width, h: this.height }] : [];
    }

    if (count === 2) {
      const hw = this.width / 2;
      return [
        { racer: humanRacers[0], x: 0, y: 0, w: hw, h: this.height },
        { racer: humanRacers[1], x: hw, y: 0, w: hw, h: this.height },
      ];
    }

    // 3 or 4 human racers -> 2x2 Quad Split-Screen
    const hw = this.width / 2;
    const hh = this.height / 2;
    const list = [...humanRacers];
    if (list.length === 3) {
      const bot = activeRacers.find((r) => r.isBot);
      if (bot) list.push(bot);
    }

    const slots = [
      { x: 0, y: 0, w: hw, h: hh },
      { x: hw, y: 0, w: hw, h: hh },
      { x: 0, y: hh, w: hw, h: hh },
      { x: hw, y: hh, w: hw, h: hh },
    ];

    return list.slice(0, 4).map((racer, i) => ({ racer, ...slots[i] }));
  }

  renderWebGL() {
    if (!this.renderer || !this.scene) return;

    if (this.screen === 'GARAGE_SETUP' && this.garageScene) {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, this.width, this.height);
      this.renderer.render(this.garageScene, this.garageCamera);
      return;
    }

    if (this.screen === 'GAME_OVER' && this.podiumScene && this.podiumCamera) {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, this.width, this.height);
      const ang = this.animTime * 0.25;
      this.podiumCamera.aspect = this.width / this.height;
      this.podiumCamera.updateProjectionMatrix();
      this.podiumCamera.position.set(Math.sin(ang) * 4.5, 5.2, 13.5);
      this.podiumCamera.lookAt(0, 2.0, 0);
      this.renderer.render(this.podiumScene, this.podiumCamera);
      return;
    }

    if (this.screen === 'MAIN_MENU' || this.screen === 'RULES' || this.screen === 'ROUND_STANDINGS' || this.screen === 'GAME_OVER') {
      // Live 3D flyover camera orbiting the active 3D circuit!
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, this.width, this.height);
      const cam = this.cameras[0];
      cam.aspect = this.width / this.height;
      cam.updateProjectionMatrix();
      const angle = this.animTime * 0.2;
      cam.position.set(Math.cos(angle) * 235, 98, Math.sin(angle) * 235);
      cam.lookAt(0, 0, 0);
      this.renderer.render(this.scene, cam);
      return;
    }

    // COUNTDOWN / RACING -> Adaptive 1P / 2P / 4P 3D Split-Screen
    const views = this.getViewportSpecs();
    this.renderer.setScissorTest(true);
    const shakeAmt = this.shakeTimer > 0 ? this.shakeTimer * 1.4 : 0;

    views.forEach((v, idx) => {
      const cam = this.cameras[idx];
      const r = v.racer;
      // WebGL viewport Y is bottom-up
      const glY = this.height - v.y - v.h;
      this.renderer.setViewport(v.x, glY, v.w, v.h);
      this.renderer.setScissor(v.x, glY, v.w, v.h);

      cam.aspect = v.w / v.h;
      cam.fov = r.camFov || 64;
      cam.updateProjectionMatrix();

      const camHeight = 5.4 + (r.heightY || 0) * 0.55;
      const sx = shakeAmt ? (Math.random() - 0.5) * shakeAmt : 0;
      const sy = shakeAmt ? (Math.random() - 0.5) * shakeAmt : 0;
      cam.position.set(r.camX + sx, camHeight + sy, r.camZ);
      cam.lookAt(r.x + Math.sin(r.camAngle) * 12, 1.5 + (r.heightY || 0) * 0.4, r.z + Math.cos(r.camAngle) * 12);

      this.renderer.render(this.scene, cam);
    });

    this.renderer.setScissorTest(false);
  }

  renderMainMenuHud() {
    const { ctx, width, height } = this;
    ctx.fillStyle = 'rgba(7, 11, 20, 0.56)';
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 140, 62, 280, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#090d16';
    ctx.font = '900 13px sans-serif';
    ctx.fillText('3D WEBGL SPLIT-SCREEN', width / 2, 79);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 66px sans-serif';
    ctx.fillText('🏎️ TURBO KART 3D', width / 2, 154);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('Pilih mode balapan langsung dari HP Player 1', width / 2, 204);

    const cards = [
      {
        x: width / 2 - 530,
        title: '⚡ QUICK RACE',
        sub: '1 sirkuit cepat, Drift & Jump!',
        badge: '1 BALAPAN',
        color: '#22d3ee',
      },
      {
        x: width / 2 - 170,
        title: '🏆 TURNAMEN',
        sub: 'Seri multi-ronde + Custom Rules!',
        badge: 'CUSTOM CUP',
        color: '#fbbf24',
      },
      {
        x: width / 2 + 190,
        title: '🥊 BUMPER ARENA',
        sub: 'Tabrak lawan keluar arena 3D!',
        badge: 'SUMO BATTLE',
        color: '#f43f5e',
      },
    ];

    for (const c of cards) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      ctx.roundRect(c.x, 256, 340, 190, 26);
      ctx.fill();
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.roundRect(c.x + 95, 278, 150, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#090d16';
      ctx.font = '900 11px sans-serif';
      ctx.fillText(c.badge, c.x + 170, 291);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 25px sans-serif';
      ctx.fillText(c.title, c.x + 170, 344);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 14px sans-serif';
      ctx.fillText(c.sub, c.x + 170, 396);
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 16px sans-serif';
    ctx.fillText('📜 Cara Main & Item    •    🏠 Kembali ke Store Game', width / 2, 502);

    // Connected racers bar
    const humans = Array.from(this.humans.values()).sort((a, b) => a.slot - b.slot);
    const pw = 220;
    const gap = 16;
    let sx = width / 2 - (humans.length * pw + Math.max(0, humans.length - 1) * gap) / 2;
    for (const h of humans) {
      const col = SEAT_COLORS[h.seatIdx].hex;
      const py = height - 92;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.beginPath();
      ctx.roundRect(sx, py, pw, 54, 16);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 16px sans-serif';
      ctx.fillText(`${h.avatar} ${h.nickname}`, sx + 18, py + 27);

      const em = this.slotEmotes.get(h.slot);
      if (em) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(sx + pw - 48, py - 18, 40, 30, 15);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.font = '18px sans-serif';
        ctx.fillText(em.emoji, sx + pw - 28, py - 3);
      }
      sx += pw + gap;
    }
  }

  renderRulesHud() {
    const { ctx, width, height } = this;
    ctx.fillStyle = 'rgba(7, 11, 20, 0.78)';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.beginPath();
    ctx.roundRect(140, 74, width - 280, height - 148, 28);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 34px sans-serif';
    ctx.fillText('📜 CARA MAIN & DAFTAR ITEM TURBO KART 3D', width / 2, 134);

    const rows = [
      ['🎮 Auto-Gas & Setir', 'Mobil otomatis melaju! Fokus tekan ◀ / ▶ di kiri layar HP untuk menyetir.'],
      ['🔥 Drift Mini-Turbo', 'Tahan tombol DRIFT saat belok hingga knalpot menyala, lalu lepas untuk boost!'],
      ['🍄 Turbo & 🛡️ Shield', 'Mushroom memberi boost & kebal off-road; Shield menangkis pisang & roket selama 5.5 detik.'],
      ['🍌 Pisang & 🚀 Roket', 'Jatuhkan Pisang di belakang atau tembak Roket ke depan untuk membuat lawan spin-out!'],
      ['🏆 Turnamen Custom Rules', 'Player 1 bisa menentukan jumlah ronde, urutan sirkuit, kelas CC (100–200cc), item, dan sistem skor!'],
    ];
    rows.forEach(([t, d], i) => {
      const y = 198 + i * 78;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(184, y, width - 368, 64, 16);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38bdf8';
      ctx.font = '800 18px sans-serif';
      ctx.fillText(t, 210, y + 22);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '500 14px sans-serif';
      ctx.fillText(d, 210, y + 46);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 15px sans-serif';
    ctx.fillText('Tekan "◀ KEMBALI KE MAIN MENU" di HP Player 1', width / 2, height - 104);
  }

  renderGarageHud() {
    const { ctx, width } = this;
    const isTourney = this.raceMode === 'tournament';

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px sans-serif';
    ctx.fillText(
      isTourney ? '🏆 GARAGE & CUSTOM RULES TURNAMEN' : '⚡ GARAGE QUICK RACE 3D',
      40,
      28
    );

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('Semua pemain: pilih warna, tipe kart & avatar di HP  •  P1: atur sirkuit/rules & mulai!', 40, 72);

    // Bottom-left caption under rotating 3D Kart (+ live mini circuit silhouette)
    const leaderH = this.humans.get(this.getLeaderSlot());
    const leaderColor = SEAT_COLORS[leaderH ? leaderH.seatIdx : 0].hex;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.beginPath();
    ctx.roundRect(40, 594, 520, 84, 20);
    ctx.fill();
    ctx.strokeStyle = leaderColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = leaderColor;
    ctx.font = '900 14px sans-serif';
    ctx.fillText('3D SHOWROOM PREVIEW (PLAYER 1)', 64, 610);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px sans-serif';
    ctx.fillText(
      `${leaderH?.avatar || '🏎️'} ${leaderH?.nickname || 'Player 1'}  •  ${KART_STATS[leaderH?.kartType || 'balanced'].label}`,
      64,
      638
    );

    if (this.raceMode !== 'bumper' && this.trackSamples.length > 0 && this.trackBounds) {
      const b = this.trackBounds;
      const bw = Math.max(1, b.maxX - b.minX);
      const bh = Math.max(1, b.maxZ - b.minZ);
      const gScale = Math.min(72 / bw, 56 / bh);
      const gCx = 502;
      const gCy = 636;
      const midX = (b.minX + b.maxX) / 2;
      const midZ = (b.minZ + b.maxZ) / 2;
      ctx.beginPath();
      for (let i = 0; i < this.trackSamples.length; i += 6) {
        const p = this.trackSamples[i].pos;
        const px = gCx + (p.x - midX) * gScale;
        const py = gCy + (p.z - midZ) * gScale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // Right Panel: 4 Racers + Active Rules Summary
    const rx = 600;
    const rw = width - rx - 40;

    // 4 Racer cards (2x2)
    const cw = (rw - 16) / 2;
    const ch = 104;
    for (let i = 0; i < 4; i++) {
      const col = SEAT_COLORS[i];
      const h = this.getHumanAtSeat(i);
      const x = rx + (i % 2) * (cw + 16);
      const y = 114 + Math.floor(i / 2) * (ch + 14);

      ctx.fillStyle = h ? 'rgba(15, 23, 42, 0.9)' : 'rgba(15, 23, 42, 0.6)';
      ctx.beginPath();
      ctx.roundRect(x, y, cw, ch, 18);
      ctx.fill();
      ctx.strokeStyle = h ? col.hex : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = h ? 3 : 1.5;
      ctx.stroke();

      ctx.fillStyle = col.hex;
      ctx.font = '900 12px sans-serif';
      ctx.fillText(`P${i + 1} • ${col.name.toUpperCase()}`, x + 16, y + 14);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 19px sans-serif';
      const title = h
        ? `${h.avatar} ${h.nickname}`
        : this.rules.fillBots
        ? `🤖 Bot ${col.name}`
        : 'Kursi Kosong';
      ctx.fillText(title.slice(0, 16), x + 16, y + 38);

      ctx.fillStyle = h?.ready ? '#34d399' : '#94a3b8';
      ctx.font = '700 12px sans-serif';
      const sub = h
        ? `${KART_STATS[h.kartType].label}  •  ${h.ready ? '✓ SIAP' : 'Mengatur...'}`
        : this.rules.fillBots
        ? 'AI Pembalap Otomatis'
        : 'Tidak ikut (Bot OFF)';
      ctx.fillText(sub, x + 16, y + 72);
    }

    // Rules Card
    const boxY = 358;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(rx, boxY, rw, 320, 22);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const isBumper = this.raceMode === 'bumper';

    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 14px sans-serif';
    ctx.fillText(
      isTourney ? '🏆 ATURAN TURNAMEN AKTIF' : isBumper ? '🥊 ATURAN BUMPER ARENA (SUMO 3D)' : '⚡ PENGATURAN QUICK RACE',
      rx + 22,
      boxY + 20
    );

    const activeTrackDef = TRACK_DEFS[this.rules.trackId] || TRACK_DEFS.metro;
    const ruleRows = isBumper
      ? [
          ['Arena Pertarungan', '⭕ Floating Neon Sumo Ring'],
          ['Nyawa Pemain', '❤️❤️❤️ 3 Balon (Ring-Out = -1)'],
          ['Aksi Khusus (Tombol Kanan)', '💥 Ram Dash Boost (Cooldown 2.2s)'],
          ['Kelas Kecepatan', this.rules.speedClass],
          ['Kamera TV', 'Adaptive Split-Screen 3D (1P–4P)'],
          ['AI Bot Pengisi', this.rules.fillBots ? '🤖 ON (4 Pembalap)' : '👥 OFF (Manusia Saja)'],
        ]
      : isTourney
      ? [
          ['Jumlah Seri', `${this.rules.rounds} Ronde (${this.rules.trackOrder === 'random' ? 'Trek Acak' : `Mulai ${activeTrackDef.name.split(' ').slice(1).join(' ')}`})`],
          ['Lap per Sirkuit', `${this.rules.laps} Lap`],
          ['Kelas Kecepatan', this.rules.speedClass],
          ['Aturan Item Box', this.rules.itemRule === 'chaos' ? '🎁 Chaos (+BlueShell/Shockwave)' : this.rules.itemRule === 'turbo' ? '🍄 Turbo Only' : '🚫 Tanpa Item'],
          ['Sistem Poin', `${this.rules.scoringRule === 'winner' ? 'Winner (15-5-2-0)' : 'Standard (10-6-4-2)'}${this.rules.fastestLapBonus ? ' +2 FastLap' : ''}`],
          ['AI Bot Pengisi', this.rules.fillBots ? '🤖 ON (4 Pembalap)' : '👥 OFF (Manusia Saja)'],
        ]
      : [
          ['Sirkuit 3D', `${activeTrackDef.name} (${activeTrackDef.lengthLabel})`],
          ['Jumlah Lap', `${this.rules.laps} Lap`],
          ['Kelas Kecepatan', this.rules.speedClass],
          ['Aturan Item Box', this.rules.itemRule === 'chaos' ? '🎁 Chaos (+BlueShell/Shockwave)' : this.rules.itemRule === 'turbo' ? '🍄 Turbo Only' : '🚫 Tanpa Item'],
          ['Kamera TV', 'Adaptive Split-Screen 3D (1P–4P)'],
          ['AI Bot Pengisi', this.rules.fillBots ? '🤖 ON (4 Pembalap)' : '👥 OFF (Manusia Saja)'],
        ];

    ruleRows.forEach(([k, v], i) => {
      const y = boxY + 54 + i * 42;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(rx + 20, y, rw - 40, 34, 10);
      ctx.fill();

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 13px sans-serif';
      ctx.fillText(k, rx + 34, y + 17);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 13px sans-serif';
      ctx.fillText(v, rx + rw - 34, y + 17);
    });
  }

  renderRaceHud() {
    const { ctx, width, height } = this;
    const views = this.getViewportSpecs();
    const isBumper = this.raceMode === 'bumper';
    const isSplit = views.length > 1;

    // Per-viewport Split-Screen Floating Arcade HUD overlays
    for (const v of views) {
      const r = v.racer;
      const compact = v.w < 700 || v.h < 420;
      const pad = compact ? 12 : 22;

      // Speed-lines effect during Boost or Slipstream
      if (r.boostTimer > 0 || r.slipstreamActive) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(v.x, v.y, v.w, v.h);
        ctx.clip();
        ctx.strokeStyle = r.boostTimer > 0 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 2.5;
        const cx = v.x + v.w / 2;
        const cy = v.y + v.h / 2;
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2 + (this.animTime * 4) % 1;
          const r1 = Math.min(v.w, v.h) * 0.38;
          const r2 = Math.max(v.w, v.h) * 0.72;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
          ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Split border
      if (isSplit) {
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 4;
        ctx.strokeRect(v.x, v.y, v.w, v.h);
      }

      // Top-Left: Translucent Glass Item Circle + Compact Player Pill
      const slotR = compact ? 22 : 30;
      const itemCx = v.x + pad + slotR;
      const itemCy = v.y + pad + slotR;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
      ctx.beginPath();
      ctx.arc(itemCx, itemCy, slotR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = r.item || (isBumper && r.ramCooldown <= 0) ? '#fbbf24' : 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${compact ? 22 : 30}px sans-serif`;
      const roulettePool = ['🍄', '🚀', '🍌', '🛡️', '🔵', '⚡'];
      const isSpinningItem = !isBumper && r.itemRouletteTimer > 0;
      const rightIcon = isBumper
        ? r.ramCooldown <= 0
          ? '💥'
          : '⏳'
        : isSpinningItem
        ? roulettePool[Math.floor(this.animTime * 16 + r.seatIdx) % roulettePool.length]
        : r.item
        ? r.item.icon
        : '·';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(rightIcon, itemCx, itemCy + 1);

      // Compact racer nameplate beside item circle
      const tagX = itemCx + slotR + 10;
      const tagY = itemCy - 15;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
      ctx.beginPath();
      ctx.roundRect(tagX, tagY, compact ? 132 : 162, 30, 15);
      ctx.fill();
      ctx.strokeStyle = r.colorHex;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${compact ? 12 : 14}px sans-serif`;
      ctx.fillText(`${r.avatar} ${r.nickname.slice(0, 10)}`, tagX + 12, itemCy);
      ctx.restore();

      // Bottom-Left: Clean Bold Outlined Coins & Lap (Mario Kart Style — no heavy box!)
      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `italic 900 ${compact ? 20 : 28}px sans-serif`;
      ctx.lineWidth = compact ? 5 : 6;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(9, 13, 22, 0.92)';
      const botY = v.y + v.h - (compact ? 26 : 38);
      const botLabel = isBumper
        ? `${r.eliminated ? '💀 OUT' : '❤️'.repeat(Math.max(0, r.lives))}  ${r.ramCooldown <= 0 ? '💥 SIAP' : `CD ${r.ramCooldown.toFixed(1)}s`}`
        : `🪙 ${String(r.coins || 0).padStart(2, '0')}   🏁 ${Math.min(r.lap, this.rules.laps)}/${this.rules.laps}`;
      ctx.strokeText(botLabel, v.x + pad + 4, botY);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(botLabel, v.x + pad + 4, botY);
      ctx.restore();

      // Bottom-Right: Giant Arcade Gradient Outline Rank Number
      if (!isBumper || !r.eliminated) {
        ctx.save();
        const rankStr = isBumper ? `${r.rank}` : `${r.rank}`;
        const rx = v.x + v.w - (compact ? 36 : 56);
        const ry = v.y + v.h - (compact ? 36 : 52);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `italic 900 ${compact ? 48 : 74}px sans-serif`;
        ctx.lineWidth = compact ? 7 : 10;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#0f172a';
        ctx.strokeText(rankStr, rx, ry);
        const rGrad = ctx.createLinearGradient(rx, ry - 32, rx, ry + 32);
        if (r.rank === 1) {
          rGrad.addColorStop(0, '#fef08a');
          rGrad.addColorStop(1, '#eab308');
        } else {
          rGrad.addColorStop(0, '#fed7aa');
          rGrad.addColorStop(1, '#ea580c');
        }
        ctx.fillStyle = rGrad;
        ctx.fillText(rankStr, rx, ry);
        ctx.restore();
      }

      // Drift charge or Slipstream indicator bar at bottom-center of viewport
      if (r.slipstreamActive) {
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(34, 211, 238, 0.95)';
        ctx.font = '900 12px sans-serif';
        ctx.fillText('💨 SLIPSTREAM!', v.x + v.w / 2, v.y + v.h - 32);
      }
      if (r.driftCharge > 0.05) {
        const pct = Math.min(1, r.driftCharge / 1.4);
        ctx.fillStyle = 'rgba(15,23,42,0.75)';
        ctx.beginPath();
        ctx.roundRect(v.x + v.w / 2 - 70, v.y + v.h - 24, 140, 10, 5);
        ctx.fill();
        ctx.fillStyle = r.driftCharge >= 1.4 ? '#e879f9' : r.driftCharge >= 0.75 ? '#f97316' : '#38bdf8';
        ctx.beginPath();
        ctx.roundRect(v.x + v.w / 2 - 70, v.y + v.h - 24, 140 * pct, 10, 5);
        ctx.fill();
      }

      // Comic Emote Speech Bubble over viewport kart!
      const em = this.seatEmotes.get(r.seatIdx);
      if (em) {
        const bx = v.x + v.w * 0.5;
        const by = v.y + v.h * 0.58;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(bx - 36, by - 44, 72, 42, 21);
        ctx.fill();
        ctx.strokeStyle = r.colorHex;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(em.emoji, bx, by - 22);
      }
    }

    // Floating Translucent Ribbon Minimap (MK8 Style)
    if (this.screen === 'RACING') {
      const mw = isSplit ? 124 : 162;
      const mh = isSplit ? 100 : 130;
      const mx = views.length === 1 ? width - mw - 26 : width / 2 - mw / 2;
      const my = views.length === 1 ? height - mh - 110 : views.length === 2 ? height - mh - 24 : height / 2 - mh / 2;

      const mapCx = mx + mw / 2;
      const mapCy = my + mh / 2;
      const bounds = this.trackBounds || { minX: -200, maxX: 200, minZ: -175, maxZ: 175 };
      const bw = Math.max(1, bounds.maxX - bounds.minX);
      const bh = Math.max(1, bounds.maxZ - bounds.minZ);
      const midX = isBumper ? 0 : (bounds.minX + bounds.maxX) / 2;
      const midZ = isBumper ? 0 : (bounds.minZ + bounds.maxZ) / 2;
      const scale = isBumper ? (isSplit ? 0.78 : 0.96) : Math.min((mw - 20) / bw, (mh - 20) / bh);

      if (isBumper) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(mapCx, mapCy, this.arenaRadius * scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 4;
        ctx.stroke();
      } else if (this.trackSamples.length > 0) {
        ctx.beginPath();
        for (let i = 0; i < this.trackSamples.length; i += 6) {
          const p = this.trackSamples[i].pos;
          const px = mapCx + (p.x - midX) * scale;
          const py = mapCy + (p.z - midZ) * scale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.lineWidth = 10;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.82)';
        ctx.lineWidth = 5.5;
        ctx.stroke();
      }

      for (const bs of this.blueShells) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(mapCx + (bs.x - midX) * scale, mapCy + (bs.z - midZ) * scale, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      for (const r of this.racers) {
        if (!r.active || r.eliminated) continue;
        const dx = mapCx + (r.x - midX) * scale;
        const dy = mapCy + (r.z - midZ) * scale;
        ctx.fillStyle = r.colorHex;
        ctx.beginPath();
        ctx.arc(dx, dy, r.rank === 1 ? 6.5 : 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = r.rank === 1 && !isBumper ? '#fbbf24' : '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Center-Top Shared Ticker / Tournament Round Banner
    const topLabel = isBumper
      ? `🥊 BUMPER ARENA SUMO 3D • ${this.rules.speedClass}`
      : this.raceMode === 'tournament'
      ? `🏆 RONDE ${this.currentRoundIdx + 1}/${this.tourneySchedule.length} • ${TRACK_DEFS[this.activeTrackId].name} • ${this.rules.speedClass}`
      : `${TRACK_DEFS[this.activeTrackId].name} • ${this.rules.speedClass}`;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 220, 10, 440, 32, 16);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = '800 13px sans-serif';
    ctx.fillText(topLabel, width / 2, 26);

    if (this.ticker) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.beginPath();
      ctx.roundRect(width / 2 - 210, height - 38, 420, 28, 14);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 13px sans-serif';
      ctx.fillText(this.ticker.slice(0, 52), width / 2, height - 24);
    }

    if (this.shockwaveFlash > 0) {
      ctx.fillStyle = `rgba(56, 189, 248, ${this.shockwaveFlash * 0.45})`;
      ctx.fillRect(0, 0, width, height);
    }

    // Countdown Overlay (3 - 2 - 1 - GO!)
    if (this.screen === 'COUNTDOWN') {
      const n = Math.ceil(this.countdownTimer);
      ctx.fillStyle = 'rgba(7, 11, 20, 0.45)';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = n <= 1 ? '#34d399' : '#fbbf24';
      ctx.font = '900 120px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(n > 0 ? String(n) : 'GO!', width / 2, height / 2);
    }
  }

  renderStandingsOrPodiumHud() {
    const { ctx, width, height } = this;
    ctx.fillStyle = 'rgba(7, 11, 20, 0.74)';
    ctx.fillRect(0, 0, width, height);

    if (this.screen === 'GAME_OVER') {
      for (const cf of this.confetti) {
        ctx.save();
        ctx.translate(cf.x, cf.y);
        ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color;
        ctx.fillRect(-cf.size / 2, -cf.size / 3, cf.size, (cf.size * 2) / 3);
        ctx.restore();
      }
    }

    const isRoundPause = this.screen === 'ROUND_STANDINGS';

    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 360, 74, 720, height - 148, 28);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (isRoundPause) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 14px sans-serif';
      ctx.fillText(`🏆 KLASEMEN TURNAMEN — RONDE ${this.currentRoundIdx + 1} / ${this.tourneySchedule.length}`, width / 2, 118);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px sans-serif';
      ctx.fillText(`HASIL ${TRACK_DEFS[this.activeTrackId].name.toUpperCase()}`, width / 2, 162);

      const sortedByPoints = [...this.lastRoundSummary].sort((a, b) => b.totalPoints - a.totalPoints || a.roundRank - b.roundRank);
      sortedByPoints.forEach((row, i) => {
        const y = 224 + i * 74;
        ctx.fillStyle = i === 0 ? 'rgba(251, 191, 36, 0.18)' : 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.roundRect(width / 2 - 310, y, 620, 60, 16);
        ctx.fill();
        ctx.strokeStyle = row.colorHex;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 20px sans-serif';
        ctx.fillText(`#${i + 1}   ${row.avatar} ${row.nickname}`, width / 2 - 284, y + 30);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#fbbf24';
        ctx.font = '800 18px sans-serif';
        ctx.fillText(
          `+${row.gained}${row.bonus > 0 ? ' ⚡' : ''}  →  ${row.totalPoints} PTS`,
          width / 2 + 284,
          y + 30
        );
      });

      const nextId = this.tourneySchedule[this.currentRoundIdx + 1] || 'metro';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      ctx.font = '800 16px sans-serif';
      ctx.fillText(`Ronde Berikutnya: ${TRACK_DEFS[nextId].name} — Tekan LANJUT di HP Player 1`, width / 2, height - 110);
      return;
    }

    // Final Podium (Quick Race, Bumper Arena, or Tournament Champion)
    const standings = this.getFinalStandings();
    const winner = standings[0];

    ctx.font = '52px sans-serif';
    ctx.fillText('🏆', width / 2, 132);

    ctx.fillStyle = winner?.colorHex || '#fbbf24';
    ctx.font = '900 36px sans-serif';
    ctx.fillText(
      this.raceMode === 'tournament'
        ? `${winner?.nickname || 'Juara'} JUARA TURNAMEN!`
        : this.raceMode === 'bumper'
        ? `${winner?.nickname || 'Juara'} RAJA BUMPER ARENA!`
        : `${winner?.nickname || 'Juara'} MENANG!`,
      width / 2,
      192
    );

    standings.forEach((r, i) => {
      const y = 250 + i * 72;
      ctx.fillStyle = i === 0 ? 'rgba(251, 191, 36, 0.2)' : 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(width / 2 - 300, y, 600, 58, 16);
      ctx.fill();
      ctx.strokeStyle = r.colorHex;
      ctx.lineWidth = i === 0 ? 3 : 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 20px sans-serif';
      ctx.fillText(`#${i + 1}   ${r.avatar} ${r.nickname}`, width / 2 - 274, y + 29);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde047';
      ctx.font = '800 18px sans-serif';
      ctx.fillText(
        this.raceMode === 'tournament'
          ? `${this.tourneyPoints[r.seatIdx]} PTS`
          : this.raceMode === 'bumper'
          ? r.eliminated ? '💀 Eliminated' : `${'❤️'.repeat(r.lives)} Bertahan`
          : `Finis #${i + 1}`,
        width / 2 + 274,
        y + 29
      );
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 15px sans-serif';
    ctx.fillText('Player 1 dapat memilih Main Lagi, Ubah Rules, atau Main Menu di HP', width / 2, height - 104);
  }

  render() {
    this.renderWebGL();

    // Clear transparent 2D HUD overlay canvas
    this.ctx.clearRect(0, 0, this.width, this.height);

    if (this.screen === 'MAIN_MENU') this.renderMainMenuHud();
    else if (this.screen === 'RULES') this.renderRulesHud();
    else if (this.screen === 'GARAGE_SETUP') this.renderGarageHud();
    else if (this.screen === 'COUNTDOWN' || this.screen === 'RACING') this.renderRaceHud();
    else this.renderStandingsOrPodiumHud();
  }

  destroy() {
    this.engineApi?.sfx?.stopEngine?.();
    this.engineApi?.sfx?.setBgmTempo?.(1.0);
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.questionTex?.dispose?.();
    this.checkerTex?.dispose?.();
    this.asphaltTex?.dispose?.();
    this.rainbowTex?.dispose?.();
    this.windowTexCyan?.dispose?.();
    this.windowTexWarm?.dispose?.();
    this.chevronTex?.dispose?.();
  }
}
