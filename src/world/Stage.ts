import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Ambience, Surface } from '../core/AudioManager';
import { QUALITY } from '../core/Renderer';
import type { Quality } from '../core/Settings';
import { DO, DOCUMENTS, ITEMS } from '../data/content';
import { Door, type DoorOptions } from '../interaction/Door';
import type { Interactable, World } from '../interaction/Interactable';
import { Cabinet, Drawer, PickupItem, Readable, Seat, Usable } from '../interaction/Objects';
import { Animal, Npc, type NpcOptions } from '../npc/Npc';
import type { Vec3 } from '../player/PlayerController';
import { copy, model, node, WIND, type AssetName } from './Assets';
import type { Level } from './Level';
import type { LevelId } from './levels';
import { Sky, type LightName } from './Sky';
import { buildTerrain, Scatter, type TerrainSpec } from './Terrain';

export interface PutOptions {
  /** Height of the base. Left out, the ground. */
  y?: number;
  scale?: number;
  /** Lean, in degrees, about x and z. */
  lean?: [number, number];
  solid?: boolean;
}
export class Placed {
  colliders: RAPIER.Collider[] = [];
  constructor(readonly root: THREE.Object3D) {}
  part(name: string): THREE.Object3D {
    this.root.userData.live = true;
    return node(this.root, `PART_${name}`);
  }
  /** World position of a marked spot on the model. */
  socket(name: string): THREE.Vector3 {
    return node(this.root, `SOCKET_${name}`).getWorldPosition(new THREE.Vector3());
  }
  setSolid(on: boolean): void {
    for (const c of this.colliders) c.setEnabled(on);
  }
}
const RAD = Math.PI / 180;

/** A tile of small waves, as surface directions. */
function ripples(): THREE.DataTexture {
  const n = 128;
  const waves: [number, number, number, number][] = [[1, 2, 1, 0], [3, 1, 0.7, 2], [2, -4, 0.55, 4], [5, 3, 0.4, 1], [-4, 7, 0.3, 5], [9, -2, 0.22, 3], [6, 11, 0.16, 0.5]];
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      let [sx, sy] = [0, 0];
      for (const [a, b, k, ph] of waves) {
        const c = Math.cos(((a * i + b * j) / n) * Math.PI * 2 + ph) * k * 0.2;
        sx += c * a;
        sy += c * b;
      }
      const l = Math.hypot(sx, sy, 2.2);
      data.set([(0.5 - (sx / l) * 0.5) * 255, (0.5 - (sy / l) * 0.5) * 255, (0.5 + (2.2 / l) * 0.5) * 255, 255], (j * n + i) * 4);
    }
  }
  const map = new THREE.DataTexture(data, n, n);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

/** Everything the places share. A place is mostly a list of what stands where. */
export abstract class Stage implements Level {
  abstract readonly id: LevelId;
  abstract readonly spawn: Vec3 & { yaw: number };
  readonly root = new THREE.Group();
  readonly interactables: Interactable[] = [];
  readonly sky: Sky;
  protected scatter!: Scatter;
  protected npcs: Npc[] = [];
  protected animals: Animal[] = [];
  private lamps: { light: THREE.PointLight; power: number; flicker: number }[] = [];
  private steps: ((w: World, dt: number) => void)[] = [];
  private statics: THREE.Object3D[] = [];
  private flows: { map: THREE.Texture; flow: number }[] = [];

  constructor(protected physics: RAPIER.World, scene: THREE.Scene, light: LightName) {
    scene.add(this.root);
    this.sky = new Sky(this.root, scene, light);
  }

  abstract height(x: number, z: number): number;
  abstract ambience(p: Vec3): Ambience;
  /** Title screen: camera position, then what it looks at. */
  protected abstract readonly title: [number, number, number, number, number, number];
  titleView(time: number, camera: THREE.Camera): void {
    const [x, y, z, tx, ty, tz] = this.title;
    const a = Math.sin(time * 0.05) * 0.5;
    camera.position.set(x + a, y, z);
    camera.lookAt(tx + a * 0.4, ty, tz);
  }
  inWater(_p: Vec3): boolean {
    return false;
  }
  indoors(_p: Vec3): number {
    return 0;
  }
  exposure(p: Vec3): number {
    return 1 + 0.25 * this.indoors(p);
  }
  surface(p: Vec3): Surface {
    return p.y > this.height(p.x, p.z) + 0.1 ? 'stone' : 'grass';
  }

