import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const GAMES_DIR = path.resolve(process.cwd(), 'games');

/**
 * Auto-discovers modular game plugins inside /games/<gameId>/.
 * Adding a new game only requires creating a folder with manifest.json (+ optional server.js)
 * and a matching public/games/<gameId>/host.js.
 */
export class GameRegistry {
  constructor() {
    this.games = new Map();
  }

  async loadAll() {
    this.games.clear();

    let entries;
    try {
      entries = await fs.readdir(GAMES_DIR, { withFileTypes: true });
    } catch {
      console.warn('[GameRegistry] No games/ directory found.');
      return;
    }

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const gameId = entry.name;
      const gamePath = path.join(GAMES_DIR, gameId);
      const manifestPath = path.join(gamePath, 'manifest.json');

      try {
        const raw = await fs.readFile(manifestPath, 'utf8');
        const manifest = JSON.parse(raw);

        let serverHooks = {};
        const serverHookPath = path.join(gamePath, 'server.js');
        try {
          await fs.access(serverHookPath);
          serverHooks = await import(pathToFileURL(serverHookPath).href);
        } catch {
          // Optional server.js; pure client-side host games work without it
        }

        this.games.set(manifest.id || gameId, {
          manifest: {
            id: gameId,
            ...manifest,
          },
          serverHooks,
        });
        console.log(`[GameRegistry] Loaded game: ${manifest.name || gameId} (${gameId})`);
      } catch (err) {
        console.error(`[GameRegistry] Failed to load game "${gameId}":`, err.message);
      }
    }
  }

  get(gameId) {
    return this.games.get(gameId) || null;
  }

  listManifests() {
    return Array.from(this.games.values()).map((g) => g.manifest);
  }
}
