import type { GameState } from '../core/GameState';
import { CHAPTERS, DOCUMENTS, ENDINGS, ITEMS, LOGS, OBJECTIVES } from '../data/content';
import type { LevelId } from '../world/levels';
import { LANGUAGE_NAMES, LANGUAGES, type Language } from '../data/language';
import { T } from '../data/text';
import { button, el, type Screen, type UI } from './UI';

export interface MenuItem {
  label: string;
  run: () => void;
  disabled?: boolean;
}
const menu = (items: MenuItem[]) =>
  el('nav', 'menu', ...items.map((i) => {
    const b = button(i.label, i.run);
    b.disabled = !!i.disabled;
    return b;
  }));

/** One button per language, each named in its own. */
function languages(current: Language, pick: (l: Language) => void): HTMLElement {
  const row = el('div', 'languages', ...LANGUAGES.map((l) => {
    const b = button(LANGUAGE_NAMES[l], () => l !== current && pick(l));
    b.lang = l;
    b.setAttribute('aria-pressed', String(l === current));
    return b;
  }));
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', T.settings.language);
  return row;
}

export function titleScreen(items: MenuItem[], language: Language, pick: (l: Language) => void): Screen {
  return {
    name: 'title',
    dismissable: false,
    node: el('div', 'title-card', el('h1', '', 'Lost Father'), el('p', 'tagline', T.tagline), menu(items), languages(language, pick)),
  };
}

export function pauseScreen(items: MenuItem[]): Screen {
  return { name: 'pause', node: el('div', 'panel small', el('h2', '', T.pause.title), menu(items)) };
}

export function creditsScreen(ui: UI): Screen {
  const s: Screen = { name: 'credits', node: el('div', 'panel small') };
  s.node.append(
    el('h2', '', T.title.credits),
    ...T.creditsBody.map((line) => el('p', '', line)),
    el('div', 'row', button(T.back, () => ui.pop(s))),
  );
  return s;
}

export function documentScreen(ui: UI, id: string): Screen {
  const d = DOCUMENTS[id];
  const s: Screen = { name: 'document', node: el('div', `paper ${d.kind}`) };
  if (d.kind === 'photo') s.node.append(el('div', 'print'));
  else if (d.kind === 'map') s.node.append(el('h2', '', d.title), mapDrawing());
  else s.node.append(el('h2', 'sr', d.title));
  s.node.append(...(d.kind === 'map' ? d.body.slice(1) : d.body).map((line) => el('p', '', line)), button(T.putDown, () => ui.pop(s)));
  return s;
}

/** Lola Sela's map, as she would have drawn it. */
function mapDrawing(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 300 210');
  const line = (d: string, w = 1.6, extra: Record<string, string> = {}) => {
    const p = document.createElementNS(ns, 'path');
    for (const [k, v] of Object.entries({ d, fill: 'none', stroke: '#3a4a6a', 'stroke-width': String(w), 'stroke-linecap': 'round', ...extra })) p.setAttribute(k, v);
    svg.append(p);
  };
  line('M36 190 C50 170 30 158 52 146 S92 138 88 118 S70 96 84 88', 2, { 'stroke-dasharray': '1 6' });
  line('M88 70 C80 56 104 48 98 34 S116 22 120 16', 2, { 'stroke-dasharray': '1 6' });
  line('M92 86 C130 92 170 84 206 92 M206 74 C180 58 130 62 104 44', 1.6, { 'stroke-dasharray': '1 6' });
  line('M4 82 C40 74 60 84 100 78 S180 74 220 84 S280 76 298 82 M4 88 C40 80 60 90 100 84 S180 80 220 90 S280 82 298 88', 1.2);
  line('M82 90 V70 M90 90 V70 M82 86 H90 M82 80 H90 M82 74 H90', 1.4);
  line('M24 196 l8 -8 l8 8 v10 h-16 z M60 160 h30 M58 165 h30 M62 155 h30');
  for (const [x, y] of [[50, 118], [62, 108], [108, 112], [118, 124], [44, 104]]) line(`M${x} ${y} v-8 m-6 2 l6 -10 l6 10 z`);
  line('M112 18 l8 -10 l8 10 M120 8 v-6 M130 20 h12 v-8 l-6 -5 l-6 5 z');
  const word = (t: string, x: number, y: number) => {
    const e = document.createElementNS(ns, 'text');
    for (const [k, v] of Object.entries({ x: String(x), y: String(y), fill: '#3a4a6a', 'font-size': '11', 'font-style': 'italic' })) e.setAttribute(k, v);
    e.textContent = t;
    svg.append(e);
  };
  const [roque, bukid, gubat, ilog, tulay, hiraya] = DOCUMENTS.mapa.body[0].split('. ').map((w) => w.replace('.', ''));
  word(roque, 46, 202); word(bukid, 98, 166); word(gubat, 126, 118); word(ilog, 250, 72); word(tulay, 40, 72); word(hiraya, 150, 18);
  return svg;
}

