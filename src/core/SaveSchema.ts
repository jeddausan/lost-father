import { newGameState, SAVE_VERSION, type FlagValue, type GameState } from './GameState';

export type Migration = (old: Record<string, unknown>) => Record<string, unknown>;

/** MIGRATIONS[n] upgrades a version n save to version n + 1. */
export const MIGRATIONS: Record<number, Migration> = {
  // Version 1 was the test yard, which is not part of the story. Those saves open at the start of Chapter 1.
  1: (old) => ({ savedAt: old.savedAt, playSeconds: old.playSeconds, chapter: 1, location: 'bahay' }),
};

export interface SaveRecord {
  checksum: string;
  /** The JSON text the checksum was computed from. */
  payload: string;
}

/** FNV-1a. Detects damage; it is not meant to stop tampering. */
export function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function encodeSave(state: GameState): SaveRecord {
  const payload = JSON.stringify(state);
  return { checksum: checksum(payload), payload };
}

/** Returns null when the record is damaged or from a newer version of the game. */
export function decodeSave(
  record: unknown,
  migrations: Record<number, Migration> = MIGRATIONS,
  target = SAVE_VERSION,
): GameState | null {
  if (!record || typeof record !== 'object') return null;
  const { checksum: sum, payload } = record as Partial<SaveRecord>;
  if (typeof payload !== 'string' || typeof sum !== 'string' || checksum(payload) !== sum) return null;
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(payload);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object' || typeof data.version !== 'number') return null;
  if (data.version > target) return null;
  for (let v = data.version; v < target; v++) {
    const step = migrations[v];
    if (!step) return null;
    data = { ...step(data), version: v + 1 };
  }
  return fillMissing(data);
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
const num = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

function fillMissing(d: Record<string, unknown>): GameState {
  const base = newGameState();
  const p = d.player as Record<string, unknown> | null | undefined;
  const hasPosition = !!p && [p.x, p.y, p.z].every((n) => typeof n === 'number' && Number.isFinite(n));
  const record = <T>(v: unknown, ok: (x: unknown) => boolean): Record<string, T> =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? (Object.fromEntries(Object.entries(v).filter(([, x]) => ok(x))) as Record<string, T>)
      : {};
  return {
    version: num(d.version, SAVE_VERSION),
    savedAt: num(d.savedAt, 0),
    playSeconds: num(d.playSeconds, 0),
    chapter: num(d.chapter, base.chapter),
    location: typeof d.location === 'string' ? d.location : base.location,
    player: hasPosition
      ? { x: p.x as number, y: p.y as number, z: p.z as number, yaw: num(p.yaw, 0), pitch: num(p.pitch, 0), crouched: p.crouched === true }
      : null,
    flashlightOn: d.flashlightOn === true,
    inventory: strings(d.inventory),
    journal: strings(d.journal),
    objective: typeof d.objective === 'string' ? d.objective : null,
    completedObjectives: strings(d.completedObjectives),
    flags: record<FlagValue>(d.flags, (x) => ['boolean', 'number', 'string'].includes(typeof x)),
    decisions: record<string>(d.decisions, (x) => typeof x === 'string'),
  };
}
