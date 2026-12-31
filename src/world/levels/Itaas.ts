import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Ambience, Surface } from '../../core/AudioManager';
import { DO, NAMES } from '../../data/content';
import type { Npc } from '../../npc/Npc';
import { Lantern } from '../../npc/Tool';
import type { Vec3 } from '../../player/PlayerController';
import type { AssetName } from '../Assets';
import { Stage } from '../Stage';
import { bumps, groundColor, lerp, nearest, rolling, rounded, smooth, type Trail } from '../Terrain';

const TOP = 17.4;
export const CLIMB: Trail = rounded([[0, 52, 0], [2, 40, 1.4], [9, 30, 4], [-5, 20, 7.2], [8, 9, 10.6], [-3, -1, 13.6], [2, -12, 16], [0, -21, TOP]]);

/** The last climb, in the dark, toward a lamp. */
export class Itaas extends Stage {
  readonly id = 'itaas' as const;
  readonly spawn = { x: 0.2, y: 0.4, z: 48, yaw: 0 };
  protected readonly title: [number, number, number, number, number, number] = [3, 17.6, -12, 0, 19, -26];

  constructor(physics: RAPIER.World, scene: THREE.Scene) {
    super(physics, scene, 'gabi');
    this.terrain({
      x: [-40, 40], z: [-46, 60], cell: 1.25,
      color: (x, z, ny, c) => groundColor(x, z, ny, c, 1 - smooth(0.7, 1.7, nearest([CLIMB], x, z).d), 0.5),
    });
    this.slope();
    this.kubo();
    this.villageLights();
    this.bake();
  }

  height(x: number, z: number): number {
    const { d, h } = nearest([CLIMB], x, z);
    let y = h + bumps(x, z) * 0.9 * smooth(0.9, 3, d) + rolling(x, z) * 0.5 * smooth(3, 10, d) + 0.32 * (x + 6) * smooth(7, 16, d);
    y += 9 * smooth(26, 38, Math.abs(x)) + 8 * smooth(-34, -44, z) + 8 * smooth(54, 60, z) * smooth(2, 6, d);
    y = lerp(TOP, y, smooth(5.5, 10, Math.hypot(x, z + 26)));
    return lerp(h, y, smooth(1, 3, d));
  }
  override indoors(p: Vec3): number {
    return Math.abs(p.x) < 2.2 && Math.abs(p.z + 26) < 1.8 ? 1 : 0;
  }
  override surface(p: Vec3): Surface {
    if (p.y > this.height(p.x, p.z) + 0.2) return 'wood';
    return nearest([CLIMB], p.x, p.z).d < 1.2 ? 'dirt' : 'grass';
  }
  ambience(p: Vec3): Ambience {
    return { crickets: 0.18, rain: this.sky.raining * (this.indoors(p) ? 0.5 : 0.8) };
  }

  private slope(): void {
    this.zone('akyat', 0.5, 46, 4, (w) => w.think('akyat'));
    this.zone('dulas', 8, 9, 3, (w) => w.think('dulas'));
    this.zone('pagod', -4.4, 20, 3, (w) => {
      w.think('pagod');
      w.music('gabi');
    });
    this.zone('ilaw', 1.6, -13, 4, (w) => {
      w.think('ilaw-malapit');
      w.set('malapit-na');
    });
    for (let i = 3; i < CLIMB.length - 1; i += 3) {
      const [x, z] = CLIMB[i];
      const [px, pz] = CLIMB[i - 1];
      const len = Math.hypot(x - px, z - pz) || 1;
      const side = i % 2 ? 1.9 : -1.9;
      this.put('poste', x - ((z - pz) / len) * side, z + ((x - px) / len) * side, i * 40, { lean: [i % 3, (i % 4) - 2], scale: 0.55 });
    }
    const d = (x: number, z: number) => nearest([CLIMB], x, z).d;
    const clear = (x: number, z: number, near: number) => d(x, z) > near && Math.hypot(x, z + 26) > 6.5;
    const s = this.scatter;
    s.add('puno', { count: 80, scale: [0.5, 0.9], gap: 4, trunk: 0.4, ok: (x, z) => clear(x, z, 3.4) && z > -18 });
    s.add('pako', { count: 60, scale: [0.6, 1], gap: 2, trunk: 0.16, ok: (x, z) => clear(x, z, 2.2) });
    s.add('bato_a', { count: 60, scale: [0.3, 1], gap: 1.6, hull: true, sink: 0.35, ok: (x, z) => clear(x, z, 2.4) });
    s.add('talahib', { count: 700, scale: [0.6, 1.15], ok: (x, z) => clear(x, z, 1.4) && d(x, z) < 20 });
    s.add('halaman', { count: 240, scale: [0.6, 1.2], ok: (x, z) => clear(x, z, 1.3) });
    s.add('damo', { count: 8000, scale: [0.7, 1.7], sink: 0.01, ok: (x, z) => clear(x, z, 0.8) && d(x, z) < 16 });
  }

