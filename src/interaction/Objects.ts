import * as THREE from 'three';
import type { Cue } from '../core/AudioManager';
import { T } from '../data/text';
import type { Interactable, SeatPlace, World } from './Interactable';

/** Slides out along its local +z. Things inside should be children of `target`. */
export class Drawer implements Interactable {
  private closedZ: number;
  constructor(private id: string, readonly target: THREE.Object3D, private travel = 0.32) {
    this.closedZ = target.position.z;
  }
  private open(w: World): boolean {
    return w.state.flags[`${this.id}.open`] === true;
  }
  prompt(w: World): string {
    return this.open(w) ? T.verbs.close(T.drawer) : T.verbs.open(T.drawer);
  }
  interact(w: World): void {
    w.state.flags[`${this.id}.open`] = !this.open(w);
    w.sound('drawer');
  }
  update(dt: number, w: World): void {
    const goal = this.closedZ + (this.open(w) ? this.travel : 0);
    this.target.position.z += (goal - this.target.position.z) * (1 - Math.exp(-9 * dt));
  }
}

/** Two doors that swing open together, with something behind them. */
export class Cabinet implements Interactable {
  private angle = 0;
  constructor(
    private id: string,
    private name: string,
    readonly target: THREE.Object3D,
    private leaves: [THREE.Object3D, THREE.Object3D],
    private lock?: { key: string; text: string },
  ) {
    for (const l of leaves) l.userData.base = l.quaternion.clone();
  }
  isOpen(w: World): boolean {
    return w.flag(`${this.id}.open`);
  }
  prompt(w: World): string {
    if (this.lock && !w.flag(`${this.id}.unlocked`)) return w.has(this.lock.key) ? T.verbs.unlock(this.name) : T.verbs.try(this.name);
    return this.isOpen(w) ? T.verbs.close(this.name) : T.verbs.open(this.name);
  }
  interact(w: World): void {
    if (this.lock && !w.flag(`${this.id}.unlocked`)) {
      if (!w.has(this.lock.key)) {
        w.sound('locked');
        w.notify(this.lock.text);
        return;
      }
      w.set(`${this.id}.unlocked`);
      w.drop(this.lock.key);
      w.sound('unlock');
      return;
    }
    w.sound(this.isOpen(w) ? 'door-close' : 'door-open');
    w.set(`${this.id}.open`, !this.isOpen(w));
  }
  update(dt: number, w: World): void {
    const goal = this.isOpen(w) ? 1.9 : 0;
    if (Math.abs(goal - this.angle) < 0.001) return;
    this.angle += (goal - this.angle) * (1 - Math.exp(-6 * dt));
    this.leaves.forEach((l, i) => {
      l.quaternion.copy(l.userData.base).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (i ? 1 : -1) * this.angle));
    });
  }
}

/** Something that can be taken. Gone for good once collected. */
export class PickupItem implements Interactable {
  constructor(
    private itemId: string,
    private label: string,
    readonly target: THREE.Object3D,
    private available: (w: World) => boolean = () => true,
    readonly inside = false,
  ) {}
  private taken(w: World): boolean {
    return w.state.flags[`taken.${this.itemId}`] === true;
  }
  prompt(w: World): string | null {
    return this.taken(w) || !this.available(w) ? null : T.verbs.take(this.label);
  }
  interact(w: World): void {
    w.state.flags[`taken.${this.itemId}`] = true;
    this.target.visible = false;
    w.sound('pickup');
    w.give(this.itemId);
  }
  update(_dt: number, w: World): void {
    this.target.visible = !this.taken(w);
  }
}

/** A letter, note or photograph that opens full screen. */
export class Readable implements Interactable {
  constructor(
    private documentId: string,
    private label: string,
    readonly target: THREE.Object3D,
    private available: (w: World) => boolean = () => true,
    readonly inside = false,
  ) {}
  prompt(w: World): string | null {
    return this.available(w) ? this.label : null;
  }
  interact(w: World): void {
    w.sound('paper');
    w.read(this.documentId);
  }
}

/** A bench, a chair, a fallen log. */
export class Seat implements Interactable {
  readonly minor = true;
  constructor(
    readonly target: THREE.Object3D,
    private place: SeatPlace,
  ) {}
  prompt(): string {
    return T.verbs.sit;
  }
  interact(w: World): void {
    w.sit(this.place);
  }
}

/** One-off behaviour that does not deserve its own class. */
export class Usable implements Interactable {
  constructor(
    readonly target: THREE.Object3D,
    private label: (w: World) => string | null,
    private use: (w: World) => void,
    private cue?: Cue,
  ) {}
  prompt(w: World): string | null {
    return this.label(w);
  }
  interact(w: World): void {
    if (this.cue) w.sound(this.cue);
    this.use(w);
  }
}
