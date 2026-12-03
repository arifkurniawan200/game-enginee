# Party Game Engine (Low-Latency Dual-Client)

Engine game multiplayer lokal bergaya *Jackbox Party Game* dengan arsitektur **Dual-Client**:
- **Host Screen (`/host`)**: Layar PC/TV/Laptop untuk menampilkan QR code, lobby, pemilih game, dan Canvas 2D 60Hz.
- **Mobile Controller (`/join`)**: Kontroler sentuh di browser HP tanpa instalasi aplikasi.

## Optimasi Low-Latency
- **Raw WebSocket (`ws`)** dengan `perMessageDeflate: false` dan `TCP_NODELAY` (`setNoDelay(true)`).
- **Binary Input Protocol (`Uint8Array` 3–4 byte)** untuk semua input gameplay (`LEFT`, `RIGHT`, `TOGGLE_GRAVITY`, dll.).
- **Zero-delay Touch Input** menggunakan `pointerdown`/`pointerup` + `touch-action: none`.

## Cara Menjalankan di Jaringan Lokal (Laptop + HP)

1. Install dependensi:
   ```bash
   npm install
   ```
2. Jalankan server:
   ```bash
   npm start
   ```
3. Buka layar Host di browser laptop: `http://localhost:3000/host`.
4. Pastikan HP terhubung ke **Wi-Fi yang sama** dengan laptop (disarankan Wi-Fi 5GHz untuk latensi terendah).
5. Scan **QR Code** di layar Host menggunakan kamera HP (server otomatis mendeteksi IP lokal LAN seperti `192.168.x.x`).

### Menggunakan Tunnel (Opsional / Jika Butuh HTTPS)
Jika jaringan Wi-Fi memblokir akses antar perangkat (*AP Isolation*), gunakan Cloudflare Tunnel atau ngrok lalu set `PUBLIC_HOST` atau buka URL tunnel langsung:
```bash
npx cloudflared tunnel --url http://localhost:3000
```
Atau override host QR dengan:
```bash
PUBLIC_HOST=192.168.1.15 npm start
```
