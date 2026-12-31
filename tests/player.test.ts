import RAPIER from '@dimforge/rapier3d-compat';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { BODY, PlayerController, type MoveIntent } from '../src/player/PlayerController';

const DT = 1 / 60;
const idle: MoveIntent = { strafe: 0, forward: 0, run: false, crouch: false, yaw: 0 };
const ahead: MoveIntent = { ...idle, forward: 1 }; // yaw 0 walks toward -z

let world: RAPIER.World;
let player: PlayerController;

function box(x: number, y: number, z: number, w: number, h: number, d: number, pitchDeg = 0) {
  const a = (pitchDeg * Math.PI) / 360;
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setRotation({ x: Math.sin(a), y: 0, z: 0, w: Math.cos(a) }),
  );
}
function run(seconds: number, intent: MoveIntent, each?: () => void) {
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    player.step(intent, DT);
    world.step();
    each?.();
  }
}
/** A slope that starts at z = -2 and climbs toward -z. */
function slope(deg: number) {
  const a = (deg * Math.PI) / 180;
  const L = 12;
  box(0, (L / 2) * Math.sin(a) - 0.1 * Math.cos(a), -2 - (L / 2) * Math.cos(a) - 0.1 * Math.sin(a), 4, 0.2, L, deg);
}

beforeAll(() => RAPIER.init());
beforeEach(() => {
  world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = DT;
  box(0, -0.5, 0, 80, 1, 80);
  player = new PlayerController(world);
  player.teleport({ x: 0, y: 0.05, z: 0 });
  world.step();
});

describe('ground', () => {
  it('lands and rests without floating, sinking or drifting', () => {
    run(1, idle);
    expect(player.grounded).toBe(true);
    expect(Math.abs(player.feet.y)).toBeLessThan(0.03);
    const y = player.feet.y;
    run(2, idle);
    expect(Math.abs(player.feet.y - y)).toBeLessThan(0.005);
    expect(Math.hypot(player.feet.x, player.feet.z)).toBeLessThan(0.005);
  });
  it('falls and reports the landing', () => {
    let hit = 0;
    player.onLand = (v) => (hit = v);
    player.teleport({ x: 0, y: 2, z: 0 });
    run(1.5, idle);
    expect(player.grounded).toBe(true);
    expect(hit).toBeGreaterThan(5);
  });
});

describe('speed', () => {
  it('walks, runs and crouches at child speeds', () => {
    run(1, ahead);
    expect(player.speed).toBeCloseTo(1.9, 1);
    run(1, { ...ahead, run: true });
    expect(player.speed).toBeCloseTo(3.7, 1);
    run(1, { ...ahead, run: true, crouch: true });
    expect(player.speed).toBeCloseTo(0.95, 1);
  });
  it('speeds up and slows down gradually', () => {
    run(0.5, idle);
    run(DT, ahead);
    expect(player.speed).toBeLessThan(0.5);
    run(1, ahead);
    run(DT, idle);
    expect(player.speed).toBeGreaterThan(1);
    run(0.5, idle);
    expect(player.speed).toBeLessThan(0.01);
  });
  it('is no faster on the diagonal', () => {
    run(1, { ...ahead, strafe: 1 });
    expect(player.speed).toBeCloseTo(1.9, 1);
  });
  it('walks where the camera faces', () => {
    run(1, { ...ahead, yaw: Math.PI / 2 });
    expect(player.feet.x).toBeLessThan(-1);
    expect(Math.abs(player.feet.z)).toBeLessThan(0.05);
  });
});

