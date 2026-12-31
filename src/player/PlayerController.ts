import RAPIER from '@dimforge/rapier3d-compat';

/** Sized for an eleven-year-old, about 1.42 m tall. All units are metres and seconds. */
export const BODY = {
  radius: 0.22,
  standHeight: 1.42,
  crouchHeight: 0.92,
  standEye: 1.31,
  crouchEye: 0.8,
};
const SPEED = { walk: 1.9, run: 3.7, crouch: 0.95 };
const ACCEL = 9;
const DECEL = 12;
const GRAVITY = 14;
const MAX_FALL = 25;
/** Highest thing the child walks up without help. */
const STEP_HEIGHT = 0.3;
const SKIN = 0.02;

export interface MoveIntent {
  /** -1..1, right positive. */
  strafe: number;
  /** -1..1, forward positive. */
  forward: number;
  run: boolean;
  crouch: boolean;
  yaw: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Moves the child through the physics world. Knows nothing about rendering or the DOM. */
export class PlayerController {
  /** Feet position now and one fixed step ago, for smooth rendering between steps. */
  readonly feet: Vec3 = { x: 0, y: 0, z: 0 };
  readonly prevFeet: Vec3 = { x: 0, y: 0, z: 0 };
  grounded = false;
  crouched = false;
  /** Horizontal speed actually achieved, after collisions. */
  speed = 0;
  onLand: (fallSpeed: number) => void = () => {};

  readonly collider: RAPIER.Collider;
  private body: RAPIER.RigidBody;
  private mover: RAPIER.KinematicCharacterController;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private blocked = 0;
  /** Seconds left to finish climbing the current step. */
  private stepping = 0;

  constructor(private world: RAPIER.World) {
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    const half = BODY.standHeight / 2 - BODY.radius;
    this.collider = world.createCollider(
      RAPIER.ColliderDesc.capsule(half, BODY.radius).setTranslation(0, BODY.standHeight / 2, 0),
      this.body,
    );
    this.mover = world.createCharacterController(SKIN);
    this.mover.setUp({ x: 0, y: 1, z: 0 });
    this.mover.setMaxSlopeClimbAngle((44 * Math.PI) / 180);
    this.mover.setMinSlopeSlideAngle((47 * Math.PI) / 180);
  }

  teleport(p: Vec3, crouched = false): void {
    Object.assign(this.feet, p);
    Object.assign(this.prevFeet, p);
    this.vx = this.vy = this.vz = this.speed = 0;
    this.blocked = this.stepping = 0;
    this.setCrouched(crouched);
    this.body.setTranslation(p, true);
    this.body.setNextKinematicTranslation(p);
    this.world.propagateModifiedBodyPositionsToColliders();
  }

  /** Call once per fixed step, before world.step(). */
  step(intent: MoveIntent, dt: number): void {
    Object.assign(this.prevFeet, this.feet);

    if (intent.crouch !== this.crouched && (intent.crouch || this.canStand())) this.setCrouched(intent.crouch);

    let { strafe, forward } = intent;
    const len = Math.hypot(strafe, forward);
    if (len > 1) {
      strafe /= len;
      forward /= len;
    }
    // Running only makes sense when heading somewhere in front of you.
    const running = intent.run && !this.crouched && forward > 0.1;
    const top = this.crouched ? SPEED.crouch : running ? SPEED.run : SPEED.walk;
    const sin = Math.sin(intent.yaw);
    const cos = Math.cos(intent.yaw);
    const tx = (strafe * cos - forward * sin) * top;
    const tz = (-strafe * sin - forward * cos) * top;
    const rate = (len > 0.01 ? ACCEL : DECEL) * (this.grounded ? 1 : 0.25) * dt;
    const ddx = tx - this.vx;
    const ddz = tz - this.vz;
    const gap = Math.hypot(ddx, ddz);
    const k = gap <= rate ? 1 : rate / gap;
    this.vx += ddx * k;
    this.vz += ddz * k;

    this.vy = Math.max(-MAX_FALL, this.vy - GRAVITY * dt);
    const wasGrounded = this.grounded;
    const fall = -this.vy;

    const want = Math.hypot(this.vx, this.vz) * dt;
    if (this.stepping > 0) this.continueStep(dt);
    const climbing = this.stepping > 0;
    let m = this.sweep(climbing ? 0 : this.vy * dt, dt, !climbing);
    this.grounded = climbing || this.mover.computedGrounded();
    if (wasGrounded && !climbing && Math.hypot(m.x, m.z) < want * 0.95) {
      // Rapier now and then loses a step while skimming a flat floor. Asking again
      // without the downward part clears it; at a real wall the answer is the same.
      const retry = this.sweep(0, dt, true);
      if (Math.hypot(retry.x, retry.z) > Math.hypot(m.x, m.z)) m = retry;
      if (Math.hypot(m.x, m.z) < want * 0.7 && this.startStep()) m = this.sweep(0, dt, false);
    }
    this.feet.x += m.x;
    this.feet.y += m.y;
    this.feet.z += m.z;
    this.body.setNextKinematicTranslation(this.feet);

    // Walking into a wall should cost speed, not store it up.
    const ax = m.x / dt;
    const az = m.z / dt;
    this.speed = Math.hypot(ax, az);
    // A frame or two of contact is ignored so that brushing a seam does not brake.
    this.blocked = this.speed < Math.hypot(this.vx, this.vz) - 0.05 ? this.blocked + 1 : 0;
    if (this.blocked > 3) {
      this.vx = ax;
      this.vz = az;
    }
    if (this.grounded) {
      if (!wasGrounded && fall > 2) this.onLand(fall);
      this.vy = 0; // snap-to-ground holds the feet down; pushing harder drags on slopes
    }
  }

