import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Ambience, Surface } from '../../core/AudioManager';
import { DO } from '../../data/content';
import type { World } from '../../interaction/Interactable';
import type { Vec3 } from '../../player/PlayerController';
import { ready } from '../../story/steps';
import { Stage } from '../Stage';
import { bumps, groundColor, lerp, nearest, rolling, rounded, smooth, type Trail } from '../Terrain';

const WAY: Trail = rounded([[0, 60, 0], [1, 42, 1.2], [0, 26, 2], [-1, 10, 3.6], [3, -2, 5.2], [6, -9.5, 6.1]]);
const BRANCH: Trail[] = [[[0, 24, 2.1], [-9, 22, 2.2]], [[0.5, 31, 1.8], [12, 33, 2.4]], [[6, -9.5, 6.1], [15.5, -11.5, 6.2]], rounded([[4, -8, 6], [-1, -14, 6.4], [-4, -26, 8.6], [-3, -44, 13]]), [[-0.6, 12, 3.4], [9, 9, 3.6]]];
export const HIRAYA_TRAILS = [WAY, ...BRANCH];
const PADS: [number, number, number, number][] = [[-15, 22, 6, 2.2], [17.5, 33, 5, 2.4], [7, -14.5, 5.5, 6.2], [16, -14, 3, 6.2], [12, 7, 3.6, 3.6], [-9.5, 6, 3.6, 3.9]];
const STATION = { x: 7, z: -14.5 };

/** The settlement the mountain took back, and the radio station above it. */
export class Hiraya extends Stage {
  readonly id = 'hiraya' as const;
  readonly spawn = { x: 0.2, y: 0.5, z: 55, yaw: 0 };
  protected readonly title: [number, number, number, number, number, number] = [-2, 4.2, 34, 5, 7.5, -10];
  private running = false;
  private listening = false;

  constructor(physics: RAPIER.World, scene: THREE.Scene) {
    super(physics, scene, 'takipsilim');
    this.terrain({
      x: [-46, 44], z: [-52, 66], cell: 1.3,
      color: (x, z, ny, c) => {
        // Bare earth where the slope came down.
        const slide = smooth(-7, -16, x + 4 * Math.sin(z * 0.13)) * (1 - smooth(34, 46, z)) * smooth(-24, -10, z);
        groundColor(x, z, ny, c, Math.max(1 - smooth(0.7, 1.7, nearest(HIRAYA_TRAILS, x, z).d), slide * (0.55 + 0.3 * Math.sin(x * 1.1 + z * 0.7))), 0.25);
      },
    });
    this.settlement();
    this.station();
    this.nature();
    this.bake();
  }

  height(x: number, z: number): number {
    const { d, h } = nearest(HIRAYA_TRAILS, x, z);
    let y = h + bumps(x, z) * 0.8 * smooth(0.9, 3, d) + (rolling(x, z) * 0.6 + 0.4) * smooth(4, 14, d);
    y += 11 * smooth(-18, -40, x) + 9 * smooth(26, 42, x) + 6 * smooth(-20, -48, z) * smooth(5, 15, d);
    for (const [px, pz, r, ph] of PADS) y = lerp(ph, y, smooth(r, r + 4, Math.hypot(x - px, z - pz)));
    return lerp(h, y, smooth(1, 3, d));
  }
  override indoors(p: Vec3): number {
    return Math.abs(p.x - STATION.x) < 3 && Math.abs(p.z - STATION.z) < 2.3 ? 1 : 0;
  }
  override exposure(p: Vec3): number {
    return this.indoors(p) ? 1.2 : 1;
  }
  override surface(p: Vec3): Surface {
    if (p.y > this.height(p.x, p.z) + 0.08) return 'stone';
    return nearest(HIRAYA_TRAILS, p.x, p.z).d < 1.2 ? 'dirt' : 'grass';
  }
  ambience(p: Vec3): Ambience {
    const inside = this.indoors(p);
    const gen = Math.max(0, 1 - Math.hypot(p.x - 16, p.z + 14) / 22);
    return { birds: 0.12, insects: 0.14 * (1 - inside), crickets: 0.12 * (1 - inside * 0.6), hum: this.running ? 0.15 + 0.7 * gen * gen * (1 - inside * 0.6) : 0, hiss: this.listening && inside ? 0.12 : 0 };
  }

