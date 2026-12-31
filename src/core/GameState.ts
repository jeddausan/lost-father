export const SAVE_VERSION = 2;

export type FlagValue = boolean | number | string;

/** Everything that makes one playthrough different from another. */
export interface GameState {
  version: number;
  savedAt: number;
  playSeconds: number;
  chapter: number;
  location: string;
  /** null means "use the level's spawn point". */
  player: { x: number; y: number; z: number; yaw: number; pitch: number; crouched: boolean } | null;
  flashlightOn: boolean;
  inventory: string[];
  journal: string[];
  objective: string | null;
  completedObjectives: string[];
  /** World state, story flags and dialogue flags, e.g. "yard.door.open". */
  flags: Record<string, FlagValue>;
  decisions: Record<string, string>;
}

export function newGameState(): GameState {
  return {
    version: SAVE_VERSION,
    savedAt: 0,
    playSeconds: 0,
    chapter: 1,
    location: 'bahay',
    player: null,
    flashlightOn: false,
    inventory: [],
    journal: [],
    objective: null,
    completedObjectives: [],
    flags: {},
    decisions: {},
  };
}
