import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Ambience, Surface } from '../../core/AudioManager';
import { DO, NAMES } from '../../data/content';
import { T } from '../../data/text';
import type { Vec3 } from '../../player/PlayerController';
import { currentStep, ready } from '../../story/steps';
import type { AssetName } from '../Assets';
import { Stage } from '../Stage';
import { bumps, groundColor, nearest, rolling, smooth, type Trail } from '../Terrain';

const FLOOR = 0.3;
const PATH: Trail[] = [[[-1.15, 4.6, 0], [-1.6, 7, 0], [-2.3, 11, 0], [-2.3, 16, 0]], [[-14, 16, 0], [14, 16, 0]]];

/** Isko's house and yard: the first chapter, and the last evening. */
export class Bahay extends Stage {
  readonly id;
  readonly spawn;
  protected readonly title: [number, number, number, number, number, number] = [-6.3, 1.35, 9.4, -1.2, 1.55, 0.5];
  private radio = new THREE.Vector3();
  private hissing = false;

  constructor(physics: RAPIER.World, scene: THREE.Scene, private after: boolean) {
    super(physics, scene, after ? 'takipsilim' : 'umaga');
    this.id = after ? ('uwi' as const) : ('bahay' as const);
    this.spawn = { x: 2.2, y: FLOOR + 0.02, z: 1.5, yaw: 0.9 };
    this.terrain({ x: [-26, 26], z: [-22, 26], cell: 1.1, color: (x, z, ny, c) => groundColor(x, z, ny, c, Math.max(1 - smooth(0.6, 1.3, nearest(PATH, x, z).d), 1 - smooth(0.2, 1.2, Math.max(Math.abs(x) - 4.1, Math.abs(z) - 3.2)))) });
    this.house();
    this.yard();
    if (after) this.evening();
    else this.morning();
    this.bake();
  }

  height(x: number, z: number): number {
    const house = Math.max(Math.abs(x) - 5, Math.abs(z - 1) - 5.5, 0);
    const near = Math.min(house, nearest(PATH, x, z).d);
    const r = Math.max(Math.abs(x), Math.abs(z - 2));
    return bumps(x, z) * smooth(0.6, 4, near) + rolling(x, z) * 0.4 * smooth(11, 18, r) + 5 * smooth(17, 27, r);
  }
  override indoors(p: Vec3): number {
    return Math.abs(p.x) < 4.05 && Math.abs(p.z) < 3.05 && p.y > 0.15 ? 1 : 0;
  }
  override exposure(p: Vec3): number {
    return this.indoors(p) ? 1.3 : 1;
  }
  override surface(p: Vec3): Surface {
    if (p.y > 0.12 && Math.abs(p.x) < 4.3 && p.z < 4.9 && p.z > -3.8) return 'stone';
    return nearest(PATH, p.x, p.z).d < 0.8 ? 'dirt' : 'grass';
  }
  ambience(p: Vec3): Ambience {
    const inside = this.indoors(p);
    const near = Math.max(0, 1 - Math.hypot(p.x - this.radio.x, p.z - this.radio.z) / 7);
    return { birds: this.after ? 0.15 : 0.55 - inside * 0.3, crickets: this.after ? 0.1 : 0, village: 0.5, hiss: this.hissing ? 0.15 + 0.85 * near * near : 0, fan: this.after && inside ? 0.25 : 0 };
  }

