import type * as THREE from 'three';
import type { Ambience, Surface } from '../core/AudioManager';
import type { Quality } from '../core/Settings';
import type { Interactable, World } from '../interaction/Interactable';
import type { Vec3 } from '../player/PlayerController';
import type { LevelId } from './levels';
import type { Sky } from './Sky';

export interface Level {
  readonly id: LevelId;
  readonly root: THREE.Group;
  readonly spawn: Vec3 & { yaw: number };
  readonly interactables: Interactable[];
  readonly sky: Sky;
  /** 0 outdoors, 1 indoors. */
  indoors(p: Vec3): number;
  exposure(p: Vec3): number;
  surface(p: Vec3): Surface;
  ambience(p: Vec3): Ambience;
  /** Too deep to stand. */
  inWater(p: Vec3): boolean;
  /** Slow camera move behind the title screen. */
  titleView(time: number, camera: THREE.Camera): void;
  setQuality(q: Quality): void;
  /** One fixed step of play: triggers, people walking. */
  step(dt: number, w: World): void;
  /** Every frame, even while a menu or conversation is open. */
  update(time: number, dt: number, eye: THREE.Vector3, w: World): void;
}
