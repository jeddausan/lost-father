import * as THREE from 'three';
import { copy, type AssetName } from '../world/Assets';
import type { Person } from './Person';

export type Side = 'l' | 'r';
export interface Grip {
  side: Side;
  /** On the thing itself. */
  at: THREE.Vector3;
  /** Along what is gripped, toward the thumb. */
  axis: THREE.Vector3;
  /** Half its thickness. 0: the hand lies flat. */
  radius: number;
}
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);

/** Something carried. It knows how it is used; the hands follow it, never the other way round. */
export abstract class Tool {
  readonly object: THREE.Object3D;
  readonly at = new THREE.Vector3();
  readonly turn = new THREE.Quaternion();
  constructor(asset: AssetName) {
    this.object = copy(asset);
    this.object.userData.live = true;
  }
  /** Hands on it right now. The first one bears the weight. */
  abstract grips(p: Person): Grip[];
  /** Set `at` and `turn`, in the space of the person's feet, facing +z. */
  abstract place(p: Person, t: number): void;
  /** How far the back bends to use it. */
  bend(_p: Person): number {
    return 0;
  }
  /** Stand it so the point `grip` along its own y sits at `hand`, with its top toward `up`. */
  protected stand(hand: THREE.Vector3, up: THREE.Vector3, grip: number): void {
    up.normalize();
    this.turn.setFromUnitVectors(UP, up);
    this.at.copy(hand).addScaledVector(up, -grip);
  }
}

/** Sweeping the yard with a walis tingting: both hands on the stick, tips brushing the ground. */
export class Broom extends Tool {
  constructor() {
    super('walis_tingting');
  }
  private busy(p: Person): boolean {
    return p.pose === 'sweep' && !p.walking && !p.engaged;
  }
  override bend(p: Person): number {
    return this.busy(p) ? 0.2 : 0;
  }
  grips(p: Person): Grip[] {
    const one: Grip = { side: 'r', at: v(0, 1.1, 0), axis: UP, radius: 0.014 };
    return this.busy(p) ? [one, { side: 'l', at: v(0, 0.86, 0), axis: UP, radius: 0.014 }] : [one];
  }
  place(p: Person, t: number): void {
    if (this.busy(p)) {
      const w = Math.sin(t * 2.4);
      const foot = v(0.05 + w * 0.3, Math.max(0, -Math.cos(t * 2.4)) * 0.06, 0.66 - Math.abs(w) * 0.05);
      const top = v(-0.1 + w * 0.03, 1.13, 0.2);
      this.turn.setFromUnitVectors(UP, top.sub(foot).normalize());
      this.at.copy(foot);
    } else {
      const lift = p.walking ? 0.07 : 0;
      this.turn.setFromUnitVectors(UP, v(0.05, 1, -0.02).normalize());
      this.at.set(-0.33, lift, 0.2);
    }
  }
}

/** A lamp on a wire handle, carried out in front. It hangs straight whatever the arm does. */
export class Lantern extends Tool {
  constructor() {
    super('parol');
  }
  grips(): Grip[] {
    return [{ side: 'r', at: v(0, 0.415, 0), axis: v(1, 0, 0), radius: 0.008 }];
  }
  place(p: Person, t: number): void {
    const swing = p.walking ? Math.sin(t * 6) * 0.05 : Math.sin(t * 1.3) * 0.015;
    this.turn.setFromEuler(new THREE.Euler(swing, 0, swing * 0.4));
    this.at.copy(p.shoulder('r')).add(v(-0.04, -0.17 * p.height, 0.2 * p.height)).add(v(0, -0.415, 0));
  }
}

