import * as THREE from 'three';
import type { SettingsData } from '../core/Settings';
import type { SeatPlace } from '../interaction/Interactable';
import { BODY, type PlayerController } from './PlayerController';

/** Eyes above the seat when sitting up. */
const SIT_EYE = 0.71;
/** Behind him and over the right shoulder. */
const BOOM = { back: 2.05, side: 0.34, up: 0.12 };
const LIMIT = Math.PI / 2 - 0.06;
const approach = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));

/** Turns the player's body and mouse movement into a worn-camera view. */
export class PlayerCamera {
  readonly camera = new THREE.PerspectiveCamera(72, 1, 0.05, 220);
  yaw = 0;
  pitch = 0;
  /** Degrees turned per frame at 60 fps, for the motion blur. */
  readonly turn = new THREE.Vector2();
  /** Smoothed point on the ground the view stands over. */
  readonly base = new THREE.Vector3();
  /** Where his eyes are. The camera itself may be behind him. */
  readonly head = new THREE.Vector3();
  /** Metres of free space from a point along a direction, up to a limit. */
  clear: (from: THREE.Vector3, dir: THREE.Vector3, far: number) => number = (_f, _d, far) => far;
  /** Set while he sits. */
  seat: SeatPlace | null = null;
  private lastSeat = new THREE.Vector3();
  private sitting = 0;
  /** 0 through his eyes, 1 from behind. */
  private outside = 0;
  private boom = 0;
  /** In a conversation the camera moves further over, so he does not stand in front of whoever speaks. */
  private aside = 0;
  onStep: (effort: number) => void = () => {};

  private eye = BODY.standEye;
  private groundY = 0;
  private stride = 0;
  private bob = 0;
  private roll = 0;
  private dip = 0;
  private time = 0;
  private s!: SettingsData;

  constructor() {
    this.camera.rotation.order = 'YXZ';
  }

  apply(s: SettingsData): void {
    this.s = s;
    this.camera.fov = s.fov;
    this.camera.updateProjectionMatrix();
  }

  look(dx: number, dy: number): void {
    const k = 0.0021 * this.s.mouseSensitivity;
    this.yaw -= dx * k;
    this.pitch = Math.min(LIMIT, Math.max(-LIMIT, this.pitch - dy * k * (this.s.invertY ? -1 : 1)));
    if (!this.seat || this.s.thirdPerson) return;
    // A sitting boy can look over his shoulder, not turn his neck right round.
    const ahead = this.seat.yaw + Math.PI;
    const off = Math.atan2(Math.sin(this.yaw - ahead), Math.cos(this.yaw - ahead));
    if (Math.abs(off) > 1.9) this.yaw += Math.sign(off) * 1.9 - off;
  }

  /** Far enough back that his whole body belongs in the picture. */
  get showsBody(): boolean {
    return this.boom > 0.6;
  }
  /** 0 standing, 1 settled on the seat. */
  get settled(): number {
    return this.sitting;
  }

  land(fallSpeed: number): void {
    this.dip = Math.min(0.16, fallSpeed * 0.018);
    this.onStep(Math.min(1.6, 0.6 + fallSpeed * 0.12));
  }

  /** Jump to the player at once, with no smoothing (after a load). */
  snap(p: PlayerController): void {
    this.groundY = p.feet.y;
    this.eye = p.crouched ? BODY.crouchEye : BODY.standEye;
    this.bob = this.roll = this.dip = this.stride = 0;
    this.seat = null;
    this.sitting = 0;
    this.outside = this.s.thirdPerson ? 1 : 0;
    this.boom = 0;
  }