  private house(): void {
    const house = this.put('bahay', 0, 0, 0, { y: 0 });
    for (const [part, open] of [['front', undefined], ['back', undefined], ['isko', undefined], ['tatay', undefined]] as const) this.door(`${this.id}.${part}`, house, `door_${part}`, { openAngle: open });
    for (const room of ['sala', 'kusina', 'isko', 'tatay']) this.at('bumbilya', house.socket(`light_${room}`), 0, { solid: false });
    const f = { y: FLOOR };
    // Sala
    const bench = this.put('sala_bench', -3.55, 1.5, 90, f);
    for (const x of [-0.35, 0.35]) this.seatOn(bench, x, 0.417, 0.03, 0.6);
    const mesita = this.put('mesita', -2.45, 1.5, 90, f);
    this.on(mesita, 'tasa', 0.2, 0.1);
    const altar = this.put('altar', -2.9, -0.19, 0, { y: FLOOR + 1.45, solid: false });
    this.examine(altar, DO.altar, 'altar');
    const table = this.put('workbench', -0.05, 2.62, 180, f);
    const radyo = this.on(table, 'radyo', 0.3, 0);
    this.radio.copy(radyo.root.position);
    this.put('bentilador', -3.55, 2.55, 140, f);
    const cal = this.put('kalendaryo', 0.5, 1.95, -90, { y: FLOOR + 1.5, solid: false });
    const photo = this.put('litrato', 0.52, 2.55, -90, { y: FLOOR + 1.35, solid: false });
    this.paper(photo, 'litrato', DO.litrato);
    // Kusina
    const lababo = this.put('lababo', -2.6, -2.66, 0, f);
    this.at('kalan', lababo.socket('stove'), 0, { solid: false });
    this.on(lababo, 'termos', -0.65, 0.05);
    this.put('tangke', -1.35, -2.7, 0, f);
    const pingg = this.put('paminggalan', -3.68, -1.5, 90, f);
    this.cabinet('paminggalan', NAMES.paminggalan, pingg);
    this.put('kutsara_tinidor', -3.0, -0.4, 180, { y: FLOOR + 1.55, solid: false });
    const clock = this.put('orasan', -1.6, -2.93, 0, { y: FLOOR + 1.95, solid: false });
    this.examine(clock, DO.orasan, (w) => (w.flag('radyo-narinig') || this.after ? 'orasan-huli' : 'orasan'));
    const mesa = this.put('mesa', -1.7, -1.25, 0, f);
    this.meal(mesa);
    // Isko's room
    this.seatOn(this.put('papag', 3.4, 1.95, 0, f), -0.3, 0.41, 0.1, 1.2, -90);
    const desk = this.put('mesa_aral', 2.1, 0.35, 0, f);
    this.seatOn(this.put('silya', 2.1, 0.95, 195, f), 0, 0.45, -0.02);
    this.examine(this.on(desk, 'papel', -0.25, 0), DO.drowing, 'drowing');
    this.put('istante', 1.1, 2.82, 180, f);
    this.examine(this.put('trak', 2.55, 2.55, 30, { ...f, solid: false }), DO.trak, 'trak');
    this.put('tsinelas', 2.7, 1.3, 70, { ...f, solid: false });
    // Tatay's room
    const kama = this.put('kama', 3.2, -1.95, 0, f);
    this.examine(kama, DO.kama, this.after ? 'uwi-kama' : 'kama-tatay', { flag: 'nakita-kama' });
    const tokador = this.put('tokador', 1.15, -2.7, 0, f);
    this.examine(this.spot(1.15, FLOOR + 1.15, -2.7, 0.7, 0.75, 0.35), DO.tokador, 'tokador');
    for (const i of [1, 2, 3]) this.drawer(`tokador.${i}`, tokador, `drawer_${i}`, 0.25);
    const ap = this.put('aparador', 2.35, -0.34, 180, f);
    if (this.after) this.cabinet('aparador', NAMES.aparador, ap);
    else this.closet(ap, table, radyo, cal);
    this.put('walis_tambo', -0.9, -2.75, 0, { ...f, solid: false, lean: [-9, 0] });
    this.put('basahan', -1.15, 2.2, 0, { ...f, solid: false });
    this.put('timba', 0.75, -3.6, 0, { solid: false });
  }

  private meal(mesa: ReturnType<Stage['put']>): void {
    const mine = this.put('silya', -1.7, -0.62, 188, { y: FLOOR });
    // In the evening this chair is where the story ends.
    if (!this.after) this.seatOn(mine, 0, 0.45, -0.02);
    const chair = this.put('silya', -1.7, -1.9, 4, { y: FLOOR });
    this.on(mesa, 'plato', -0.12, 0.22);
    this.on(mesa, 'plato', 0.05, -0.24);
    if (this.after) this.on(mesa, 'plato', 0.42, 0);
    this.on(mesa, 'tasa', 0.25, 0.25);
    const pot = this.on(mesa, 'kaldero', -0.45, 0.02);
    if (this.after) return;
    this.on(mesa, 'takip', 0.4, -0.05);
    this.examine(this.spot(-1.7, FLOOR + 0.8, -1.25, 0.6, 0.14, 0.7), DO.plato, 'plato', { flag: 'nakita-plato', log: 'dalawang-plato' });
    this.examine(pot, DO.kaldero, 'kaldero');
    this.examine(chair, DO.silya, 'silya-tatay');
  }