  private kubo(): void {
    const hut = this.put('kubo_katiwala', 0, -26, 0, { y: TOP });
    const lamp = hut.socket('ilaw');
    this.at('parol', lamp, 0, { solid: false });
    this.lamp(lamp.x, lamp.y + 0.45, lamp.z, 0xffb765, 12, 13, 0.05);
    this.lamp(0, TOP + 2.1, -23.2, 0xffb765, 14, 20, 0.05);
    const at = hut.socket('tatay');
    const tatay = this.person({ asset: 'tatay_pilay', name: NAMES.tatay, x: at.x, y: at.y, z: at.z, yaw: 0.35, pose: 'injured', dialogue: 'tatay' });
    this.each((w) => {
      tatay.prompt = () => (w.flag('natagpuan') ? null : DO.tumabi);
    });

    // If he told someone the truth, they come.
    const party: Npc[] = [];
    const coming = (asset: AssetName, x: number, z: number, tx: number, tz: number) => {
      const lantern = new Lantern();
      const n = this.person({ asset, name: '', x, z, yaw: Math.PI, tool: lantern, speed: 1.25, when: (w) => w.flag('mga-ilaw'), route: [{ x: x * 0.5 + 1, z: -15, wait: 0 }, { x: tx, z: tz, wait: 1e9, yaw: Math.PI }] });
      const glow = new THREE.PointLight(0xffb765, 5, 8, 1.7);
      glow.position.set(0, 0.2, 0.15);
      lantern.object.add(glow);
      party.push(n);
    };
    coming('kapitan', 1.5, -7, -0.6, -21);
    coming('berto', 0, -4, 0.9, -20.6);
    coming('nena', 2.5, -2, 2.1, -20);

    this.sky.raining = 0.35;
    let night = 0;
    let started = false;
    this.each((w, dt) => {
      if (w.state.decisions.wakas) return w.travel('uwi');
      if (w.flag('mga-ilaw')) {
        this.sky.raining *= 1 - 0.3 * dt;
        if (!started && party[0].target.position.z < -20.4) {
          started = true;
          w.talk('dating', party[0]);
        }
      } else if (w.flag('magdamag')) {
        if (night === 0) w.think('umaga');
        night += dt;
        this.sky.raining *= 1 - 0.4 * dt;
        this.sky.shift('bukangliwayway', 14);
        if (!started && night > 15) {
          started = true;
          w.talk('umaga', tatay);
        }
      }
    });
  }

  /** San Roque, small and far below. */
  private villageLights(): void {
    const at: number[] = [];
    for (let i = 0; i < 26; i++) at.push(-95 + Math.sin(i * 12.9) * 26, -6 + Math.sin(i * 3.1) * 2.5, 20 + Math.cos(i * 7.7) * 30);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    this.root.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffc98a, size: 0.9, fog: false })));
  }
}
