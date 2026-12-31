import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { T } from '../data/text';
import type { Interactable, World } from '../interaction/Interactable';
import type { AssetName } from '../world/Assets';
import { Person, type Pose } from './Person';
import type { Tool } from './Tool';

export interface Stop {
  x: number;
  z: number;
  /** Seconds to stay. */
  wait: number;
  yaw?: number;
  pose?: Pose;
}
export interface NpcOptions {
  asset: AssetName;
  name: string;
  x: number;
  z: number;
  /** Height of feet; left out, the ground. For someone seated: the seat. */
  y?: number;
  yaw: number;
  pose?: Pose;
  /** Carried and used all day. */
  tool?: Tool;
  /** Walks this round forever. */
  route?: Stop[];
  speed?: number;
  dialogue?: string;
  /** Present only while this holds. */
  when?: (w: World) => boolean;
  physics: RAPIER.World;
  ground: (x: number, z: number) => number;
}

/** Someone who lives here: follows a routine, notices the player, stops to talk. */
export class Npc implements Interactable {
  readonly person: Person;
  readonly target: THREE.Object3D;
  private body: RAPIER.RigidBody;
  private collider: RAPIER.Collider;
  private at = 0;
  private waited = 0;
  private speed = 0;
  private yaw: number;
  private home: Pose;
  present = true;
  /** People can be spoken to over a counter or a desk. */
  readonly reach = 2.6;

  constructor(private o: NpcOptions) {
    this.person = new Person(o.asset);
    this.target = this.person.root;
    this.home = this.person.pose = o.pose ?? 'idle';
    this.yaw = o.yaw;
    this.person.hold(o.tool ?? null);
    this.target.position.set(o.x, o.y ?? o.ground(o.x, o.z), o.z);
    this.target.rotation.y = o.yaw;
    this.body = o.physics.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    this.collider = o.physics.createCollider(RAPIER.ColliderDesc.cylinder(0.7, 0.24), this.body);
    this.syncBody();
  }

  prompt(): string | null {
    return this.present && this.o.dialogue ? T.verbs.talk(this.o.name) : null;
  }
  interact(w: World): void {
    w.talk(this.o.dialogue!, this);
  }

  /** Swap the model, for someone whose look changes with the story. */
  get dialogueId(): string | undefined {
    return this.o.dialogue;
  }

  update(dt: number, w: World): void {
    this.present = this.o.when?.(w) ?? true;
    this.target.visible = this.present;
    this.collider.setEnabled(this.present);
    if (!this.present) return;
    const p = w.playerFeet;
    const pos = this.target.position;
    const near = Math.hypot(p.x - pos.x, p.z - pos.z);
    this.person.lookAt = near < 3.6 ? new THREE.Vector3(p.x, p.y + 1.25, p.z) : null;
    this.speed = 0;
    const stop = this.o.route?.[this.at];
    if (stop) {
      const [dx, dz] = [stop.x - pos.x, stop.z - pos.z];
      const left = Math.hypot(dx, dz);
      if (left > 0.08) {
        this.person.pose = 'idle';
        this.turn(Math.atan2(dx, dz), dt);
        const ahead = (p.x - pos.x) * dx + (p.z - pos.z) * dz > 0;
        if (!(near < 0.95 && ahead)) {
          this.speed = this.o.speed ?? 0.9;
          const step = Math.min(left, this.speed * dt);
          pos.x += (dx / left) * step;
          pos.z += (dz / left) * step;
          pos.y = this.o.ground(pos.x, pos.z);
          this.syncBody();
        }
      } else {
        this.person.pose = stop.pose ?? this.home;
        this.turn(stop.yaw ?? this.yaw, dt);
        this.waited += dt;
        if (this.waited > stop.wait) {
          this.waited = 0;
          this.at = (this.at + 1) % this.o.route!.length;
        }
      }
    } else {
      const seated = this.home === 'sit' || this.home === 'injured';
      this.turn(near < 2.2 && !seated ? Math.atan2(p.x - pos.x, p.z - pos.z) : this.yaw, dt);
    }
  }