  /** alpha: how far between the last two physics steps this frame falls. */
  update(p: PlayerController, alpha: number, dt: number, still = false): void {
    this.time += dt;
    const shake = this.s.cameraShake * (1 - this.outside * 0.8);
    const x = p.prevFeet.x + (p.feet.x - p.prevFeet.x) * alpha;
    const y = p.prevFeet.y + (p.feet.y - p.prevFeet.y) * alpha;
    const z = p.prevFeet.z + (p.feet.z - p.prevFeet.z) * alpha;

    // Stairs jump the feet up in steps; the head should glide.
    this.groundY = p.grounded ? approach(this.groundY, y, 14, dt) : y;
    if (Math.abs(this.groundY - y) > 0.4) this.groundY = y;
    this.eye = approach(this.eye, p.crouched ? BODY.crouchEye : BODY.standEye, 9, dt);
    this.dip = approach(this.dip, 0, 7, dt);

    if (this.seat) this.lastSeat.set(this.seat.x, this.seat.y, this.seat.z);
    this.sitting = approach(this.sitting, this.seat ? 1 : 0, 6, dt);
    if (this.sitting < 0.002) this.sitting = 0;
    this.base.set(x, this.groundY, z).lerp(this.lastSeat, this.sitting);
    const eye = this.eye + (SIT_EYE - this.eye) * this.sitting;
    this.outside = approach(this.outside, this.s.thirdPerson ? 1 : 0, 6, dt);
    if (this.outside < 0.004) this.outside = 0;

    // One full stride is two footsteps. Phase follows distance, so feet never skate.
    const moving = !still && p.grounded && p.speed > 0.25;
    const run = Math.min(1, Math.max(0, (p.speed - 1.9) / 1.8));
    this.bob = approach(this.bob, moving ? 1 : 0, 7, dt);
    if (moving) {
      const before = Math.floor(this.stride * 2);
      this.stride += (p.speed * dt) / (p.crouched ? 1.05 : 1.2 + run * 0.9);
      if (Math.floor(this.stride * 2) !== before) this.onStep(p.crouched ? 0.3 : 0.6 + run * 0.5);
    }
    const phase = this.stride * Math.PI * 2;
    const amp = this.bob * shake * (p.crouched ? 0.6 : 1);
    const bobY = -Math.abs(Math.cos(phase)) * (0.028 + 0.034 * run) * amp;
    const bobX = Math.sin(phase) * (0.014 + 0.02 * run) * amp;

    const t = this.time;
    const breathe = Math.sin(t * 1.7) * 0.0045 * shake;
    const swayYaw = (Math.sin(t * 0.61) + Math.sin(t * 1.13 + 2)) * 0.0016 * shake;
    const swayPitch = (Math.sin(t * 0.47 + 1) + Math.sin(t * 1.31)) * 0.0014 * shake;

    const yawBefore = this.camera.rotation.y;
    const pitchBefore = this.camera.rotation.x;
    const yaw = this.yaw + swayYaw;
    const pitch = this.pitch + swayPitch + Math.sin(phase * 2) * 0.0035 * amp;
    const yawRate = dt > 0 ? (yaw - yawBefore) / dt : 0;
    // The head leans a little into turns: weight without delaying the mouse.
    this.roll = approach(this.roll, Math.max(-0.035, Math.min(0.035, yawRate * 0.009)) * shake, 8, dt);

    this.camera.rotation.set(pitch, yaw, this.roll + Math.sin(phase) * (0.003 + 0.005 * run) * amp);
    this.camera.position.set(
      this.base.x + Math.cos(this.yaw) * bobX,
      this.base.y + eye + bobY + breathe - this.dip * Math.max(shake, 0.2),
      this.base.z - Math.sin(this.yaw) * bobX,
    );
    this.head.copy(this.camera.position);
    this.aside = approach(this.aside, still ? 0.36 : 0, 3, dt);
    if (this.outside) this.stepBack(dt);
    else this.boom = 0;
    const perFrame = dt > 0 ? 1 / 60 / dt : 0;
    this.turn.set((yaw - yawBefore) * perFrame, (pitch - pitchBefore) * perFrame);
  }
  /** Out over his shoulder and back, stopping short of walls. */
  private stepBack(dt: number): void {
    const { camera } = this;
    const from = this.head.clone();
    const move = (dir: THREE.Vector3, far: number) => from.addScaledVector(dir, this.clear(from, dir, far));
    move(new THREE.Vector3(0, 1, 0), BOOM.up * this.outside);
    move(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), (BOOM.side + this.aside) * this.outside);
    const back = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
    const free = this.clear(from, back, BOOM.back * this.outside);
    // In at once when something is in the way, out again gently.
    this.boom = Math.min(free, approach(this.boom, free, 5, dt));
    camera.position.copy(from).addScaledVector(back, this.boom);
  }
}
