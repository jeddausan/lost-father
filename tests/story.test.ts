import { describe, expect, it } from 'vitest';
import { newGameState, type GameState } from '../src/core/GameState';
import { lengthOf, pitch } from '../src/core/Music';
import { CHAPTERS, DO, DOCUMENTS, ITEMS, LOGS, NAMES, OBJECTIVES, THOUGHTS } from '../src/data/content';
import { DIALOGUE, SPEAKERS } from '../src/data/dialogue';
import type { World } from '../src/interaction/Interactable';
import { DialogueRun } from '../src/story/DialogueRun';
import { chapterProgress, currentStep, ready, STEPS } from '../src/story/steps';

/** The story half of the game, with no screen. Unknown ids throw, as they do in the game. */
function fake(state: GameState = newGameState()) {
  const known = (table: Record<string, unknown>, id: string) => {
    if (!table[id]) throw new Error(`Unknown id: ${id}`);
  };
  const w = {
    state,
    ended: false,
    has: (id: string) => state.inventory.includes(id),
    give: (id: string) => { known(ITEMS, id); if (!w.has(id)) state.inventory.push(id); },
    drop: (id: string) => { known(ITEMS, id); state.inventory = state.inventory.filter((x) => x !== id); },
    flag: (id: string) => !!state.flags[id],
    set: (id: string, v: boolean | number | string = true) => { state.flags[id] = v; },
    decide: (id: string, v: string) => { state.decisions[id] ??= v; },
    think: (id: string) => known(THOUGHTS, id),
    log: (id: string) => { known(LOGS, id); state.journal.push(id); },
    read: (id: string) => { known(DOCUMENTS, id); state.journal.push(id); },
    sound: () => {}, music: () => {}, notify: () => {}, talk: () => {}, travel: () => {},
    finish: () => { w.ended = true; },
  };
  return w;
}
type Fake = ReturnType<typeof fake>;
const cast = (w: Fake) => w as unknown as World;

/** Plays a conversation, answering with the choice whose text starts with one of `answers`, or the last. */
function talk(w: Fake, id: string, ...answers: string[]): string[] {
  const run = new DialogueRun(id, cast(w));
  const heard: string[] = [];
  for (let i = 0; !run.done; i++) {
    if (i > 200) throw new Error(`${id} never ends`);
    if (run.line) heard.push(`${run.line.who}: ${run.line.text}`);
    if (run.choices.length) {
      const n = run.choices.findIndex((c) => answers.some((a) => c.text.startsWith(a)));
      run.choose(n < 0 ? run.choices.length - 1 : n);
    } else run.next();
  }
  return heard;
}

describe('dialogue', () => {
  it('has a known speaker on every line and leads nowhere missing', () => {
    for (const [id, c] of Object.entries(DIALOGUE)) {
      for (const [name, t] of Object.entries(c.talks)) {
        expect(t.say.length, `${id}.${name}`).toBeGreaterThan(0);
        for (const line of t.say) expect(Object.keys(SPEAKERS), line).toContain(/^(\w+): ./.exec(line)?.[1]);
        for (const go of [t.go, ...(t.choices ?? []).map((x) => x.go)]) if (typeof go === 'string') expect(c.talks[go], `${id}.${name} -> ${go}`).toBeDefined();
      }
    }
  });
  it('ends on every path, from every starting state', () => {
    const items = ['salamin', 'bola', 'dyaket', 'tubig', 'tape-paaralan'];
    const flags = ['nena', 'berto', 'sela', 'sela-tapos', 'dolor', 'junjun', 'trangka', 'panel-ilaw', 'panel-deck', 'radyo-ayos'];
    for (const id of Object.keys(DIALOGUE)) {
      for (const setup of [[], ...items.map((i) => [i]), ...flags.map((f) => [f]), items, flags]) {
        // Try every sequence of answers, depth first.
        const paths: number[][] = [[]];
        for (let n = 0; paths.length; n++) {
          expect(n, id).toBeLessThan(400);
          const path = paths.pop()!;
          const w = fake();
          for (const s of setup) items.includes(s) ? w.give(s) : w.set(s);
          const run = new DialogueRun(id, cast(w));
          let asked = 0;
          for (let i = 0; !run.done; i++) {
            expect(i, id).toBeLessThan(200);
            if (!run.choices.length) { run.next(); continue; }
            if (asked === path.length) {
              if (path.length < 5) run.choices.forEach((_, k) => paths.push([...path, k]));
              break;
            }
            run.choose(path[asked++]);
          }
        }
      }
    }
  });
});

describe('content', () => {
  it('has words for every step, chapter and tune', () => {
    for (const steps of Object.values(STEPS)) for (const s of steps) expect(OBJECTIVES[s.id], s.id).toBeTruthy();
    expect(Object.keys(CHAPTERS)).toEqual(Object.keys(STEPS));
    expect(pitch('A4')).toBeCloseTo(440);
    expect(lengthOf('alaala')).toBeGreaterThan(20);
  });
  it('has no leftover empty text', () => {
    for (const t of Object.values(THOUGHTS)) expect(t.every((l) => l.trim())).toBe(true);
    for (const v of [...Object.values(NAMES), ...Object.values(DO)]) expect(typeof v === 'function' ? v('x') : v).toBeTruthy();
  });
});

