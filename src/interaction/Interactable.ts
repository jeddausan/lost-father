import type * as THREE from 'three';
import type { Cue } from '../core/AudioManager';
import type { GameState } from '../core/GameState';
import type { Npc } from '../npc/Npc';
import type { LevelId } from '../world/levels';
import type { Tune } from '../core/Music';
import type { Vec3 } from '../player/PlayerController';

/** Somewhere to sit. y is the top of the seat; yaw is the way the sitter faces, 0 toward +z. */
export interface SeatPlace extends Vec3 {
  yaw: number;
  floor?: boolean;
}

/** The parts of the game an interactable object may touch. */
export interface World {
  readonly state: GameState;
  readonly playerFeet: Vec3;
  sound(cue: Cue): void;
  notify(text: string): void;
  give(itemId: string): void;
  has(itemId: string): boolean;
  /** Open a document and note it in the journal. */
  read(documentId: string): void;
  /** Hand something over or use it up. */
  drop(itemId: string): void;
  flag(id: string): boolean;
  set(id: string, value?: boolean | number | string): void;
  /** A choice the ending remembers. The first answer stands. */
  decide(id: string, value: string): void;
  /** Isko thinks out loud. */
  think(id: string): void;
  /** Write something in the journal. */
  log(id: string): void;
  talk(dialogueId: string, npc?: Npc): void;
  /** Leave for another place. */
  travel(to: LevelId): void;
  music(tune: Tune): void;
  sit(seat: SeatPlace): void;
  finish(): void;
}

export interface Interactable {
  /** What the player must look at. */
  readonly target: THREE.Object3D;
  /** Text after the key, e.g. "Buksan ang pinto". null: nothing to do right now. */
  prompt(world: World): string | null;
  interact(world: World): void;
  update?(dt: number, world: World): void;
  /** Sits inside furniture, so the furniture's own collision box must not hide it. */
  readonly inside?: boolean;
  /** Gives way to anything else in reach along the same line. */
  readonly minor?: boolean;
  /** How far away it can be used, when an arm's length is not the measure. */
  readonly reach?: number;
}
