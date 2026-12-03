# Roadmap & Progress Implementasi

Daftar tahapan pembangunan `game-enginee` yang tercatat di repository.

- [x] **Step 1 — Core Low-Latency Engine & Plugin Registry**
  - Server HTTP + Raw WebSocket (`ws`, `perMessageDeflate: false`, `TCP_NODELAY`)
  - Protokol binary `Uint8Array` (`0x01`/`0x02`) & auto-discovery folder `games/`
  - Game pembuktian awal: `anti-gravity`
- [x] **Step 2 — Neo-Arcade Console UI (Lobby, QR Ticket Stub, & Mobile Controller)**
  - Redesain `public/host.html` dengan QR Ticket Stub dan kartu pemain `P1–P8`
  - Redesain `public/controller.html` senada dengan tema *Couch Party*
- [x] **Step 3 — Dokumentasi End-to-End & Game Design Ludo 4-Player**
  - `docs/ARCHITECTURE_END_TO_END.md`
  - `docs/LUDO_GAME_DESIGN.md`
- [x] **Step 4 — Upgrade Core Protocol (Kontrol Store P1, 2-Way Sync `Host -> Phone`, & Emote Binary)**
  - `P1 (slot 0 / leaderSlot)` bisa mengganti cartridge game & memulai match langsung dari HP
  - Relay binary `EMOTE` (`0x03`/`0x04`) & JSON `HOST_TO_PLAYER` (`HOST_STATE` + haptic vibration)
