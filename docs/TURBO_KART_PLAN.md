# Game Design & Planning: Turbo Kart Party (Quick Race & Custom Tournament)

Dokumen desain lengkap **Turbo Kart Party (4-Player)** dengan 2 mode utama (**Quick Race** & **Turnamen Custom Rules**), kontroler multi-touch HP (*Auto-Gas + Drift + Item*), dan 3 sirkuit Top-Down 2.5D 60Hz.

---

## 1. Alur Layar End-to-End (Quick Race vs Turnamen)

```mermaid
flowchart TD
    Store["Neo-Arcade Lobby / Store"] -->|"P1 Pilih Turbo Kart"| Menu["1. KART MAIN MENU"]

    Menu -->|"⚡ Quick Race"| QSetup["2A. QUICK RACE GARAGE"]
    Menu -->|"🏆 Turnamen"| TSetup["2B. TOURNAMENT RULES & GARAGE"]
    Menu -->|"📜 Cara Main & Item"| Rules["Overlay Kontrol & Daftar Item"]
    Rules -->|"Kembali"| Menu
    Menu -->|"🏠 Kembali ke Store"| Store

    QSetup -->|"Semua HP: Avatar, Warna, Tipe Kart, Nama, Siap"| QSetup
    QSetup -->|"HP P1: Pilih 1 Sirkuit, Lap, CC, Item Rule, Bot"| Countdown["3. COUNTDOWN 3-2-1-GO!"]

    TSetup -->|"Semua HP: Avatar, Warna, Tipe Kart, Nama, Siap"| TSetup
    TSetup -->|"HP P1: Tentukan Custom Rules Turnamen"| Countdown

    Countdown --> Race["4. BALAPAN REAL-TIME 60Hz (Binary 3B Input)"]
    Race --> CheckMode{"Mode Turnamen & Masih Ada Ronde?"}
    CheckMode -->|Ya| Standings["5A. KLASEMEN ANTAR RONDE"]
    Standings -->|"P1 Tekan Ronde Berikutnya"| Countdown
    CheckMode -->|Tidak| Podium["5B. PODIUM JUARA (TROPHY)"]

    Podium -->|"Rematch"| Countdown
    Podium -->|"Ubah Rules / Garage"| TSetup
    Podium -->|"Main Menu"| Menu
```

---

## 2. Desain Menu & Custom Rules Turnamen

### A. Layar 1 — Main Menu (`MAIN_MENU`)
- **▶ ⚡ QUICK RACE**: Balapan tunggal cepat di 1 sirkuit pilihan.
- **▶ 🏆 TURNAMEN (CUSTOM CUP)**: Seri balapan multi-ronde dengan klasemen poin & aturan buatan pemain sendiri.
- **▶ 📜 CARA MAIN & ITEM**: Panduan singkat kontrol Drift, Item Box, dan aturan poin.
- **▶ 🏠 KEMBALI KE STORE GAME**: Keluar ke pemilihan cartridge utama.

### B. Custom Rules Turnamen (Diatur Bebas oleh Player 1 di HP)

| Pengaturan Rule | Pilihan yang Tersedia | Dampak ke Gameplay |
| :--- | :--- | :--- |
| **Jumlah Ronde / Seri** | `3 Ronde` / `4 Ronde` / `5 Ronde` | Menentukan panjang seri Grand Prix sebelum Juara Umum ditentukan. |
| **Urutan Sirkuit** | `Berurutan (Metro → Sunset → Cyber)` / `Acak (Random)` / `Pilih Manual` | Mengatur variasi sirkuit di setiap ronde turnamen. |
| **Jumlah Lap / Ronde** | `2 Lap (Quick)` / `3 Lap (Standard)` / `5 Lap (Pro)` | Durasi tiap balapan. |
| **Kelas Kecepatan (CC)** | `100cc (Santai)` / `150cc (Normal)` / `200cc (Hyper!)` | Mengatur *top speed* & kelincahan seluruh kart. |
| **Aturan Item Box (`?`)** | `Chaos (Semua Item)` / `Turbo Only (🍄)` / `No Items (Pure Skill)` | Mengaktifkan seluruh item (`🍄 🍌 🚀 🛡️`), hanya jamur boost, atau balapan murni tanpa item. |
| **Sistem Poin** | `Standard GP (10-6-4-2)` / `Winner Takes All (15-5-2-0)` / `+2 Fastest Lap` | Mengubah strategi klasemen antar ronde. |
| **Pengisi AI Bot** | `ON (Selalu 4 Pembalap)` / `OFF (Manusia Saja, min. 2 HP)` | Memudahkan main solo/berdua tetap ramai 4 kart di lintasan. |

---

## 3. Kustomisasi Pembalap & 3 Sirkuit (Live Preview di TV)

### A. Kustomisasi Pembalap (Semua HP `P1–P4` Bersamaan)
- **Avatar Pembalap**: `🏎️`, `🐱`, `🦊`, `🤖`, `👑`, `🦖`, `👾`, `⚡`.
- **Warna Kart**: 4 slot warna eksklusif (*Cyan/Biru, Rose/Merah, Lime/Hijau, Amber/Kuning*).
- **Tipe Kart (Stat Ringan)**:
  - **⚖️ Balanced** (`Speed ★★★ | Drift ★★★ | Accel ★★★`)
  - **⚡ Speedster** (`Speed ★★★★ | Drift ★★ | Accel ★★★`)
  - **🌀 Drifter** (`Speed ★★☆ | Drift ★★★★ | Accel ★★★★`)
- **Edit Nickname** + **Tombol SIAP ✓**.

### B. 3 Sirkuit Top-Down 2.5D
1. **🏙️ Metro Circuit**: Sirkuit kota modern beraspal gelap, tikungan lebar, 2 *Boost Pad*, 4 *Item Box*.
2. **🌴 Sunset Beach**: Sirkuit pantai tropis berpasir di luar trek, tikungan S untuk *chain-drift*, 2 *Boost Pad*.
3. **🌋 Cyber Canyon**: Sirkuit neon malam berliku tajam, banyak *Boost Pad* berisiko tinggi.

---

## 4. Kontroler HP Multi-Touch (`controllerType: "kart-pad"`) & Emote

- **Auto-Accelerate (Gaya *Mario Kart Tour*)**: Mobil otomatis melaju maju begitu lampu hijau `GO!` menyala.
- **Kiri**: Tombol sentuh besar **◀ KIRI** & **▶ KANAN** (`pointerdown`/`pointerup` → binary `Uint8Array` 3 byte).
- **Kanan**:
  - **🔥 DRIFT** (tahan di tikungan untuk *slide* + percikan api Biru → Oranye → lepas untuk **Mini-Turbo!**).
  - **🎁 ITEM** (otomatis menampilkan item yang didapat: `🍄`, `🍌`, `🚀`, `🛡️`).
- **HUD Mini di HP**: Posisi (`#1`), `LAP 2/3`, badge Ronde (`Ronde 2/3`), dan **Emote Bar**.
- **Comic Speech Bubble di TV**: Saat mengenai lawan dengan pisang/roket, kena serangan, atau menyalip ke `#1`, muncul banner reaksi cepat di HP & **Comic Speech Bubble** besar di atas kart pada layar TV!