describe('objectives', () => {
  it('move on when an optional clue is missed', () => {
    const w = fake();
    const now = (l: keyof typeof STEPS) => currentStep(w.state, l);
    w.set('tanda-2');
    expect(now('gubat')).toBe('gb-tanda');
    w.set('tulay');
    expect(now('gubat')).toBe('gb-tulay');
    w.set('sela');
    expect(now('san-roque')).toBe('sr-salamin');
    w.set('natagpuan');
    expect(now('itaas')).toBe('tk-hintay');
  });
});

describe('the whole story', () => {
  const play = (honest: boolean, tapes: boolean) => {
    const w = fake();
    const s = () => w.state;
    const step = (level: keyof typeof STEPS, id: string) => expect(currentStep(s(), level)).toBe(id);
    step('bahay', 'bahay-hanap');
    w.set('nakita-plato'); w.set('nakita-kama');
    step('bahay', 'bahay-bakas');
    w.read('sulat-tatay');
    step('bahay', 'bahay-aparador');
    w.give('programa');
    step('bahay', 'bahay-radyo');
    w.set('radyo-narinig');
    expect(ready.umalis(s())).toBe(false);
    w.give('bag'); w.give('flashlight'); w.give('dyaket');
    expect(ready.umalis(s())).toBe(true);

    const say = honest ? 'Nandoon po' : 'Wala lang';
    talk(w, 'nena', 'Pauwi'); talk(w, 'berto');
    step('san-roque', 'sr-sela');
    talk(w, 'sela');
    step('san-roque', 'sr-salamin');
    w.give('salamin');
    step('san-roque', 'sr-ibalik');
    talk(w, 'sela', 'Para po');
    expect(w.has('mapa')).toBe(true);
    talk(w, 'dolor', say); talk(w, 'junjun');
    expect(ready.harang(s())).toBe(false);
    w.give('bola'); talk(w, 'junjun', 'Manghuhuli');
    expect(ready.harang(s())).toBe(true);
    expect(!!s().decisions.sinabi).toBe(honest);

    for (const f of ['kubol', 'tanda-1', 'tanda-2', 'tanda-3', 'tulay']) w.set(f);
    w.give('lubid'); step('gubat', 'gb-kawayan');
    w.set('kawayan', 3); w.give('kawayan'); step('gubat', 'gb-tawid');
    w.drop('kawayan'); w.drop('lubid'); w.set('tawid'); step('gubat', 'gb-muhon');

    w.set('nasa-istasyon'); step('hiraya', 'hy-kuryente');
    w.set('generator');
    talk(w, 'panel', 'TRANSMITTER'); // wrong order trips everything
    expect(w.flag('panel-ilaw')).toBe(false);
    talk(w, 'panel', 'ILAW', 'DECK'); expect(w.flag('panel-deck')).toBe(true);
    talk(w, 'panel', 'TRANSMITTER'); step('hiraya', 'hy-tape');
    w.give('tape-log');
    if (tapes) { w.give('tape-paaralan'); w.give('tape-kapilya'); talk(w, 'tape-paaralan'); talk(w, 'tape-kapilya'); }
    talk(w, 'tape-log'); expect(ready.itaas(s())).toBe(false);
    talk(w, 'tawag'); expect(ready.itaas(s())).toBe(true);

    talk(w, 'tatay', '(Umupo');
    expect([w.flag('mga-ilaw'), w.flag('magdamag')]).toEqual([honest, !honest]);
    talk(w, honest ? 'dating' : 'umaga');
    expect(s().decisions.wakas).toBe(honest ? 'lahat' : 'dalawa');
    step('uwi', 'uwi-radyo');
    talk(w, 'uwi-radyo'); expect(w.flag('may-boses')).toBe(tapes);
    step('uwi', 'uwi-mesa');
    talk(w, 'hapunan'); expect(w.ended).toBe(true);
  };
  it('can be finished telling the truth', () => play(true, true));
  it('can be finished keeping it to himself', () => play(false, false));
});

describe('chapterProgress', () => {
  it('counts from the first goal to the last in every place', () => {
    const s = newGameState();
    expect(chapterProgress(s, 'bahay')).toEqual({ at: 1, of: STEPS.bahay.length });
    s.flags['nakita-plato'] = s.flags['nakita-kama'] = true;
    expect(chapterProgress(s, 'bahay').at).toBe(2);
    for (const id of Object.keys(STEPS) as (keyof typeof STEPS)[]) {
      const { at, of } = chapterProgress(newGameState(), id);
      expect(at).toBeGreaterThan(0);
      expect(at).toBeLessThanOrEqual(of);
    }
  });
});
