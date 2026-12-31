import RAPIER from '@dimforge/rapier3d-compat';
import type * as THREE from 'three';
import { BODY, type Vec3 } from '../player/PlayerController';
import { T } from '../data/text';
import type { Interactable, World } from './Interactable';

export interface DoorOptions {
  id: string;
  /** Turned about y. The leaf runs along the pivot's local +x. */
  pivot: THREE.Object3D;
  width: number;
  thickness: number;
  height: number;
  name?: string;
  /** Item needed the first time. */
  key?: string;
  lockedText?: string;
  /** Fixed opening angle. Left out, the door swings away from the player. */
  openAngle?: number;
  physics: RAPIER.World;
}

/** Would a leaf at `angle`, hinged at (hx, hz), touch a circle of `radius` at (px, pz)? */
export function leafTouches(
  hx: number, hz: number, angle: number, width: number, thickness: number, px: number, pz: number, radius: number,
): boolean {
  const dx = px - hx;
  const dz = pz - hz;
  const along = dx * Math.cos(angle) - dz * Math.sin(angle);
  const across = dx * Math.sin(angle) + dz * Math.cos(angle);
  const nx = Math.min(width, Math.max(0, along));
  const nz = Math.min(thickness / 2, Math.max(-thickness / 2, across));
  return Math.hypot(along - nx, across - nz) < radius;
}

export class Door implements Interactable {
  readonly target: THREE.Object3D;
  angle = 0;
  private goal = 0;
  private restore = true;
  private body: RAPIER.RigidBody;
  private origin: THREE.Vector3;
  /** World heading of the closed leaf, and of whatever the door hangs in. */
  private baseYaw: number;
  private parentYaw: number;

  constructor(private o: DoorOptions) {
    this.target = o.pivot;
    o.pivot.updateWorldMatrix(true, false);
    this.origin = o.pivot.getWorldPosition(o.pivot.position.clone());
    const heading = (x: THREE.Object3D) => {
      const m = x.matrixWorld.elements;
      return Math.atan2(-m[2], m[0]);
    };
    this.baseYaw = heading(o.pivot);
    this.parentYaw = o.pivot.parent ? heading(o.pivot.parent) : 0;
    o.pivot.rotation.set(0, this.baseYaw - this.parentYaw, 0);
    this.body = o.physics.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(this.origin.x, this.origin.y, this.origin.z),
    );
    o.physics.createCollider(
      RAPIER.ColliderDesc.cuboid(o.width / 2, o.height / 2, o.thickness / 2).setTranslation(o.width / 2, o.height / 2, 0),
      this.body,
    );
    this.pose();
  }

  private get flag(): string {
    return `${this.o.id}.angle`;
  }
  private locked(w: World): boolean {
    return !!this.o.key && !w.state.flags[`${this.o.id}.unlocked`];
  }

  prompt(w: World): string {
    const name = this.o.name ?? T.door;
    if (this.locked(w)) return w.has(this.o.key!) ? T.verbs.unlock(name) : T.verbs.try(name);
    return this.goal === 0 ? T.verbs.open(name) : T.verbs.close(name);
  }

  interact(w: World): void {
    if (this.locked(w)) {
      if (!w.has(this.o.key!)) {
        w.sound('locked');
        w.notify(this.o.lockedText ?? T.locked);
        return;
      }
      w.state.flags[`${this.o.id}.unlocked`] = true;
      w.sound('unlock');
      return;
    }
    if (this.goal === 0) {
      this.goal = this.o.openAngle ?? this.awayFrom(w.playerFeet);
      w.sound('door-open');
    } else {
      this.goal = 0;
      w.sound('door-close');
    }
    w.state.flags[this.flag] = this.goal;
  }

  update(dt: number, w: World): void {
    if (this.restore) {
      this.restore = false;
      const saved = w.state.flags[this.flag];
      this.goal = this.angle = typeof saved === 'number' ? saved : 0;
      this.pose();
    }
    if (this.angle === this.goal) return;
    const step = Math.min(Math.abs(this.goal - this.angle), 2.4 * dt) * Math.sign(this.goal - this.angle);
    const next = this.angle + step;
    const p = w.playerFeet;
    const near = p.y < this.origin.y + this.o.height && p.y + BODY.standHeight > this.origin.y;
    // Wait for the player to move rather than sweeping through them.
    if (near && this.touches(next, p) && !(this.touches(this.angle, p) && !this.closer(next, p))) return;
    this.angle = next;
    this.pose();
  }

  private touches(angle: number, p: Vec3): boolean {
    return leafTouches(
      this.origin.x, this.origin.z, this.baseYaw + angle, this.o.width, this.o.thickness, p.x, p.z, BODY.radius + 0.03,
    );
  }

  /** Is the leaf turning toward the player? */
  private closer(next: number, p: Vec3): boolean {
    const to = Math.atan2(-(p.z - this.origin.z), p.x - this.origin.x) - this.baseYaw;
    const gap = (a: number) => Math.abs(Math.atan2(Math.sin(to - a), Math.cos(to - a)));
    return gap(next) < gap(this.angle);
  }

  private awayFrom(p: Vec3): number {
    const dx = p.x - this.origin.x;
    const dz = p.z - this.origin.z;
    const side = dx * Math.sin(this.baseYaw) + dz * Math.cos(this.baseYaw);
    return side > 0 ? 1.75 : -1.75;
  }

  private pose(): void {
    const yaw = this.baseYaw + this.angle;
    this.o.pivot.rotation.y = yaw - this.parentYaw;
    const q = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
    this.body.setNextKinematicRotation(q);
    this.body.setRotation(q, true);
  }
}
