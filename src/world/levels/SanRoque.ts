import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Ambience, Surface } from '../../core/AudioManager';
import { DO, NAMES } from '../../data/content';
import type { Vec3 } from '../../player/PlayerController';
import { ready } from '../../story/steps';
import { Broom, Cloth, Paper } from '../../npc/Tool';
import { Stage } from '../Stage';
import { bumps, groundColor, lerp, nearest, rolling, smooth, type Trail } from '../Terrain';

const ROAD: Trail = [[-1, 52, 0], [1.5, 36, 0], [2, 24, 0.2], [-1, 10, 0.5], [1, -8, 1], [0, -26, 1.5], [0, -40, 2.2], [0, -60, 3]];
const LANES: Trail[] = [
  [[1.5, 38, 0], [-9, 38, 0]], [[1, 11.5, 0.5], [-7, 12, 0.6]], [[1, -10, 1.05], [-10, -13, 1.4]], [[1, -7, 1], [12, -7, 1.2], [21, -20, 1.6]], [[2, 23, 0.2], [6.5, 22, 0.25]],
];
/** Level ground for buildings: x, z, radius, height. */
const PADS: [number, number, number, number][] = [
  [-15, 38, 7, 0], [10, 22, 3.6, 0.25], [-11.5, 12, 5, 0.6], [7.2, 9.5, 3, 0.55], [-16, -13, 6.5, 1.4], [13, -6, 6, 1.2], [21, -16, 5, 1.6],
  [-12.5, 25, 4.5, 0.3], [12, 36, 4.8, 0.2], [13, -26, 4.8, 1.8], [-13, -30, 4.8, 1.9], [22, 26, 4.5, 0.6], [-25, 2, 5, 1.2], [-24, -40, 9, 2.4], [22, -42, 11, 2.3],
];
const GATE = -47;

/** The village. Everyone saw Tatay; nobody saw the same thing. */
export class SanRoque extends Stage {
  readonly id = 'san-roque' as const;
  readonly spawn = { x: -7.6, y: 0.1, z: 38, yaw: -1.4 };
  protected readonly title: [number, number, number, number, number, number] = [-5.5, 2.3, 33, 5, 1.4, 14];

  constructor(physics: RAPIER.World, scene: THREE.Scene) {
    super(physics, scene, 'tanghali');
    this.terrain({
      x: [-46, 46], z: [-64, 58], cell: 1.35,
      color: (x, z, ny, c) => {
        const paddy = Math.max(...PADS.slice(-2).map(([px, pz, r]) => 1 - smooth(r - 1.5, r, Math.hypot(x - px, z - pz))));
        groundColor(x, z, ny, c, Math.max(1 - smooth(1.7, 2.7, nearest([ROAD], x, z).d), (1 - smooth(0.6, 1.4, nearest(LANES, x, z).d)) * 0.85, 1 - smooth(4.6, 5.6, Math.hypot(x - 13, z + 6)), paddy * 0.8));
      },
    });
    this.buildings();
    this.people();
    this.nature();
    this.barrier();
    this.bake();
  }

  height(x: number, z: number): number {
    const road = nearest([ROAD], x, z);
    const lane = nearest(LANES, x, z);
    let y = road.h + (bumps(x, z) * 0.7 + (rolling(x, z) + 0.8) * 0.5 * smooth(6, 20, road.d)) * smooth(1.8, 5, road.d);
    y = lerp(lane.h, y, smooth(1, 4, Math.min(lane.d, road.d + 1)));
    for (const [px, pz, r, h] of PADS) y = lerp(h, y, smooth(r, r + 4, Math.hypot(x - px, z - pz)));
    y = lerp(road.h, y, smooth(1.2, 3.4, road.d));
    return y + 9 * smooth(33, 46, Math.abs(x)) + 7 * smooth(47, 58, z) * smooth(3, 8, road.d);
  }
  override indoors(p: Vec3): number {
    return Math.abs(p.x + 16) < 4 && Math.abs(p.z + 13) < 2.6 ? 1 : 0;
  }
  override surface(p: Vec3): Surface {
    if (p.y > this.height(p.x, p.z) + 0.1) return 'stone';
    return nearest([ROAD, ...LANES], p.x, p.z).d < 2 ? 'dirt' : 'grass';
  }
  ambience(p: Vec3): Ambience {
    return { birds: 0.6 - this.indoors(p) * 0.4, insects: p.z < -30 ? 0.12 : 0.05, village: 1 };
  }

