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
};

const TRACK_DEFS = {
  metro: {
    id: 'metro',
    name: '🏙️ Metro City',
    skyColor: 0x38bdf8,
    fogColor: 0x7dd3fc,
    groundColor: 0x15803d,
    roadColor: 0x1e293b,
    curbA: 0xef4444,
    curbB: 0xffffff,
    boostColor: 0x22d3ee,
    propType: 'building',
    roadWidth: 16,
    points: [
      [0, 0, -68], [58, 0, -68], [92, 0, -40], [92, 0, 26],
      [62, 0, 68], [6, 0, 68], [-22, 0, 36], [-56, 0, 56],
      [-92, 0, 34], [-92, 0, -34], [-58, 0, -68],
    ],
    boostTs: [0.16, 0.64],
    itemTs: [0.1, 0.35, 0.58, 0.84],
  },
  sunset: {
    id: 'sunset',
    name: '🌴 Sunset Beach',
    skyColor: 0xfb923c,
    fogColor: 0xfdba74,
    groundColor: 0xeab308,
    roadColor: 0x334155,
    curbA: 0xf97316,
    curbB: 0xfef3c7,
    boostColor: 0x2dd4bf,
    propType: 'palm',
    roadWidth: 17,
    points: [
      [0, 0, -72], [68, 0, -72], [96, 0, -36], [62, 0, -8],
      [94, 0, 34], [64, 0, 74], [-4, 0, 74], [-46, 0, 46],
      [-94, 0, 56], [-100, 0, -18], [-64, 0, -72],
    ],
    boostTs: [0.22, 0.72],
    itemTs: [0.12, 0.38, 0.62, 0.88],
  },
  cyber: {
    id: 'cyber',
    name: '🌋 Cyber Canyon',
    skyColor: 0x090d16,
    fogColor: 0x2e1065,
    groundColor: 0x1e1b4b,
    roadColor: 0x0f172a,
    curbA: 0xe879f9,
    curbB: 0x22d3ee,
    boostColor: 0xf43f5e,
    propType: 'pylon',
    roadWidth: 15,
    points: [
      [0, 0, -74], [74, 0, -74], [96, 0, -28], [52, 0, 4],
      [96, 0, 42], [58, 0, 78], [0, 0, 48], [-58, 0, 78],
      [-96, 0, 42], [-52, 0, 4], [-96, 0, -28], [-74, 0, -74],
    ],
    boostTs: [0.14, 0.48, 0.82],
    itemTs: [0.09, 0.32, 0.56, 0.78],
  },
};

