# Party Game Engine (Low-Latency Dual-Client 2D & 3D)

Engine game multiplayer lokal bergaya *Jackbox / Ayo Main!* dengan arsitektur **Dual-Client**:
- **Host Screen (`/host`)**: Layar PC/TV/Laptop untuk QR Ticket Stub, lobby Neo-Arcade, pemilih game, dan Canvas 2D + Three.js WebGL 3D `60Hz`.
- **Mobile Controller (`/join`)**: Kontroler sentuh di browser HP tanpa instalasi aplikasi (Player 1 mengontrol Store & Rules langsung dari HP!).

## Daftar Game Tersedia
- **🎲 Ludo Party (4P)** — Main Menu, Match Setup (pilih warna, edit nama, 5 bentuk & 10 ikon bidak kustom, 3 tema papan, Classic/Quick, AI Bot), serta Emoticon Makan & Lolos di layar TV.
- **🏎️ Turbo Kart 3D (1–4P Split-Screen)** — Balapan 3D WebGL (Three.js offline), Quick Race & Turnamen Custom Rules, 3D Showroom Garage, 3 dunia sirkuit 3D (`Metro`, `Sunset`, `Cyber`), Drift Mini-Turbo, dan 4 Item Box (`🍄 🍌 🚀 🛡️`).
- **▲▼ Anti-Gravity Dash** — Platformer pembalik gravitasi 60Hz.

---

## Cara Deploy ke Render (Gratis & HTTPS Otomatis)

Repository ini sudah menyertakan [render.yaml](render.yaml) (Region **Singapore** untuk latensi terendah dari Indonesia), `/health`, *auto-detect* HTTPS untuk QR Code, dan WebSocket keep-alive (`ping`/`pong` 25 detik).

### Opsi A — Blueprint 1-Klik (`render.yaml`)
1. Login ke [https://dashboard.render.com](https://dashboard.render.com).
2. Klik **New +** → **Blueprint**.
3. Pilih repository GitHub **`arifkurniawan200/game-enginee`**.
4. Render otomatis membaca `render.yaml` (region `singapore`, `npm install`, `npm start`, `/health`). Klik **Apply**!
5. Setelah live (misal `https://game-enginee.onrender.com`), buka URL tersebut di TV/Laptop — **QR Code otomatis mengarah ke HTTPS domain Render** dan HP bisa scan dari jaringan mana saja (Wi-Fi maupun 4G/5G)!

### Opsi B — Manual Web Service di Render
- **New +** → **Web Service** → pilih repo `arifkurniawan200/game-enginee`
- **Region**: `Singapore (Southeast Asia)`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check Path**: `/health`

---

## Cara Menjalankan di Jaringan Lokal (Windows / Linux / Mac)

1. Install dependensi:
   ```bash
   npm install
   ```
2. Jalankan server:
   ```bash
   npm start
   ```
3. Buka layar Host di browser laptop: `http://localhost:3000/host`.
4. Scan **QR Code** dari HP di Wi-Fi yang sama (server otomatis melewati adapter virtual Windows seperti WSL/VirtualBox/VMware).

### Override IP / Domain (Opsional)
```powershell
# PowerShell Windows (override IP LAN tertentu)
$env:PUBLIC_HOST="192.168.1.15"; npm.cmd start

# Atau override URL penuh (custom domain)
$env:PUBLIC_URL="https://party.domainkamu.com"; npm.cmd start
```
