# Game Design Document (GDD): Ludo Party (4-Player)

Dokumen desain lengkap game **Ludo Party** dari awal pemain masuk hingga selesai pertandingan.

---

## 1. Alur Pengalaman Pemain (Dari Awal Masuk)

```mermaid
flowchart TD
    A["1. Host Buka /host di TV/Laptop"] --> B["Tampil Neo-Arcade Lobby + QR Ticket Stub (Kode 4 Huruf)"]
    B --> C["2. Pemain Scan QR dari Kamera HP"]
    C --> D["HP Buka /join?room=XXXX -> Isi Nickname -> Masuk Room"]
    D --> E{"Apakah Slot 0 (Player 1)?"}
    E -->|Ya| F["HP P1 Tampil Remote Store: Geser Game (Ludo Party) + Tombol GAS MAIN!"]
    E -->|Tidak| G["HP P2..P4 Tampil Kartu Status + Emote Bar (😂 😭 🔥 👏)"]
    F --> H["3. P1 Pilih 'Ludo Party' & Tekan GAS MAIN!"]
    H --> I{"Jumlah Pemain < 4?"}
    I -->|Ya| J["Kursi Kosong Diisi Smart AI Bot (total tetap 4 Warna)"]
    I -->|Tidak| K["4 Pemain Manusia Aktif"]
    J --> L["4. Masuk Papan Ludo 15x15 + HUD Dadu"]
    K --> L
    L --> M["5. Giliran: Lempar Dadu -> Pilih Bidak -> Gerak / Capture -> Finish"]
    M --> N["6. Pemenang 4/4 Bidak di Tengah -> Podium Kemenangan + Rematch / Store"]
```

---

## 2. State Machine Gameplay Ludo

```mermaid
stateDiagram-v2
    [*] --> TURN_WAIT_ROLL: Giliran Pemain Aktif
    TURN_WAIT_ROLL --> DICE_ROLLING: HP Tekan LEMPAR DADU (atau Timer 15s Habis / AI)
    DICE_ROLLING --> CHECK_MOVES: Animasi Dadu Selesai (Angka 1..6)

    CHECK_MOVES --> NEXT_TURN: Tidak Ada Bidak Valid (Jeda 0.9s)
    CHECK_MOVES --> TOKEN_MOVING: Hanya 1 Pilihan Valid (Smart Auto-Move)
    CHECK_MOVES --> TURN_PICK_TOKEN: >1 Bidak Valid (HP Pilih #1..#4)

    TURN_PICK_TOKEN --> TOKEN_MOVING: HP Pilih Bidak (atau Auto-Pick Timer)
    TOKEN_MOVING --> CHECK_EVENT: Bidak Tiba di Petak Tujuan

    CHECK_EVENT --> VICTORY: 4/4 Bidak Sudah di FINISH
    CHECK_EVENT --> TURN_WAIT_ROLL: Bonus Roll (Dapat 6 atau Capture Lawan)
    CHECK_EVENT --> NEXT_TURN: Giliran Normal Selesai

    NEXT_TURN --> TURN_WAIT_ROLL: Pindah ke Pemain Berikutnya
    VICTORY --> [*]: Podium + Rematch / Kembali ke Store
```

---

## 3. Tata Letak Layar TV (`1280×720`) & Kontroler HP

### A. Layar TV / Host (`public/games/ludo/host.js`)
Layar terbagi menjadi **2 zona seimbang**:
1. **Zona Kiri (`660×660 px`) — Papan Ludo 15×15**:
   - **4 Home Base Warna**:
     - `P1` **Cyan** (`#22d3ee`) — Kiri Bawah
     - `P2` **Rose** (`#f43f5e`) — Kiri Atas
     - `P3` **Lime** (`#a3e635`) — Kanan Atas
     - `P4` **Amber** (`#facc15`) — Kanan Bawah
   - **52 Petak Jalur Utama** melingkar searah jarum jam.
   - **8 Zona Aman (`★`)**: 4 petak start masing-masing warna + 4 petak bintang di pertengahan jalur (bidak tidak bisa ditendang).
   - **4 Home Stretch** (5 petak jalur warna menuju pusat) + **Center Goal (`FINISH`)** berbentuk 4 segitiga bertemu di tengah.
   - **4 Bidak per Pemain**: Menampilkan angka `1–4` pada token; jika ada beberapa bidak di satu petak, ukuran & posisi otomatis mengecil rapi (*multi-token offset*).
