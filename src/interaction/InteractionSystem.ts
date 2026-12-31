import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Interactable, World } from './Interactable';

const REACH = 1.7;
const FARTHEST = 2.6;

/** Finds the one thing the player is looking at, if it is close and not behind something. */
export class InteractionSystem {
  focus: Interactable | null = null;
  private ray = new THREE.Raycaster();

  /** Thumbs are not as steady as a mouse: a near miss counts. */
  forgiving = false;

  /** head: where his eyes are. Reach is measured from there, even when the camera stands behind him. */
  update(camera: THREE.Camera, head: THREE.Vector3, list: readonly Interactable[], physics: RAPIER.World, self: RAPIER.Collider, world: World): string | null {
    this.focus = null;
    camera.updateMatrixWorld(); // it may have moved since the last frame was drawn
    this.ray.setFromCamera(new THREE.Vector2(0, 0), camera);
    const { origin, direction } = this.ray.ray;
    const behind = Math.max(0, head.clone().sub(origin).dot(direction));
    this.ray.near = behind > 0.05 ? behind : 0;
    this.ray.far = behind + FARTHEST;
    const found: { item: Interactable; label: string; at: THREE.Vector3; d: number }[] = [];
    for (const item of list) {
      if (!item.target.parent) continue;
      const hit = this.ray.intersectObject(item.target, true).find((h) => h.object.visible);
      if (hit) this.consider(found, item, hit.point, head, world);
    }
    // From behind him small things are hard to point at, so close counts.
    if (!found.length && (behind > 0.05 || this.forgiving)) {
      const near: { item: Interactable; at: THREE.Vector3; off: number; aside: number }[] = [];
      const box = new THREE.Box3();
      for (const item of list) {
        if (!item.target.parent) continue;
        const middle = box.setFromObject(item.target).getCenter(new THREE.Vector3());
        // How far the aim passes from its edge, and then from its middle.
        const at = box.clampPoint(this.ray.ray.at(middle.distanceTo(origin), new THREE.Vector3()), new THREE.Vector3());
        if (at.distanceTo(head) > FARTHEST) continue;
        const off = at.clone().sub(origin).angleTo(direction);
        if (off < 0.09) near.push({ item, at, off, aside: middle.sub(origin).angleTo(direction) });
      }
      for (const n of near.sort((a, b) => a.off - b.off || a.aside - b.aside)) {
        this.consider(found, n.item, n.at, head, world);
        if (found.length) break;
      }
    }
    // A tie means one target is nested in another (a key in a drawer); the later, inner one wins.
    found.sort((a, b) => Number(!!a.item.minor) - Number(!!b.item.minor) || a.d - b.d || list.indexOf(b.item) - list.indexOf(a.item));
    const best = found[0];
    if (!best) return null;
    if (!best.item.inside) {
      const wall = physics.castRay(new RAPIER.Ray(head, best.at.clone().sub(head).normalize()), best.d, true, undefined, undefined, self);
      // Doors and drawers sit on or in their own collider, hence the margin.
      if (wall && wall.timeOfImpact < best.d - 0.12) return null;
    }
    this.focus = best.item;
    return best.label;
  }

  private consider(found: { item: Interactable; label: string; at: THREE.Vector3; d: number }[], item: Interactable, at: THREE.Vector3, head: THREE.Vector3, world: World): void {
    const d = at.distanceTo(head);
    if (d > (item.reach ?? REACH)) return;
    const label = item.prompt(world);
    if (label) found.push({ item, label, at, d });
  }
}