/** Black screen between chapters. */
export function cardScreen(id: LevelId): Screen {
  const c = CHAPTERS[id];
  return { name: 'card', dismissable: false, node: el('div', 'card-text', el('p', '', c.heading), el('h2', '', c.title), el('p', '', c.line)) };
}

export function endingScreen(state: GameState, leave: () => void): Screen {
  const e = state.decisions.wakas === 'lahat' ? ENDINGS.lahat : ENDINGS.dalawa;
  return {
    name: 'ending',
    dismissable: false,
    node: el('div', 'ending-text',
      el('h1', '', ENDINGS.close), el('h2', '', e.title), el('p', '', e.body), el('p', '', state.flags['may-boses'] ? ENDINGS.boses : ENDINGS.tape),
      el('p', 'small', T.playTime(Math.max(1, Math.round(state.playSeconds / 60)))),
      ...T.creditsBody.map((line) => el('p', 'small', line)), button(T.toTitle, leave)),
  };
}

export function inventoryScreen(ui: UI, state: GameState, use: (id: string) => void): Screen {
  const s: Screen = { name: 'inventory', node: el('div', 'panel') };
  s.node.append(
    el('h2', '', T.pause.pockets),
    state.inventory.length
      ? el('ul', 'items', ...state.inventory.map((id) =>
          el('li', '', el('strong', '', ITEMS[id]?.name ?? id), el('p', '', ITEMS[id]?.description ?? ''),
            ITEMS[id]?.use && !state.flags[`gamit.${id}`] ? button(ITEMS[id].use!.label, () => { ui.pop(s); use(id); }) : null,
            DOCUMENTS[id] ? button(T.reread, () => ui.push(documentScreen(ui, id))) : null)))
      : el('p', '', T.pocketsEmpty),
    el('div', 'row', button(T.back, () => ui.pop(s))),
  );
  return s;
}

export function journalScreen(ui: UI, state: GameState): Screen {
  const s: Screen = { name: 'journal', node: el('div', 'paper journal') };
  s.node.append(
    el('h2', '', T.pause.journal),
    ...(state.objective ? [el('p', 'goal', OBJECTIVES[state.objective] ?? '')] : []),
    ...(state.journal.length
      ? [...state.journal].reverse().map((id) => el('p', '', LOGS[id] ?? DOCUMENTS[id]?.journal ?? ''))
      : [el('p', '', T.journalEmpty)]),
    ...state.completedObjectives.filter((id) => OBJECTIVES[id]).slice(-4).reverse().map((id) => el('p', 'was', OBJECTIVES[id])),
    el('div', 'docs', ...state.journal.filter((id) => DOCUMENTS[id]).map((id) => button(DOCUMENTS[id].title, () => ui.push(documentScreen(ui, id))))),
    button(T.close, () => ui.pop(s)),
  );
  return s;
}
