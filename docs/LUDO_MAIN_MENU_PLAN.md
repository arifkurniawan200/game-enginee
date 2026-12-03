# Planning: Ludo Party — Main Menu & Pre-Game Setup Flow

Dokumen ini merancang alur **Main Menu** dan **Match Setup** di dalam cartridge game **Ludo Party**, sehingga ketika Player 1 memilih Ludo dari Store, game tidak langsung masuk ke papan pertandingan, melainkan menyajikan pengalaman konsol lengkap (Main Menu → Pilih Warna, Atur Nama, Pilih Papan, Pilih Mode → Mulai Bermain).

---

## 1. Alur Layar (Screen Flow)

```mermaid
flowchart TD
    Store["Neo-Arcade Lobby / Store"] -->|"P1 Pilih Ludo & Tekan Mulai"| Menu["1. LUDO MAIN MENU"]

    Menu -->|"▶ Main Sekarang"| Setup["2. MATCH SETUP LOUNGE"]
    Menu -->|"📜 Cara Main"| Rules["Overlay Aturan & Scoring"]
    Rules -->|"Tutup / Kembali"| Menu
    Menu -->|"🏠 Kembali ke Store"| Store

    Setup -->|"Semua HP: Pilih Warna + Edit Nama + Ready"| Setup
    Setup -->|"HP P1: Pilih Tema Papan + Mode + Bot Toggle"| Setup
    Setup -->|"P1 Tekan MULAI PERTANDINGAN"| Play["3. GAMEPLAY PAPAN 15x15"]

    Play -->|"4/4 Bidak Finish"| Podium["4. PODIUM KEMENANGAN"]
    Podium -->|"Rematch"| Play
    Podium -->|"Ubah Setup"| Setup
    Podium -->|"Main Menu"| Menu
```

---

## 2. Desain Setiap Layar (TV + HP)

### A. Layar 1 — Ludo Main Menu (`MAIN_MENU`)
- **Tampilan TV (`1280×720`)**:
  - Logo **🎲 LUDO PARTY** besar dengan animasi latar dadu & bidak melayang.
  - 3 pilihan menu utama yang disorot dengan kursor konsol:
    1. **▶ MAIN SEKARANG** — Masuk ke ruang persiapan (*Match Setup*).
    2. **📜 ATURAN & CARA MAIN** — Membuka panel ringkas aturan (keluar base dengan 6, 8 Zona Aman `★`, *Capture* `+50` & bonus lempar, *Finish* `+100`).
    3. **🏠 KEMBALI KE STORE GAME** — Kembali ke lobby utama pemilihan cartridge.
  - Strip pemain terhubung (`P1–P4`) + gelembung emote tetap terlihat di bagian bawah.
- **Tampilan HP**:
  - **HP Player 1 (Leader)**: Menampilkan tombol navigasi menu (**▶ Main Sekarang**, **📜 Cara Main**, **🏠 Kembali ke Store**) secara langsung + *Emote Bar*.
  - **HP Player 2–4**: Menampilkan kartu *"Menunggu P1 memilih menu..."* + *Emote Bar*.

### B. Layar 2 — Match Setup Lounge (`MATCH_SETUP`)
Semua pemain yang terhubung bisa mengatur karakter mereka **secara bersamaan** dari HP masing-masing:

1. **Kustomisasi Pemain (Semua HP `P1–P4`)**:
   - **Pilih Warna Ludo** (`Biru / Cyan`, `Merah / Rose`, `Hijau / Lime`, `Kuning / Amber`):
     - Bersifat *exclusive* (warna yang sudah diambil pemain lain otomatis terkunci & menampilkan nama pemiliknya).
     - Perubahan warna langsung memindahkan kartu pemain ke slot warna tersebut di layar TV.
   - **Atur Nama (Nickname)**:
     - Input nama di layar HP + tombol simpan instan (sinkron real-time ke TV).
   - **Tombol `SIAP / READY`**:
     - Menandai pemain siap bermain dengan badge hijau `✓ SIAP` di TV.

