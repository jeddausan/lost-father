import { REST, type Push } from '../ui/stick';
import { isHandheld } from './device';
import { ACTIONS, type Action, type Bindings } from './Settings';

/**
 * Keyboard, mouse and touch, whichever was used last. Mouse look uses pointer lock, and falls back to
 * click-and-drag where the browser refuses the lock.
 */
export class InputManager {
  bindings!: Bindings;
  onAction: (action: Action) => void = () => {};
  onEscape: () => void = () => {};
  onLockLost: () => void = () => {};
  /** Any other key, for menus that use the keyboard their own way. */
  onKey: (code: string) => void = () => {};
  /** While true, every key goes to `capture` (used by the rebind screen). */
  capture: ((code: string) => void) | null = null;
  enabled = false;
  /** Being played with fingers. */
  touch = isHandheld();
  onTouch: () => void = () => {};
  /** The on-screen joystick. */
  push: Push = REST;

  private down = new Set<string>();
  private dx = 0;
  private dy = 0;
  private dragging = false;
  private expectUnlock = false;
  private wasLocked = false;

  constructor(private canvas: HTMLCanvasElement) {
    addEventListener('keydown', this.keydown);
    addEventListener('pointerdown', (e) => this.setTouch(e.pointerType === 'touch'), true);
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.clear());
    addEventListener('mousemove', (e) => {
      if (!this.enabled || !(this.locked || this.dragging)) return;
      // Chrome occasionally reports one huge jump right after locking.
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      this.dx += e.movementX;
      this.dy += e.movementY;
    });
    canvas.addEventListener('mousedown', () => {
      if (!this.enabled) return;
      this.dragging = true;
      if (!this.locked) this.lock();
    });
    addEventListener('mouseup', () => (this.dragging = false));
    document.addEventListener('pointerlockchange', () => {
      const lost = this.wasLocked && !this.locked;
      this.wasLocked = this.locked;
      if (lost && !this.expectUnlock) this.onLockLost();
      this.expectUnlock = false;
    });
  }

  private setTouch(on: boolean): void {
    if (on === this.touch) return;
    this.touch = on;
    this.push = REST;
    this.onTouch();
  }

  /** Turn the view, in mouse pixels. */
  turn(dx: number, dy: number): void {
    this.dx += dx;
    this.dy += dy;
  }

  get locked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  lock(): void {
    if (this.touch) return;
    // Rejected if asked too soon after Esc; the next click tries again.
    try {
      Promise.resolve(this.canvas.requestPointerLock()).catch(() => undefined);
    } catch {
      // Sandboxed pages may refuse outright; dragging still works.
    }
  }

  unlock(): void {
    if (!this.locked) return;
    this.expectUnlock = true;
    document.exitPointerLock();
  }

  clear(): void {
    this.down.clear();
    this.dx = this.dy = 0;
    this.push = REST;
    this.dragging = false;
  }

  held(action: Action): boolean {
    return this.bindings[action].some((c) => this.down.has(c) && this.usable(c));
  }

  takeLook(): { dx: number; dy: number } {
    const look = { dx: this.dx, dy: this.dy };
    this.dx = this.dy = 0;
    return look;
  }

  /**
   * Ctrl+W closes a browser tab and a page cannot stop it, so Ctrl only counts
   * in fullscreen, where the game can reserve the keyboard.
   */
  private usable(code: string): boolean {
    return !code.startsWith('Control') || !!document.fullscreenElement;
  }

  private keydown = (e: KeyboardEvent): void => {
    this.setTouch(false);
    if (this.capture) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) this.capture(e.code);
      return;
    }
    if (e.code === 'Escape') {
      if (!e.repeat) this.onEscape();
      return;
    }
    if (!e.repeat) this.onKey(e.code);
    const action = ACTIONS.find((a) => this.bindings[a].includes(e.code) && this.usable(e.code));
    if (!action) return;
    // Menus still need Tab and the arrows for keyboard navigation.
    if (this.enabled) e.preventDefault();
    if (this.enabled) this.down.add(e.code);
    if (!e.repeat) this.onAction(action);
  };
}

export async function toggleFullscreen(): Promise<void> {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
    return;
  }
  await document.documentElement.requestFullscreen();
  // Phones only; everywhere else this is refused, which is fine.
  const turn = screen.orientation as unknown as { lock?: (way: string) => Promise<void> } | undefined;
  await turn?.lock?.('landscape').catch(() => undefined);
  const kb = (navigator as { keyboard?: { lock?: (keys: string[]) => Promise<void> } }).keyboard;
  await kb?.lock?.(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyE', 'KeyJ', 'ControlLeft', 'Tab']).catch(() => undefined);
}