  animate(dt: number): void {
    if (this.present) this.person.animate(dt, this.speed);
  }
  halt(): void {
    this.speed = 0;
    this.person.engaged = true;
  }
  release(): void {
    this.person.engaged = this.person.talking = false;
  }

  private turn(to: number, dt: number): void {
    const r = this.target.rotation;
    const gap = Math.atan2(Math.sin(to - r.y), Math.cos(to - r.y));
    r.y += gap * (1 - Math.exp(-4 * dt));
  }
  private syncBody(): void {
    const p = this.target.position;
    this.body.setTranslation({ x: p.x, y: p.y + (this.home === 'sit' ? 0.25 : 0.7), z: p.z }, true);
  }
}

/** Chickens, the dog, the carabao: small loops of life with no story attached. */
export class Animal {
  readonly root: THREE.Object3D;
  private goal: THREE.Vector2;
  private rest = Math.random() * 4;
  private time = Math.random() * 10;
  private head: THREE.Object3D | undefined;
  private legs: THREE.Object3D[] = [];
  private tail: THREE.Object3D | undefined;

  constructor(root: THREE.Object3D, private o: { range: number; speed: number; shy: number; ground: (x: number, z: number) => number }) {
    this.root = root;
    this.goal = new THREE.Vector2(root.position.x, root.position.z);
    this.home = this.goal.clone();
    this.head = root.getObjectByName('PART_head');
    this.tail = root.getObjectByName('PART_tail');
    this.legs = ['fl', 'br', 'fr', 'bl'].map((n) => root.getObjectByName(`PART_leg_${n}`)).filter((x): x is THREE.Object3D => !!x);
  }
  private home: THREE.Vector2;

  update(dt: number, player: { x: number; z: number }): void {
    this.time += dt;
    const p = this.root.position;
    const from = Math.hypot(player.x - p.x, player.z - p.z);
    let speed = 0;
    if (this.o.range > 0) {
      if (from < this.o.shy) {
        const a = Math.atan2(p.z - player.z, p.x - player.x);
        this.goal.set(p.x + Math.cos(a) * 1.5, p.z + Math.sin(a) * 1.5);
        if (this.goal.distanceTo(this.home) > this.o.range * 1.6) this.goal.copy(this.home);
        this.rest = 0;
      }
      const left = Math.hypot(this.goal.x - p.x, this.goal.y - p.z);
      if (left < 0.1) {
        this.rest -= dt;
        if (this.rest < 0) {
          const a = Math.random() * 6.283;
          this.goal.set(this.home.x + Math.cos(a) * this.o.range * Math.random(), this.home.y + Math.sin(a) * this.o.range * Math.random());
          this.rest = 2 + Math.random() * 5;
        }
      } else if (this.rest >= 0) {
        speed = this.o.speed * (from < this.o.shy ? 2.4 : 1);
        const yaw = Math.atan2(this.goal.x - p.x, this.goal.y - p.z);
        this.root.rotation.y += Math.atan2(Math.sin(yaw - this.root.rotation.y), Math.cos(yaw - this.root.rotation.y)) * (1 - Math.exp(-7 * dt));
        p.x += Math.sin(this.root.rotation.y) * speed * dt;
        p.z += Math.cos(this.root.rotation.y) * speed * dt;
        p.y = this.o.ground(p.x, p.z);
      }
    }
    const t = this.time;
    if (this.head) this.head.rotation.x = speed ? Math.sin(t * 14) * 0.12 : Math.max(0, Math.sin(t * 0.9)) * (this.legs.length ? 0.25 : 1.1);
    if (this.tail) this.tail.rotation.z = Math.sin(t * 9) * 0.5;
    this.legs.forEach((l, i) => (l.rotation.x = speed ? Math.sin(t * 9 + (i < 2 ? 0 : Math.PI)) * 0.5 : l.rotation.x * 0.9));
  }
}