describe('smoothness', () => {
  it('never hitches on a flat floor, in any direction, at any speed', () => {
    let hitches = 0;
    for (const pace of [{}, { run: true }, { crouch: true }]) {
      for (let i = 0; i < 16; i++) {
        player.teleport({ x: 0, y: 0.05, z: 0 });
        const intent = { ...ahead, ...pace, yaw: i * 0.41 };
        run(1, intent);
        const top = player.speed;
        run(3, intent, () => (hitches += player.speed < top * 0.9 ? 1 : 0));
      }
    }
    expect(hitches).toBe(0);
  });
  it('never hitches or leaves the ground on bumpy terrain', () => {
    world.free();
    world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    world.timestep = DT;
    const n = 40;
    const v: number[] = [];
    const t: number[] = [];
    const h = (x: number, z: number) => 0.25 * Math.sin(x * 0.9) + 0.3 * Math.cos(z * 0.7);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) v.push(i - 20, h(i - 20, j - 20), j - 20);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const a = i * (n + 1) + j;
        t.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
      }
    world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(v), new Uint32Array(t), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES));
    player = new PlayerController(world);
    let bad = 0;
    for (let i = 0; i < 8; i++) {
      player.teleport({ x: 0, y: 0.6, z: 0 });
      world.step();
      const intent = { ...ahead, run: i % 2 === 0, yaw: i * 0.8 };
      run(1.2, intent);
      run(3, intent, () => (bad += player.speed < 1.2 || !player.grounded ? 1 : 0));
    }
    expect(bad).toBe(0);
  });
});

describe('collision', () => {
  it('stops at a wall and does not pass through at a run', () => {
    box(0, 1, -3, 6, 2, 0.14);
    run(3, { ...ahead, run: true });
    expect(player.feet.z).toBeGreaterThan(-3 + 0.07 + BODY.radius - 0.02);
    expect(player.speed).toBeLessThan(0.1);
  });
  it('slides along a wall met at an angle', () => {
    box(0, 1, -2, 30, 2, 0.2);
    run(3, { ...ahead, strafe: 1 });
    expect(player.feet.x).toBeGreaterThan(2);
  });
  it('climbs 18 cm stairs', () => {
    for (let i = 0; i < 6; i++) box(0, 0.09 + i * 0.18, -2 - i * 0.3, 2, 0.18, 0.3);
    box(0, 0.54, -5.8, 2, 1.08, 4);
    run(3, ahead);
    expect(player.feet.y).toBeGreaterThan(1.05);
  });
  it('is blocked by a knee-high ledge', () => {
    box(0, 0.25, -3, 4, 0.5, 2);
    run(3, ahead);
    expect(player.feet.y).toBeLessThan(0.05);
  });
});

describe('slopes', () => {
  it.each([10, 20, 35])('climbs %i degrees and stays put when stopped', (deg) => {
    slope(deg);
    run(2.5, ahead);
    expect(player.feet.y).toBeGreaterThan(0.2);
    run(0.5, idle);
    const { y, z } = player.feet;
    run(2, idle);
    expect(Math.abs(player.feet.y - y) + Math.abs(player.feet.z - z)).toBeLessThan(0.02);
  });
  it('cannot climb 55 degrees', () => {
    slope(55);
    run(4, { ...ahead, run: true });
    expect(player.feet.y).toBeLessThan(0.45);
  });
  it('stays on the ground walking downhill', () => {
    slope(25);
    run(4, ahead);
    let airborne = 0;
    run(1.5, { ...ahead, forward: -1 }, () => (airborne += player.grounded ? 0 : 1));
    expect(airborne).toBeLessThan(3);
  });
});

describe('crouching', () => {
  it('fits under a low beam only when crouched, and will not stand up inside it', () => {
    box(0, 1.55, -3, 4, 1, 2); // underside at 1.05 m
    run(2.5, ahead);
    expect(player.feet.z).toBeGreaterThan(-2);
    run(2, { ...ahead, crouch: true });
    expect(player.feet.z).toBeLessThan(-2.3);
    run(0.3, idle);
    expect(player.crouched).toBe(true);
    run(4, { ...ahead, crouch: true });
    run(0.3, idle);
    expect(player.crouched).toBe(false);
  });
});
