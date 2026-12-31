import { T } from '../data/text';

export type Child = Node | string | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...children: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c) e.append(c);
  return e;
}

export function button(label: string, onClick: () => void, cls = ''): HTMLButtonElement {
  const b = el('button', cls, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

export interface Screen {
  name: string;
  node: HTMLElement;
  /** false keeps Esc from closing it (the title screen). */
  dismissable?: boolean;
  onClose?: () => void;
}

/** A stack of full-screen panels. The game runs only while the stack is empty. */
export class UI {
  readonly hud = el('div', 'hud');
  onChange: () => void = () => {};
  private layer = el('div', 'layer');
  private stack: Screen[] = [];

  constructor(root: HTMLElement) {
    root.append(this.hud, this.layer);
  }

  get top(): Screen | undefined {
    return this.stack[this.stack.length - 1];
  }
  get open(): boolean {
    return this.stack.length > 0;
  }

  push(screen: Screen): void {
    this.stack.push(screen);
    this.show();
  }

  /** Close `screen`, or the top one. Closing something already gone does nothing. */
  pop(screen: Screen | undefined = this.top): void {
    if (!screen || !this.stack.includes(screen)) return;
    this.stack = this.stack.filter((s) => s !== screen);
    screen.onClose?.();
    this.show();
  }

  /** Swap every open screen for these at once, with no moment of play in between. */
  replace(screens: Screen[]): void {
    const old = this.stack;
    this.stack = screens;
    for (const s of old) s.onClose?.();
    this.show();
  }

  clear(): void {
    const old = this.stack;
    this.stack = [];
    for (const s of old) s.onClose?.();
    this.show();
  }

  confirm(title: string, text: string, yes: string, action: () => void): void {
    const screen: Screen = { name: 'confirm', node: el('div', 'panel small') };
    screen.node.append(
      el('h2', '', title),
      el('p', '', text),
      el('div', 'row', button(T.cancel, () => this.pop(screen)), button(yes, () => {
        this.pop(screen);
        action();
      }, 'strong')),
    );
    this.push(screen);
  }

  private show(): void {
    const top = this.top;
    this.layer.replaceChildren(...(top ? [top.node] : []));
    this.layer.className = `layer ${top ? `on ${top.name}` : ''}`;
    if (top) {
      top.node.setAttribute('role', 'dialog');
      top.node.querySelector<HTMLElement>('button:not(:disabled), input, select')?.focus({ preventScroll: true });
    } else (document.activeElement as HTMLElement | null)?.blur();
    this.onChange();
  }
}