2. **Zona Kanan (`540 px`) — HUD Konsol & Dadu**:
   - **4 Kartu Pemain (`P1–P4`)**: Avatar, Nama / `BOT`, jumlah bidak selesai (`0/4` – `4/4`), skor poin, indikator giliran aktif, dan **Gelembung Emote** (`😂`, `😭`, `🔥`, `👏`).
   - **Kotak Dadu 2D Animasi**: Menampilkan dadu berputar + hasil titik dadu `1–6` + *progress bar* timer giliran `15 detik`.
   - **Log Aksi**: Info singkat real-time (misal: *"Arif dapat 6! Lempar lagi!"*, *"Nadia menendang bidak Bot!"*).

### B. Layar Kontroler HP (`controllerType: "ludo-pad"`)
Tampilan HP berubah otomatis mengikuti fase giliran melalui `HOST_TO_PLAYER`:
1. **Header + Emote Bar (Selalu Aktif)**: Warna pemain, nama, dan 4 tombol emote cepat (`😂`, `😭`, `🔥`, `👏`).
2. **Fase `ROLL` (Saat Giliran Anda)**:
   - Tombol raksasa **"🎲 LEMPAR DADU"** berwarna sesuai karakter pemain + efek getar (*haptic*) saat disentuh.
3. **Fase `PICK_TOKEN` (Jika >1 Bidak Bisa Jalan)**:
   - Muncul 4 tombol kartu **Bidak #1 – #4**:
     - Bidak valid menyala terang dengan label aksi (*"Keluar Base"*, *"Maju +5"*, *"Tendang P2!"*, *"Masuk Finish!"*).
     - Bidak tidak valid diredupkan (`disabled`).
4. **Fase `WAIT` (Saat Giliran Lawan / Bot)**:
   - Menampilkan kartu informasi siapa yang sedang jalan + angka dadu yang keluar, sementara tombol Emote tetap bisa ditekan untuk reaksi seru bersama.

---

## 4. Aturan Lengkap & Sistem Skor

| Mekanik | Aturan |
| :--- | :--- |
| **Keluar Base** | Wajib melempar angka **6** untuk menempatkan bidak ke petak start (`step = 0`). |
| **Bonus Lempar** | Mendapat angka **6** (maksimal 3× berturut-turut) atau berhasil **menendang (capture)** bidak lawan. |
| **Capture (Tendang)** | Mendarat di petak lawan di luar Zona Aman `★` mengembalikan bidak lawan ke base + HP korban bergetar (`180ms`) + bonus `+50` poin. |
| **Masuk Finish** | Harus angka dadu pas menuju `step = 56` (`FINISH`) + bonus `+100` poin. |
| **Smart Auto-Move** | Jika hanya ada **1 pilihan bidak valid** (atau semua bidak di base dengan dadu bukan 6), game otomatis mengeksekusi agar tempo tetap cepat. |
| **AI Bot Pengisi** | Jika jumlah pemain manusia `< 4`, sisa kursi otomatis diisi AI Bot dengan prioritas: *Finish > Capture > Keluar Base > Masuk Zona Aman > Maju Terjauh*. |
| **Kondisi Menang** | Pemain pertama yang memasukkan **4/4 bidak** ke `FINISH` memenangkan ronde dan tampil di **Podium Kemenangan**. |
