import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Ambience, Surface } from '../../core/AudioManager';
import { DO, NAMES } from '../../data/content';
import { Sickle } from '../../npc/Tool';
import type { Vec3 } from '../../player/PlayerController';
import { Stage } from '../Stage';
import { bumps, groundColor, lerp, nearest, rolling, rounded, smooth, type Trail } from '../Terrain';

export const WATER = 7;
/** The way: fields, forest, bridge, downstream, then up the far side. */
export const WAY: Trail = rounded([[0, 104, 0], [3, 86, 1], [-5, 70, 3], [-4, 56, 5], [0, 42, 7], [9, 29, 9], [4, 13, 11], [-8, 1, 12], [-4, -12, 12], [-4, -19.4, 12]]);
const DOWN: Trail = rounded([[-4, -17.5, 12], [10, -15, 11.3], [26, -16.5, 9.7], [36, -19, 8.2], [39.6, -23, 7.7]]);
const UP: Trail = rounded([[39.6, -30.4, 7.7], [36, -40, 10], [24, -48, 14], [10, -54, 18], [-2, -62, 22], [-4, -74, 26], [0, -98, 29]]);
const SIDE: Trail[] = [[[9, 29, 9], [17, 34, 9.6], [24, 35, 10]], [[-8, 1, 12], [-18, 5, 12.8], [-24, 6, 13]], [[-4, -32.6, 12], [2, -44, 16], [8, -53.5, 18]], [[-5, 62, 4], [-11, 60, 4.2]]];
export const TRAILS = [WAY, DOWN, UP, ...SIDE];

const riverZ = (x: number) => -25.5 + 1.5 * Math.sin(x * 0.1);
const riverHalf = (x: number) => lerp(4.3, 1.7, smooth(12, 37, x)) + 2 * smooth(44, 56, x);
const CROSS = { x: 39.6, z: riverZ(39.6) };

/** Fields, forest, river and the road up the mountain. */
export class Gubat extends Stage {
  readonly id = 'gubat' as const;
  readonly spawn = { x: 0, y: 0.3, z: 99, yaw: 0 };
  protected readonly title: [number, number, number, number, number, number] = [3, 3.4, 92, -5, 4, 66];

  constructor(physics: RAPIER.World, scene: THREE.Scene) {
    super(physics, scene, 'tanghali');
    this.terrain({
      x: [-46, 64], z: [-104, 110], cell: 1.35,
      color: (x, z, ny, c) => {
        const wood = 1 - smooth(36, 48, z);
        groundColor(x, z, ny, c, Math.max(1 - smooth(0.7, 1.7, nearest(TRAILS, x, z).d), 1 - smooth(0.5, 2, Math.abs(z - riverZ(x)) - riverHalf(x))), wood);
      },
    });
    this.fields();
    this.forest();
    this.river();
    this.mountain();
    this.nature();
    this.weather();
    this.bake();
  }

  height(x: number, z: number): number {
    const { d, h } = nearest(TRAILS, x, z);
    let y = h + bumps(x, z) * 0.6 * smooth(0.8, 3, d) + rolling(x, z) * 0.5 * smooth(3, 12, d);
    const field = smooth(46, 54, z);
    const t = Math.max(0, d - 4) / 4.5;
    const terrace = (Math.floor(t) + smooth(0.8, 1, t % 1)) * 1.15 * (x > nearestX(z) ? 1 : -0.35);
    y += lerp(1.6 * smooth(4, 12, d), Math.max(-1.6, Math.min(5.2, terrace)), field);
    y += smooth(18, 32, d) * (15 + 2.5 * rolling(x, z));
    const r = Math.abs(z - riverZ(x)) - riverHalf(x);
    return lerp(WATER - 1.6, y, smooth(0, 1.1, r));
  }
  override surface(p: Vec3): Surface {
    if (p.y > this.height(p.x, p.z) + 0.25) return 'wood';
    return nearest(TRAILS, p.x, p.z).d < 1.2 ? 'dirt' : 'grass';
  }
  override inWater(p: Vec3): boolean {
    return p.y < WATER - 0.35 && p.z < -12 && p.z > -40;
  }
  ambience(p: Vec3): Ambience {
    const wood = 1 - smooth(36, 50, p.z);
    const river = Math.max(0, 1 - Math.abs(p.z - riverZ(p.x)) / 26);
    return { birds: 0.55 * (1 - this.sky.raining), insects: 0.1 + 0.3 * wood, river: river * river, rain: this.sky.raining * 0.8 };
  }