  private buildings(): void {
    this.put('bahay', -15, 38, 90);
    this.block(-12, 0, 38, 0.3, 3, 8);
    this.examine(this.spot(-11.9, 1.3, 39.2, 0.4, 2.2, 1.4), DO.bahay, 'bahay');
    this.put('kubo', 12, 36, -90);
    this.put('bahay_bato', -12.5, 25, 90);
    this.put('bahay_kahoy', 13, -26, -90);
    this.put('kubo', -13, -30, 80);
    this.put('bahay_bato', 22, 26, -110);
    this.put('bahay_kahoy', -25, 2, 90);
    this.put('bahay_tapos', 21, -16, -90);

    const store = this.put('tindahan', 10, 22, -90);
    this.person({ asset: 'nena', name: NAMES.nena, ...flat(store.socket('tindera')), yaw: -Math.PI / 2, pose: 'work', tool: new Cloth(1, 0.28), dialogue: 'nena' });

    const hall = this.put('barangay_hall', -11.5, 12, 90);
    this.person({ asset: 'kapitan', name: NAMES.dolor, ...flat(hall.socket('mesa')), yaw: Math.PI / 2, pose: 'work', tool: new Paper('sulat'), dialogue: 'dolor' });
    const board = hall.socket('abiso');
    this.paper(this.spot(board.x, board.y, board.z, 0.2, 1.1, 1.8), 'abiso', DO.abiso);
    this.seatOn(this.put('silya', -9.6, 14.2, 100, { solid: false }), 0, 0.45, -0.02);

    const chapel = this.put('kapilya', -16, -13, 90);
    this.zone('kapilya', -14, -13, 2.4, (w) => w.think('kapilya'));
    const pew = chapel.socket('bangko');
    const floor = chapel.root.worldToLocal(pew.clone()).y;
    for (let row = 0; row < 4; row++) for (const x of [-1.6, -1, 1, 1.6]) {
      if (row === 2 && x > 0) continue; // Lola Sela's pew
      this.seatOn(chapel, x, floor, 2.4 - row * 1.15, 0.6, 180);
    }
    const seat = { ...flat(pew), yaw: -Math.PI / 2, pose: 'sit' as const, name: NAMES.sela, dialogue: 'sela' };
    this.person({ ...seat, asset: 'sela', when: (w) => !w.flag('sela-salamin') });
    this.person({ ...seat, asset: 'sela_salamin', when: (w) => w.flag('sela-salamin') });
    this.at('gasera', chapel.socket('altar'), 0, { solid: false });

    const shed = this.put('waiting_shed', 7.2, 9.5, -90);
    for (const x of [-1.1, -0.3]) this.seatOn(shed, x, 0.5, -0.48, 0.7);
    const left = this.at('salamin', shed.socket('upuan'), 60, { solid: false });
    this.item(left, 'salamin', DO.itemSalamin);
    this.zone('salamin', 7, 9.5, 2.2, (w) => w.think('sayang-salamin'), (w) => !w.has('salamin') && !w.flag('sela-salamin'));

    this.examine(this.put('tricycle', 5.2, 16, 95), DO.tricycle, 'tricycle');
    this.put('ring', 17.6, -6, -90);
    this.use(this.put('poso', -5.2, 1.5, 60), () => DO.uminom, (w) => {
      w.sound('splash');
      w.think('poso');
    });
  }

  private people(): void {
    this.person({ asset: 'berto', name: NAMES.berto, x: 4.2, z: 13.9, yaw: -1.7, dialogue: 'berto' });
    this.person({ asset: 'junjun', name: NAMES.junjun, x: 12, z: -5, yaw: -1.2, dialogue: 'junjun', speed: 1.3, route: [{ x: 12, z: -5, wait: 9, yaw: -1.2 }, { x: 15, z: -7, wait: 5, yaw: 1.5 }, { x: 13, z: -8.5, wait: 6, yaw: -2 }] });
    this.person({ asset: 'baby', name: NAMES.baby, x: -7, z: 25.5, yaw: 1.2, pose: 'sweep', tool: new Broom(), dialogue: 'baby', speed: 0.6, route: [{ x: -7, z: 25.5, wait: 12, yaw: 1.2 }, { x: -7.6, z: 28, wait: 14, yaw: 2 }, { x: -6.4, z: 23, wait: 10, yaw: 0.6 }] });
    const ball = this.put('bola', 25.4, -16.4, 0, { solid: false });
    this.item(ball, 'bola', DO.itemBola);
    this.zone('bola', 25, -16.4, 3, (w) => w.think('bola-nakita'), (w) => !w.has('bola') && !w.flag('trangka'));
    this.animal('aso', 6.5, 19.5, { range: 5, speed: 0.9, shy: 0 });
    for (const [x, z] of [[-8, 31], [-9, 30], [9, -19], [17, 32]]) this.animal('manok', x, z, { range: 2.5, speed: 0.5, shy: 1.6 });
    this.animal('kalabaw', 17, -38, { range: 0, speed: 0, shy: 0 }, 200);
  }

