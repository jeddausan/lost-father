import { T } from '../data/text';
import { Stats } from './Stats';
import { el } from './UI';

export class Hud {
  readonly stats: Stats;
  private dot = el('div', 'dot');
  private key = el('kbd');
  private label = el('span');
  private prompt = el('div', 'prompt', this.key, this.label);
  private objective = el('div', 'objective');
  private notices = el('div', 'notices');
  private hint = el('div', 'hint', T.clickToLook);
  private thought = el('div', 'thought');
  private lines: string[] = [];
  private timer = 0;
  private shown = '';

  constructor(private root: HTMLElement) {
    this.notices.setAttribute('role', 'status');
    root.append(this.dot, this.prompt, this.objective, this.notices, this.thought, this.hint);
    this.thought.setAttribute('role', 'status');
    this.stats = new Stats(root);
  }

  /** previewing: behind the settings, only what they change stays up. */
  setVisible(on: boolean, previewing = false): void {
    this.root.classList.toggle('on', on || previewing);
    this.root.classList.toggle('preview', previewing);
  }
  setCrosshair(on: boolean): void {
    this.dot.hidden = !on;
  }
  setHint(on: boolean): void {
    this.hint.classList.toggle('on', on);
  }
  setPrompt(key: string, text: string | null): void {
    const next = text ? `${key}|${text}` : '';
    if (next === this.shown) return;
    this.shown = next;
    this.prompt.classList.toggle('on', !!text);
    this.dot.classList.toggle('near', !!text);
    if (text) {
      this.key.textContent = key;
      this.label.textContent = text;
    }
  }
  setObjective(text: string | null): void {
    this.objective.textContent = text ?? '';
    // Restart the fade-in so a change is noticed.
    this.objective.classList.remove('on');
    void this.objective.offsetWidth;
    this.objective.classList.toggle('on', !!text);
  }
  notify(text: string): void {
    const n = el('div', 'notice', text);
    this.notices.append(n);
    while (this.notices.children.length > 3) this.notices.firstChild!.remove();
    setTimeout(() => n.remove(), 2600 + text.length * 45);
  }
  /** Isko's thoughts, one line after another, each up long enough to read. */
  think(lines: string[]): void {
    this.lines = [...lines];
    this.timer = 0;
    this.thought.classList.remove('on');
  }
  get thinking(): boolean {
    return this.lines.length > 0 || this.timer > 0;
  }
  /** Only runs during play, so a menu never swallows a line. */
  tick(dt: number): void {
    if (this.timer > 0) {
      this.timer -= dt;
      if (this.timer < 0.35) this.thought.classList.remove('on');
      if (this.timer > 0) return;
      this.timer = 0;
    }
    const next = this.lines.shift();
    if (next === undefined) return;
    this.thought.textContent = next;
    this.thought.classList.add('on');
    this.timer = 1.6 + next.length * 0.062;
  }
  clear(): void {
    this.lines = [];
    this.timer = 0;
    this.thought.classList.remove('on');
    this.notices.replaceChildren();
    this.setPrompt('', null);
  }
}
