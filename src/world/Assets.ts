import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import manifest from '../../blender/assets.json';

export type AssetName = keyof typeof manifest;

/** Woven surfaces: two strip colours, a line colour. UVs in the models already carry the scale. */
const WOVEN: Record<string, [string, string, string]> = {
  sawali: ['#c9ab78', '#b08f5f', '#997a50'],
  banig: ['#c9ae72', '#a84f3f', '#8f7a45'],
  solihiya: ['#cdb079', '#b7965e', '#7e633c'],
};

interface Model {
  scene: THREE.Object3D;
  /** Collision boxes, relative to the model. */
  boxes: THREE.Matrix4[];
}
const models = new Map<string, Model>();
const materials = new Map<string, THREE.MeshStandardMaterial>();

function weave(name: string): THREE.CanvasTexture {
  const [a, b, line] = WOVEN[name];
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const over = (x + y) % 4 < 2; // a twill: each row starts one strip further along
      g.fillStyle = over ? a : b;
      g.fillRect(x * 16, y * 16, 16, 16);
      g.fillStyle = line;
      if (over) g.fillRect(x * 16, y * 16, 16, 2);
      else g.fillRect(x * 16, y * 16, 2, 16);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

/** One material per template for the whole game, so objects can be drawn together. */
function shared(from: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  let m = materials.get(from.name);
  if (!m) {
    m = from.clone();
    m.name = from.name;
    // The colour is painted on the model, or woven into the texture.
    m.color.set(0xffffff);
    m.vertexColors = !WOVEN[from.name];
    if (WOVEN[from.name]) m.map = weave(from.name);
    if (m.transparent) m.depthWrite = false;
    m.envMapIntensity = from.name === 'metal' || from.name === 'gi' ? 0.8 : from.name === 'gloss' || from.name === 'glass' ? 0.75 : 0.5;
    m.userData.shared = true;
    materials.set(from.name, m);
  }
  return m;
}

export async function loadAssets(progress: (done: number, total: number) => void): Promise<void> {
  const loader = new GLTFLoader();
  const packed = import.meta.env.DEV ? null : (await import('virtual:models')).default;
  const queue = Object.entries(manifest);
  const total = queue.length;
  let done = 0;
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const [name, { category }] = job;
      const { scene } = packed
        ? await loader.parseAsync(Uint8Array.from(atob(packed[name]), (c) => c.charCodeAt(0)).buffer, '')
        : await loader.loadAsync(`${import.meta.env.BASE_URL}models/${category}/${name}.glb`);
      scene.updateMatrixWorld(true);
      const boxes: THREE.Matrix4[] = [];
      const drop: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (o.name.startsWith('COL_')) {
          boxes.push(o.matrixWorld.clone());
          drop.push(o);
        } else if (o instanceof THREE.Mesh) {
          o.material = shared(o.material);
          o.geometry.userData.shared = true;
          o.castShadow = o.material.name !== 'glass' && o.material.name !== 'glow';
          o.receiveShadow = true;
        }
      });
      for (const o of drop) o.removeFromParent();
      models.set(name, { scene, boxes });
      progress(++done, total);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
}

export function model(name: AssetName): Model {
  const m = models.get(name);
  if (!m) throw new Error(`Model not loaded: ${name}`);
  return m;
}
export const copy = (name: AssetName): THREE.Object3D => model(name).scene.clone(true);

/** One merged geometry of a plant or rock, for instancing. */
export function solidGeometry(name: AssetName): { geometry: THREE.BufferGeometry; material: THREE.Material } {
  const parts: THREE.BufferGeometry[] = [];
  let material: THREE.Material | undefined;
  model(name).scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const g = (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(o.matrixWorld);
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(a)) g.deleteAttribute(a);
    g.userData = {};
    parts.push(g);
    // Leaves are drawn from both sides; if a plant has any, all of it is.
    if (!material || (o.material as THREE.Material).side === THREE.DoubleSide) material = o.material as THREE.Material;
  });
  return { geometry: mergeGeometries(parts), material: material! };
}

/** Shared clock for everything the wind moves. */
export const WIND = { value: 0 };
const windy = new Map<string, THREE.Material>();
/** The same material, bending in the wind. Low plants are also lit like the ground they stand on. */
export function inWind(m: THREE.Material, low: boolean): THREE.Material {
  const key = `${m.name}|${low}`;
  let out = windy.get(key);
  if (!out) {
    out = m.clone();
    out.userData.shared = true;
    out.customProgramCacheKey = () => `wind${low}`;
    out.onBeforeCompile = (s) => {
      s.uniforms.wind = WIND;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 root = instanceMatrix[3].xyz;
          float size2 = dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
          float gust = .6+.4*sin(wind*.45+root.x*.06+root.z*.04);
          float bendy = ${low ? 'position.y*position.y*.3' : 'pow(max(position.y-1.2,0.),1.5)*.006+length(position.xz)*max(position.y-1.,0.)*.0022'};
          vec3 push = vec3(sin(wind*1.7+root.x*.5+root.z*.3+position.y*.4)+.5, sin(wind*2.3+root.x+position.x*2.+position.z)*${low ? '0.' : '.7'}, cos(wind*1.3+root.z*.45)*.6)*bendy*gust;
          transformed += push*mat3(instanceMatrix)/size2;
        #endif`);
      if (!low) return;
      s.vertexShader = s.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(mix(objectNormal, vec3(0.,1.,0.), .8));')
        .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= mix(.5, 1.12, smoothstep(0., .32, position.y));');
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    };
    windy.set(key, out);
  }
  return out;
}

/** Finds a named node even when the exporter's suffixes differ. */
export function node(root: THREE.Object3D, name: string): THREE.Object3D {
  const found = root.getObjectByName(name);
  if (!found) throw new Error(`Missing node ${name}`);
  return found;
}
