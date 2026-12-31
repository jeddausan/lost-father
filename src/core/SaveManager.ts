import type { GameState } from './GameState';
import { decodeSave, encodeSave } from './SaveSchema';

export const SLOTS = ['auto', 'slot1', 'slot2', 'slot3'] as const;
export type SlotId = (typeof SLOTS)[number];

export interface SlotInfo {
  slot: SlotId;
  /** recovered: the newest copy was damaged, so this is the one before it. */
  status: 'empty' | 'ok' | 'recovered' | 'corrupt';
  state: GameState | null;
}

/** Minimal storage the manager needs. `rotate` must be all-or-nothing. */
export interface SaveBackend {
  get(key: string): Promise<unknown>;
  /** Copy `key` to `backupKey` (only when keepBackup) and write `value` to `key`. */
  rotate(key: string, backupKey: string, value: unknown, keepBackup: boolean): Promise<void>;
}

export class IndexedDbBackend implements SaveBackend {
  private db: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    this.db ??= new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('lost-father', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('saves');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).catch((e) => {
      this.db = null; // let a later call try again
      throw e;
    });
    return this.db;
  }

  async get(key: string): Promise<unknown> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const req = db.transaction('saves').objectStore('saves').get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async rotate(key: string, backupKey: string, value: unknown, keepBackup: boolean): Promise<void> {
    const db = await this.open();
    // One transaction: if the tab dies midway, neither write lands.
    return new Promise((resolve, reject) => {
      const tx = db.transaction('saves', 'readwrite');
      const store = tx.objectStore('saves');
      const current = store.get(key);
      current.onsuccess = () => {
        if (keepBackup && current.result !== undefined) store.put(current.result, backupKey);
        store.put(value, key);
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }
}

export class SaveManager {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private backend: SaveBackend) {}

  /** Writes run one at a time, in the order they were asked for. */
  save(slot: SlotId, state: GameState): Promise<void> {
    const record = encodeSave({ ...state, savedAt: Date.now() });
    const run = this.queue.then(async () => {
      // A damaged record must never replace a good backup.
      const currentIsGood = decodeSave(await this.backend.get(slot)) !== null;
      await this.backend.rotate(slot, `${slot}.bak`, record, currentIsGood);
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  async read(slot: SlotId): Promise<SlotInfo> {
    const raw = await this.backend.get(slot);
    const state = decodeSave(raw);
    if (state) return { slot, status: 'ok', state };
    const backup = decodeSave(await this.backend.get(`${slot}.bak`));
    if (backup) return { slot, status: 'recovered', state: backup };
    return { slot, status: raw === undefined ? 'empty' : 'corrupt', state: null };
  }

  list(): Promise<SlotInfo[]> {
    return Promise.all(SLOTS.map((s) => this.read(s)));
  }

  async latest(): Promise<SlotInfo | null> {
    const usable = (await this.list()).filter((s) => s.state);
    usable.sort((a, b) => b.state!.savedAt - a.state!.savedAt);
    return usable[0] ?? null;
  }
}
