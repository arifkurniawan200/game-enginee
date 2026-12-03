# Arsitektur End-to-End: Party Game Engine

Dokumen ini menjelaskan arsitektur teknis menyeluruh (*Dual-Client*) antara **Host Screen (TV/Laptop)**, **Server WebSocket**, dan **Mobile Controller (HP)**.

---

## 1. Gambaran Sistem & Aliran Data

```mermaid
flowchart LR
    subgraph TV["Host Screen (PC / Smart TV)"]
        Lobby["Neo-Arcade Lobby & QR Ticket"]
        Store["Game Cartridge Store"]
        Canvas["HTML5 2D Canvas (60Hz)"]
    end

    subgraph Server["Node.js Low-Latency Server"]
        HTTP["HTTP + QR SVG API"]
        WS["Raw WebSocket (ws, TCP_NODELAY)"]
        RM["RoomManager & GameRegistry"]
    end

    subgraph Phones["Mobile Controllers (Browser HP)"]
        P1["Player 1 (Leader / Console Remote)"]
        P24["Player 2..4 (Gamepad + Emote)"]
    end

    TV <-->|"JSON Lifecycle + Binary Input"| WS
    P1 <-->|"JSON Store Control + Binary 3B"| WS
    P24 <-->|"Binary 3B Input/Emote + Private State"| WS
    WS --- RM
    HTTP --> TV
    HTTP --> Phones
```

---

## 2. Alur Komunikasi 2-Arah (`Host <-> Phone`)

```mermaid
sequenceDiagram
    participant Host as Host Screen (TV)
    participant Server as Server (WS)
    participant P1 as HP Player 1 (Leader)
    participant P2 as HP Player 2..4

    Host->>Server: CREATE_ROOM
    Server-->>Host: ROOM_CREATED { roomId, joinUrl, games }

    P1->>Server: JOIN_ROOM (slot 0 -> isLeader: true)
    Server-->>P1: JOIN_OK { slot: 0, isLeader: true }
    Server-->>Host: PLAYER_JOINED { slot: 0 }

    P2->>Server: JOIN_ROOM (slot 1 -> isLeader: false)
    Server-->>P2: JOIN_OK { slot: 1, isLeader: false }
    Server-->>Host: PLAYER_JOINED { slot: 1 }

    Note over P1,Host: Navigasi Game Store oleh Player 1
    P1->>Server: SELECT_GAME { gameId: "ludo" }
    Server-->>Host: GAME_SELECTED { game: ludo }
    Server-->>P2: GAME_SELECTED { game: ludo }

    P1->>Server: START_GAME
    Server-->>Host: GAME_STARTED { game: ludo, players }
    Server-->>P1: GAME_STARTED { game: ludo }
    Server-->>P2: GAME_STARTED { game: ludo }

    Note over Host,P2: Gameplay 2-Arah + Emote Real-Time
    Host->>Server: HOST_TO_PLAYER { targetSlot: 0, state: { phase: "ROLL" } }
    Server-->>P1: HOST_STATE { phase: "ROLL" }
    P1->>Server: Binary [0x01 INPUT, ACTION, 1]
    Server-->>Host: Binary [0x02 PLAYER_INPUT, 0, ACTION, 1]

    P2->>Server: Binary [0x03 EMOTE, emoteId]
    Server-->>Host: Binary [0x04 PLAYER_EMOTE, 1, emoteId]
```

---

## 3. Spesifikasi Protokol Low-Latency

| Tipe Pesan | Arah | Format | Struktur | Tujuan |
| :--- | :--- | :--- | :--- | :--- |
| `BIN_OP.INPUT` | Phone → Server | Binary (3 byte) | `[0x01, actionCode, pressed]` | Input cepat tombol D-Pad / Aksi / Pilih Bidak |
| `BIN_OP.PLAYER_INPUT` | Server → Host | Binary (4 byte) | `[0x02, playerSlot, actionCode, pressed]` | Relay input ke game plugin di Canvas |
| `BIN_OP.EMOTE` | Phone → Server | Binary (2 byte) | `[0x03, emoteId]` | Kirim reaksi emoji instan (`😂`, `😭`, `🔥`, `👏`) |
| `BIN_OP.PLAYER_EMOTE` | Server → Host | Binary (3 byte) | `[0x04, playerSlot, emoteId]` | Tampilkan gelembung emote di atas avatar TV |
| `MSG.SELECT_GAME` | Host / P1 → Server | JSON | `{ type, gameId }` | Ganti cartridge game di Store |
| `MSG.START_GAME` | Host / P1 → Server | JSON | `{ type }` | Memulai game yang dipilih |
| `MSG.HOST_TO_PLAYER` | Host → Server → Phone | JSON | `{ type, targetSlot, state, vibrateMs }` | Push UI giliran, daftar bidak valid, & haptic HP |
