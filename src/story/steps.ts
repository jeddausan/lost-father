import type { GameState } from '../core/GameState';
import type { LevelId } from '../world/levels';

export interface Step {
  id: string;
  done: (s: GameState) => boolean;
}
const flag = (...ids: string[]) => (s: GameState) => ids.every((id) => !!s.flags[id]);
const any = (...tests: Step['done'][]) => (s: GameState) => tests.some((t) => t(s));
const has = (...ids: string[]) => (s: GameState) => ids.every((id) => s.inventory.includes(id));
const never = () => false;

/** What Isko is trying to do. The current objective is the first step not yet done, so any order works. */
export const STEPS: Record<LevelId, Step[]> = {
  bahay: [
    { id: 'bahay-hanap', done: flag('nakita-plato', 'nakita-kama') },
    { id: 'bahay-bakas', done: (s) => s.journal.includes('sulat-tatay') },
    { id: 'bahay-aparador', done: has('programa') },
    { id: 'bahay-radyo', done: flag('radyo-narinig') },
    { id: 'bahay-gamit', done: has('bag', 'flashlight') },
    { id: 'bahay-alis', done: never },
  ],
  'san-roque': [
    { id: 'sr-tanong', done: any(flag('nena', 'berto'), flag('sela')) },
    { id: 'sr-sela', done: flag('sela') },
    { id: 'sr-salamin', done: (s) => has('salamin')(s) || flag('sela-tapos')(s) },
    { id: 'sr-ibalik', done: flag('sela-tapos') },
    { id: 'sr-daan', done: flag('trangka') },
    { id: 'sr-alis', done: never },
  ],
  gubat: [
    // Clues can be missed: getting further along settles them.
    { id: 'gb-bukid', done: any(flag('kubol'), flag('tanda-1'), flag('tanda-2'), flag('tanda-3'), flag('tulay')) },
    { id: 'gb-tanda', done: any(flag('tanda-1', 'tanda-2', 'tanda-3'), flag('tulay')) },
    { id: 'gb-tulay', done: any(has('lubid'), flag('tawid')) },
    { id: 'gb-kawayan', done: (s) => Number(s.flags.kawayan ?? 0) >= 3 },
    { id: 'gb-tawid', done: flag('tawid') },
    { id: 'gb-muhon', done: never },
  ],
  hiraya: [
    { id: 'hy-istasyon', done: flag('nasa-istasyon') },
    { id: 'hy-kuryente', done: flag('generator') },
    { id: 'hy-panel', done: flag('panel') },
    { id: 'hy-tape', done: flag('tape-narinig') },
    { id: 'hy-tawag', done: flag('tawag') },
    { id: 'hy-akyat', done: never },
  ],
  itaas: [
    { id: 'tk-akyat', done: any(flag('malapit-na'), flag('natagpuan')) },
    { id: 'tk-tatay', done: flag('natagpuan') },
    { id: 'tk-hintay', done: never },
  ],
  uwi: [
    { id: 'uwi-radyo', done: flag('radyo-ayos') },
    { id: 'uwi-mesa', done: never },
  ],
};

export function currentStep(s: GameState, level: LevelId): string {
  const list = STEPS[level];
  return (list.find((step) => !step.done(s)) ?? list[list.length - 1]).id;
}

/** How far through this place he is. */
export function chapterProgress(s: GameState, level: LevelId): { at: number; of: number } {
  const list = STEPS[level];
  return { at: list.findIndex((step) => step.id === currentStep(s, level)) + 1, of: list.length };
}

/** Can Isko leave for the next chapter? */
export const ready = {
  umalis: (s: GameState) => currentStep(s, 'bahay') === 'bahay-alis',
  harang: (s: GameState) => !!s.flags.trangka && s.inventory.includes('mapa'),
  itaas: (s: GameState) => !!s.flags.tawag,
};