  private nature(): void {
    const clear = (x: number, z: number, m = 0) => nearest([ROAD], x, z).d > 3.4 + m && nearest(LANES, x, z).d > 1.8 + m && PADS.every(([px, pz, r]) => Math.hypot(x - px, z - pz) > r + 0.6 + m) && Math.abs(z - GATE) > 2;
    this.scatter.add('niyog_a', { count: 34, scale: [0.85, 1.2], gap: 4, trunk: 0.2, ok: (x, z) => clear(x, z) });
    this.scatter.add('niyog_b', { count: 26, scale: [0.85, 1.15], gap: 4, trunk: 0.2, ok: (x, z) => clear(x, z) });
    this.scatter.add('mangga', { count: 34, scale: [0.8, 1.35], gap: 5, trunk: 0.35, ok: (x, z) => clear(x, z, 2) });
    this.scatter.add('saging', { count: 44, scale: [0.7, 1.2], gap: 2.4, trunk: 0.18, ok: (x, z) => clear(x, z) });
    this.scatter.add('kawayan', { count: 22, scale: [0.9, 1.25], gap: 4, trunk: 0.5, ok: (x, z) => clear(x, z, 1) });
    this.scatter.add('bato_a', { count: 24, scale: [0.2, 0.6], gap: 1.5, hull: true, sink: 0.4, ok: (x, z) => clear(x, z) });
    this.scatter.add('halaman', { count: 130, scale: [0.6, 1.1], ok: (x, z) => clear(x, z, -1.4) });
    this.scatter.add('talahib', { count: 260, scale: [0.6, 1.1], ok: (x, z) => clear(x, z) && Math.abs(x) + Math.max(0, -z - 20) > 24 });
    this.scatter.add('damo', { count: 14000, scale: [0.7, 1.6], sink: 0.01, ok: (x, z) => Math.abs(x) < 34 && clear(x, z, -1.6) && Math.sin(x * 0.9 + z * 0.35) + Math.cos(z * 0.8 - x * 0.3) > -0.3 });
    const paddies = PADS.slice(-2);
    for (const [x, z, r, h] of paddies) this.water(x, h + 0.05, z, r * 1.42, r * 1.42);
    this.scatter.add('palay', { count: 3600, scale: [0.8, 1.2], ok: (x, z) => paddies.some(([px, pz, r]) => Math.max(Math.abs(x - px), Math.abs(z - pz)) < r * 0.7 && Math.abs(((x * 2.2) % 1 + 1) % 1 - 0.5) < 0.2) });
    // Poles and sagging wires along the road
    const tops: THREE.Vector3[] = [];
    for (const z of [46, 30, 14, -2, -18, -34]) {
      const x = 4.2 + Math.sin(z) * 0.3;
      const p = this.put('poste', x, z, 90);
      tops.push(p.root.position.clone().add(new THREE.Vector3(0, 6.3, 0)));
    }
    const wire: number[] = [];
    for (let i = 1; i < tops.length; i++) {
      for (const side of [-0.8, 0.8]) {
        for (let k = 0; k < 8; k++) {
          for (const t of [k / 8, (k + 1) / 8]) {
            const v = tops[i - 1].clone().lerp(tops[i], t);
            wire.push(v.x + side * 0.05, v.y - Math.sin(t * Math.PI) * 0.7, v.z + side);
          }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    this.root.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x33363a })));
    for (const [x, z, yaw] of [[-9.2, 33, 90], [-9.2, 43, 90], [8.4, 38, 90], [8.4, 34, 90], [7.5, -23, 90], [7.5, -29, 90], [-8.6, -32, 90], [-8.6, -28, 90]]) this.put('bakod', x, z, yaw);
    this.put('sampayan', -9, 20.5, 80);
    this.put('sampayan', 8.8, -31.5, 95);
  }

  /** The closed way to the fields. */
  private barrier(): void {
    for (let x = -14.2; x < 15; x += 2) if (Math.abs(x + 0.2) > 1.2) this.put('bakod', x, GATE);
    for (const s of [-1, 1]) this.block(s * 24, -5, GATE, 46.4, 40, 0.3);
    this.put('karatula', 2.6, GATE + 1.6, -20);
    const gate = this.put('gate', 0, GATE);
    this.put('bakod', -1.62, GATE, 0);
    this.put('bakod', 1.62, GATE, 0);
    const leaf = gate.part('door_gate');
    const shut = this.block(0, 2, GATE, 1.5, 4, 0.14);
    this.use(this.spot(0, this.height(0, GATE) + 0.7, GATE, 1.3, 1.4, 0.25), (w) => (w.flag('harang') ? null : w.flag('trangka') ? DO.trangka : DO.tingnan(NAMES.harang)), (w) => {
      if (!w.flag('trangka')) {
        w.sound('locked');
        return w.think('harang');
      }
      if (!ready.harang(w.state)) return w.think('harang-mapa');
      w.set('harang');
      w.sound('unlock');
      w.think('trangka');
    });
    this.each((w, dt) => {
      const open = w.flag('harang');
      shut.setEnabled(!open);
      leaf.rotation.y += ((open ? 1.7 : 0) - leaf.rotation.y) * (1 - Math.exp(-3 * dt));
      if (open && w.playerFeet.z < GATE - 5) w.travel('gubat');
    });
  }
}
const flat = (p: THREE.Vector3) => ({ x: p.x, y: p.y, z: p.z });
