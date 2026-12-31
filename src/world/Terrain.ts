import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { inWind, solidGeometry, type AssetName } from './Assets';
import { seeded } from './seeded';

export const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Trails: x, z, height at each corner. */
export type Trail = [number, number, number][];

/** Closest point on any trail: distance to it and the trail's height there. */
export function nearest(trails: Trail[], x: number, z: number): { d: number; h: number } {
  let best = Infinity;
  let h = 0;
  for (const t of trails) {
    for (let i = 1; i < t.length; i++) {
      const [ax, az, ah] = t[i - 1];
      const [bx, bz, bh] = t[i];
      const [dx, dz] = [bx - ax, bz - az];
      const k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const d = (x - ax - dx * k) ** 2 + (z - az - dz * k) ** 2;
      if (d < best) {
        best = d;
        h = ah + (bh - ah) * smooth(0, 1, k);
      }
    }
  }
  return { d: Math.sqrt(best), h };
}

/** Rounds a trail's corners. */
export function rounded(t: Trail, passes = 2): Trail {
  let out = t;
  for (let p = 0; p < passes; p++) {
    const next: Trail = [out[0]];
    for (let i = 1; i < out.length; i++) {
      const [a, b] = [out[i - 1], out[i]];
      const at = (k: number) => a.map((v, j) => v + (b[j] - v) * k) as [number, number, number];
      if (i > 1) next.push(at(0.25));
      if (i < out.length - 1) next.push(at(0.75));
    }
    next.push(out[out.length - 1]);
    out = next;
  }
  return out;
}

/** Gentle unevenness, always about zero. */
export const bumps = (x: number, z: number) =>
  Math.sin(x * 0.55 + 1.2) * Math.cos(z * 0.48) * 0.16 + Math.sin(x * 1.3 + z * 0.9) * 0.05;
export const rolling = (x: number, z: number) =>
  Math.sin(x * 0.17 + z * 0.09) + Math.cos(z * 0.2 - x * 0.06) + 0.5 * Math.sin(x * 0.09 - z * 0.13 + 2);

export interface TerrainSpec {
  x: [number, number];
  z: [number, number];
  cell: number;
  height: (x: number, z: number) => number;
  /** ny: how upright the ground is, 1 when flat. */
  color: (x: number, z: number, ny: number, out: THREE.Color) => void;
}

export function buildTerrain(root: THREE.Group, physics: RAPIER.World, t: TerrainSpec): void {
  const rnd = seeded(7);
  const [w, d] = [t.x[1] - t.x[0], t.z[1] - t.z[0]];
  const geo = new THREE.PlaneGeometry(w, d, Math.round(w / t.cell), Math.round(d / t.cell)).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [px, pz] = [pos.getX(i) + (t.x[0] + t.x[1]) / 2, pos.getZ(i) + (t.z[0] + t.z[1]) / 2];
    const edge = px < t.x[0] + 0.1 || px > t.x[1] - 0.1 || pz < t.z[0] + 0.1 || pz > t.z[1] - 0.1;
    // Nudging the grid hides the rows and columns.
    const x = px + (edge ? 0 : (rnd() - 0.5) * t.cell * 0.55);
    const z = pz + (edge ? 0 : (rnd() - 0.5) * t.cell * 0.55);
    pos.setXYZ(i, x, t.height(x, z), z);
  }
  physics.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(pos.array), new Uint32Array(geo.index!.array)));
  geo.computeVertexNormals();
  const flat = geo.toNonIndexed();
  geo.dispose();
  const p = flat.attributes.position;
  const n = flat.attributes.normal;
  const uv = flat.attributes.uv;
  // Soil rolls smoothly; rock faces keep their edges.
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(c).normalize();
    for (let k = i; k < i + 3; k++) {
      if (b.y < 0.74) n.setXYZ(k, b.x, b.y, b.z);
      uv.setXY(k, (p.getX(k) - t.x[0]) / w, (p.getZ(k) - t.z[0]) / d);
    }
  }
  const mesh = new THREE.Mesh(flat, groundMaterial(t, w, d));
  mesh.receiveShadow = true;
  root.add(mesh);
  // The world ends in walls nobody sees; the hills should turn the player back first.
  const mid = [(t.x[0] + t.x[1]) / 2, (t.z[0] + t.z[1]) / 2];
  for (const [x, z, hx, hz] of [[t.x[0], mid[1], 0.5, d / 2], [t.x[1], mid[1], 0.5, d / 2], [mid[0], t.z[0], w / 2, 0.5], [mid[0], t.z[1], w / 2, 0.5]]) {
    physics.createCollider(RAPIER.ColliderDesc.cuboid(hx, 80, hz).setTranslation(x, 0, z));
  }
}