  /** The morning's puzzle: note, drawer, key, aparador, programme. */
  private closet(ap: ReturnType<Stage['put']>, bench: ReturnType<Stage['put']>, radyo: ReturnType<Stage['put']>, cal: ReturnType<Stage['put']>): void {
    this.examine(cal, DO.kalendaryo, 'kalendaryo', { log: 'kalendaryo' });
    this.paper(this.on(bench, 'sulat', 0, -0.1), 'sulat-tatay', DO.sulat);
    this.item(this.on(bench, 'flashlight', -0.35, -0.02, 20), 'flashlight', DO.itemFlashlight);
    const drawer = this.drawer('workbench', bench, 'drawer');
    const key = this.at('susi', bench.socket('drawer_item'), 60, { solid: false });
    drawer.attach(key.root);
    this.item(key, 'susi-aparador', DO.itemSusi, (w) => w.flag('workbench.open'), true);

    const cab = this.cabinet('aparador', NAMES.aparador, ap, { key: 'susi-aparador', text: NAMES.aparadorLocked });
    const shelf = ap.socket('shelf');
    const list = this.at('sulat', shelf.clone().add(new THREE.Vector3(0.12, 0.17, 0.05)), 172, { solid: false, lean: [68, 0] });
    this.paper(list, 'listahan', DO.listahan, (w) => cab.isOpen(w), true);
    const card = this.at('papel', shelf.clone().add(new THREE.Vector3(-0.1, 0.13, 0.05)), 188, { solid: false, lean: [68, 0] });
    this.use(card, (w) => (cab.isOpen(w) && !w.has('programa') ? DO.basahin(DO.programa) : null), (w) => {
      w.sound('paper');
      card.root.visible = false;
      w.give('programa');
      w.read('programa');
    });
    Object.defineProperty(this.interactables[this.interactables.length - 1], 'inside', { value: true });
    const coat = this.put('dyaket', 2.62, -0.52, 180, { y: FLOOR + 1.35, solid: false, scale: 0.72 });
    this.item(coat, 'dyaket', DO.itemDyaket, (w) => cab.isOpen(w), true);
    this.item(this.put('bag', 1.45, 2.45, 200, { y: FLOOR, solid: false }), 'bag', DO.itemBag);

    let wait = 0;
    this.each((w, dt) => {
      card.root.visible = !w.has('programa');
      this.hissing = w.has('programa') && !w.flag('radyo-narinig');
      if (!this.hissing || w.flag('hudyat')) return;
      wait += dt;
      if (wait > 1.2) {
        w.set('hudyat');
        w.think('radyo-hudyat');
      }
    });
    this.use(radyo, (w) => (this.hissing && w ? DO.makinig : DO.tingnan(DO.radyo)), (w) => {
      if (!this.hissing) return w.think('radyo-sira');
      w.set('radyo-narinig');
      w.log('radyo');
      w.think('radyo-tunog');
      w.music('bahay');
    });
  }