  private fields(): void {
    this.person({ asset: 'kanor', name: NAMES.kanor, x: 2.2, z: 76, yaw: -1.6, pose: 'reap', tool: new Sickle(), dialogue: 'kanor' });
    this.examine(this.animal('kalabaw', 9.4, 80, { range: 0, speed: 0, shy: 0 }, 230), DO.kalabaw, 'kalabaw');
    this.zone('bukid', 2, 92, 6, (w) => w.think('bukid'));
    const hut = this.put('kubol', -12.5, 59.5, 90);
    for (const x of [-0.7, 0.7]) this.seatOn(hut, x, 0.57, 0.2, 0.9);
    const bed = hut.socket('papag');
    this.examine(this.spot(bed.x, bed.y + 0.1, bed.z, 1.4, 0.4, 2.4), DO.bakas, 'kubol', { flag: 'kubol', log: 'kubol' });
    this.put('banga', -11.4, 62.4, 0);
    this.at('basahan', bed.clone().add(new THREE.Vector3(0, 0, 0.5)), 20, { solid: false });
    for (const [x, z, yaw] of [[4.6, 96, 80], [-3.6, 95, 95], [4.9, 92, 85]]) this.put('bakod', x, z, yaw);
  }

  private forest(): void {
    this.zone('gubat', 0, 42, 6, (w) => {
      w.think('pasok-gubat');
      w.music('daan');
    });
    const marks: [string, number, number][] = [['tanda-1', 8.2, 25.4], ['tanda-2', -2.6, 8.9], ['tanda-3', -8.4, -5.6]];
    marks.forEach(([id, x, z], i) => {
      const { h } = nearest(TRAILS, x, z);
      this.put('puno', x, z, i * 70, { solid: false, scale: 0.62 });
      this.block(x, h - 1, z, 0.42, 5, 0.42);
      const cloth = this.put('tanda', x, z, i === 1 ? -40 : 30, { y: this.height(x, z) + 1.25, solid: false, scale: 1.6 });
      this.examine(cloth, DO.tela, id, { flag: id, log: 'tanda' });
    });
    this.examine(this.put('siga', 24, 34.6, 0), DO.siga, 'siga', { log: 'siga' });
    this.seatOn(this.put('troso', 25.6, 36.6, 15), -1.25, 0.52, 0, 1);
    const hut = this.put('kubol', -25, 6, 100, { lean: [0, 3] });
    this.paper(this.at('sulat', hut.socket('papag').add(new THREE.Vector3(0.1, 0.02, 0.1)), 30, { solid: false }), 'likas', DO.papel);
  }

  private river(): void {
    this.water(9, WATER, -26, 110, 24, 0.12);
    this.put('tulay_sira', -4, riverZ(-4), 0, { y: 12 });
    this.examine(this.spot(-4, 12.6, -21.2, 2, 1.6, 1.2), DO.tulay, (w) => (w.flag('tulay') ? 'tulay-pangako' : 'tulay'), { flag: 'tulay', log: 'tulay' });
    const rope = this.spot(-3.2, 13, -20.1, 0.5, 1.3, 0.5);
    this.use(rope, (w) => (w.flag('tulay') && !w.has('lubid') && !w.flag('tawid') ? DO.lubid : null), (w) => {
      w.sound('drawer');
      w.give('lubid');
    });
    this.zone('tulay', -4, -17, 4, (w) => {
      w.think('tulay');
      w.set('tulay');
      w.log('tulay');
    });
    [[17, -13.2], [29, -14.6], [35.6, -16]].forEach(([x, z], i) => {
      const pile = this.put('kawayan_putol', x, z, i * 60, { scale: 1.25 });
      this.use(pile, (w) => (w.flag('tulay') && !w.flag(`kawayan.${i}`) && !w.flag('tawid') ? DO.kawayan : null), (w) => {
        const n = Number(w.state.flags.kawayan ?? 0) + 1;
        w.set(`kawayan.${i}`);
        w.set('kawayan', n);
        w.sound('wood');
        if (n === 3) w.give('kawayan');
        w.think(`kawayan-${n}`);
      });
    });
    const log = this.put('tulay_kawayan', CROSS.x, CROSS.z, 0, { y: 7.58, scale: 1.65 });
    log.root.userData.live = true;
    log.root.visible = false;
    this.use(this.spot(CROSS.x, 7.5, CROSS.z + 2.4, 2.4, 0.9, 1.6), (w) => (w.flag('tawid') ? null : DO.tawid), (w) => {
      if (!w.has('kawayan')) return w.think('tawid-kulang');
      if (!w.has('lubid')) return w.think('tawid-lubid');
      w.drop('kawayan');
      w.drop('lubid');
      w.set('tawid');
      w.sound('wood');
      w.think('tawid-gawa');
      w.log('tawid');
    });
    this.each((w) => {
      const built = w.flag('tawid');
      log.root.visible = built;
      log.setSolid(built);
    });
  }

