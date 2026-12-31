import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bendArm, type Arm } from '../src/npc/arm';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const right: Arm = { shoulder: v(-0.18, 1.2, 0), upper: 0.25, lower: 0.23, side: -1 };
const grip = v(0.03, -0.07, 0);

/** Walks down the bones the way the model does. */
function chain(a: Arm, p: ReturnType<typeof bendArm>) {
  const elbow = v(0, -a.upper, 0).applyQuaternion(p.arm).add(a.shoulder);
  const foreQ = p.arm.clone().multiply(p.fore);
  const wrist = v(0, -a.lower, 0).applyQuaternion(foreQ).add(elbow);
  const handQ = foreQ.clone().multiply(p.hand);
  return { elbow, wrist, handQ, grip: grip.clone().applyQuaternion(handQ).add(wrist) };
}

describe('bendArm', () => {
  it('closes the hand on what it holds, thumb along it', () => {
    for (const [at, axis] of [[v(-0.05, 0.95, 0.3), v(0, 1, 0)], [v(-0.2, 0.9, 0.35), v(1, 0, 0)], [v(0, 1.1, 0.25), v(0.2, 0.9, -0.3).normalize()]]) {
      const c = chain(right, bendArm(right, { at, axis }, grip));
      expect(c.grip.distanceTo(at)).toBeLessThan(0.006);
      expect(v(0, 0, 1).applyQuaternion(c.handQ).dot(axis)).toBeGreaterThan(0.85);
    }
  });
  it('bends the elbow down and back, never up through the chest', () => {
    const { elbow } = chain(right, bendArm(right, { at: v(-0.05, 1, 0.25), axis: v(0, 1, 0) }, grip));
    expect(elbow.y).toBeLessThan(1.1);
    expect(elbow.x).toBeLessThan(-0.15);
  });
  it('says where the hand really got to when the thing is out of reach', () => {
    const far = v(0, 0.3, 2);
    const p = bendArm(right, { at: far, axis: v(1, 0, 0) }, grip);
    expect(p.reached.distanceTo(far)).toBeGreaterThan(1);
    expect(p.reached.distanceTo(right.shoulder)).toBeLessThan(0.6);
    expect([...p.arm.toArray(), ...p.fore.toArray(), ...p.hand.toArray()].every(Number.isFinite)).toBe(true);
  });
});
