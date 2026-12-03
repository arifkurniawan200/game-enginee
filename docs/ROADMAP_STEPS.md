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
- [ ] **Step 4 — Upgrade Core Protocol (Kontrol Store P1, 2-Way Sync `Host -> Phone`, & Emote Binary)**
  - Izinkan `P1 (slot 0)` memilih game & memulai match dari HP
  - Tambah relay binary `EMOTE` (`0x03`/`0x04`) & JSON `HOST_TO_PLAYER`
- [ ] **Step 5 — Implementasi Game Ludo Party (4-Player + Smart AI Bot)**
  - Buat `games/ludo/manifest.json` & `public/games/ludo/host.js`
  - Tambah controller renderer `ludo-pad` di `public/core/controllerEngine.js`
- [ ] **Step 6 — Pengujian E2E & Push ke GitHub**
  - Uji alur P1 pilih Ludo via HP -> lempar dadu -> pilih bidak -> capture -> finish
