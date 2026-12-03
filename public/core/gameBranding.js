export const GAME_BRANDS = {
  'turbo-kart': {
    id: 'turbo-kart',
    name: 'TURBO KART 3D',
    subtitle: 'Balapan Split-Screen 1–4P · 6 Sirkuit 3D Panjang (1.25–1.51 km)',
    players: '1–4 Pemain',
    tag: '3D RACING',
    primary: '#22d3ee',
    secondary: '#fbbf24',
    bgTop: '#082f49',
    bgMid: '#070d1d',
    bgBot: '#451a03',
    tip: 'Setir di HP P1 • Tahan Drift untuk Mini-Turbo • Klakson 📣',
    cards: [
      { title: '⚡ QUICK RACE', sub: '1 Sirkuit Pilihan (6 Trek)', badge: '1 BALAPAN', primary: true },
      { title: '🏆 TURNAMEN CUP', sub: 'Seri 3–6 Ronde + Custom Rules', badge: 'CUSTOM CUP', primary: false },
      { title: '🥊 BUMPER ARENA', sub: 'Tabrak Lawan Keluar Ring 3D', badge: 'SUMO 3D', primary: false },
    ],
  },
  ludo: {
    id: 'ludo',
    name: 'LUDO PARTY',
    subtitle: 'Papan Strategi Klasik · Chaos Tiles & Shot Clock 12 Detik',
    players: '1–4 Pemain',
    tag: 'BOARD PARTY',
    primary: '#fbbf24',
    secondary: '#f43f5e',
    bgTop: '#1e1b4b',
    bgMid: '#070d1d',
    bgBot: '#4c0519',
    tip: 'Pilih warna & kocok dadu di HP • Kalahkan bidak lawan!',
    cards: [
      { title: '▶ MAIN SEKARANG', sub: 'Atur warna, tema papan & mode Chaos', badge: 'MULAI', primary: true },
      { title: '📜 ATURAN & ITEM', sub: 'Panduan dadu 6, zona aman & tendang lawan', badge: 'PANDUAN', primary: false },
      { title: '🏠 STORE GAME', sub: 'Kembali ke daftar cartridge game', badge: 'LOBBY', primary: false },
    ],
  },
  'anti-gravity': {
    id: 'anti-gravity',
    name: 'ANTI-GRAVITY DASH',
    subtitle: 'Lompat Balik Gravitasi · Hindari Duri Neon di Lantai & Langit-Langit!',
    players: '1–12 Pemain',
    tag: 'PHYSICS RUN',
    primary: '#38bdf8',
    secondary: '#e879f9',
    bgTop: '#0c4a6e',
    bgMid: '#070d1d',
    bgBot: '#4a044e',
    tip: 'Tekan ◀ / ▶ untuk lari & tap INVERT GRAVITY untuk membalik gravitasi!',
    cards: [
      { title: '🚀 MULAI ARENA', sub: 'Masuk arena anti-gravitasi sekarang!', badge: 'SIAP', primary: true },
      { title: '▲▼ FLIP GRAVITASI', sub: 'Cooldown cepat 0.5 detik antar lompatan', badge: 'FISIKA 2D', primary: false },
      { title: '⚠️ HINDARI DURI', sub: 'Platform melayang & jebakan laser atas-bawah', badge: 'REFLEKS', primary: false },
    ],
  },
  'hot-potato': {
    id: 'hot-potato',
    name: 'OPER BOM 8P',
    subtitle: 'Lingkaran Panik · Lempar Bom ke Teman Sebelum Sumbu Meledak!',
    players: '2–8 Pemain',
    tag: 'SURVIVAL',
    primary: '#f43f5e',
    secondary: '#fb923c',
    bgTop: '#4c0519',
    bgMid: '#070d1d',
    bgBot: '#431407',
    tip: 'Tap nama teman di HP untuk mengoper bom secepat mungkin!',
    cards: [
      { title: '💣 MULAI SURVIVAL', sub: 'Bertahan hingga jadi pemenang terakhir!', badge: 'MULAI', primary: true },
      { title: '❤️❤️❤️ 3 NYAWA', sub: 'Ledakan sumbu mengurangi 1 nyawa pemain', badge: 'PANIK 8P', primary: false },
      { title: '🤖 AUTO-BOT SOLO', sub: 'Otomatis isi bot jika main ber-1 atau ber-2', badge: 'FLEKSIBEL', primary: false },
    ],
  },
  'reaction-duel': {
    id: 'reaction-duel',
    name: 'ADU REFLEKS',
    subtitle: 'Tes Kecepatan Milidetik · Awas Jebakan Lampu Palsu!',
    players: '2–8 Pemain',
    tag: 'SPEED DUEL',
    primary: '#34d399',
    secondary: '#facc15',
    bgTop: '#064e3b',
    bgMid: '#070d1d',
    bgBot: '#1e293b',
    tip: 'Tahan jari — hanya TAP saat layar TV berubah HIJAU!',
    cards: [
      { title: '⚡ MULAI DUEL', sub: 'Pertarungan kecepatan reaksi 5 ronde!', badge: 'MULAI', primary: true },
      { title: '👀 JEBAKAN PALSU', sub: 'Lampu Kuning/Ungu/Biru = Jangan tekan (-150)', badge: 'HATI-HATI', primary: false },
      { title: '⏱️ SKOR MILIDETIK', sub: 'Peringkat tercepat tiap ronde raup +300 PTS', badge: 'KILAT', primary: false },
    ],
  },
  'draw-guess': {
    id: 'draw-guess',
    name: 'TEBAK GAMBAR',
    subtitle: 'Lukis Pakai Jari di HP · Tebak Kata Rahasia Tercepat!',
    players: '2–8 Pemain',
    tag: 'CREATIVE PARTY',
    primary: '#f472b6',
    secondary: '#22d3ee',
    bgTop: '#701a75',
    bgMid: '#070d1d',
    bgBot: '#083344',
    tip: '1 pemain melukis di layar sentuh HP, yang lain mengetik tebakan!',
    cards: [
      { title: '🎨 MULAI MELUKIS', sub: 'Buka kanvas bersama & tebak kata!', badge: 'MULAI', primary: true },
      { title: '💡 24+ KATA SERU', sub: 'Bantuan 4 pilihan muncul setelah 14 detik', badge: 'HINT PINTAR', primary: false },
      { title: '🏆 POIN GANDA', sub: 'Penebak tercepat & pelukis sama-sama dapat poin', badge: 'CO-OP + VS', primary: false },
    ],
  },
  'trivia-chaos': {
    id: 'trivia-chaos',
    name: 'KUIS CERDAS CERMAT',
    subtitle: 'Jawab A / B / C / D Tercepat · Bonus Streak Beruntun!',
    players: '2–8 Pemain',
    tag: 'QUIZ SHOW',
    primary: '#a78bfa',
    secondary: '#fbbf24',
    bgTop: '#3b0764',
    bgMid: '#070d1d',
    bgBot: '#451a03',
    tip: 'Pilih jawaban tercepat di HP kamu — Ronde Final bernilai 2× POIN!',
    cards: [
      { title: '❓ MULAI KUIS', sub: '7 pertanyaan seru dari berbagai kategori!', badge: 'MULAI', primary: true },
      { title: '🔥 BONUS STREAK', sub: 'Menjawab benar berturut-turut menambah poin', badge: 'COMBO', primary: false },
      { title: '⚡ RONDE FINAL 2×', sub: 'Soal ke-7 berhadiah poin ganda penentu juara!', badge: 'CLUTCH', primary: false },
    ],
  },
  'bumper-soccer': {
    id: 'bumper-soccer',
    name: 'BOLA PESTA 2D',
    subtitle: 'Tim Biru vs Tim Merah · Dash Tendangan Roket & Gol Spektakuler!',
    players: '2–8 Pemain',
    tag: 'SPORTS ARENA',
    primary: '#22d3ee',
    secondary: '#4ade80',
    bgTop: '#064e3b',
    bgMid: '#070d1d',
    bgBot: '#083344',
    tip: 'Arahkan dengan D-Pad di HP + tekan TENDANG untuk sprint & shoot!',
    cards: [
      { title: '⚽ KICK-OFF', sub: 'Pertandingan seru 75 detik + Golden Goal!', badge: 'MULAI', primary: true },
      { title: '💨 DASH TENDANGAN', sub: 'Sprint cepat menghantam bola ke gawang lawan', badge: 'AKSI', primary: false },
      { title: '👥 TIM OTOMATIS', sub: 'Pemain dibagi rata Tim Biru vs Tim Merah', badge: 'TEAM 4v4', primary: false },
    ],
  },
};