2. **Pengaturan Arena (Khusus HP `P1` / Leader)**:
   - **Pilih Tema Papan (`boardTheme`)** — *live preview* mini-papan langsung berubah di TV:
     1. **`neon` (Cyber Neon)** — Papan gelap modern dengan aksen warna neon kontras tinggi.
     2. **`classic` (Kayu Klasik)** — Papan krem & bingkai kayu hangat ala Ludo tradisional.
     3. **`candy` (Candy Arcade)** — Palet cerah & playful bergaya konsol keluarga.
   - **Pilih Mode Permainan (`gameMode`)**:
     1. **`classic` (Classic 4 Bidak)** — Semua 4 bidak mulai dari base (pengalaman Ludo standar).
     2. **`quick` (Quick Party)** — Tempo cepat: 1 bidak langsung start di jalur & 2 bidak sudah di base (total 3 bidak untuk menang lebih cepat).
   - **Pengisi Kursi Kosong (`fillBots`)**:
     - **`ON` (Auto AI Bot)**: Sisa kursi dari 4 warna diisi Smart AI Bot (bisa main meski hanya 1–3 HP).
     - **`OFF` (Manusia Saja)**: Hanya kursi yang ditempati pemain manusia yang ikut bermain (aktif jika minimal 2 HP terhubung).
   - **Tombol `MULAI PERTANDINGAN ▶`**: Masuk ke papan permainan dengan seluruh konfigurasi terpilih.

### C. Layar 3 & 4 — Gameplay (`PLAYING`) & Podium (`GAME_OVER`)
- Papan 15×15 merender sesuai **Tema Papan** (`neon`, `classic`, `candy`), **Warna Pilihan** tiap pemain, **Nama Baru**, dan **Mode** (`classic` / `quick`).
- Di layar **Podium Kemenangan**, `P1` mendapat 3 tombol di HP:
  - **MAIN LAGI (Rematch)** — Langsung ulang match dengan setup yang sama.
  - **UBAH SETUP** — Kembali ke `MATCH_SETUP` untuk ganti warna/papan/mode.
  - **MAIN MENU** — Kembali ke `MAIN_MENU` Ludo.

---

## 3. Upgrade Protokol Generik (`PLAYER_TO_HOST`)

Untuk mendukung input teks/konfigurasi di menu (edit nama, pilih warna, pilih tema papan) tanpa mengorbankan jalur binary gameplay:
- Tambah `MSG.PLAYER_TO_HOST` & `MSG.PLAYER_ACTION` di `src/shared/protocol.js`:
  - **Phone → Server**: `{ type: 'PLAYER_TO_HOST', payload: { kind: 'SET_COLOR', colorIdx: 2 } }`
  - **Server → Host**: `{ type: 'PLAYER_ACTION', fromSlot: 1, payload: { kind: 'SET_COLOR', colorIdx: 2 } }`
- Di `public/core/hostEngine.js`, diteruskan ke plugin via `activeGameModule.onPlayerAction(fromSlot, payload)`.
- Keuntungan jangka panjang: semua game masa depan (Trivia ketik jawaban, Kuis, Board setup) dapat langsung memakai jalur ini tanpa mengubah kode server inti lagi.

---

## 4. Rencana Perubahan File (Step 7)

1. `src/shared/protocol.js` — Tambah `MSG.PLAYER_TO_HOST` & `MSG.PLAYER_ACTION`.
2. `src/core/roomManager.js` & `src/core/server.js` — Tambah `relayPlayerToHost(playerWs, msg)`.
3. `public/core/hostEngine.js` — Forward `MSG.PLAYER_ACTION` ke `activeGameModule.onPlayerAction(slot, payload)` dan kirim daftar pemain + `leaderSlot` ke plugin.
4. `public/core/controllerEngine.js` — Tambah `sendPlayerAction(payload)` & render tampilan HP untuk 3 fase baru Ludo: `MAIN_MENU`, `RULES`, dan `MATCH_SETUP` (pilih warna, edit nama, ready, plus panel tema papan/mode/bot untuk P1).
5. `public/games/ludo/host.js` — Implementasi state machine `MAIN_MENU` → `RULES` → `MATCH_SETUP` → `PLAYING` → `GAME_OVER`, 3 tema papan (`neon`, `classic`, `candy`), 2 mode (`classic`, `quick`), dan dukungan `fillBots` ON/OFF.
6. `docs/ROADMAP_STEPS.md` — Catat progres Step 7 & verifikasi E2E.
