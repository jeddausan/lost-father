// npm run assets [-- name name...]   Builds with Blender, one process per category, then validates.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const MANIFEST = join(root, 'blender/assets.json');

function findBlender() {
  if (process.env.BLENDER) return process.env.BLENDER;
  const dir = 'C:/Program Files/Blender Foundation';
  if (existsSync(dir)) {
    const newest = readdirSync(dir).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))[0];
    if (newest) return join(dir, newest, 'blender.exe');
  }
  return 'blender';
}

const only = process.argv.slice(2);
const old = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
const categories = readdirSync(join(root, 'blender/scripts/assets')).filter((f) => f.endsWith('.py') && f !== '__init__.py').map((f) => f.slice(0, -3));
const temp = mkdtempSync(join(tmpdir(), 'lost-father-'));

const run = (category) => new Promise((resolve, reject) => {
  const report = join(temp, `${category}.json`);
  const args = ['-b', '--factory-startup', '--python-exit-code', '1', '--python', join(root, 'blender/scripts/build.py'), '--',
    '--category', category, '--report', report, ...(only.length ? ['--only', only.join(',')] : [])];
  let log = '';
  const p = spawn(findBlender(), args);
  p.stdout.on('data', (d) => (log += d));
  p.stderr.on('data', (d) => (log += d));
  p.on('error', reject);
  p.on('close', (code) => (code || !existsSync(report)
    ? reject(new Error(`Blender failed on ${category}:\n${log.slice(-3000)}`))
    : resolve(JSON.parse(readFileSync(report, 'utf8')))));
});

try {
  const built = Object.assign({}, ...(await Promise.all(categories.map(run))));
  const missing = only.filter((n) => !built[n]);
  if (missing.length) throw new Error(`No such asset: ${missing.join(', ')}`);
  const all = only.length ? { ...old, ...built } : built;
  writeFileSync(MANIFEST, JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => a.localeCompare(b))), null, 1) + '\n');
  console.log(`Built ${Object.keys(built).length} assets.`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  rmSync(temp, { recursive: true, force: true });
}
if (!process.exitCode) await import('./validate-assets.mjs');
