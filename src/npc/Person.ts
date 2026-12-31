import * as THREE from 'three';
import { copy, node, type AssetName } from '../world/Assets';
import { bendArm, type Hold } from './arm';
import type { Side, Tool } from './Tool';

export type Pose = 'idle' | 'sit' | 'floor' | 'work' | 'sweep' | 'reap' | 'injured' | 'crouch';
const LIMBS = ['arm_l', 'arm_r', 'fore_l', 'fore_r', 'leg_l', 'leg_r', 'shin_l', 'shin_r'] as const;
const FINE = ['hand_l', 'hand_r', 'fingers_l', 'fingers_r', 'tips_l', 'tips_r', 'thumb_l', 'thumb_r'] as const;
type Limb = (typeof LIMBS)[number];
type Joint = 'head' | Limb | (typeof FINE)[number];
/** Joint angles: x swings back (+) or forward (-); z lifts an arm sideways. */
type Angles = Partial<Record<Limb, [number, number?, number?]>>;
interface Goal extends Hold {
  radius: number;
}
const SIDES = ['l', 'r'] as const;
const FORWARD = new THREE.Vector3(1, 0, 0);

/** A jointed character. Everything is posed in code, so people can blend, look and react freely. */
export class Person {
  readonly root = new THREE.Group();
  readonly body: THREE.Object3D;
  readonly joints = {} as Record<Joint, THREE.Object3D>;
  readonly height: number;
  pose: Pose = 'idle';
  talking = false;
  /** In a conversation, whoever is speaking: work stops. */
  engaged = false;
  walking = false;
  /** World point to look at, or null. */
  lookAt: THREE.Vector3 | null = null;
  /** 1 while reaching out to take something, fading to 0. */
  reach = 0;
  private stride = 0;
  private walk = 0;
  private time = Math.random() * 20;
  private headYaw = 0;
  private headPitch = 0;
  private drop = 0;
  private bend = 0;
  private angles = {} as Record<Limb, THREE.Euler>;
  private held: Tool | null = null;
  /** What each hand is on, how firmly, and how far its fingers are closed. */
  private goals: Partial<Record<Side, Goal>> = {};
  private grasp: Record<Side, number> = { l: 0, r: 0 };
  private curl: Record<Side, number> = { l: 0.35, r: 0.35 };

  constructor(asset: AssetName) {
    this.body = copy(asset);
    this.root.add(this.body);
    for (const j of ['head', ...LIMBS, ...FINE] as const) this.joints[j] = node(this.body, `PART_${j}`);
    for (const j of LIMBS) this.angles[j] = new THREE.Euler(0, 0, 0, 'YXZ');
    this.joints.head.rotation.order = 'YXZ';
    this.height = new THREE.Box3().setFromObject(this.body).max.y;
  }