let _qubaLogoImg = null;
let _qubaLogoAttempted = false;

export function getQubaLabsLogoImage() {
  if (_qubaLogoAttempted) return _qubaLogoImg;
  _qubaLogoAttempted = true;
  if (typeof Image === 'undefined') return null;
  try {
    const img = new Image();
    img.onload = () => {
      _qubaLogoImg = img;
    };
    img.src = '/assets/qubalabs_logo.png';
  } catch {
    _qubaLogoImg = null;
  }
  return _qubaLogoImg;
}

export function drawQubaLabsBadge(ctx, rightX, topY, label = 'POWERED BY') {
  const pillW = 198;
  const pillH = 44;
  const x = rightX - pillW;
  const y = topY;

  ctx.save();
  ctx.fillStyle = 'rgba(7, 13, 29, 0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, pillW, pillH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  const img = getQubaLabsLogoImage();
  if (img && typeof ctx.drawImage === 'function') {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 7, y + 6, 32, 32, 8);
    ctx.clip();
    ctx.drawImage(img, x + 7, y + 6, 32, 32);
    ctx.restore();
  } else {
    // Crisp vector hexagon cube-flask emblem fallback
    const ex = x + 23;
    const ey = y + 22;
    ctx.fillStyle = '#09142c';
    ctx.beginPath();
    ctx.arc(ex, ey, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
      const px = ex + Math.cos(a) * 11;
      const py = ey + Math.sin(a) * 11;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#22d3ee';
  ctx.font = '900 9px sans-serif';
  ctx.fillText(label, x + 46, y + 14);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 14px sans-serif';
  ctx.fillText('Quba', x + 46, y + 30);
  ctx.fillStyle = '#22d3ee';
  ctx.fillText('Labs', x + 84, y + 30);
  ctx.restore();
}

export function drawGlossyGameLogo(ctx, gameId, cx, cy, r = 64) {
  const brand = GAME_BRANDS[gameId] || GAME_BRANDS['turbo-kart'];
  const s = r / 60;

  ctx.save();
  ctx.translate(cx, cy);

  // Soft outer aura
  const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.45);
  aura.addColorStop(0, brand.primary + '55');
  aura.addColorStop(1, 'rgba(7, 13, 29, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Outer 3D gradient metallic ring + crisp white border
  const rimGrad = ctx.createLinearGradient(-r, -r, r, r);
  rimGrad.addColorStop(0, brand.primary);
  rimGrad.addColorStop(1, brand.secondary);
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2.5, 4.5 * s);
  ctx.stroke();

  // Inner dark studio disk
  ctx.fillStyle = '#091124';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
  ctx.fill();

  // Custom game vector glyph inside [-44..44] scaled by s
  const drawScaled = (fn) => {
    ctx.save();
    // Use direct coordinate multiplication for headless canvas mock safety
    fn(s);
    ctx.restore();
  };

  drawScaled((k) => {
    if (gameId === 'turbo-kart') {
      // Speed lines
      ctx.strokeStyle = brand.secondary;
      ctx.lineWidth = 3.4 * k;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-36 * k, 4 * k);
      ctx.lineTo(-46 * k, 4 * k);
      ctx.moveTo(-34 * k, 12 * k);
      ctx.lineTo(-48 * k, 12 * k);
      ctx.stroke();

      // Kart hull
      ctx.fillStyle = brand.primary;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4 * k;
      ctx.beginPath();
      ctx.moveTo(-32 * k, 18 * k);
      ctx.lineTo(32 * k, 18 * k);
      ctx.lineTo(27 * k, 0);
      ctx.lineTo(10 * k, -4 * k);
      ctx.lineTo(2 * k, -18 * k);
      ctx.lineTo(-17 * k, -18 * k);
      ctx.lineTo(-24 * k, -2 * k);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cockpit visor
      ctx.fillStyle = '#070d1d';
      ctx.beginPath();
      ctx.moveTo(-13 * k, -14 * k);
      ctx.lineTo(0, -14 * k);
      ctx.lineTo(4 * k, -5 * k);
      ctx.lineTo(-16 * k, -5 * k);
      ctx.closePath();
      ctx.fill();

      // Wheels
      for (const wx of [-17 * k, 18 * k]) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(wx, 20 * k, 9.5 * k, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = brand.secondary;
        ctx.lineWidth = 3.5 * k;
        ctx.stroke();
      }
    } else if (gameId === 'ludo') {
      ctx.save();
      ctx.rotate(-0.18);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-25 * k, -25 * k, 50 * k, 50 * k, 11 * k);
      ctx.fill();
      ctx.strokeStyle = brand.primary;
      ctx.lineWidth = 3.6 * k;
      ctx.stroke();

      const pips = [
        [-12, -12, '#0f172a'],
        [12, -12, '#f43f5e'],
        [0, 0, '#22d3ee'],
        [-12, 12, '#16a34a'],
        [12, 12, '#eab308'],
      ];
      for (const [px, py, col] of pips) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px * k, py * k, 4.8 * k, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (gameId === 'anti-gravity') {
      ctx.lineCap = 'round';
      ctx.strokeStyle = brand.primary;
      ctx.lineWidth = 4 * k;
      ctx.beginPath();
      ctx.moveTo(-34 * k, -26 * k);
      ctx.lineTo(34 * k, -26 * k);
      ctx.stroke();

      ctx.strokeStyle = brand.secondary;
      ctx.beginPath();
      ctx.moveTo(-34 * k, 26 * k);
      ctx.lineTo(34 * k, 26 * k);
      ctx.stroke();

      ctx.fillStyle = brand.primary;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4 * k;
      ctx.beginPath();
      ctx.moveTo(0, -21 * k);
      ctx.lineTo(17 * k, 4 * k);
      ctx.lineTo(6 * k, 4 * k);
      ctx.lineTo(6 * k, 21 * k);
      ctx.lineTo(-6 * k, 21 * k);
      ctx.lineTo(-6 * k, 4 * k);
      ctx.lineTo(-17 * k, 4 * k);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = brand.secondary;
      ctx.beginPath();
      ctx.arc(22 * k, -10 * k, 4 * k, 0, Math.PI * 2);
      ctx.arc(-22 * k, 11 * k, 4 * k, 0, Math.PI * 2);
      ctx.fill();
    } else if (gameId === 'hot-potato') {
      // Bomb sphere
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(-4 * k, 8 * k, 23 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = brand.primary;
      ctx.lineWidth = 3.8 * k;
      ctx.stroke();

      // Cap
      ctx.fillStyle = brand.secondary;
      ctx.beginPath();
      ctx.roundRect(-8 * k, -20 * k, 12 * k, 9 * k, 3 * k);
      ctx.fill();

      // Fuse
      ctx.strokeStyle = brand.secondary;
      ctx.lineWidth = 3.5 * k;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2 * k, -19 * k);
      ctx.lineTo(14 * k, -30 * k);
      ctx.lineTo(25 * k, -25 * k);
      ctx.stroke();

      // Spark
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(27 * k, -25 * k, 7.5 * k, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(16 * k)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('8P', -4 * k, 9 * k);
    } else if (gameId === 'reaction-duel') {
      ctx.strokeStyle = brand.primary;
      ctx.lineWidth = 3.5 * k;
      ctx.beginPath();
      ctx.arc(0, 0, 29 * k, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = brand.secondary;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4 * k;
      ctx.beginPath();
      ctx.moveTo(6 * k, -31 * k);
      ctx.lineTo(-18 * k, 3 * k);
      ctx.lineTo(-2 * k, 3 * k);
      ctx.lineTo(-8 * k, 31 * k);
      ctx.lineTo(20 * k, -5 * k);
      ctx.lineTo(3 * k, -5 * k);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (gameId === 'draw-guess') {
      ctx.strokeStyle = brand.secondary;
      ctx.lineWidth = 6 * k;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-28 * k, 22 * k);
      ctx.lineTo(-8 * k, 10 * k);
      ctx.lineTo(10 * k, 20 * k);
      ctx.lineTo(28 * k, 14 * k);
      ctx.stroke();

      // Brush handle
      ctx.fillStyle = brand.primary;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4 * k;
      ctx.beginPath();
      ctx.moveTo(-18 * k, 16 * k);
      ctx.lineTo(18 * k, -26 * k);
      ctx.lineTo(27 * k, -17 * k);
      ctx.lineTo(-9 * k, 25 * k);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-18 * k, 21 * k, 6.5 * k, 0, Math.PI * 2);
      ctx.fill();
    } else if (gameId === 'trivia-chaos') {
      // Crown
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5 * k;
      ctx.beginPath();
      ctx.moveTo(-15 * k, -24 * k);
      ctx.lineTo(-10 * k, -33 * k);
      ctx.lineTo(0, -27 * k);
      ctx.lineTo(10 * k, -33 * k);
      ctx.lineTo(15 * k, -24 * k);
      ctx.stroke();

      // Big "?"
      ctx.fillStyle = brand.secondary;
      ctx.font = `900 ${Math.round(54 * k)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 5 * k);
    } else {
      // Bumper Soccer
      ctx.strokeStyle = brand.secondary;
      ctx.lineWidth = 3.4 * k;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-33 * k, -13 * k);
      ctx.lineTo(-43 * k, -13 * k);
      ctx.moveTo(-36 * k, 0);
      ctx.lineTo(-47 * k, 0);
      ctx.moveTo(-33 * k, 13 * k);
      ctx.lineTo(-43 * k, 13 * k);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(3 * k, 0, 25 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = brand.primary;
      ctx.lineWidth = 3.8 * k;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const px = 3 * k + Math.cos(a) * 10 * k;
        const py = Math.sin(a) * 10 * k;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  });

  // Top half glossy arcade reflection sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.arc(0, -r * 0.18, r * 0.72, Math.PI * 1.08, Math.PI * 1.92);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function getGameLogoSvg(gameId, sizeClass = 'w-12 h-12') {
  const g = GAME_BRANDS[gameId] || GAME_BRANDS['turbo-kart'];
  const p = g.primary;
  const s = g.secondary;

  let glyph = '';
  if (gameId === 'turbo-kart') {
    glyph = `
      <path d="M26 78 L94 78 L88 60 L70 56 L62 42 L42 42 L34 58 Z" fill="${p}" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="42" cy="80" r="10" fill="#0f172a" stroke="${s}" stroke-width="4"/>
      <circle cx="78" cy="80" r="10" fill="#0f172a" stroke="${s}" stroke-width="4"/>
      <path d="M22 65 L12 65 M24 72 L10 72" stroke="${s}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M46 42 L60 42 L64 54 L42 54 Z" fill="#070d1d"/>
    `;
  } else if (gameId === 'ludo') {
    glyph = `
      <rect x="34" y="34" width="52" height="52" rx="12" fill="#ffffff" stroke="${p}" stroke-width="4" transform="rotate(-10 60 60)"/>
      <circle cx="47" cy="48" r="5" fill="#0f172a"/>
      <circle cx="73" cy="48" r="5" fill="#f43f5e"/>
      <circle cx="60" cy="60" r="5.5" fill="#22d3ee"/>
      <circle cx="47" cy="72" r="5" fill="#16a34a"/>
      <circle cx="73" cy="72" r="5" fill="#eab308"/>
    `;
  } else if (gameId === 'anti-gravity') {
    glyph = `
      <line x1="24" y1="30" x2="96" y2="30" stroke="${p}" stroke-width="4" stroke-linecap="round"/>
      <line x1="24" y1="90" x2="96" y2="90" stroke="${s}" stroke-width="4" stroke-linecap="round"/>
      <path d="M60 36 L76 62 L66 62 L66 84 L54 84 L54 62 L44 62 Z" fill="${p}" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="82" cy="48" r="4" fill="${s}"/>
      <circle cx="38" cy="72" r="4" fill="${p}"/>
    `;
  } else if (gameId === 'hot-potato') {
    glyph = `
      <circle cx="56" cy="68" r="24" fill="#1e293b" stroke="${p}" stroke-width="4"/>
      <rect x="52" y="38" width="12" height="10" rx="2" fill="${s}" transform="rotate(20 58 43)"/>
      <path d="M62 39 Q74 26 84 32" fill="none" stroke="${s}" stroke-width="4" stroke-linecap="round"/>
      <polygon points="86,20 90,29 99,29 92,35 95,44 86,38 77,44 80,35 73,29 82,29" fill="#fde047"/>
      <text x="56" y="74" text-anchor="middle" fill="#ffffff" font-size="16" font-weight="900">8P</text>
    `;
  } else if (gameId === 'reaction-duel') {
    glyph = `
      <circle cx="60" cy="60" r="28" fill="none" stroke="${p}" stroke-width="4" stroke-dasharray="10 6"/>
      <polygon points="65,26 41,64 58,64 52,94 80,54 62,54" fill="${s}" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/>
    `;
  } else if (gameId === 'draw-guess') {
    glyph = `
      <path d="M30 82 Q52 54 86 78" fill="none" stroke="${s}" stroke-width="7" stroke-linecap="round"/>
      <path d="M40 76 L76 32 L86 41 L50 85 Z" fill="${p}" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M35 84 Q30 75 40 72 L48 80 Q44 88 35 84 Z" fill="#fde047"/>
      <circle cx="42" cy="40" r="5" fill="#22d3ee"/>
      <circle cx="84" cy="62" r="5" fill="#facc15"/>
    `;
  } else if (gameId === 'trivia-chaos') {
    glyph = `
      <path d="M46 46 C46 33 74 33 74 47 C74 56 60 58 60 69" fill="none" stroke="${s}" stroke-width="9" stroke-linecap="round"/>
      <circle cx="60" cy="84" r="5.5" fill="${p}"/>
      <polygon points="44,30 50,22 60,28 70,22 76,30" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/>
    `;
  } else {
    glyph = `
      <circle cx="60" cy="60" r="26" fill="#ffffff" stroke="${p}" stroke-width="4"/>
      <polygon points="60,46 70,54 66,66 54,66 50,54" fill="#0f172a"/>
      <line x1="60" y1="34" x2="60" y2="46" stroke="#0f172a" stroke-width="3"/>
      <line x1="36" y1="53" x2="50" y2="54" stroke="#0f172a" stroke-width="3"/>
      <line x1="84" y1="53" x2="70" y2="54" stroke="#0f172a" stroke-width="3"/>
      <path d="M24 44 L14 44 M22 60 L10 60 M24 76 L14 76" stroke="${s}" stroke-width="3.5" stroke-linecap="round"/>
    `;
  }

  return `
    <svg viewBox="0 0 120 120" class="${sizeClass}" aria-hidden="true">
      <defs>
        <linearGradient id="gloss-${gameId}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${p}"/>
          <stop offset="100%" stop-color="${s}"/>
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="54" fill="url(#gloss-${gameId})" stroke="#ffffff" stroke-width="5"/>
      <circle cx="60" cy="60" r="45" fill="#091124" fill-opacity="0.88"/>
      ${glyph}
    </svg>
  `;
}

/**
 * Renders Opsi B (Neo-Arcade Broadcast) + 3D Glossy Badge Logo + "POWERED BY QubaLabs" lockup.
 */
export function renderNeoArcadeTitleScreen(ctx, width, height, gameId, opts = {}) {
  const brand = GAME_BRANDS[gameId] || GAME_BRANDS['turbo-kart'];
  const animTime = opts.animTime || 0;
  const players = opts.players || [];
  const emotes = opts.emotes || new Map();
  const overlayAlpha = opts.transparentBackdrop ? 0.58 : 0.96;

  // 1. Energetic Neo-Arcade Broadcast Gradient Backdrop
  ctx.save();
  ctx.globalAlpha = overlayAlpha;
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, brand.bgTop);
  grad.addColorStop(0.5, brand.bgMid);
  grad.addColorStop(1, brand.bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle diagonal energy stripes
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 28;
  for (let x = -height; x < width + height; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height * 0.6, height);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Top-Left Category Tag + Player Range Pills
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = brand.secondary;
  ctx.beginPath();
  ctx.roundRect(42, 30, 140, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#070d1d';
  ctx.font = '900 12px sans-serif';
  ctx.fillText(brand.tag, 112, 46);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.roundRect(192, 30, 134, 32, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 12px sans-serif';
  ctx.fillText(`👥 ${brand.players}`, 259, 46);

  // 3. Top-Right: POWERED BY QubaLabs Lockup
  drawQubaLabsBadge(ctx, width - 40, 24, 'POWERED BY');

  // 4. Center Hero: Floating 3D Glossy Arcade Badge + Title + Subtitle
  const bob = Math.sin(animTime * 2.4) * 5;
  drawGlossyGameLogo(ctx, gameId, width / 2, 154 + bob, 68);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px sans-serif';
  ctx.fillText(brand.name, width / 2, 260);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 18px sans-serif';
  ctx.fillText(brand.subtitle, width / 2, 304);

  // 5. Horizontal Neo-Arcade Mode / Feature Cards
  const cards = opts.cards || brand.cards;
  const cw = 340;
  const ch = 150;
  const gap = 24;
  const startX = width / 2 - (cards.length * cw + Math.max(0, cards.length - 1) * gap) / 2;

  cards.forEach((c, idx) => {
    const cx = startX + idx * (cw + gap);
    const cy = 352;
    ctx.fillStyle = c.primary ? 'rgba(255, 255, 255, 0.96)' : 'rgba(15, 23, 42, 0.86)';
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 24);
    ctx.fill();
    ctx.strokeStyle = c.primary ? brand.secondary : c.color || 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = c.primary ? 4 : 2;
    ctx.stroke();

    // Badge
    ctx.fillStyle = c.primary ? brand.bgMid : c.color || brand.primary;
    ctx.beginPath();
    ctx.roundRect(cx + cw / 2 - 72, cy + 18, 144, 24, 12);
    ctx.fill();
    ctx.fillStyle = c.primary ? '#ffffff' : '#070d1d';
    ctx.font = '900 11px sans-serif';
    ctx.fillText(c.badge || (c.primary ? 'UTAMA' : 'INFO'), cx + cw / 2, cy + 30);

    // Title & Sub
    ctx.fillStyle = c.primary ? '#070d1d' : '#ffffff';
    ctx.font = '900 22px sans-serif';
    ctx.fillText(c.title, cx + cw / 2, cy + 74);

    ctx.fillStyle = c.primary ? '#334155' : '#cbd5e1';
    ctx.font = '600 13px sans-serif';
    ctx.fillText(c.sub, cx + cw / 2, cy + 114);
  });

  // 6. Control Tip Pill
  ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
  ctx.beginPath();
  ctx.roundRect(width / 2 - 330, 524, 660, 34, 17);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.font = '800 14px sans-serif';
  ctx.fillText(`🎮 ${brand.tip}`, width / 2, 541);

  // 7. Bottom Connected Players Strip + Emotes
  const list = players.slice(0, 6);
  const pw = 186;
  const pGap = 14;
  let px = width / 2 - (list.length * pw + Math.max(0, list.length - 1) * pGap) / 2;
  for (const p of list) {
    const py = height - 86;
    const col = p.color || brand.primary;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(px, py, pw, 52, 15);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px + 24, py + 26, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 15px sans-serif';
    ctx.fillText(`${p.avatar ? p.avatar + ' ' : ''}${(p.nickname || 'Player').slice(0, 11)}`, px + 44, py + 26);

    const em = emotes.get(p.emoteKey ?? p.slot);
    if (em) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(px + pw - 46, py - 18, 40, 30, 15);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = '18px sans-serif';
      ctx.fillText(em.emoji, px + pw - 26, py - 3);
    }
    px += pw + pGap;
  }
}
