# Panduan Menambahkan Game Baru

Arsitektur `game-enginee` bersifat modular. Anda **tidak perlu mengubah kode inti** di `src/core/` atau `public/core/` untuk menambahkan game baru.

Cukup buat 2–3 file berikut untuk game baru dengan ID misalnya `my-game`:

## 1. `games/my-game/manifest.json`
Mendefinisikan metadata game dan layout kontroler HP yang akan dirender otomatis:

```json
{
  "id": "my-game",
  "name": "Nama Game Baru",
  "description": "Deskripsi singkat game.",
  "minPlayers": 1,
  "maxPlayers": 12,
  "controllerLayout": {
    "dpad": [
      { "action": "LEFT", "label": "◀" },
      { "action": "RIGHT", "label": "▶" }
    ],
    "actions": [
      { "action": "JUMP", "label": "LOMPAT", "cooldownMs": 300 }
    ]
  }
}
```

*Action yang tersedia di `src/shared/protocol.js`:* `LEFT`, `RIGHT`, `UP`, `DOWN`, `JUMP`, `ACTION`, `TOGGLE_GRAVITY`.

## 2. `games/my-game/server.js` *(Opsional)*
Gunakan jika butuh validasi server-side (misal *rate-limit* / *cooldown*):

```js
export function onGameStart(room) {
  // Reset state pemain saat game dimulai
}

export function validateInput(player, actionCode, pressed) {
  return true; // Return false untuk memblokir input
}
```

## 3. `public/games/my-game/host.js`
Class ES Module yang di-mount oleh `hostEngine.js` ke `<canvas>`:

```js
export default class MyGameHost {
  constructor(canvas, ctx, initialPlayers) {}
  onPlayerJoined(player) {}
  onPlayerLeft(slot) {}
  onInput(playerSlot, actionCode, pressed) {}
  update(dt) {} // Dipanggil tepat 60 kali per detik (FIXED_DT = 1/60)
  render() {}   // Render Canvas 2D
  destroy() {}  // Bersihkan resource jika kembali ke lobby
}
```

Setelah folder dan file dibuat, restart server (`npm start`) — game baru otomatis muncul di Lobby Host!
