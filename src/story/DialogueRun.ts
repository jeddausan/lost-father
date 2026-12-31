import { DIALOGUE, type Choice, type Speaker } from '../data/dialogue';
import type { World } from '../interaction/Interactable';

export interface Line {
  who: Speaker;
  text: string;
}
/** Walks one conversation. Knows nothing about the screen. */
export class DialogueRun {
  line: Line | null = null;
  choices: Choice[] = [];
  done = false;
  private talk: string;
  private at = -1;

  constructor(readonly id: string, private w: World) {
    const c = DIALOGUE[id];
    if (!c) throw new Error(`Unknown dialogue: ${id}`);
    this.talk = c.start(w);
    this.next();
  }

  next(): void {
    if (this.done || this.choices.length) return;
    const t = DIALOGUE[this.id].talks[this.talk];
    if (++this.at < t.say.length) {
      const [, who, text] = /^(\w+): (.*)$/s.exec(t.say[this.at])!;
      this.line = { who: who as Speaker, text };
      // Choices appear together with the line they answer.
      if (this.at === t.say.length - 1 && t.choices) {
        this.choices = t.choices.filter((c) => c.if?.(this.w) ?? true);
      }
      return;
    }
    t.then?.(this.w);
    this.go(typeof t.go === 'function' ? t.go(this.w) : t.go);
  }

  choose(i: number): void {
    const c = this.choices[i];
    if (!c) return;
    this.choices = [];
    DIALOGUE[this.id].talks[this.talk].then?.(this.w);
    this.go(c.go);
  }

  private go(to: string | undefined): void {
    if (!to) {
      this.done = true;
      this.line = null;
      return;
    }
    this.talk = to;
    this.at = -1;
    this.next();
  }
}