  protected terrain(spec: Omit<TerrainSpec, 'height'>): void {
    const full = { ...spec, height: (x: number, z: number) => this.height(x, z) };
    buildTerrain(this.root, this.physics, full);
    this.scatter = new Scatter(this.root, this.physics, full);
  }

  put(name: AssetName, x: number, z: number, yaw = 0, o: PutOptions = {}): Placed {
    const root = copy(name);
    root.position.set(x, o.y ?? this.height(x, z), z);
    root.rotation.set((o.lean?.[0] ?? 0) * RAD, yaw * RAD, (o.lean?.[1] ?? 0) * RAD, 'YXZ');
    root.scale.setScalar(o.scale ?? 1);
    this.root.add(root);
    root.updateMatrixWorld(true);
    const placed = new Placed(root);
    if (o.solid !== false) {
      const [p, q, s] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
      for (const box of model(name).boxes) {
        new THREE.Matrix4().multiplyMatrices(root.matrixWorld, box).decompose(p, q, s);
        placed.colliders.push(this.physics.createCollider(
          RAPIER.ColliderDesc.cuboid(Math.abs(s.x) / 2, Math.abs(s.y) / 2, Math.abs(s.z) / 2).setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }),
        ));
      }
    }
    this.statics.push(root);
    return placed;
  }

  /** Put something at a marked spot, or on whatever is below a point. */
  at(name: AssetName, p: THREE.Vector3, yaw = 0, o: PutOptions = {}): Placed {
    return this.put(name, p.x, p.z, yaw, { ...o, y: p.y });
  }
  on(base: Placed, name: AssetName, x: number, z: number, yaw = 0, o: PutOptions = {}): Placed {
    const from = base.root.localToWorld(new THREE.Vector3(x, 0, z));
    const down = new THREE.Vector3(0, -1, 0);
    // Tops are made of planks: look around the point too, so a gap between two is not a hole.
    let top = -Infinity;
    for (const [dx, dz] of [[0, 0], [0.03, 0.02], [-0.02, 0.03], [0.02, -0.03], [-0.03, -0.02]]) {
      const hit = new THREE.Raycaster(new THREE.Vector3(from.x + dx, 50, from.z + dz), down).intersectObject(base.root, true)[0];
      if (hit) top = Math.max(top, hit.point.y);
    }
    if (top === -Infinity) throw new Error(`Nothing to put ${name} on`);
    from.y = top;
    return this.at(name, from, yaw + base.root.rotation.y / RAD, { solid: false, ...o });
  }

  /** An invisible obstacle, sizes in full. */
  protected block(x: number, y: number, z: number, w: number, h: number, d: number): RAPIER.Collider {
    return this.physics.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y + h / 2, z));
  }
  /** Still or running water: it mirrors the sky, more so at a glance than from above. */
  protected water(x: number, y: number, z: number, w: number, d: number, flow = 0): void {
    const normalMap = ripples();
    normalMap.repeat.set(w / 5, d / 5);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x3d5650, transparent: true, opacity: 0.84, roughness: 0.09, metalness: 0.15, normalMap, normalScale: new THREE.Vector2(0.32, 0.32), envMapIntensity: 1.5 }),
    );
    m.position.set(x, y, z);
    m.receiveShadow = true;
    this.root.add(m);
    this.flows.push({ map: normalMap, flow: flow || 0.012 });
  }

  /** An invisible thing to look at. */
  spot(x: number, y: number, z: number, w: number, h: number, d: number): THREE.Object3D {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
    m.position.set(x, y, z);
    this.root.add(m);
    return m;
  }
  /** Small things get a slightly generous box, so they are easy to point at. */
  private aim(t: Placed | THREE.Object3D): THREE.Object3D {
    const o = t instanceof Placed ? t.root : t;
    o.userData.live = true;
    const box = new THREE.Box3().setFromObject(o);
    const size = box.getSize(new THREE.Vector3());
    if (Math.max(size.x, size.y, size.z) < 0.45) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(size.x + 0.06, size.y + 0.06, size.z + 0.06), new THREE.MeshBasicMaterial({ visible: false }));
      this.root.add(m);
      box.getCenter(m.position);
      o.attach(m);
    }
    return o;
  }

  protected add<T extends Interactable>(i: T): T {
    this.interactables.push(i);
    return i;
  }
  /** Look at something; Isko says what he thinks. */
  protected examine(t: Placed | THREE.Object3D, what: string, thought: string | ((w: World) => string), o: { flag?: string; log?: string; when?: (w: World) => boolean } = {}): void {
    this.add(new Usable(this.aim(t), (w) => (o.when?.(w) ?? true) ? DO.tingnan(what) : null, (w) => {
      w.think(typeof thought === 'string' ? thought : thought(w));
      if (o.log) w.log(o.log);
      if (o.flag) w.set(o.flag);
    }));
  }
  protected use(t: Placed | THREE.Object3D, label: (w: World) => string | null, run: (w: World) => void): void {
    this.add(new Usable(this.aim(t), label, run));
  }
  /** Somewhere to sit: x, z and height of the seat's middle, and which way the sitter faces (degrees). */
  protected seat(x: number, y: number, z: number, yaw: number, wide = 0.46): void {
    const s = this.spot(x, y - 0.03, z, wide, 0.12, 0.42);
    s.rotation.y = yaw * RAD;
    this.add(new Seat(s, { x, y, z, yaw: yaw * RAD }));
  }
  /** The same, measured on a piece of furniture that faces +z. */
  protected seatOn(base: Placed, x: number, y: number, z: number, wide?: number, turn = 0): void {
    const p = base.root.localToWorld(new THREE.Vector3(x, y, z));
    this.seat(p.x, p.y, p.z, base.root.rotation.y / RAD + turn, wide);
  }
  protected paper(t: Placed | THREE.Object3D, id: string, what: string, when?: (w: World) => boolean, inside = false): void {
    if (!DOCUMENTS[id]) throw new Error(`Unknown document ${id}`);
    this.add(new Readable(id, DOCUMENTS[id].kind === 'photo' ? DO.tingnan(what) : DO.basahin(what), this.aim(t), when, inside));
  }
  protected item(t: Placed, id: string, what: string, when?: (w: World) => boolean, inside = false): void {
    if (!ITEMS[id]) throw new Error(`Unknown item ${id}`);
    this.add(new PickupItem(id, what, this.aim(t), when, inside));
  }
  protected drawer(id: string, base: Placed, part: string, travel?: number): THREE.Object3D {
    const d = base.part(part);
    this.add(new Drawer(id, d, travel));
    return d;
  }
  protected cabinet(id: string, name: string, base: Placed, lock?: { key: string; text: string }): Cabinet {
    const doors: [THREE.Object3D, THREE.Object3D] = [base.part('door_left'), base.part('door_right')];
    return this.add(new Cabinet(id, name, base.root, doors, lock));
  }
  protected door(id: string, base: Placed, part: string, o: Partial<DoorOptions> = {}): void {
    const pivot = base.part(part);
    const box = new THREE.Box3();
    // Measure the leaf in its own frame.
    const back = pivot.matrixWorld.clone().invert();
    pivot.traverse((m) => {
      if (m instanceof THREE.Mesh) box.union(new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position as THREE.BufferAttribute).applyMatrix4(new THREE.Matrix4().multiplyMatrices(back, m.matrixWorld)));
    });
    this.add(new Door({ id, pivot, width: box.max.x, height: box.max.y, thickness: 0.05, physics: this.physics, ...o }));
  }
  protected person(o: Omit<NpcOptions, 'physics' | 'ground'>): Npc {
    const n = new Npc({ ...o, physics: this.physics, ground: (x, z) => this.height(x, z) });
    this.root.add(n.target);
    this.npcs.push(n);
    this.add(n);
    return n;
  }
  protected animal(name: AssetName, x: number, z: number, o: { range: number; speed: number; shy: number }, yaw = 0): Placed {
    const p = this.put(name, x, z, yaw);
    p.root.userData.live = true;
    this.animals.push(new Animal(p.root, { ...o, ground: (a, b) => this.height(a, b) }));
    return p;
  }

  protected each(fn: (w: World, dt: number) => void): void {
    this.steps.push(fn);
  }
  /** Runs once, the first time the player comes within reach. Remembered in the save. */
  protected zone(id: string, x: number, z: number, r: number, run: (w: World) => void, when: (w: World) => boolean = () => true): void {
    this.each((w) => {
      if (w.flag(`zona.${id}`)) return;
      const p = w.playerFeet;
      if (Math.hypot(p.x - x, p.z - z) > r || !when(w)) return;
      w.set(`zona.${id}`);
      run(w);
    });
  }
  protected lamp(x: number, y: number, z: number, color: number, power: number, reach: number, flicker = 0): THREE.PointLight {
    const light = new THREE.PointLight(color, power, reach, 1.7);
    light.position.set(x, y, z);
    light.shadow.bias = -0.002;
    light.shadow.normalBias = 0.03;
    this.root.add(light);
    this.lamps.push({ light, power, flicker });
    return light;
  }
  protected setLamp(light: THREE.PointLight, power: number): void {
    const l = this.lamps.find((x) => x.light === light);
    if (l) l.power = power;
  }

  /** Merge everything that never moves, a patch at a time. Call last. */
  protected bake(): void {
    const groups = new Map<string, { material: THREE.Material; list: THREE.BufferGeometry[]; cast: boolean }>();
    for (const root of this.statics) {
      if (root.userData.live) continue;
      root.updateMatrixWorld(true);
      const cell = `${Math.round(root.position.x / 26)},${Math.round(root.position.z / 26)}`;
      root.traverse((m) => {
        if (!(m instanceof THREE.Mesh)) return;
        const g = (m.geometry as THREE.BufferGeometry).clone().applyMatrix4(m.matrixWorld);
        g.userData = {};
        const material = m.material as THREE.MeshStandardMaterial;
        if (!material.map) g.deleteAttribute('uv');
        const key = [cell, material.name, ...Object.keys(g.attributes).sort()].join('|');
        if (!groups.has(key)) groups.set(key, { material, list: [], cast: m.castShadow });
        groups.get(key)!.list.push(g);
      });
      root.removeFromParent();
    }
    this.statics = [];
    for (const { material, list, cast } of groups.values()) {
      const mesh = new THREE.Mesh(mergeGeometries(list), material);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      this.root.add(mesh);
    }
  }

  setQuality(q: Quality): void {
    const preset = QUALITY[q];
    const { shadow } = this.sky.sun;
    if (shadow.mapSize.x !== preset.sunMap) {
      shadow.mapSize.set(preset.sunMap, preset.sunMap);
      shadow.map?.dispose();
      shadow.map = null;
    }
    this.lamps.forEach((l, i) => (l.light.castShadow = preset.lampShadow && i === 0));
    this.scatter?.setDensity(preset.grass);
    this.sky.setClouds(preset.clouds);
  }
  step(dt: number, w: World): void {
    for (const s of this.steps) s(w, dt);
    for (const a of this.animals) a.update(dt, w.playerFeet);
  }
  update(time: number, dt: number, eye: THREE.Vector3, w: World): void {
    WIND.value = time;
    this.sky.update(dt, eye, this.indoors(w.playerFeet) > 0.5);
    this.scatter?.update(eye.x, eye.z);
    for (const f of this.flows) f.map.offset.x = (-time * f.flow) % 1;
    for (const n of this.npcs) n.animate(dt);
    for (const l of this.lamps) l.light.intensity = l.power * (1 + l.flicker * (Math.sin(time * 9) * 0.5 + Math.sin(time * 23.7) * 0.4));
  }
}
