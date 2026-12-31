import { SPEAKERS, type Speaker } from '../data/dialogue';
import { T } from '../data/text';
import type { World } from '../interaction/Interactable';
import { DialogueRun } from '../story/DialogueRun';
import { button, el, type Screen } from './UI';

/** One conversation. Interact, Space, Enter or a click goes on; numbers pick an answer. */
export class DialogueScreen implements Screen {
  readonly name = 'dialogue';
  readonly dismissable = false;
  readonly node = el('div', 'talk');
  onLine: (who: Speaker) => void = () => {};
  private run: DialogueRun;
  private opened = performance.now();
  private click = (e: MouseEvent) => {
    if (!(e.target as HTMLElement).closest?.('button')) this.next();
  };

  constructor(id: string, w: World, private keyLabel: string, private finished: () => void) {
    this.run = new DialogueRun(id, w);
    // The mouse may be captured by the game, so clicks are heard everywhere.
    addEventListener('click', this.click);
    this.draw();
  }

  get asking(): boolean {
    return this.run.choices.length > 0;
  }
  get line(): DialogueRun['line'] {
    return this.run.line;
  }
  get answers(): string[] {
    return this.run.choices.map((c) => c.text);
  }

  next(): void {
    // The press that opened the conversation must not also skip its first line.
    if (this.asking || this.run.done || performance.now() - this.opened < 150) return;
    this.run.next();
    this.after();
  }
  choose(i: number): void {
    if (!this.run.choices[i]) return;
    this.run.choose(i);
    this.after();
  }
  key(code: string): void {
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(code);
    if (n) this.choose(Number(n[1]) - 1);
    else if ((code === 'Space' || code === 'Enter') && !this.asking) this.next();
  }
  onClose(): void {
    removeEventListener('click', this.click);
  }

  private after(): void {
    this.opened = performance.now() - (this.asking ? 0 : 60);
    if (this.run.done) this.finished();
    else this.draw();
  }
  private draw(): void {
    const { line, choices } = this.run;
    if (!line) return;
    this.node.className = `talk ${line.who}`;
    this.node.replaceChildren(
      el('div', 'who', SPEAKERS[line.who]),
      el('p', 'words', line.text),
      choices.length
        ? el('div', 'answers', ...choices.map((c, i) => {
            const b = button(c.text, () => this.choose(i));
            b.prepend(el('kbd', '', String(i + 1)));
            return b;
          }))
        : el('div', 'more', T.nextHint(this.keyLabel)),
    );
    if (choices.length) queueMicrotask(() => this.node.querySelector('button')?.focus({ preventScroll: true }));
    this.onLine(line.who);
  }
}