/** Tatay's flashlight. The lens is at the model's -x end. */
export class Torch extends Tool {
  /** Up and down, and sideways from straight ahead. */
  pitch = 0;
  yaw = 0;
  /** Held up where he can see it himself, rather than at his side. */
  raised = false;
  constructor() {
    super('flashlight');
  }
  grips(): Grip[] {
    return [{ side: 'r', at: v(0.045, 0.0375, 0), axis: v(-1, 0, 0), radius: 0.024 }];
  }
  place(p: Person): void {
    const aim = v(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw + Math.PI, 0, 'YXZ'));
    const x = aim.clone().negate();
    const z = new THREE.Vector3().crossVectors(x, UP).normalize();
    this.turn.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z));
    const arm = (this.raised ? v(0.03, 0.05, 0.45) : v(0.02, -0.13, 0.36)).applyAxisAngle(v(1, 0, 0), -THREE.MathUtils.clamp(this.pitch, -0.7, 0.6) * 0.8);
    this.at.copy(p.shoulder('r')).add(arm).sub(v(0.045, 0.0375, 0).applyQuaternion(this.turn));
  }
}

/** Mang Kanor's karit. */
export class Sickle extends Tool {
  constructor() {
    super('karit');
  }
  private busy(p: Person): boolean {
    return p.pose === 'reap' && !p.engaged;
  }
  override bend(p: Person): number {
    return this.busy(p) ? 0.62 : 0;
  }
  grips(): Grip[] {
    return [{ side: 'r', at: v(0, 0.065, 0), axis: UP, radius: 0.0145 }];
  }
  place(p: Person, t: number): void {
    if (this.busy(p)) {
      const pull = Math.max(0, Math.sin(t * 2.2));
      this.stand(v(-0.12 - pull * 0.08, 0.56, 0.68 - pull * 0.2), v(0.8, -0.1, 0.55), 0.065);
    } else this.stand(p.shoulder('r').add(v(-0.03, -0.29 * p.height, 0.09)), v(0.12, -0.35, 1), 0.065);
  }
}

/** A sheet of paper read at chest height, a hand on either edge. */
export class Paper extends Tool {
  constructor(asset: AssetName) {
    super(asset);
    // The sheet lies flat on its model; find its half width once.
    this.half = new THREE.Box3().setFromObject(this.object).max.x;
  }
  private half: number;
  grips(p: Person): Grip[] {
    const edge = (side: Side): Grip => ({ side, at: v((side === 'l' ? -1 : 1) * (this.half - 0.012), 0.002, 0.03), axis: v(0, 0, -1), radius: 0.003 });
    return p.talking ? [edge('l')] : [edge('l'), edge('r')];
  }
  place(p: Person, t: number): void {
    const low = p.engaged ? 0.05 : 0;
    this.turn.setFromEuler(new THREE.Euler(-0.75 + Math.sin(t * 0.7) * 0.02, Math.PI, 0));
    this.at.set(0, p.height * 0.7 - low + Math.sin(t * 1.1) * 0.003, 0.33);
  }
}

/** Wiping down a counter: one hand on the cloth, the other leaning beside it. */
export class Cloth extends Tool {
  /** top: height of the counter above the feet. ahead: how far in front its near edge is. */
  constructor(private top: number, private ahead: number) {
    super('pamunas');
  }
  grips(p: Person): Grip[] {
    const cloth: Grip = { side: 'r', at: v(0, 0.034, -0.01), axis: v(1, 0, 0), radius: 0 };
    if (p.talking) return [cloth];
    // The leaning hand stays where it is while the cloth moves.
    const lean = v(0.24, this.top + 0.006, this.ahead + 0.07).sub(this.object.position).applyQuaternion(this.object.quaternion.clone().invert());
    return [cloth, { side: 'l', at: lean, axis: v(-1, 0, 0.15).normalize(), radius: 0 }];
  }
  place(p: Person, t: number): void {
    const w = p.engaged ? 0 : t * 2;
    this.turn.identity();
    this.at.set(-0.15 + Math.cos(w) * 0.1, this.top + 0.002, this.ahead + 0.13 + Math.sin(w) * 0.05);
  }
  override bend(): number {
    return 0.1;
  }
}
