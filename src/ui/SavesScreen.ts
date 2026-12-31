import type { SaveManager, SlotId, SlotInfo } from '../core/SaveManager';
import type { GameState } from '../core/GameState';
import { T } from '../data/text';
import { button, el, type Screen, type UI } from './UI';

const LABEL = T.saves.slots;

function describe(info: SlotInfo): string {
  if (info.status === 'empty') return T.saves.empty;
  if (info.status === 'corrupt') return T.saves.corrupt;
  const s = info.state!;
  const minutes = Math.floor(s.playSeconds / 60);
  const when = new Date(s.savedAt).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' });
  const note = info.status === 'recovered' ? T.saves.recovered : '';
  return T.saves.summary(s.chapter, minutes, when) + note;
}

/** One screen for both loading and saving. */
export function savesScreen(
  ui: UI, saves: SaveManager, mode: 'load' | 'save', choose: (slot: SlotId, state: GameState | null) => void,
): Screen {
  const list = el('div', 'slots', el('p', '', T.saves.reading));
  const screen: Screen = { name: 'saves', node: el('div', 'panel') };
  screen.node.append(el('h2', '', mode === 'load' ? T.saves.load : T.saves.save), list, el('div', 'row', button(T.back, () => ui.pop(screen))));
  saves.list().then(
    (infos) => {
      list.replaceChildren(
        ...infos.filter((i) => mode === 'load' || i.slot !== 'auto').map((i) => {
          const b = button('', () => {
            if (mode === 'save' && i.status !== 'empty') {
              ui.confirm(T.saves.replace(LABEL[i.slot]), describe(i), T.saves.replaceYes, () => choose(i.slot, i.state));
            } else choose(i.slot, i.state);
          }, 'slot');
          b.append(el('strong', '', LABEL[i.slot]), el('span', '', describe(i)));
          b.disabled = mode === 'load' && !i.state;
          return b;
        }),
      );
      list.querySelector<HTMLElement>('button:not(:disabled)')?.focus();
    },
    () => list.replaceChildren(el('p', '', T.saves.unreadable)),
  );
  return screen;
}