  private settlement(): void {
    this.zone('hiraya', 1, 42, 5, (w) => w.think('hiraya'));
    // The chapel stands buried to its windows.
    const chapel = this.put('kapilya_hiraya', -15, 22, 90, { y: 1.12, lean: [1.5, -1] });
    this.zone('kapilya-lubog', -10, 22, 1.8, (w) => w.think('kapilya-lubog'));
    const altar = chapel.socket('altar');
    this.item(this.at('tape', altar.clone().add(new THREE.Vector3(0.05, 0.01, 0.3)), 70, { solid: false }), 'tape-kapilya', DO.itemTape);
    this.item(this.put('galon', -17.2, 20.8, 40, { solid: false }), 'gasolina', DO.itemGasolina, (w) => !w.flag('gen-gasolina'));

    const school = this.put('paaralan', 17.5, 33, -90);
    const desk = school.socket('mesa');
    this.item(this.at('piyus', desk.clone().add(new THREE.Vector3(0, 0, 0.12)), 30, { solid: false, scale: 1.4 }), 'piyus', DO.itemPiyus, (w) => !w.flag('gen-piyus'));
    this.item(this.at('tape', desk.clone().add(new THREE.Vector3(0.05, 0, -0.25)), 100, { solid: false }), 'tape-paaralan', DO.itemTape);
    const board = school.socket('pisara');
    this.examine(this.spot(board.x, board.y, board.z, 0.2, 1.1, 3), DO.pisara, 'pisara');

    this.examine(this.put('guho', 12, 7, 20), DO.guho, 'guho');
    this.put('guho', -9.5, 6, 200);
    this.put('poso', 3.8, 20, 30);
    this.seatOn(this.put('troso', -6, 14, 40), -1.25, 0.52, 0, 1);
  }