  /** Where the eyes are, for the camera to look at. */
  face(): THREE.Vector3 {
    return this.joints.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, this.height * 0.07, 0));
  }
  /** Where a shoulder is right now, seen from the feet. */
  shoulder(side: Side): THREE.Vector3 {
    this.body.updateMatrix();
    return this.joints[`arm_${side}`].position.clone().applyMatrix4(this.body.matrix);
  }

  get tool(): Tool | null {
    return this.held;
  }
  /** Take something in hand, or put it away. */
  hold(tool: Tool | null): void {
    if (tool === this.held) return;
    if (this.held) this.held.object.removeFromParent();
    this.held = tool;
    if (!tool) return;
    this.root.add(tool.object);
    tool.place(this, this.time);
    tool.object.position.copy(tool.at);
    tool.object.quaternion.copy(tool.turn);
  }

  animate(dt: number, speed: number): void {
    this.time += dt;
    const t = this.time;
    this.walking = speed > 0.15;
    this.walk += ((this.walking ? 1 : 0) - this.walk) * (1 - Math.exp(-8 * dt));
    this.stride += (speed * dt * Math.PI * 2) / (this.height * (0.72 + Math.min(speed, 4) * 0.12));
    this.reach = Math.max(0, this.reach - dt * 1.9);
    const s = Math.sin(this.stride);
    const swing = this.walk * (0.42 + Math.min(1, Math.max(0, speed - 1.8) / 2) * 0.3);
    const breathe = Math.sin(t * 1.6) * 0.02;
    const a: Angles = {
      leg_l: [-s * swing],
      leg_r: [s * swing],
      shin_l: [Math.max(0, Math.sin(this.stride - 2.2)) * swing * 1.7],
      shin_r: [Math.max(0, -Math.sin(this.stride - 2.2)) * swing * 1.7],
      arm_l: [s * swing * 0.9 + breathe, 0, 0.07 + breathe],
      arm_r: [-s * swing * 0.9 + breathe, 0, -0.07 - breathe],
      fore_l: [-0.16 - swing * 0.6],
      fore_r: [-0.16 - swing * 0.6],
    };
    let drop = -Math.abs(Math.cos(this.stride)) * 0.02 * this.walk;
    const hip = this.height * 0.455;
    let bend = this.held?.bend(this) ?? 0;
    const rest: Partial<Record<Side, Goal>> = {};
    // Hands on his own legs: how far from hip to knee, and whether they lie flat or cup it.
    const lay = (far: number, cup: boolean) => {
      this.body.updateMatrixWorld(true);
      const thick = this.height * (cup ? 0.028 : 0.036);
      for (const side of SIDES) {
        const out = side === 'l' ? 1 : -1;
        const at = this.joints[`leg_${side}`].localToWorld(new THREE.Vector3(0, this.joints[`shin_${side}`].position.y * far, 0));
        this.root.worldToLocal(at);
        if (!cup) at.y += thick;
        rest[side] = { at, axis: new THREE.Vector3(-out, 0, cup ? 0 : 0.45).normalize(), radius: cup ? thick : 0 };
      }
    };
    switch (this.walk > 0.5 && this.pose !== 'crouch' ? 'idle' : this.pose) {
      case 'sit': {
        // Short legs swing a little when they do not reach the floor.
        const dangle = this.height < 1.45 ? Math.sin(t * 1.7) * 0.07 : 0;
        Object.assign(a, { leg_l: [-1.52, 0.07], leg_r: [-1.52, -0.07], shin_l: [1.45 + dangle], shin_r: [1.45 - dangle], arm_l: [-0.42, 0, 0.06], arm_r: [-0.42, 0, -0.06], fore_l: [-0.75], fore_r: [-0.75] });
        drop = this.height * 0.035 - hip;
        if (!this.talking) lay(0.72, false);
        break;
      }
      case 'floor': // knees up, a hand on each
        Object.assign(a, { leg_l: [-2.38, 0.1], leg_r: [-2.3, -0.1], shin_l: [1.98], shin_r: [1.86], arm_l: [-0.9], arm_r: [-0.9], fore_l: [-0.5], fore_r: [-0.5] });
        drop = this.height * 0.05 - hip;
        if (!this.talking) lay(1, true);
        break;
      case 'injured': // on the floor, back to the wall, the bad leg out straight
        Object.assign(a, { leg_l: [-2.1], leg_r: [-1.5], shin_l: [1.65], shin_r: [0], arm_l: [-0.5, 0, 0.1], arm_r: [-0.35, 0, -0.12], fore_l: [-0.7], fore_r: [-0.6] });
        drop = 0.09 - hip;
        break;
      case 'crouch':
        Object.assign(a, { leg_l: [-1.75 - s * swing * 0.5], leg_r: [-1.15 + s * swing * 0.5], shin_l: [1.9], shin_r: [2.0], arm_l: [-0.5], arm_r: [-0.5], fore_l: [-0.8], fore_r: [-0.8] });
        drop = -this.height * 0.25;
        if (this.walk < 0.3 && !this.talking) lay(0.94, true);
        bend = 0.18;
        break;
      case 'reap':
        if (!this.engaged) {
          Object.assign(a, { arm_l: [-0.9], fore_l: [-0.35], leg_l: [-0.25], shin_l: [0.3], leg_r: [0.05], shin_r: [0.12] });
          drop = -0.02;
        }
        break;
    }
    const grips = this.held?.grips(this) ?? [];
    // Whoever has their right hand full talks with the left.
    const free: Side = grips.some((g) => g.side === 'r') ? 'l' : 'r';
    const out = free === 'l' ? 1 : -1;
    if (this.talking && !grips.some((g) => g.side === free)) {
      const g = Math.max(0, Math.sin(t * 1.9) + 0.35 * Math.sin(t * 5.3));
      a[`arm_${free}`] = [(a[`arm_${free}`]![0] ?? 0) - 0.35 * g, 0, out * 0.1];
      a[`fore_${free}`] = [-0.5 - 0.6 * g];
      delete rest[free];
    }
    if (this.reach > 0) {
      const r = Math.sin(Math.min(1, this.reach) * Math.PI);
      a[`arm_${free}`] = [-1.35 * r - 0.1, -out * 0.1, 0];
      a[`fore_${free}`] = [-0.35 * r - 0.12];
      delete rest[free];
    }
    const k = 1 - Math.exp(-11 * dt);
    this.drop += (drop - this.drop) * k;
    this.bend += (bend - this.bend) * (1 - Math.exp(-6 * dt));
    // The back bends at the hips; the legs undo it so the feet stay put.
    this.body.rotation.x = this.bend;
    this.body.position.set(0, this.drop + hip * (1 - Math.cos(this.bend)), -hip * Math.sin(this.bend));
    for (const j of LIMBS) {
      const [x, y = 0, z = 0] = a[j] ?? [0];
      const r = this.angles[j];
      const lean = j === 'leg_l' || j === 'leg_r' ? this.bend : 0;
      r.set(r.x + (x - r.x) * k, r.y + (y - r.y) * k, r.z + (z - r.z) * k);
      this.joints[j].rotation.set(r.x - lean, r.y, r.z, 'YXZ');
    }
    this.hands(dt, rest);

    let [yaw, pitch] = [Math.sin(t * 0.37) * 0.22 + Math.sin(t * 0.83) * 0.08, Math.sin(t * 0.51) * 0.05];
    if ((this.pose === 'work' || this.pose === 'sweep') && !this.engaged && !this.walking) [yaw, pitch] = [yaw * 0.4, 0.3];
    if (this.lookAt) {
      const local = this.root.worldToLocal(this.lookAt.clone()).sub(this.joints.head.position);
      const to = Math.atan2(local.x, local.z);
      if (Math.abs(to) < 1.9) {
        yaw = Math.max(-1.15, Math.min(1.15, to));
        pitch = Math.max(-0.5, Math.min(0.5, -Math.atan2(local.y - this.drop - this.height * 0.07, Math.hypot(local.x, local.z))));
      }
    }
    if (this.talking) pitch += Math.sin(t * 3.1) * 0.05;
    const h = 1 - Math.exp(-5 * dt);
    this.headYaw += (yaw - this.headYaw) * h;
    this.headPitch += (pitch - this.headPitch) * h;
    this.joints.head.rotation.set(this.headPitch - this.bend * 0.75, this.headYaw, 0);
  }

  /** Bring the tool to where its work is, then put the hands on it. */
  private hands(dt: number, rest: Partial<Record<Side, Goal>>): void {
    const { held, body } = this;
    body.updateMatrix();
    const inside = body.matrix.clone().invert();
    const tilt = new THREE.Quaternion().setFromAxisAngle(FORWARD, -this.bend);
    const goals = rest;
    if (held) {
      const o = held.object;
      const k = 1 - Math.exp(-12 * dt);
      held.place(this, this.time);
      o.position.lerp(held.at, k);
      o.quaternion.slerp(held.turn, k);
      held.grips(this).forEach((g, i) => {
        const at = () => g.at.clone().applyQuaternion(o.quaternion).add(o.position);
        const axis = g.axis.clone().applyQuaternion(o.quaternion);
        if (i === 0) {
          // Nothing hangs in the air beyond the end of an arm: bring it back to the hand.
          const short = this.solve(g.side, { at: at().applyMatrix4(inside), axis: axis.clone().applyQuaternion(tilt) }, g.radius).reached.applyMatrix4(body.matrix).sub(at());
          if (short.lengthSq() > 1e-8) o.position.add(short);
        }
        goals[g.side] = { at: at(), axis, radius: g.radius };
      });
    }
    for (const side of SIDES) {
      const goal = goals[side];
      if (goal) this.goals[side] = goal;
      this.grasp[side] += ((goal ? 1 : 0) - this.grasp[side]) * (1 - Math.exp(-9 * dt));
      if (this.grasp[side] > 0.995) this.grasp[side] = 1;
      const last = this.goals[side];
      const w = this.grasp[side];
      const hand = this.joints[`hand_${side}`];
      hand.quaternion.identity();
      if (last && w > 0.01) {
        const p = this.solve(side, { at: last.at.clone().applyMatrix4(inside), axis: last.axis.clone().applyQuaternion(tilt) }, last.radius);
        this.joints[`arm_${side}`].quaternion.slerp(p.arm, w);
        this.joints[`fore_${side}`].quaternion.slerp(p.fore, w);
        hand.quaternion.slerp(p.hand, w);
      }
      // Fingers close further round thinner things, and lie open on flat ones.
      const want = !goal ? 0.35 : goal.radius === 0 ? 0.04 : THREE.MathUtils.clamp(1.12 - goal.radius * 13, 0.6, 1.1);
      this.curl[side] += (want - this.curl[side]) * (1 - Math.exp(-10 * dt));
      const c = this.curl[side];
      const inward = side === 'l' ? -1 : 1;
      this.joints[`fingers_${side}`].rotation.z = inward * c * 1.35;
      this.joints[`tips_${side}`].rotation.z = inward * c * 1.6;
      this.joints[`thumb_${side}`].rotation.set(c * 0.55, 0, inward * c * 1.05);
    }
  }

  /** Sizes come from hand() in blender/scripts/assets/characters.py. */
  private solve(side: Side, hold: Hold, radius: number) {
    const h = this.joints.fore_l.position.y / -0.165; // a hat adds nothing to an arm
    const inward = side === 'l' ? -1 : 1;
    const [size, thick] = [h * 0.105, h * 0.017];
    const grip = new THREE.Vector3(inward * (thick * 0.62 + radius), -size * 0.5 + radius * 0.75, 0);
    return bendArm({ shoulder: this.joints[`arm_${side}`].position, upper: h * 0.165, lower: h * 0.165 * 0.9, side: side === 'l' ? 1 : -1 }, hold, grip);
  }
}