  private mountain(): void {
    this.examine(this.put('troso', 25.4, -50.4, 60), DO.troso, 'troso');
    this.zone('tanawin', -4, -72, 4, (w) => w.think('tanawin'));
    this.examine(this.put('muhon', 2.4, -86, -25), DO.muhon, 'muhon');
    this.zone('muhon', 0, -85, 4, (w) => w.think('muhon'));
    this.each((w) => {
      if (w.playerFeet.z < -93) w.travel('hiraya');
    });
  }

  private nature(): void {
    const d = (x: number, z: number) => nearest(TRAILS, x, z).d;
    const dry = (x: number, z: number) => Math.abs(z - riverZ(x)) - riverHalf(x) > 1.5;
    const wood = (x: number, z: number, near: number) => z < 46 && z > -100 && dry(x, z) && d(x, z) > near;
    const s = this.scatter;
    s.add('puno', { count: 330, scale: [0.7, 1.15], gap: 3.6, trunk: 0.4, ok: (x, z) => wood(x, z, 2.6) && d(x, z) < 30 });
    s.add('pako', { count: 170, scale: [0.6, 1.15], gap: 1.8, trunk: 0.16, ok: (x, z) => wood(x, z, 1.7) && d(x, z) < 18 });
    s.add('kawayan', { count: 40, scale: [0.8, 1.2], gap: 3, trunk: 0.5, ok: (x, z) => wood(x, z, 2.6) && d(x, z) < 20 });
    s.add('bato_a', { count: 70, scale: [0.3, 1.1], gap: 2, hull: true, sink: 0.35, ok: (x, z) => z < 50 && d(x, z) > 2.4 && d(x, z) < 20 });
    s.add('bato_b', { count: 60, scale: [0.3, 1], gap: 2, hull: true, sink: 0.5, ok: (x, z) => z < 50 && d(x, z) > 2.4 && d(x, z) < 20 });
    s.add('halaman', { count: 900, scale: [0.6, 1.4], ok: (x, z) => wood(x, z, 1.1) && d(x, z) < 14 });
    s.add('saging', { count: 26, scale: [0.8, 1.2], gap: 3, trunk: 0.18, ok: (x, z) => z > 48 && x < nearestX(z) && d(x, z) > 4 && d(x, z) < 20 });
    s.add('niyog_a', { count: 26, scale: [0.9, 1.2], gap: 4, trunk: 0.2, ok: (x, z) => z > 48 && d(x, z) > 7 && d(x, z) < 26 && (x < nearestX(z) || d(x, z) > 21) });
    s.add('talahib', { count: 420, scale: [0.5, 1], ok: (x, z) => d(x, z) > 1.5 && d(x, z) < 16 && (z > 44 || z < -56) && dry(x, z) && Math.sin(x * 0.7) + Math.cos(z * 0.6) > 0.2 });
    // Rice on the level part of each terrace
    s.add('palay', { count: 5200, scale: [0.8, 1.25], ok: (x, z) => z > 54 && z < 104 && x > nearestX(z) && d(x, z) > 4.3 && d(x, z) < 21 && ((d(x, z) - 4) / 4.5) % 1 < 0.72 });
    s.add('damo', { count: 13000, scale: [0.7, 1.7], sink: 0.01, ok: (x, z) => d(x, z) > 0.8 && d(x, z) < 9 && dry(x, z) });
  }

  /** Clouds over the forest, rain past the second cloth, and it clears on the far side. */
  private weather(): void {
    let thunder = 14;
    this.each((w, dt) => {
      const { x, z } = w.playerFeet;
      const across = z < -28;
      this.sky.shift(z < 44 && !(across && z < -58) ? 'gubat' : z > 44 ? 'tanghali' : 'takipsilim', 9);
      const want = z < 10 && !(across && z < -46) ? 0.75 : 0;
      this.sky.raining += (want - this.sky.raining) * (1 - Math.exp(-0.25 * dt));
      if (this.sky.raining < 0.3) return;
      thunder -= dt;
      if (thunder > 0) return;
      thunder = 26 + Math.abs(x * 7) % 20;
      w.sound('thunder');
      if (!w.flag('kulog')) {
        w.set('kulog');
        w.think('kulog');
      }
    });
  }
}
/** The trail's x beside the fields, to tell the terraced side from the other. */
function nearestX(z: number): number {
  for (let i = 1; i < WAY.length; i++) {
    const [a, b] = [WAY[i - 1], WAY[i]];
    if (z <= a[1] && z >= b[1]) return lerp(a[0], b[0], (a[1] - z) / (a[1] - b[1] || 1));
  }
  return 0;
}
