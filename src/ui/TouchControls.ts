import type { InputManager } from '../core/InputManager';
import type { Action } from '../core/Settings';
import { T } from '../data/text';
import { button, el } from './UI';
import { RADIUS, REST, stickPush } from './stick';

type Key = 'interact' | 'crouch' | 'sit' | 'flashlight' | 'view' | 'inventory' | 'journal' | 'pause';
/** Line drawings on a 24 by 24 grid. */
const ICONS: Record<Key, string> = {
  interact: 'M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-7a1.5 1.5 0 0 1 3 0v7m0-5.5a1.5 1.5 0 0 1 3 0V12m0-3.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-2c-2.5 0-4-1-5.5-3.5L4 13.5a1.6 1.6 0 0 1 2.7-1.7L8 13',
  crouch: 'M6 6l6 6 6-6M6 13l6 6 6-6',
  sit: 'M7 3v18M7 13h10v8M7 8h2',
  flashlight: 'M8 3h8v4l-2 3v11h-4V10L8 7zM8 7h8M12 13v2',
  view: 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  inventory: 'M6 9h12l1 11H5zM9 9V7a3 3 0 0 1 6 0v2',
  journal: 'M6 3h12v18H6zM9 3v18M12 8h3M12 12h3',
  pause: 'M9 5v14M15 5v14',
};
/** A finger moves fewer pixels than a mouse does for the same turn. */
const LOOK = 2.6;

/** What the buttons show, asked every frame. */
export interface TouchView {
  prompt: boolean;
  crouched: boolean;
  sitting: boolean;
  lit: boolean;
  flashlight: boolean;
}

/** Joystick under the left thumb, looking under the right, and buttons. Only on screen during play. */
export class TouchControls {
  private layer = el('div', 'touch');
  private knob = el('i');
  private base = el('div', 'stick', this.knob);
  private turn = el('div', 'turn');
  private buttons = {} as Record<Key, HTMLElement>;
  private thumb: { id: number; x: number; y: number } | null = null;
  private eye: { id: number; x: number; y: number } | null = null;
  private shown = '';

  constructor(root: HTMLElement, hud: HTMLElement, private input: InputManager, private act: (a: Action) => void, private pause: () => void) {
    hud.after(this.layer);
    root.append(this.turn);
    // Stops the click that would otherwise follow and answer whatever the touch just opened.
    this.layer.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    this.layer.addEventListener('contextmenu', (e) => e.preventDefault());
    this.layer.addEventListener('pointerdown', (e) => this.down(e));
    addEventListener('pointermove', (e) => this.move(e));
    for (const end of ['pointerup', 'pointercancel'] as const) addEventListener(end, (e) => this.up(e));
    addEventListener('blur', () => this.release());
    this.relabel();
  }

  /** Say everything again, in the language now chosen. */
  relabel(): void {
    const { keys } = T.hud;
    const names: Record<Key, string> = { ...keys, interact: T.touch.use, pause: T.touch.pause };
    const make = (key: Key) => {
      const b = el('div', `tap ${key}`);
      b.innerHTML = `<b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[key]}"/></svg></b>`;
      b.append(el('span', '', names[key]));
      b.setAttribute('role', 'button');
      b.setAttribute('aria-label', names[key]);
      b.dataset.key = key;
      this.buttons[key] = b;
      return b;
    };
    this.layer.replaceChildren(
      this.base,
      el('div', 'taps top', make('view'), make('inventory'), make('journal'), make('pause')),
      el('div', 'taps side', make('flashlight'), make('sit'), make('crouch'), make('interact')),
    );
    this.turn.replaceChildren(el('p', '', T.touch.turn), button(T.touch.turnAnyway, () => this.turn.classList.add('skip'), 'key'));
    this.shown = '';
  }

  setVisible(on: boolean): void {
    this.layer.classList.toggle('on', on);
    if (!on) this.release();
  }

  show(v: TouchView): void {
    const next = JSON.stringify(v);
    if (next === this.shown) return;
    this.shown = next;
    const { interact, crouch, sit, flashlight } = this.buttons;
    interact.classList.toggle('ready', v.prompt);
    crouch.classList.toggle('held', v.crouched);
    sit.classList.toggle('held', v.sitting);
    flashlight.classList.toggle('held', v.lit);
    flashlight.hidden = !v.flashlight;
  }

  private down(e: PointerEvent): void {
    const key = (e.target as Element).closest<HTMLElement>('.tap')?.dataset.key as Key | undefined;
    if (key) {
      this.buttons[key].classList.add('down');
      if (key === 'pause') this.pause();
      else this.act(key);
      return;
    }
    if (e.clientX < innerWidth * 0.45) {
      if (this.thumb) return;
      this.thumb = { id: e.pointerId, x: e.clientX, y: e.clientY };
      this.base.style.translate = `${e.clientX}px ${e.clientY}px`;
      this.base.classList.add('held');
    } else this.eye ??= { id: e.pointerId, x: e.clientX, y: e.clientY };
  }
  private move(e: PointerEvent): void {
    if (e.pointerId === this.thumb?.id) {
      const [dx, dy] = [e.clientX - this.thumb.x, e.clientY - this.thumb.y];
      this.input.push = stickPush(dx, dy);
      const k = Math.min(1, (RADIUS * 1.3) / (Math.hypot(dx, dy) || 1));
      this.knob.style.translate = `${dx * k}px ${dy * k}px`;
      this.base.classList.toggle('run', this.input.push.run);
    } else if (this.eye && e.pointerId === this.eye.id) {
      this.input.turn((e.clientX - this.eye.x) * LOOK, (e.clientY - this.eye.y) * LOOK);
      Object.assign(this.eye, { x: e.clientX, y: e.clientY });
    }
  }
  private up(e: PointerEvent): void {
    for (const b of Object.values(this.buttons)) b.classList.remove('down');
    if (e.pointerId === this.eye?.id) this.eye = null;
    if (e.pointerId === this.thumb?.id) this.letGo();
  }
  private letGo(): void {
    this.thumb = null;
    this.input.push = REST;
    this.base.classList.remove('held', 'run');
    this.base.style.translate = this.knob.style.translate = '';
  }
  private release(): void {
    this.eye = null;
    this.letGo();
    for (const b of Object.values(this.buttons)) b.classList.remove('down');
  }
}