  private yard(): void {
    for (let x = -8; x < 9.4; x += 2) {
      this.put('bakod', x, -8.6);
      if (x < -3 || x > -1) this.put('bakod', x < -3 ? x : x - 0.6, 11);
    }
    this.put('bakod', 8.8, 11);
    for (let z = -7.6; z < 11; z += 2) for (const x of [-9, 9.6]) this.put('bakod', x, z, 90);
    this.put('banga', 1.1, 4.0, 0);
    this.put('sampayan', 6.8, -1, 80);
    this.put('poso', -6.6, -4.4, 40);
    this.animal('manok', 5, 6, { range: 3, speed: 0.5, shy: 1.6 });
    this.animal('manok', 6, 7.5, { range: 3, speed: 0.5, shy: 1.6 });
    this.put('niyog_a', -7.2, 7.8, 60, { solid: false });
    this.block(-7.2, 0, 7.8, 0.4, 3, 0.4);
    this.put('mangga', 6.4, 4.4, 0, { solid: false, scale: 0.9 });
    this.block(6.4, 0, 4.4, 0.6, 3, 0.6);
    for (const [x, z, n] of [[4.9, 1.6, 'halaman'], [4.9, 2.7, 'halaman'], [-4.9, -1, 'halaman'], [-7.6, 1, 'saging'], [7.9, 8.6, 'saging'], [7.6, -6.6, 'saging']] as [number, number, AssetName][]) this.put(n, x, z, x * 50, { solid: false });
    this.examine(this.spot(4.9, 0.4, 2.1, 1.1, 0.8, 1.8), DO.halaman, 'gulay');
    const out = (x: number, z: number) => Math.abs(x) > 10.5 || z < -9.5 || z > 18.5;
    this.scatter.add('niyog_b', { count: 14, scale: [0.8, 1.15], gap: 4, trunk: 0.2, ok: out });
    this.scatter.add('mangga', { count: 16, scale: [0.8, 1.3], gap: 5, trunk: 0.35, ok: out });
    this.scatter.add('saging', { count: 18, scale: [0.8, 1.2], gap: 3, trunk: 0.2, ok: out });
    this.scatter.add('kawayan', { count: 10, scale: [0.9, 1.2], gap: 4, trunk: 0.5, ok: out });
    const open = (x: number, z: number) => Math.max(Math.abs(x) - 4.4, Math.abs(z - 0.7) - 4.4) > 0 && nearest(PATH, x, z).d > 0.8;
    this.scatter.add('damo', { count: 4200, scale: [0.7, 1.5], sink: 0.01, ok: (x, z) => open(x, z) && Math.sin(x * 0.9 + z * 0.35) + Math.cos(z * 0.8 - x * 0.3) > -0.4 });
    this.scatter.add('talahib', { count: 60, scale: [0.5, 1], ok: out });

    const gate = this.put('gate', -2.3, 11);
    gate.part('door_gate');
    this.block(-2.3, 0, 11, 1.5, 3, 0.12);
    this.use(this.spot(-2.3, 0.65, 11, 1.3, 1.3, 0.2), () => T.verbs.open(NAMES.gate), (w) => {
      if (this.after) return w.think('uwi-tricycle');
      if (ready.umalis(w.state)) {
        w.sound('door-open');
        w.travel('san-roque');
      } else w.think(currentStep(w.state, 'bahay') === 'bahay-gamit' ? 'kulang-gamit' : 'di-pa-handa');
    });
  }

  private morning(): void {
    this.lamp(-1.6, FLOOR + 1.95, -1.5, 0xffc98a, 3.2, 6);
    this.lamp(-1.9, FLOOR + 1.95, 1.3, 0xffd9a8, 1.6, 6);
    this.zone('gising', 2.2, 1.5, 3, (w) => w.think('gising'));
    this.zone('tawag', -1.7, 1, 1.8, (w) => w.think('tawag-tatay'));
    let left = 0;
    this.each((w, dt) => {
      if (w.flag('musika-bahay')) return;
      left += dt;
      if (left > 14) {
        w.set('musika-bahay');
        w.music('bahay');
      }
    });
  }

  private evening(): void {
    this.lamp(-1.6, FLOOR + 1.95, -1.5, 0xffbf78, 7, 7, 0.02);
    this.lamp(-1.9, FLOOR + 1.95, 1.3, 0xffbf78, 6, 7, 0.02);
    this.lamp(2.3, FLOOR + 1.95, 1.5, 0xffbf78, 4, 6, 0.02);
    this.put('tricycle', 2.5, 14.6, 180);
    this.zone('uwi', 2.2, 1.5, 3, (w) => w.think('uwi-gising'));
    this.person({ asset: 'tatay_pilay', name: NAMES.tatay, x: -1.7, z: -1.84, y: FLOOR + 0.44, yaw: 0, pose: 'sit', dialogue: 'uwi-tatay' });
    this.use(this.spot(this.radio.x, this.radio.y + 0.12, this.radio.z, 0.4, 0.3, 0.3), (w) => (w.flag('radyo-ayos') ? null : DO.buksanRadyo), (w) => {
      w.sound('click');
      w.talk('uwi-radyo');
    });
    this.use(this.spot(-1.7, FLOOR + 0.5, -0.62, 0.6, 1, 0.5), (w) => (w.flag('radyo-ayos') ? DO.upo : null), (w) => w.talk('hapunan'));
  }
}
