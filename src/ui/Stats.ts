import type { SettingsData } from '../core/Settings';
import { T } from '../data/text';
import { el } from './UI';

/** What the extra corners of the screen show. Rebuilt a few times a second by the game. */
export interface StatsView {
  rows: [label: string, value: string][];
  doing: string;
  /** 1 is rested, 0 is out of breath. */
  breath: number;
  keys: [key: string, label: string][];
}

const PER_DEGREE = 0.1; // rem of compass strip for each degree turned
const TURN = 360 * PER_DEGREE;

/** Compass, chapter stats, how Isko is doing, and the keys. */
export class Stats {
  private strip = el('div', 'strip');
  private compass = el('div', 'compass', this.strip);
  private rows = el('dl');
  private fps = el('div', 'fps');
  private panel = el('div', 'stats', this.rows, this.fps);
  private doing = el('span');
  private bar = el('i');
  private status = el('div', 'status', this.doing, el('span', 'breath', T.hud.breath, el('b', '', this.bar)));
  private keys = el('div', 'keys');
  private shown = '';
  private frames = 0;
  private since = 0;

  constructor(root: HTMLElement) {
    // Three turns side by side, so the ends are never seen.
    for (let turn = -1; turn <= 1; turn++) {
      for (let d = 0; d < 360; d += 15) {
        const mark = el('span', d % 90 ? (d % 45 ? 'tick' : 'tick half') : 'point', d % 90 ? '' : T.hud.points[d / 90]);
        mark.style.left = `${turn * TURN + d * PER_DEGREE}rem`;
        this.strip.append(mark);
      }
    }
    this.compass.setAttribute('aria-hidden', 'true');
    root.append(this.compass, this.panel, this.status, this.keys);
  }

  apply(s: SettingsData): void {
    this.compass.hidden = !s.hud || !s.compass;
    this.status.hidden = !s.hud || !s.stats;
    this.rows.hidden = !s.stats;
    this.fps.hidden = !s.showFps;
    this.panel.hidden = !s.hud || (!s.stats && !s.showFps);
    this.keys.hidden = !s.hud || !s.keyHints;
  }

  /** Every frame. yaw is the view's: 0 faces north and it grows to the left. */
  turn(yaw: number, seconds: number): void {
    const bearing = ((((-yaw * 180) / Math.PI) % 360) + 360) % 360;
    this.strip.style.transform = `translateX(${(-bearing * PER_DEGREE).toFixed(3)}rem)`;
    this.frames++;
    this.since += seconds;
    if (this.since < 0.5) return;
    this.fps.textContent = `${Math.round(this.frames / this.since)} FPS`;
    this.frames = this.since = 0;
  }

  show(v: StatsView): void {
    this.bar.style.width = `${Math.round(v.breath * 100)}%`;
    this.bar.classList.toggle('low', v.breath < 0.4);
    const next = JSON.stringify([v.rows, v.doing, v.keys]);
    if (next === this.shown) return;
    this.shown = next;
    this.doing.textContent = v.doing;
    this.rows.replaceChildren(...v.rows.map(([k, x]) => el('div', '', el('dt', '', k), el('dd', '', x))));
    this.keys.replaceChildren(...v.keys.map(([k, x]) => el('span', '', el('kbd', '', k), x)));
  }
}