- [x] **Step 5 — Implementasi Game Ludo Party (4-Player + Smart AI Bot)**
  - `games/ludo/manifest.json` & `public/games/ludo/host.js` (Papan 15×15, 8 Zona Aman, Capture, Bonus Roll, Smart AI Bot)
  - Controller renderer `ludo-pad` di `public/core/controllerEngine.js` (Lempar Dadu, Pilih Bidak #1–#4, Emote Bar, Rematch/Store)
- [x] **Step 6 — Pengujian E2E & Push ke GitHub**
  - Terverifikasi alur `P1` pilih Ludo via HP -> Emote binary -> `HOST_TO_PLAYER` -> Lempar dadu -> Zona Aman & Capture -> Push ke `main`
- [x] **Step 7 — Ludo Main Menu & Pre-Game Setup Lounge** (`docs/LUDO_MAIN_MENU_PLAN.md`)
  - Jalur JSON generik `PLAYER_TO_HOST` / `PLAYER_ACTION` untuk konfigurasi menu/setup game
  - Layar `MAIN_MENU`, `RULES`, dan `MATCH_SETUP` (pilih warna eksklusif, edit nama real-time, toggle siap, 3 tema papan `neon`/`classic`/`candy` dengan live preview, mode `classic`/`quick`, toggle AI Bot ON/OFF)
  - Terverifikasi E2E & unit test untuk semua layar, color lock, edit nama, mode Quick, dan 3 tema papan
- [x] **Step 8 — Custom Bidak Ludo & Reaksi Emoticon Makan / Lolos di Layar TV**
  - Kustomisasi **Bentuk Bidak** (`classic`, `pawn`, `star`, `diamond`, `hex`) & **Ikon Bidak** (`123`, `🚀`, `🐱`, `🦊`, `🤖`, `👾`, `👑`, `⚡`, `🔥`, `💎`) per pemain di `MATCH_SETUP` dengan live preview di TV & HP
  - Deteksi otomatis momen **Makan Bidak Lawan (`CAPTURE` / `VICTIM`)** dan **Lolos dari Kejaran / Melompati Lawan (`ESCAPE` / `ESCAPE_MISS`)**
  - Banner reaksi emoticon instan di HP (dikirim via binary `0x03`) + **Comic Speech Bubble** besar yang muncul & melayang di atas papan TV
- [x] **Step 9 — Game Baru: Turbo Kart 3D (Three.js WebGL Split-Screen + Quick Race & Turnamen Custom Rules) & Smart Windows LAN IP** (`docs/TURBO_KART_PLAN.md`)
  - Perbaikan `src/config.js` & `src/core/server.js` agar otomatis melewati adapter virtual Windows (WSL/VirtualBox/VMware/Docker) dan mencetak seluruh kandidat IP LAN di terminal
  - Dual-layer `#webgl-canvas` (Three.js offline di `/vendor/three/`) + `#game-canvas` (2D HUD overlay) di `public/host.html` & `public/core/hostEngine.js`
  - Implementasi `games/turbo-kart/manifest.json` & `public/games/turbo-kart/host.js` (Adaptive 1P/2P/4P Split-Screen 3D, Main Menu Quick Race & Turnamen Custom Rules, 3D Showroom Garage, 3 Dunia Sirkuit 3D Metro/Sunset/Cyber, Drift Mini-Turbo, 4 Item Box, AI Bot pembalap, Klasemen Antar Ronde, & Podium)
  - Multi-touch `kart-pad` persisten di `public/core/controllerEngine.js` (Auto-Gas, setir ◀/▶, Tahan Drift, Pakai Item, & Reaksi Emote)
  - Terverifikasi E2E & unit test untuk Three.js vendor route, 2P split-screen, Mini-Turbo Drift, hit reaction, dan seri Turnamen 3 ronde
- [x] **Step 10 — Render Cloud Deployment Readiness (`render.yaml`, Auto HTTPS QR, & WS Heartbeat)**
  - Tambah `render.yaml` Blueprint (region `singapore`, `/health` check) & `engines.node >= 20` di `package.json`
  - Auto-detect `PUBLIC_URL` / `RENDER_EXTERNAL_URL` / `x-forwarded-proto` + `host` untuk QR Code HTTPS di `src/core/server.js`
  - Tambah WebSocket `ping`/`pong` keep-alive (25 detik) dan endpoint `/health`
- [x] **Step 11 — Turbo Kart 3D Smooth Steering & Fixed Horizontal Customizable Mobile Controller**
  - Peningkatan fisika belok & kamera 3D di `public/games/turbo-kart/host.js`: exponential steering ramp (`steerCurrent`), drift lateral slip, soft barrier gliding, smooth chase camera damping (`camAngle`/`camX`/`camZ`/`camFov`), visual kart roll & belok roda depan, serta aksi `SET_STEER_SENS` per pemain (`0.60×–1.40×`)
  - Redesain racing pad `kart-pad` di `public/controller.html` & `public/core/controllerEngine.js` menjadi full-screen fixed horizontal overlay (`.kart-fixed-pad` + auto rotate 90° saat HP tegak) dengan tombol terkunci absolut di tepi bawah & banner reaksi melayang (`position: absolute`) sehingga tombol tidak pernah bergeser
  - Tambah modal **⚙️ Custom Controller** (bisa diakses di Garage & live saat balapan, tersimpan di `localStorage`): sensitivitas belok, tukar tangan (Normal/Kidal), layout tombol aksi (Sejajar Gamepad / Vertikal), orientasi (Paksa Horizontal 90° / Auto), ukuran tombol, tinggi bawah, jarak tepi, spasi tombol, dan Reset Default
- [x] **Step 12 — Turbo Kart 3D Rich Roadside Scenery & Landmarks (Layer 1–3)**
  - Tambah Layer 1 Track-Edge di `public/games/turbo-kart/host.js`: lampu jalan berirama, *corner guardrails*, *tire stack* di tikungan tajam, *chevron arrow sign* otomatis mengikuti kelengkungan spline, gerbang Boost Pad bercahaya, tribun penonton warna-warni, & papan sponsor (`TURBO KART 3D`, `HOLD DRIFT!`, `NITRO BOOST >>`)
  - Upgrade Layer 2 & 3 per dunia dengan shared geometry/material agar tetap ringan 60fps:
    - **Metro City**: gedung berjendela bercahaya + antena merah, pohon taman, semak, hidran, & **Skybridge** melintasi trek
    - **Sunset Beach**: pohon palem berbatang melengkung + kelapa, payung pantai, papan selancar, batu karang, **Mercusuar berputar**, & **perahu layar** berlayar di laut
    - **Cyber Canyon**: gugusan **kristal neon**, tebing batu gelap, terowongan **Laser Gates**, & **Obelisk Reaktor Hologram** berputar
- [x] **Step 13 — Fase 1: Zero-Asset Web Audio Synth (`soundFx.js`) & Game Feel Juice**
  - Tambah modul `public/core/soundFx.js` (Web Audio API synth: *countdown*, *boost*, *drift sparks*, *item pickup*, *jump*, *hit*, *bomb explode*, *dice*, *step*, *capture*, *powerup*, *tick*, *greenLight*, *victory*)
  - Tambah tombol **🔊 Suara ON / 🔇 Muted** di `public/host.html` & `engineApi.sfx` di `public/core/hostEngine.js`
  - Tambah partikel percikan *drift* 3D, *speed-lines*, getaran kamera (*camera shake*), dan hujan konfeti juara
- [x] **Step 14 — Fase 2: Turbo Kart Comeback Items, Jump Ramps, Slipstream, Minimap, & 🥊 Bumper Arena 3D**
  - Tambah comeback item berbobot peringkat: **🔵 Blue Shell** (mengejar `#1`) & **⚡ Shockwave** (menyengat seluruh lawan)
  - Tambah **3D Jump Ramps** (loncatan + mini-boost saat mendarat), **Slipstream Drafting** (membuntuti lawan), & **Live Minimap** sirkuit di HUD TV
  - Tambah mode baru **🥊 Bumper Arena (Sumo 3D)** dengan 3 balon nyawa per kart & tombol **💥 Ram Dash** di atas ring apung
- [x] **Step 15 — Fase 3: Ludo Party Chaos Tiles & 12s Shot Clock**
  - Tambah toggle **⚡ Chaos Tiles** di `MATCH_SETUP` (`public/games/ludo/host.js` & `public/core/controllerEngine.js`): efek **+4 Langkah**, **🛡️ Perisai anti-tendang**, **🔀 Tukar Posisi**, dan **🎲 Bonus Roll**
  - Shot Clock dipercepat menjadi **12 detik/giliran** lengkap dengan bunyi *tick* 3 detik terakhir, *auto-move* saat habis waktu, dan konfeti kemenangan
- [x] **Step 16 — Fase 4: 2 Game Party Baru Hingga 8 Pemain (`hot-potato` & `reaction-duel`)**
  - Tambah **💣 Oper Bom (`games/hot-potato/`, `public/games/hot-potato/host.js`)**: arena melingkar 2–8 HP (plus auto-bot jika solo), lempar bom ke teman mana saja atau tap cepat sebelah sebelum sumbu meledak!
  - Tambah **⚡ Adu Refleks (`games/reaction-duel/`, `public/games/reaction-duel/host.js`)**: 5 ronde adu cepat hingga 8 HP lengkap dengan lampu tipuan (*fakeout*), penalti *false start*, dan skor milidetik