  private sweep(dy: number, dt: number, snap: boolean): Vec3 {
    if (snap) this.mover.enableSnapToGround(STEP_HEIGHT);
    else this.mover.disableSnapToGround();
    this.mover.computeColliderMovement(this.collider, { x: this.vx * dt, y: dy, z: this.vz * dt });
    return this.mover.computedMovement();
  }

  /** Height of walkable ground `ahead` metres along the current heading, if within a step up. */
  private groundAhead(ahead: number): number | null {
    const v = Math.hypot(this.vx, this.vz) || 1;
    const from = {
      x: this.feet.x + (this.vx / v) * ahead,
      y: this.feet.y + STEP_HEIGHT + 0.02,
      z: this.feet.z + (this.vz / v) * ahead,
    };
    const ray = new RAPIER.Ray(from, { x: 0, y: -1, z: 0 });
    const hit = this.world.castRayAndGetNormal(ray, STEP_HEIGHT + 0.1, true, undefined, undefined, this.collider);
    if (!hit || hit.timeOfImpact < 0.001 || hit.normal.y < 0.72) return null;
    return from.y - hit.timeOfImpact;
  }

  /** Blocked by something low: rise onto it if there is a tread and headroom. */
  private startStep(): boolean {
    for (const ahead of [BODY.radius + 0.06, BODY.radius + 0.14]) {
      const top = this.groundAhead(ahead);
      if (top === null || top < this.feet.y + 0.03) continue;
      const h = this.crouched ? BODY.crouchHeight : BODY.standHeight;
      const r = BODY.radius;
      const at = { x: this.feet.x, y: top + SKIN + h / 2, z: this.feet.z };
      const shape = new RAPIER.Capsule(h / 2 - r, r);
      if (this.world.intersectionWithShape(at, { x: 0, y: 0, z: 0, w: 1 }, shape, undefined, undefined, this.collider)) continue;
      this.feet.y = top + SKIN;
      this.body.setTranslation(this.feet, true);
      this.world.propagateModifiedBodyPositionsToColliders();
      this.stepping = 0.4;
      return true;
    }
    return false;
  }

  /** Hold height until the feet are over the tread, or the player gives up. */
  private continueStep(dt: number): void {
    this.stepping -= dt;
    const under = this.groundAhead(0);
    if ((under !== null && this.feet.y - under < 0.06) || Math.hypot(this.vx, this.vz) < 0.3) this.stepping = 0;
  }

  canStand(): boolean {
    if (!this.crouched) return true;
    const r = BODY.radius * 0.92;
    const bottom = BODY.crouchHeight * 0.6;
    const height = BODY.standHeight - bottom;
    const shape = new RAPIER.Capsule(Math.max(0.01, height / 2 - r), r);
    const at = { x: this.feet.x, y: this.feet.y + bottom + height / 2, z: this.feet.z };
    return !this.world.intersectionWithShape(at, { x: 0, y: 0, z: 0, w: 1 }, shape, undefined, undefined, this.collider);
  }

  private setCrouched(crouched: boolean): void {
    this.crouched = crouched;
    const h = crouched ? BODY.crouchHeight : BODY.standHeight;
    this.collider.setHalfHeight(h / 2 - BODY.radius);
    this.collider.setTranslationWrtParent({ x: 0, y: h / 2, z: 0 });
    this.world.propagateModifiedBodyPositionsToColliders();
  }
}
