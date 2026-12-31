import RAPIER from '@dimforge/rapier3d-compat';
import './ui/style.css';
import { Game } from './core/Game';
import type { GameState } from './core/GameState';
import { Settings } from './core/Settings';
import { setLanguage } from './data/language';
import { T } from './data/text';
import { el } from './ui/UI';
import { loadAssets } from './world/Assets';

/** Where the page is hosted as an artifact, a new version keeps the current game. */
interface Hot {
  snapshot?: (get: () => unknown) => void;
  ready?: (start: (data: unknown) => void) => void;
  data?: unknown;
}
const hot = (window as { claude?: { hot?: Hot } }).claude?.hot;

async function boot(data: unknown): Promise<void> {
  setLanguage(new Settings().data.language);
  const root = document.querySelector<HTMLElement>('#ui')!;
  const bar = el('p', 'loading', T.loading(0, 1));
  // index.html already shows the title, so there is something to see while the game itself downloads.
  const loading = document.querySelector<HTMLElement>('#loading')!;
  loading.append(bar);
  try {
    await Promise.all([RAPIER.init(), loadAssets((done, total) => (bar.textContent = T.loading(done, total)))]);
    const game = new Game(document.querySelector<HTMLCanvasElement>('#view')!, root);
    if (import.meta.env.DEV) Object.assign(window, { game }); // for testing from the console
    game.start((data as { state?: GameState | null } | undefined)?.state);
    loading.remove();
    hot?.snapshot?.(() => ({ state: game.snapshot() }));
  } catch (e) {
    console.error(e);
    root.replaceChildren(el('div', 'layer on', el('div', 'panel small', el('h2', '', T.failed.title), el('p', '', T.failed.body))));
  }
}
if (hot?.ready) hot.ready((d) => void boot(d));
else void boot(hot?.data);
