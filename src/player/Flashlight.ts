import * as THREE from 'three';

/** Hand-held light: it trails the view slightly instead of being glued to it. */
export class Flashlight {
  readonly light = new THREE.SpotLight(0xffe2b0, 0, 24, 0.46, 0.6, 1.6);
  on = false;
  private aim = new THREE.Vector3(0, 0, -1);
  private level = 0;
  private power = 42;

  constructor(scene: THREE.Scene) {
    this.light.shadow.mapSize.set(1024, 1024);
    this.light.shadow.camera.near = 0.15;
    this.light.shadow.bias = -0.0006;
    this.light.shadow.normalBias = 0.02;
    scene.add(this.light, this.light.target);
  }

  /** lens: where the light leaves the flashlight. The beam lands where the player is looking.
   *  ahead: metres to the first thing in its way; eyes adjust, so a near wall does not blind. */
  update(camera: THREE.Camera, dt: number, lens: THREE.Vector3, ahead: number): void {
    const forward = new THREE.Vector3(0, 0, -9).applyQuaternion(camera.quaternion).add(camera.position).sub(lens).normalize();
    this.aim.lerp(forward, 1 - Math.exp(-13 * dt)).normalize();
    this.light.position.copy(lens).addScaledVector(this.aim, 0.05);
    this.light.target.position.copy(this.light.position).addScaledVector(this.aim, 6);
    this.light.target.updateMatrixWorld();
    this.power += (THREE.MathUtils.clamp(ahead * 13, 9, 42) - this.power) * (1 - Math.exp(-6 * dt));
    this.level += ((this.on ? 1 : 0) - this.level) * (1 - Math.exp(-30 * dt));
    this.light.intensity = this.level < 0.01 ? 0 : this.level * this.power;
  }
}
