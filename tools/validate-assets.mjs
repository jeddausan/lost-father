// npm run assets:check   Reads each exported GLB itself (not Blender's word for it) and writes the asset register.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(join(root, 'blender/assets.json'), 'utf8'));
const MATERIALS = new Set(['matte', 'leafy', 'gloss', 'metal', 'sheet', 'gi', 'glass', 'glow', 'sawali', 'banig', 'solihiya']);
const WOVEN = new Set(['sawali', 'banig', 'solihiya']);
const MAX_KB = { house: 2500, village: 900, station: 700, furniture: 250, nature: 300, characters: 340, props: 200 };
const SMALL_ANIMALS_AND_TOYS = new Set(['aso', 'manok', 'bola']);
const MUST_BE_SOLID = new Set(['house', 'furniture', 'village']);

function readGlb(file) {
  const buf = readFileSync(file);
  if (buf.toString('latin1', 0, 4) !== 'glTF' || buf.readUInt32LE(4) !== 2 || buf.readUInt32LE(8) !== buf.length) throw new Error('not a complete GLB 2.0 file');
  const jsonLength = buf.readUInt32LE(12);
  return { json: JSON.parse(buf.toString('utf8', 20, 20 + jsonLength)), bin: buf.subarray(20 + jsonLength + 8) };
}
const SIZES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const READ = { 5121: ['readUInt8', 1], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
function accessor({ json, bin }, i) {
  const a = json.accessors[i];
  const v = json.bufferViews[a.bufferView];
  const n = SIZES[a.type];
  const [fn, bytes] = READ[a.componentType];
  const stride = v.byteStride ?? n * bytes;
  const start = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  return Array.from({ length: a.count }, (_, e) => Array.from({ length: n }, (_, c) => bin[fn](start + e * stride + c * bytes)));
}
function place(p, node) {
  const [sx, sy, sz] = node.scale ?? [1, 1, 1];
  const [qx, qy, qz, qw] = node.rotation ?? [0, 0, 0, 1];
  const [x, y, z] = [p[0] * sx, p[1] * sy, p[2] * sz];
  const [tx, ty, tz] = [2 * (qy * z - qz * y), 2 * (qz * x - qx * z), 2 * (qx * y - qy * x)];
  const t = node.translation ?? [0, 0, 0];
  return [x + qw * tx + qy * tz - qz * ty + t[0], y + qw * ty + qz * tx - qx * tz + t[1], z + qw * tz + qx * ty - qy * tx + t[2]];
}

function check(name, spec) {
  const problems = [];
  const file = join(root, 'public/models', spec.category, `${name}.glb`);
  if (!existsSync(file)) return { problems: ['GLB is missing'] };
  if (!existsSync(join(root, 'blender', spec.category, `${name}.blend`))) problems.push('.blend source is missing');
  let glb;
  try {
    glb = readGlb(file);
  } catch (e) {
    return { problems: [e.message] };
  }
  const { json } = glb;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let tris = 0;
  let thin = 0;
  let flipped = 0;
  const names = json.nodes.map((n) => n.name);
  const parentOf = new Map(json.nodes.flatMap((n, i) => (n.children ?? []).map((c) => [c, i])));
  const toWorld = (p, i) => { for (let k = i; k !== undefined; k = parentOf.get(k)) p = place(p, json.nodes[k]); return p; };
  for (const [index, node] of json.nodes.entries()) {
    if (node.mesh === undefined || node.name.startsWith('COL_')) continue;
    for (const prim of json.meshes[node.mesh].primitives) {
      const at = prim.attributes;
      if (at.NORMAL === undefined) { problems.push(`${node.name} has no normals`); continue; }
      const mat = json.materials?.[prim.material];
      if (!mat || !MATERIALS.has(mat.name)) problems.push(`${node.name} uses unknown material ${mat?.name}`);
      else if (WOVEN.has(mat.name) ? at.TEXCOORD_0 === undefined : at.COLOR_0 === undefined) problems.push(`${mat.name} has neither colour nor weave coordinates`);
      if (at.COLOR_1 !== undefined) problems.push(`${mat.name} has a second colour layer, so the game would read a blank one`);
      const pos = accessor(glb, at.POSITION);
      const nor = accessor(glb, at.NORMAL);
      if (pos.flat().some((v) => !Number.isFinite(v))) problems.push(`${node.name} has broken coordinates`);
      for (const p of pos) toWorld(p, index).forEach((v, i) => { min[i] = Math.min(min[i], v); max[i] = Math.max(max[i], v); });
      const idx = accessor(glb, prim.indices).flat();
      tris += idx.length / 3;
      for (let i = 0; i < idx.length; i += 3) {
        const [a, b, c] = [pos[idx[i]], pos[idx[i + 1]], pos[idx[i + 2]]];
        const u = b.map((v, k) => v - a[k]);
        const w = c.map((v, k) => v - a[k]);
        const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        if (Math.hypot(...n) < 1e-9) thin++;
        else if (n.reduce((s, v, k) => s + v * nor[idx[i]][k], 0) < 0) flipped++;
      }
    }
  }
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  spec.size.forEach((want, i) => {
    if (Math.abs(size[i] - want) > Math.max(0.03, want * 0.12)) problems.push(`${['width', 'depth', 'height'][i]} is ${size[i].toFixed(2)} m, expected ${want}`);
  });
  if (spec.base && Math.abs(min[1]) > 0.012) problems.push(`does not stand on the ground (lowest point ${min[1].toFixed(3)})`);
  if (tris < spec.tris[0] || tris > spec.tris[1]) problems.push(`${tris} triangles, allowed ${spec.tris.join(' to ')}`);
  if (thin) problems.push(`${thin} zero-area triangles`);
  if (flipped) problems.push(`${flipped} triangles face against their normals`);
  for (const p of spec.parts) if (!names.includes(`PART_${p}`)) problems.push(`moving part ${p} is missing`);
  for (const s of spec.sockets) if (!names.includes(`SOCKET_${s}`)) problems.push(`socket ${s} is missing`);
  const cols = names.filter((n) => n.startsWith('COL_')).length;
  if (cols !== spec.colliders) problems.push(`${cols} collision boxes, expected ${spec.colliders}`);
  if (MUST_BE_SOLID.has(spec.category) && !cols && !SMALL_ANIMALS_AND_TOYS.has(name)) problems.push('has no collision boxes');
  const kb = statSync(file).size / 1024;
  if (kb > MAX_KB[spec.category]) problems.push(`${kb.toFixed(0)} KB, limit ${MAX_KB[spec.category]}`);
  return { problems, tris, kb, size, cols };
}

let bad = 0;
const rows = [];
for (const [name, spec] of Object.entries(manifest)) {
  const r = check(name, spec);
  if (r.problems.length) {
    bad++;
    console.error(`${name}: ${r.problems.join('; ')}`);
  }
  rows.push({ name, spec, ...r });
}
for (const category of readdirSync(join(root, 'public/models'))) {
  for (const f of readdirSync(join(root, 'public/models', category))) {
    if (!manifest[f.replace('.glb', '')]) { bad++; console.error(`${category}/${f}: not in the manifest`); }
  }
}
const total = (k) => rows.reduce((s, r) => s + (r[k] ?? 0), 0);
console.log(`${rows.length - bad} of ${rows.length} valid, ${total('tris')} triangles, ${(total('kb') / 1024).toFixed(1)} MB`);
if (bad) process.exitCode = 1;
else {
  const table = rows.map(({ name, spec, tris, kb, size, cols }) =>
    `| \`${name}\` | ${spec.label} | ${spec.category} | ${size.map((v) => v.toFixed(2)).join(' x ')} | ${tris} | ${kb.toFixed(0)} | ${cols} | ${spec.parts.join(', ')} |`);
  writeFileSync(join(root, 'docs/ASSET_REGISTER.md'), `# Asset register

Written by \`npm run assets:check\`; do not edit by hand. Every model listed was exported and passed validation.
Source: \`blender/<category>/<name>.blend\`. Export: \`public/models/<category>/<name>.glb\`. Size is width x depth x height in metres.

| Model | What it is | Category | Size | Triangles | KB | Collision boxes | Moving parts |
|---|---|---|---|---|---|---|---|
${table.join('\n')}

## Still made in code
| What | Where |
|---|---|
| All sound | \`src/core/AudioManager.ts\` |
`);
}