  private station(): void {
    const s = this.put('istasyon', STATION.x, STATION.z, 0);
    this.door('istasyon', s, 'door_front');
    this.seatOn(s, 0.9, 0.68, -1, 0.34, 180);
    const deck = s.socket('deck');
    const tx = s.socket('transmitter');
    const panel = s.socket('panel');
    const mic = s.socket('mic');
    const log = this.at('tape', s.socket('logbook'), 15, { solid: false });
    this.item(log, 'tape-log', DO.itemTape);
    this.paper(this.at('sulat', s.socket('logbook').add(new THREE.Vector3(-0.28, 0.004, 0.02)), -12, { solid: false }), 'paalala', DO.paalala);
    this.examine(this.spot(mic.x, mic.y, mic.z, 0.3, 0.6, 0.35), DO.mic, 'mic');
    this.examine(this.spot(STATION.x - 2.93, 6.2 + 1.65, STATION.z - 0.2, 0.12, 1, 0.8), DO.poster, 'poster');
    this.zone('istasyon', STATION.x, STATION.z, 2.6, (w) => {
      w.set('nasa-istasyon');
      w.think('istasyon-dilim');
    });
    const light = this.lamp(s.socket('ilaw').x, s.socket('ilaw').y - 0.35, s.socket('ilaw').z, 0xffc98a, 0, 8, 0.03);
    const booth = this.lamp(s.socket('ilaw_booth').x, s.socket('ilaw_booth').y - 0.35, s.socket('ilaw_booth').z, 0xffc98a, 0, 6, 0.03);
    for (const n of ['ilaw', 'ilaw_booth']) this.at('bumbilya', s.socket(n).add(new THREE.Vector3(0, 0.12, 0)), 0, { solid: false });

    this.use(this.spot(panel.x, panel.y, panel.z, 0.2, 0.6, 0.5), (w) => (w.flag('panel') ? null : DO.panel), (w) => {
      if (w.flag('generator')) w.talk('panel');
      else {
        w.sound('click');
        w.think('panel-patay');
      }
    });
    this.use(this.spot(deck.x, deck.y, deck.z + 0.0, 0.75, 0.32, 0.25), (w) => this.deckLabel(w), (w) => this.playDeck(w));
    this.use(this.spot(tx.x, tx.y, tx.z, 0.95, 0.9, 0.25), (w) => (w.flag('tawag') ? null : w.flag('panel') && w.flag('tape-narinig') ? DO.transmitter : DO.tingnan(DO.transmitterIto)), (w) => {
      if (!w.flag('panel')) return w.think('transmitter-patay');
      if (!w.flag('tape-narinig')) return w.think('transmitter-mamaya');
      w.sound('static');
      this.sky.shift('gabi', 40);
      w.talk('tawag');
    });

    const gen = this.put('generator', 16, -14, -90);
    this.use(this.spot(gen.socket('tangke').x, 6.9, gen.socket('tangke').z, 1.0, 1.1, 1.5), (w) => {
      if (w.flag('generator')) return null;
      if (w.has('gasolina')) return DO.gasolina;
      if (w.has('piyus')) return DO.piyus;
      return DO.generator;
    }, (w) => this.generator(w));
    this.examine(this.put('antena', -0.5, -21.5, 0), DO.antena, 'antena-wala');

    const kubo = this.lamp(-2, 22, -60, 0xffb866, 0, 30);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd08a, fog: false }));
    glow.position.set(-2, 21, -51);
    this.root.add(glow);
    this.each((w) => {
      this.running = w.flag('generator');
      this.listening = w.flag('panel');
      const on = this.running && (w.flag('panel-ilaw') || w.flag('panel'));
      this.setLamp(light, on ? 9 : 0);
      this.setLamp(booth, on ? 6 : 0);
      glow.visible = w.flag('tawag');
      this.setLamp(kubo, w.flag('tawag') ? 60 : 0);
      if (w.flag('tawag')) this.sky.shift('gabi', 25);
    });
    // The way up stays shut until there is a reason to take it.
    const wall = this.block(0, -5, -27, 100, 50, 0.3);
    this.each((w) => {
      wall.setEnabled(!ready.itaas(w.state));
      const p = w.playerFeet;
      if (ready.itaas(w.state) && p.z < -36) w.travel('itaas');
    });
    this.zone('daan', -3.6, -24.5, 2.6, (w) => w.think('daan-itaas'), (w) => !ready.itaas(w.state));
  }

  private deckLabel(w: World): string | null {
    if (!w.flag('panel')) return DO.tingnan(DO.tapeDeck);
    if (w.has('tape-log') && !w.flag('tape-narinig')) return DO.deck;
    if (w.has('tape-paaralan') && !w.flag('narinig-paaralan')) return DO.deck;
    if (w.has('tape-kapilya') && !w.flag('narinig-kapilya')) return DO.deck;
    return w.has('tape-log') ? null : DO.tingnan(DO.tapeDeck);
  }
  private playDeck(w: World): void {
    if (!w.flag('panel')) return w.think('deck-patay');
    w.sound('click');
    if (w.has('tape-log') && !w.flag('tape-narinig')) w.talk('tape-log');
    else if (w.has('tape-paaralan') && !w.flag('narinig-paaralan')) w.talk('tape-paaralan');
    else if (w.has('tape-kapilya') && !w.flag('narinig-kapilya')) w.talk('tape-kapilya');
    else w.think('deck-walang-tape');
  }
  private generator(w: World): void {
    if (w.has('gasolina')) {
      w.drop('gasolina');
      w.set('gen-gasolina');
      w.sound('splash');
      if (!w.flag('gen-piyus') && !w.has('piyus')) w.think('gen-gasolina');
      return;
    }
    if (w.has('piyus')) {
      w.drop('piyus');
      w.set('gen-piyus');
      w.sound('unlock');
      if (!w.flag('gen-gasolina')) w.think('gen-piyus');
      return;
    }
    if (w.flag('gen-gasolina') && w.flag('gen-piyus')) {
      w.set('generator');
      w.sound('engine');
      w.think('gen-andar');
      return;
    }
    w.sound('locked');
    w.think(w.flag('gen-gasolina') ? 'gen-gasolina' : w.flag('gen-piyus') ? 'gen-piyus' : 'gen-kulang');
  }

  private nature(): void {
    const d = (x: number, z: number) => nearest(HIRAYA_TRAILS, x, z).d;
    const clear = (x: number, z: number, near: number) => d(x, z) > near && PADS.every(([px, pz, r]) => Math.hypot(x - px, z - pz) > r + 1.2) && Math.hypot(x + 0.5, z + 21.5) > 2.5;
    const slide = (x: number, z: number) => x < -9 && z < 40 && z > -18;
    const s = this.scatter;
    s.add('puno', { count: 70, scale: [0.6, 1], gap: 4, trunk: 0.4, ok: (x, z) => clear(x, z, 5) && !slide(x, z) });
    s.add('pako', { count: 60, scale: [0.6, 1.1], gap: 2, trunk: 0.16, ok: (x, z) => clear(x, z, 2.5) && !slide(x, z) });
    s.add('saging', { count: 24, scale: [0.7, 1.1], gap: 3, trunk: 0.18, ok: (x, z) => clear(x, z, 2.5) && !slide(x, z) });
    s.add('bato_a', { count: 60, scale: [0.25, 1.3], gap: 1.6, hull: true, sink: 0.35, ok: (x, z) => clear(x, z, 2.4) && slide(x, z) });
    s.add('bato_b', { count: 50, scale: [0.25, 1.1], gap: 1.6, hull: true, sink: 0.5, ok: (x, z) => clear(x, z, 2.4) && (slide(x, z) || x > 24) });
    s.add('talahib', { count: 700, scale: [0.6, 1.15], ok: (x, z) => clear(x, z, 1.4) && Math.sin(x * 0.5 + z * 0.2) + Math.cos(z * 0.6) > 0 });
    s.add('halaman', { count: 200, scale: [0.6, 1.2], ok: (x, z) => clear(x, z, 1.3) && !slide(x, z) });
    s.add('damo', { count: 9000, scale: [0.7, 1.7], sink: 0.01, ok: (x, z) => clear(x, z, 0.8) && d(x, z) < 22 });
  }
}