/** The ground painted from above, about a hand's width to a pixel, with soil and leaf grain added up close. */
function groundMaterial(t: TerrainSpec, w: number, d: number): THREE.MeshStandardMaterial {
  const per = Math.min(4, 640 / Math.max(w, d));
  const [nx, nz] = [Math.ceil(w * per), Math.ceil(d * per)];
  const tall = new Float32Array((nx + 1) * (nz + 1));
  for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) tall[k * (nx + 1) + i] = t.height(t.x[0] + i / per, t.z[0] + k / per);
  const data = new Uint8Array(nx * nz * 4);
  const col = new THREE.Color();
  for (let k = 0; k < nz; k++) {
    for (let i = 0; i < nx; i++) {
      const o = k * (nx + 1) + i;
      const [sx, sz] = [(tall[o + 1] - tall[o]) * per, (tall[o + nx + 1] - tall[o]) * per];
      t.color(t.x[0] + (i + 0.5) / per, t.z[0] + (k + 0.5) / per, 1 / Math.sqrt(1 + sx * sx + sz * sz), col);
      col.convertLinearToSRGB();
      data.set([col.r * 255, col.g * 255, col.b * 255, 255], (k * nx + i) * 4);
    }
  }
  const map = new THREE.DataTexture(data, nx, nz);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map, roughness: 1, envMapIntensity: 0.45 });
  m.onBeforeCompile = (s) => {
    s.uniforms.span = { value: new THREE.Vector2(w, d) };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec2 span;
      float gh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float gn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <map_fragment>', `
      vec2 at = vMapUv*span;
      float px = max(length(dFdx(at)), length(dFdy(at)));
      vec2 stray = vec2(gn(at*1.4)+.5*gn(at*4.1), gn(at*1.4+37.)+.5*gn(at*4.1+19.))-.75;
      vec3 soil = texture2D(map, (at+stray*.75)/span).rgb;
      float patchy = gn(at*.33)*.6+gn(at*1.1+7.)*.4;
      float grain = mix(gn(at*9.), .5, smoothstep(.04,.14,px))*.55+mix(gn(at*31.), .5, smoothstep(.012,.05,px))*.45;
      soil *= .8+.2*patchy+.26*(grain-.1);
      // Small stones, only where the earth is bare.
      float bare = smoothstep(.0,.06, soil.r-soil.g);
      float stone = smoothstep(.87,.91, gn(at*21.+3.))*smoothstep(.45,.7,gn(at*.8+11.))*bare*(1.-smoothstep(.02,.08,px));
      soil = mix(soil, vec3(.2,.17,.14)*(.7+.6*gn(at*40.)), stone*.75);
      diffuseColor.rgb *= soil;`);
  };
  return m;
}

/** Grass, dry grass and bare earth mixed the same way everywhere. */
const GRASS = new THREE.Color(0x6b8048);
const DRY = new THREE.Color(0x8d9152);
const DIRT = new THREE.Color(0x8a7256);
const ROCK = new THREE.Color(0x6c6a67);
const FOREST = new THREE.Color(0x55673f);
export function groundColor(x: number, z: number, ny: number, out: THREE.Color, dirt: number, forest = 0): void {
  out.copy(GRASS).lerp(DRY, (0.5 + 0.5 * Math.sin(x * 0.31 + Math.cos(z * 0.27) * 2)) * (1 - forest)).lerp(FOREST, forest * 0.8);
  out.lerp(DIRT, dirt * 0.9);
  out.lerp(ROCK, 1 - smooth(0.6, 0.8, ny));
}

export interface ScatterSpec {
  count: number;
  scale: [number, number];
  /** Least distance between two of them. */
  gap?: number;
  /** Trunk radius at scale 1. Left out: walked through. */
  trunk?: number;
  /** Rocks collide with their own shape. */
  hull?: boolean;
  sink?: number;
  ok: (x: number, z: number) => boolean;
}
const CHUNK = 24;

/** Plants and rocks drawn in chunks, so what is behind or far away costs nothing. */
export class Scatter {
  private chunks: { mesh: THREE.InstancedMesh; full: number; x: number; z: number; small: boolean }[] = [];
  private rnd = seeded(41);
  private taken: [number, number, number][] = [];
  private density = 100;

  constructor(private root: THREE.Group, private physics: RAPIER.World, private t: TerrainSpec) {}

  add(name: AssetName, s: ScatterSpec): void {
    const { rnd, t } = this;
    const { geometry, material: still } = solidGeometry(name);
    const small = !s.trunk && !s.hull;
    const material = s.hull ? still : inWind(still, small);
    const cells = new Map<string, THREE.Matrix4[]>();
    const hullPoints = s.hull ? (geometry.attributes.position.array as Float32Array) : null;
    const up = new THREE.Vector3(0, 1, 0);
    let placed = 0;
    const count = name === 'damo' ? s.count * 1.8 : s.count;
    for (let tries = 0; placed < count && tries < count * 30; tries++) {
      const x = lerp(t.x[0] + 1, t.x[1] - 1, rnd());
      const z = lerp(t.z[0] + 1, t.z[1] - 1, rnd());
      if (!s.ok(x, z)) continue;
      const gap = s.gap ?? 0;
      if (gap && this.taken.some(([a, b, g]) => Math.hypot(a - x, b - z) < Math.max(g, gap))) continue;
      if (gap) this.taken.push([x, z, gap]);
      placed++;
      const k = lerp(s.scale[0], s.scale[1], rnd());
      const turn = rnd() * 6.283;
      const y = t.height(x, z) - (s.sink ?? 0.05) * k;
      const q = new THREE.Quaternion().setFromAxisAngle(up, turn);
      const key = `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key)!.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(k, k, k)));
      if (s.trunk) this.physics.createCollider(RAPIER.ColliderDesc.cylinder(1.6, s.trunk * k).setTranslation(x, y + 1.3, z));
      if (hullPoints) {
        const hull = RAPIER.ColliderDesc.convexHull(hullPoints.map((v) => v * k));
        if (hull) this.physics.createCollider(hull.setTranslation(x, y, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
      }
    }
    for (const [key, list] of cells) {
      const mesh = new THREE.InstancedMesh(geometry, material, list.length);
      const tint = new THREE.Color();
      list.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, tint.setHSL(0.2, 0.05, 0.86 + rnd() * 0.14));
      });
      mesh.castShadow = !small;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      this.root.add(mesh);
      const [cx, cz] = key.split(',').map(Number);
      this.chunks.push({ mesh, full: list.length, x: (cx + 0.5) * CHUNK, z: (cz + 0.5) * CHUNK, small });
    }
  }

  setDensity(percent: number): void {
    this.density = percent;
    for (const c of this.chunks) if (c.small) c.mesh.count = Math.ceil((c.full * percent) / 100);
  }
  update(x: number, z: number): void {
    const reach = 26 + this.density * 0.3;
    for (const c of this.chunks) if (c.small) c.mesh.visible = Math.hypot(c.x - x, c.z - z) < reach;
  }
}