const TRACK_IDS = ['metro', 'sunset', 'cyber'];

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
    this.bananas = [];
    this.rockets = [];
    this.countdownTimer = 0;
    this.raceTime = 0;
    this.finishGraceTimer = 0;
    this.hudSyncAccum = 0;
    this.ticker = '';

    // Emotes & Reaction prompts
    this.slotEmotes = new Map();
    this.seatEmotes = new Map(); // seatIdx -> { emoji, timer }
    this.reactionPrompts = new Map();
    this.reactionSeq = 1;

    // Track spline cache
    this.activeTrackId = 'metro';
    this.spline = null;
    this.trackSamples = [];

    // Three.js WebGL objects
    this.renderer = null;
    this.scene = null;
    this.worldGroup = null;
    this.entityGroup = null;
    this.garageScene = null;
    this.garageKartMesh = null;
    this.garageCamera = null;
    this.cameras = [];
    this.questionTex = createQuestionTexture();
    this.checkerTex = createCheckerTexture();

    this.initThree();
    this.loadTrack(this.rules.trackId);
    this.syncAllPhones();
  }

  initThree() {
    if (!this.webglCanvas || typeof window === 'undefined') return;
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.webglCanvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setSize(this.width, this.height, false);
      this.renderer.setPixelRatio(1);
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
      this.cameras.push(new THREE.PerspectiveCamera(65, 16 / 9, 0.5, 420));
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

    this.garageKartMesh = this.createKartMesh(SEAT_COLORS[0].int);
    this.garageScene.add(this.garageKartMesh);

    this.garageCamera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 100);
    this.garageCamera.position.set(2.8, 3.6, 8.8);
    this.garageCamera.lookAt(1.6, 0.7, 0);
  }

  createKartMesh(colorInt) {
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: colorInt,
      roughness: 0.32,
      metalness: 0.25,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });

    // Main Chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 3.6), bodyMat);
    chassis.position.set(0, 0.62, 0);
    group.add(chassis);

    // Front Nose Cone
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 1.1), bodyMat);
    nose.position.set(0, 0.52, 2.0);
    group.add(nose);

    // Front Bumper Strip
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.25, 0.35), whiteMat);
    bumper.position.set(0, 0.42, 2.5);
    group.add(bumper);

    // Rear Spoiler Wing
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 0.4), darkMat);
    wingL.position.set(-0.75, 1.15, -1.55);
    const wingR = wingL.clone();
    wingR.position.x = 0.75;
    const wingTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.65), bodyMat);
    wingTop.position.set(0, 1.5, -1.55);
    group.add(wingL, wingR, wingTop);

    // Driver Body + Helmet
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.75, 12), whiteMat);
    torso.position.set(0, 1.25, -0.15);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 14), bodyMat);
    helmet.position.set(0, 1.88, -0.15);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.25, 0.45), darkMat);
    visor.position.set(0, 1.9, 0.22);
    group.add(torso, helmet, visor);

    // 4 Wheels (store refs for spin & front steering)
    const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.45, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelPositions = [
      [-1.18, 0.46, 1.25],
      [1.18, 0.46, 1.25],
      [-1.25, 0.5, -1.2],
      [1.25, 0.5, -1.2],
    ];
    const wheels = [];
    wheelPositions.forEach(([wx, wy, wz], idx) => {
      const wMesh = new THREE.Mesh(wheelGeo, darkMat);
      wMesh.position.set(wx, wy, wz);
      if (idx >= 2) wMesh.scale.set(1.15, 1.15, 1.15);
      group.add(wMesh);
      wheels.push(wMesh);
    });

    // Exhaust Flame Cones (visible during Boost / Drift)
    const flameGeo = new THREE.ConeGeometry(0.32, 1.4, 8);
    flameGeo.rotateX(-Math.PI / 2);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const flameL = new THREE.Mesh(flameGeo, flameMat);
    flameL.position.set(-0.45, 0.65, -2.35);
    flameL.visible = false;
    const flameR = flameL.clone();
    flameR.position.x = 0.45;
    group.add(flameL, flameR);

    // Translucent Shield Bubble
    const shield = new THREE.Mesh(
      new THREE.SphereGeometry(2.55, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, wireframe: true })
    );
    shield.position.set(0, 1.1, 0);
    shield.visible = false;
    group.add(shield);

    group.userData = { bodyMat, wheels, flames: [flameL, flameR], flameMat, shield };
    return group;
  }

  loadTrack(trackId) {
    const def = TRACK_DEFS[trackId] || TRACK_DEFS.metro;
    this.activeTrackId = def.id;

    // Build smooth closed 3D spline
    const pts = def.points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    this.spline = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.45);

    // Sample 240 evenly spaced points for ultra-fast O(1)-ish nearest-track queries & AI
    this.trackSamples = [];
    const sampleCount = 240;
    for (let i = 0; i < sampleCount; i++) {
      const t = i / sampleCount;
      const pos = this.spline.getPointAt(t);
      const tangent = this.spline.getTangentAt(t).normalize();
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      this.trackSamples.push({ t, pos, tangent, right });
    }

    if (!this.scene || !this.worldGroup) return;

    // Clear previous 3D world geometry
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }

    this.scene.background = new THREE.Color(def.skyColor);
    this.scene.fog = new THREE.Fog(def.fogColor, 130, 360);

    // Ground Plane
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(600, 600),
      new THREE.MeshLambertMaterial({ color: def.groundColor })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    this.worldGroup.add(ground);

    // Ocean ring for Sunset Beach
    if (def.id === 'sunset') {
      const sea = new THREE.Mesh(
        new THREE.RingGeometry(135, 320, 48),
        new THREE.MeshLambertMaterial({ color: 0x0284c7 })
      );
      sea.rotation.x = -Math.PI / 2;
      sea.position.y = -0.02;
      this.worldGroup.add(sea);
    }

    // Build Ribbon Road + Left/Right Curbs along spline
    const halfW = def.roadWidth / 2;
    const curbW = 1.6;
    const roadVerts = [];
    const curbAVerts = [];
    const curbBVerts = [];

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

    const makeRibbon = (verts, color) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
    };

    this.worldGroup.add(
      makeRibbon(roadVerts, def.roadColor),
      makeRibbon(curbAVerts, def.curbA),
      makeRibbon(curbBVerts, def.curbB)
    );

    // Start/Finish Checkered Line & 3D Gantry Arch at t = 0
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
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const pL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 10, 1.2), pillarMat);
    pL.position.set(-halfW - 1.5, 5, 0);
    const pR = pL.clone();
    pR.position.x = halfW + 1.5;
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(def.roadWidth + 4.2, 2.2, 1.4),
      new THREE.MeshStandardMaterial({ color: def.curbA, emissive: def.curbA, emissiveIntensity: 0.25 })
    );
    banner.position.set(0, 9.5, 0);
    archGroup.add(pL, pR, banner);
    this.worldGroup.add(archGroup);

    // 3D Boost Pads
    for (const bt of def.boostTs) {
      const s = this.getTrackSampleAt(bt);
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(5.5, 0.14, 7.5),
        new THREE.MeshBasicMaterial({ color: def.boostColor })
      );
      pad.position.set(s.pos.x, 0.08, s.pos.z);
      pad.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
      this.worldGroup.add(pad);
    }

    // 3D Roadside Scenery Props (Buildings / Palm Trees / Neon Pylons)
    for (let i = 0; i < sampleCount; i += 8) {
      const s = this.trackSamples[i];
      for (const side of [-1, 1]) {
        const dist = halfW + 10 + ((i * 7) % 14);
        const px = s.pos.x + s.right.x * side * dist;
        const pz = s.pos.z + s.right.z * side * dist;

        // Avoid placing prop on top of another section of road
        if (this.getNearestTrackInfo(px, pz).dist < halfW + 5) continue;

        if (def.propType === 'building') {
          const h = 14 + ((i * 13) % 28);
          const bCol = [0x334155, 0x1e293b, 0x475569, 0x1d4ed8][i % 4];
          const bld = new THREE.Mesh(
            new THREE.BoxGeometry(8, h, 8),
            new THREE.MeshLambertMaterial({ color: bCol })
          );
          bld.position.set(px, h / 2, pz);
          this.worldGroup.add(bld);
        } else if (def.propType === 'palm') {
          const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 0.7, 9, 6),
            new THREE.MeshLambertMaterial({ color: 0x78350f })
          );
          trunk.position.set(px, 4.5, pz);
          const crown = new THREE.Mesh(
            new THREE.ConeGeometry(4.2, 3.2, 7),
            new THREE.MeshLambertMaterial({ color: 0x16a34a })
          );
          crown.position.set(px, 9.5, pz);
          this.worldGroup.add(trunk, crown);
        } else {
          const h = 16 + ((i * 11) % 20);
          const pyr = new THREE.Mesh(
            new THREE.ConeGeometry(6, h, 4),
            new THREE.MeshStandardMaterial({ color: 0x312e81, emissive: 0x701a75, emissiveIntensity: 0.4 })
          );
          pyr.position.set(px, h / 2, pz);
          this.worldGroup.add(pyr);
        }
      }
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
        this.syncAllPhones();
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
        } else if (key === 'rounds' && [3, 4, 5].includes(Number(value))) {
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
    if (!this.garageKartMesh) return;
    const leaderH = this.humans.get(this.getLeaderSlot());
    const colorInt = SEAT_COLORS[leaderH ? leaderH.seatIdx : 0].int;
    this.garageKartMesh.userData.bodyMat.color.setHex(colorInt);
    if (this.garageRing) this.garageRing.material.color.setHex(colorInt);
  }

  startNewSeries() {
    this.tourneyPoints = [0, 0, 0, 0];
    this.currentRoundIdx = 0;

    if (this.raceMode === 'quick') {
      this.tourneySchedule = [this.rules.trackId];
    } else {
      const schedule = [];
      for (let i = 0; i < this.rules.rounds; i++) {
        if (this.rules.trackOrder === 'random') {
          schedule.push(TRACK_IDS[Math.floor(Math.random() * TRACK_IDS.length)]);
        } else {
          schedule.push(TRACK_IDS[i % TRACK_IDS.length]);
        }
      }
      this.tourneySchedule = schedule;
    }

    this.startCurrentRound();
  }

  startCurrentRound() {
    const trackId = this.tourneySchedule[this.currentRoundIdx] || 'metro';
    this.loadTrack(trackId);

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
    this.itemBoxes = [];
    this.seatEmotes.clear();
    this.reactionPrompts.clear();

    const startSample = this.trackSamples[0];
    const startAngle = Math.atan2(startSample.tangent.x, startSample.tangent.z);

    // Spawn 4 racer slots on starting grid
    for (let seatIdx = 0; seatIdx < 4; seatIdx++) {
      const col = SEAT_COLORS[seatIdx];
      const human = this.getHumanAtSeat(seatIdx);
      const active = Boolean(human) || this.rules.fillBots;
      if (human) this.slotToSeat.set(human.slot, seatIdx);

      const gridRow = Math.floor(seatIdx / 2);
      const gridSide = seatIdx % 2 === 0 ? -1 : 1;
      const startPos = startSample.pos
        .clone()
        .addScaledVector(startSample.tangent, -5 - gridRow * 5.2)
        .addScaledVector(startSample.right, gridSide * 3.0);

      let mesh = null;
      if (active && this.entityGroup) {
        mesh = this.createKartMesh(col.int);
        mesh.position.set(startPos.x, 0, startPos.z);
        mesh.rotation.y = startAngle;
        this.entityGroup.add(mesh);
      }

      const kartType = human ? human.kartType : ['balanced', 'speedster', 'drifter'][seatIdx % 3];
      const initCamX = startPos.x - Math.sin(startAngle) * 11.5;
      const initCamZ = startPos.z - Math.cos(startAngle) * 11.5;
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
        x: startPos.x,
        z: startPos.z,
        angle: startAngle,
        speed: 0,
        steerCurrent: 0,
        visualDriftYaw: 0,
        visualRoll: 0,
        camAngle: startAngle,
        camX: initCamX,
        camZ: initCamZ,
        camFov: 64,
        left: false,
        right: false,
        drift: false,
        driftCharge: 0,
        boostTimer: 0,
        spinTimer: 0,
        shieldTimer: 0,
        item: null,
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

    // Spawn 3D Item Boxes (?) if itemRule !== 'none'
    const trackDef = TRACK_DEFS[trackId];
    if (this.rules.itemRule !== 'none') {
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

    this.screen = 'COUNTDOWN';
    this.countdownTimer = 3.2;
    this.raceTime = 0;
    this.finishGraceTimer = 0;
    this.ticker = `${trackDef.name} — Bersiap di garis start!`;
    this.syncAllPhones();
  }

  onInput(playerSlot, actionCode, pressed) {
    if (this.screen !== 'RACING' && this.screen !== 'COUNTDOWN') return;
    const seatIdx = this.slotToSeat.get(playerSlot);
    if (seatIdx === undefined) return;
    const r = this.racers[seatIdx];
    if (!r || !r.active) return;

    if (actionCode === ACTION.LEFT) r.left = pressed;
    else if (actionCode === ACTION.RIGHT) r.right = pressed;
    else if (actionCode === ACTION.JUMP) {
      // Release drift after charging -> Mini-Turbo!
      if (!pressed && r.drift && r.driftCharge >= 0.75 && this.screen === 'RACING') {
        r.boostTimer = Math.max(r.boostTimer, r.driftCharge >= 1.4 ? 1.25 : 0.85);
      }
      r.drift = pressed;
      if (!pressed) r.driftCharge = 0;
    } else if (actionCode === ACTION.ACTION && pressed && this.screen === 'RACING') {
      this.useItem(r);
    }
  }

  rollRandomItem(rank) {
    if (this.rules.itemRule === 'turbo') return ITEM_DEFS.mushroom;
    if (rank >= 3) {
      return Math.random() < 0.55 ? ITEM_DEFS.mushroom : ITEM_DEFS.rocket;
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
      this.ticker = `🍄 ${r.nickname} memakai Turbo Mushroom!`;
    } else if (item.id === 'shield') {
      r.shieldTimer = 5.5;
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
      this.ticker = `🚀 ${r.nickname} menembakkan Roket!`;
    }

    this.syncAllPhones();
  }

  applyHit(victim, attackerSeatIdx, weaponLabel) {
    if (victim.shieldTimer > 0) {
      victim.shieldTimer = 0;
      this.ticker = `🛡️ Perisai ${victim.nickname} menangkis ${weaponLabel}!`;
      return;
    }

    victim.spinTimer = 1.05;
    victim.speed *= 0.25;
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

  finishCurrentRound() {
    const activeRacers = this.racers.filter((r) => r.active);
    activeRacers.sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });

    const ptsTable = this.rules.scoringRule === 'winner' ? [15, 5, 2, 0] : [10, 6, 4, 2];

    // Determine fastest lap holder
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
    this.syncAllPhones();
  }

  update(dt) {
    this.animTime += dt;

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

    if (this.screen === 'COUNTDOWN') {
      this.countdownTimer -= dt;
      if (this.countdownTimer <= 0) {
        this.screen = 'RACING';
        this.ticker = 'GO!! Balapan dimulai!';
        this.syncAllPhones();
      }
      return;
    }

    if (this.screen !== 'RACING') return;

    this.raceTime += dt;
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

    // Update each racer
    for (const r of this.racers) {
      if (!r.active) continue;

      const stats = KART_STATS[r.kartType] || KART_STATS.balanced;
      if (r.boostTimer > 0) r.boostTimer -= dt;
      if (r.spinTimer > 0) r.spinTimer -= dt;
      if (r.shieldTimer > 0) r.shieldTimer -= dt;

      // AI Bot Steering & Item Use
      if (r.isBot || r.finished) {
        const cur = this.getNearestTrackInfo(r.x, r.z);
        const lookT = (cur.t + 0.045) % 1;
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
      const offRoad = nearest.dist > trackDef.roadWidth * 0.54;

      // Smooth exponential steering ramp (eliminates twitchy snap turns)
      const steerRate = steerInput !== 0 ? 7.2 : 10.5;
      const steerAlpha = 1 - Math.exp(-steerRate * dt);
      r.steerCurrent += (steerInput - r.steerCurrent) * steerAlpha;
      if (Math.abs(r.steerCurrent) < 0.005 && steerInput === 0) r.steerCurrent = 0;

      // Drift charging
      if (r.drift && Math.abs(r.steerCurrent) > 0.25 && r.speed > 18 && r.spinTimer <= 0) {
        r.driftCharge += dt;
      } else if (!r.drift) {
        r.driftCharge = 0;
      }

      let targetMax = stats.maxSpeed * ccMult;
      if (r.finished) targetMax *= 0.65;
      if (offRoad && r.boostTimer <= 0) targetMax *= 0.56;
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

      // Soft outer barrier glide (gently aligns kart with track tangent instead of snagging)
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

      // Smooth Chase Camera state per racer (glides smoothly around turns!)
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
      for (const bt of trackDef.boostTs) {
        const bs = this.getTrackSampleAt(bt);
        const dx = r.x - bs.pos.x;
        const dz = r.z - bs.pos.z;
        if (dx * dx + dz * dz < 16) {
          r.boostTimer = Math.max(r.boostTimer, 1.15);
        }
      }

      // Item Boxes pickup
      if (!r.item && !r.finished) {
        for (const box of this.itemBoxes) {
          if (!box.active) continue;
          const dx = r.x - box.x;
          const dz = r.z - box.z;
          if (dx * dx + dz * dz < 9) {
            box.active = false;
            box.respawn = 5.0;
            if (box.mesh) box.mesh.visible = false;
            r.item = this.rollRandomItem(r.rank);
            if (r.humanSlot !== null) {
              this.syncAllPhones({ [r.humanSlot]: 25 });
            }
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
          if (r.lap === this.rules.laps) {
            this.ticker = `🔥 FINAL LAP untuk ${r.nickname}!`;
          }
        }
      }
      r.lastT = curT;
      r.progress = r.finished ? 1000 - r.finishTime : (r.lap - 1) + curT;

      // Sync 3D Kart Mesh transforms (smooth drift yaw + lean body roll)
      const targetDriftYaw = r.drift ? r.steerCurrent * 0.28 : 0;
      r.visualDriftYaw += (targetDriftYaw - r.visualDriftYaw) * (1 - Math.exp(-10 * dt));
      const targetRoll = -r.steerCurrent * (r.drift ? 0.14 : 0.08);
      r.visualRoll += (targetRoll - r.visualRoll) * (1 - Math.exp(-10 * dt));

      if (r.mesh) {
        r.mesh.position.set(r.x, 0, r.z);
        const visualYaw = r.angle + (r.spinTimer > 0 ? r.spinTimer * 12 : r.visualDriftYaw);
        r.mesh.rotation.y = visualYaw;
        r.mesh.rotation.z = r.spinTimer > 0 ? 0 : r.visualRoll;

        const { wheels, flames, flameMat, shield } = r.mesh.userData;
        for (let w = 0; w < wheels.length; w++) {
          wheels[w].rotation.x += r.speed * dt * 0.45;
          if (w < 2) wheels[w].rotation.y = r.steerCurrent * 0.4;
        }
        const showFlames = r.boostTimer > 0 || r.driftCharge >= 0.75;
        if (flameMat) {
          flameMat.color.setHex(r.boostTimer > 0 || r.driftCharge >= 1.4 ? 0xf97316 : 0x38bdf8);
        }
        for (const fl of flames) {
          fl.visible = showFlames;
          if (showFlames) fl.scale.set(1, 1, 0.85 + Math.sin(this.animTime * 40) * 0.25);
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
        if (dist > 0.01 && dist < 2.9) {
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
          if (!r.active || r.finished || r.spinTimer > 0) continue;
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
          if (!r.active || r.finished || r.seatIdx === rk.ownerSeat) continue;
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

    // Check race end condition (all human racers finished, or 1st finished + 10s grace)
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
    const roundLabel =
      this.raceMode === 'tournament'
        ? `RONDE ${this.currentRoundIdx + 1}/${this.tourneySchedule.length}`
        : TRACK_DEFS[this.activeTrackId].name;

    for (const r of this.racers) {
      if (r.humanSlot === null) continue;
      this.engineApi.sendToPlayer(
        r.humanSlot,
        {
          phase: this.screen,
          myColor: r.colorHex,
          posLabel: `#${r.rank}`,
          lapLabel: `LAP ${Math.min(r.lap, this.rules.laps)}/${this.rules.laps}`,
          roundLabel,
          item: r.item,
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

    if (this.screen === 'MAIN_MENU' || this.screen === 'RULES' || this.screen === 'ROUND_STANDINGS' || this.screen === 'GAME_OVER') {
      // Live 3D flyover camera orbiting the active 3D circuit!
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, this.width, this.height);
      const cam = this.cameras[0];
      cam.aspect = this.width / this.height;
      cam.updateProjectionMatrix();
      const angle = this.animTime * 0.22;
      cam.position.set(Math.cos(angle) * 125, 58, Math.sin(angle) * 125);
      cam.lookAt(0, 0, 0);
      this.renderer.render(this.scene, cam);
      return;
    }

    // COUNTDOWN / RACING -> Adaptive 1P / 2P / 4P 3D Split-Screen
    const views = this.getViewportSpecs();
    this.renderer.setScissorTest(true);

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

      const camHeight = 5.4;
      cam.position.set(r.camX, camHeight, r.camZ);
      cam.lookAt(r.x + Math.sin(r.camAngle) * 12, 1.5, r.z + Math.cos(r.camAngle) * 12);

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
        x: width / 2 - 470,
        title: '⚡  QUICK RACE',
        sub: 'Pilih 1 sirkuit, atur kart & langsung tancap gas!',
        badge: '1 BALAPAN CEPAT',
        color: '#22d3ee',
      },
      {
        x: width / 2 + 30,
        title: '🏆  TURNAMEN CUP',
        sub: 'Seri multi-ronde — atur sendiri jumlah ronde, CC, item & poin!',
        badge: 'CUSTOM RULES',
        color: '#fbbf24',
      },
    ];

    for (const c of cards) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      ctx.roundRect(c.x, 256, 440, 190, 26);
      ctx.fill();
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.roundRect(c.x + 140, 278, 160, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#090d16';
      ctx.font = '900 11px sans-serif';
      ctx.fillText(c.badge, c.x + 220, 291);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 30px sans-serif';
      ctx.fillText(c.title, c.x + 220, 344);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 14px sans-serif';
      ctx.fillText(c.sub, c.x + 220, 396);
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

    // Bottom-left caption under rotating 3D Kart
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

    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 14px sans-serif';
    ctx.fillText(isTourney ? '🏆 ATURAN TURNAMEN AKTIF' : '⚡ PENGATURAN QUICK RACE', rx + 22, boxY + 20);

    const ruleRows = isTourney
      ? [
          ['Jumlah Seri', `${this.rules.rounds} Ronde (${this.rules.trackOrder === 'random' ? 'Trek Acak' : 'Berurutan'})`],
          ['Lap per Sirkuit', `${this.rules.laps} Lap`],
          ['Kelas Kecepatan', this.rules.speedClass],
          ['Aturan Item Box', this.rules.itemRule === 'chaos' ? '🎁 Chaos (Semua Item)' : this.rules.itemRule === 'turbo' ? '🍄 Turbo Only' : '🚫 Tanpa Item'],
          ['Sistem Poin', `${this.rules.scoringRule === 'winner' ? 'Winner (15-5-2-0)' : 'Standard (10-6-4-2)'}${this.rules.fastestLapBonus ? ' +2 FastLap' : ''}`],
          ['AI Bot Pengisi', this.rules.fillBots ? '🤖 ON (4 Pembalap)' : '👥 OFF (Manusia Saja)'],
        ]
      : [
          ['Sirkuit 3D', TRACK_DEFS[this.rules.trackId].name],
          ['Jumlah Lap', `${this.rules.laps} Lap`],
          ['Kelas Kecepatan', this.rules.speedClass],
          ['Aturan Item Box', this.rules.itemRule === 'chaos' ? '🎁 Chaos (Semua Item)' : this.rules.itemRule === 'turbo' ? '🍄 Turbo Only' : '🚫 Tanpa Item'],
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

    // Per-viewport Split-Screen HUD overlays
    for (const v of views) {
      const r = v.racer;
      const pad = v.w < 700 ? 12 : 18;

      // Split border
      if (views.length > 1) {
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 4;
        ctx.strokeRect(v.x, v.y, v.w, v.h);
      }

      // Top-left: Rank + Player Name
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.beginPath();
      ctx.roundRect(v.x + pad, v.y + pad, 200, 40, 14);
      ctx.fill();
      ctx.strokeStyle = r.colorHex;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 18px sans-serif';
      ctx.fillText(`#${r.rank}`, v.x + pad + 12, v.y + pad + 20);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 15px sans-serif';
      ctx.fillText(`${r.avatar} ${r.nickname.slice(0, 11)}`, v.x + pad + 52, v.y + pad + 20);

      // Top-right: Lap + Speed + Active Item Box
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.beginPath();
      ctx.roundRect(v.x + v.w - 178 - pad, v.y + pad, 178, 40, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#38bdf8';
      ctx.font = '900 14px sans-serif';
      ctx.fillText(`LAP ${Math.min(r.lap, this.rules.laps)}/${this.rules.laps}`, v.x + v.w - 166 - pad, v.y + pad + 20);

      ctx.textAlign = 'center';
      ctx.font = '22px sans-serif';
      ctx.fillText(r.item ? r.item.icon : '·', v.x + v.w - 28 - pad, v.y + pad + 21);

      // Drift charge indicator bar at bottom of viewport
      if (r.driftCharge > 0.05) {
        const pct = Math.min(1, r.driftCharge / 1.4);
        ctx.fillStyle = 'rgba(15,23,42,0.75)';
        ctx.beginPath();
        ctx.roundRect(v.x + v.w / 2 - 70, v.y + v.h - 24, 140, 10, 5);
        ctx.fill();
        ctx.fillStyle = r.driftCharge >= 1.4 ? '#f97316' : r.driftCharge >= 0.75 ? '#38bdf8' : '#cbd5e1';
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

    // Center-Top Shared Ticker / Tournament Round Banner
    const topLabel =
      this.raceMode === 'tournament'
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

    // Final Podium (Quick Race or Tournament Champion)
    const standings = this.getFinalStandings();
    const winner = standings[0];

    ctx.font = '52px sans-serif';
    ctx.fillText('🏆', width / 2, 132);

    ctx.fillStyle = winner?.colorHex || '#fbbf24';
    ctx.font = '900 36px sans-serif';
    ctx.fillText(
      this.raceMode === 'tournament'
        ? `${winner?.nickname || 'Juara'} JUARA TURNAMEN!`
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
        this.raceMode === 'tournament' ? `${this.tourneyPoints[r.seatIdx]} PTS` : `Finis #${i + 1}`,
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
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.questionTex?.dispose?.();
    this.checkerTex?.dispose?.();
  }
}
