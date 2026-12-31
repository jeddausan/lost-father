import * as THREE from 'three';

/** Where a hand should be, in the space the shoulder is measured in. */
export interface Hold {
  /** Middle of what the hand closes on, or the surface it lies on. */
  at: THREE.Vector3;
  /** Along the thing held, toward the thumb. */
  axis: THREE.Vector3;
}
export interface Arm {
  shoulder: THREE.Vector3;
  upper: number;
  lower: number;
  /** +1 for the left arm, -1 for the right. */
  side: 1 | -1;
}
export interface ArmPose {
  arm: THREE.Quaternion;
  fore: THREE.Quaternion;
  hand: THREE.Quaternion;
  /** Where the hand really ended up. Short of `at` when the arm is not long enough. */
  reached: THREE.Vector3;
}
/** How far off square to the forearm something can lie in the hand, in radians. */
const SLACK = 0.5;

const basis = (x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));

/**
 * Bends an arm so its hand closes on a point. Limbs hang along -y, palms face the body, thumbs point
 * to +z. `grip` is the middle of the closed hand, measured from the wrist.
 */
export function bendArm(a: Arm, hold: Hold, grip: THREE.Vector3): ArmPose {
  const reachMax = (a.upper + a.lower) * 0.998;
  const reachMin = Math.abs(a.upper - a.lower) + 0.02;
  const out = new THREE.Vector3(a.side * 0.45, -0.75, -0.5);
  const elbow = new THREE.Vector3();
  const wrist = hold.at.clone();
  const along = new THREE.Vector3();
  const hand = new THREE.Quaternion();
  // The wrist depends on how the hand turns, which depends on the forearm: a few rounds settle it.
  for (let i = 0; i < 5; i++) {
    const to = wrist.clone().sub(a.shoulder);
    const d = Math.min(reachMax, Math.max(reachMin, to.length()));
    to.normalize();
    const pole = out.clone().addScaledVector(to, -out.dot(to)).normalize();
    const x = (a.upper ** 2 - a.lower ** 2 + d * d) / (2 * d);
    elbow.copy(a.shoulder).addScaledVector(to, x).addScaledVector(pole, Math.sqrt(Math.max(0, a.upper ** 2 - x * x)));
    wrist.copy(a.shoulder).addScaledVector(to, d);
    along.copy(wrist).sub(elbow).normalize();
    const s = THREE.MathUtils.clamp(hold.axis.dot(along), -1, 1);
    const square = hold.axis.clone().addScaledVector(along, -s);
    if (square.lengthSq() < 1e-6) square.set(0, 1, 0).addScaledVector(along, -along.y);
    square.normalize();
    const off = Math.sign(s) * Math.max(0, Math.abs(Math.asin(s)) - SLACK);
    const z = square.multiplyScalar(Math.cos(off)).addScaledVector(along, Math.sin(off)).normalize();
    const y = along.clone().addScaledVector(z, -along.dot(z)).normalize().negate();
    hand.copy(basis(new THREE.Vector3().crossVectors(y, z), y, z));
    if (i < 4) wrist.copy(hold.at).sub(grip.clone().applyQuaternion(hand));
  }
  const upperDir = elbow.clone().sub(a.shoulder).normalize();
  const hinge = new THREE.Vector3().crossVectors(along, upperDir).normalize();
  const limb = (dir: THREE.Vector3) => {
    const y = dir.clone().negate();
    return basis(hinge, y, new THREE.Vector3().crossVectors(hinge, y));
  };
  const arm = limb(upperDir);
  const fore = limb(along);
  return {
    reached: grip.clone().applyQuaternion(hand).add(wrist),
    hand: fore.clone().invert().multiply(hand),
    fore: arm.clone().invert().multiply(fore),
    arm,
  };
}
