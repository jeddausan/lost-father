// Plays the whole story through the real game. Dev build only, from the title screen:
//   await import('/tests/helpers.js'); const { PLAY } = await import('/tests/play.js'); await PLAY.bahay();
// Each chapter returns what happened, or throws at the first thing a player could not do.
const id = (name) => item((i) => i.id === name);
const at = () => game.state.objective;
function want(step) { if (at() !== step) throw new Error(`Expected objective ${step}, got ${at()}`); }
async function walk(points, o) {
  for (const [x, z, near] of points) {
    const close = near ?? o?.near ?? 0.6;
    const left = await go(x, z, { ...o, near: close });
    if (left > close + 0.05 && game.playing) throw new Error(`Stopped ${left} m short of ${x},${z} at ${feet()}`);
  }
  return feet();
}
async function arrive(level) {
  for (let i = 0; i < 80 && game.level.id !== level; i++) await new Promise((r) => setTimeout(r, 100));
  await settle();
  if (game.level.id !== level) throw new Error(`Expected to be in ${level}`);
  await wait(500);
}
export const PLAY = {
  async bahay() {
    want('bahay-hanap');
    await act(door('bahay.isko')); await act(door('bahay.tatay')); await act('mga plato'); await act('kama ni Tatay'); want('bahay-bakas');
    await act('Basahin ang sulat'); want('bahay-aparador');
    await act(id('workbench')); await act('Kunin ang susi');
    await act(id('aparador')); await act(id('aparador'));
    await act('Kunin ang jacket'); await act('listahan'); await act('programa'); want('bahay-radyo');
    await wait(2000); await act('Makinig'); want('bahay-gamit');
    await act('Kunin ang bag'); await act('Kunin ang flashlight'); want('bahay-alis');
    await act(door('bahay.front'));
    await put(-0.95, 0.35, 1.2); await walk([[-0.95, 1.8], [-1.15, 3.6], [-1.15, 5], [-2.3, 9.6]]);
    await act('Buksan ang gate');
    await arrive('san-roque');
    return [game.state.inventory, game.state.journal];
  },
  async sanRoque({ honest = true } = {}) {
    const told = honest ? 'Hindi pa po. Mag-isa' : 'Pauwi';
    want('sr-tanong');
    await walk([[1.5, 37], [2, 24], [5.6, 22.4]]);
    await act('Aling Nena', told); await act('Mang Berto'); want('sr-sela');
    await walk([[1, 12], [0.2, 0], [0.6, -10], [-9, -12.6], [-13, -13]]);
    await act('Lola Sela'); want('sr-salamin');
    await put(-10, 0, -13); await walk([[0.6, -9.5], [-1, 9.5], [4.6, 9.5]]);
    await act('Kunin ang salamin'); want('sr-ibalik');
    await act('Lola Sela', honest ? 'Nandoon' : 'Para po'); want('sr-daan');
    if (honest) await act('Kapitan', 'Nandoon'); else await act('Kapitan', 'Wala lang');
    await act('Basahin ang abiso');
    await put(1, 1.2, -7); await walk([[12, -7.4], [18, -12], [24.4, -11.2], [26, -15]]);
    await act('Kunin ang bola'); await act('Junjun', honest ? 'Nasa itaas' : 'Manghuhuli'); want('sr-alis');
    await put(0.6, 1.4, -14); await walk([[0, -26], [0, -40], [0, -45.6]]);
    await act('Iangat'); await wait(1500);
    await put(0, 2.8, -45.5); await go(0, -56, { near: 1 });
    await arrive('gubat');
    return [game.state.inventory, game.state.decisions];
  },
  async gubat() {
    want('gb-bukid');
    await walk([[3, 86], [-2, 76], [-5, 66], [-5, 62.6], [-10.4, 61.6]]);
    await act('mga bakas'); want('gb-tanda');
    await put(-5, 4.5, 62); await walk([[-4, 56], [0, 42], [9, 29]]);
    for (const cloth of game.level.interactables.filter((i) => i.prompt(game) === 'Tingnan ang tela')) await act(cloth);
    want('gb-tulay');
    await put(9, 9.2, 28); await walk([[4, 13], [-8, 1], [-4, -12], [-4, -17.5]]);
    await wait(500); await act('Kalagin'); want('gb-kawayan');
    await put(-4, 12.2, -17); await walk([[10, -15], [16, -15]]);
    await act('Kumuha ng kawayan'); await put(17, 11.2, -15.4); await walk([[26, -16.5]]);
    await act('Kumuha ng kawayan'); await put(28, 9.8, -16.8); await walk([[35, -18.6]]);
    await act('Kumuha ng kawayan'); want('gb-tawid');
    await put(37, 8.6, -20); await walk([[39.6, -21.6]]);
    await act('Ilatag'); want('gb-muhon');
    await put(39.6, 8.2, -21); await walk([[39.6, -31]], { run: false });
    await walk([[36, -40], [24, -48], [10, -54], [-2, -62], [-4, -74]]);
    await go(0, -98, { near: 1 });
    await arrive('hiraya');
    return [game.state.inventory, game.state.journal.length];
  },
  async hiraya({ tapes = true } = {}) {
    want('hy-istasyon');
    await walk([[1, 42], [0, 26], [-9, 22]]);
    await go(-13, 22, { near: 1 });
    await act('Kunin ang galon'); if (tapes) await act('Kunin ang tape');
    await put(0, 2.3, 27); await walk([[0.5, 31], [12, 33]]); await go(15, 33, { near: 1 });
    await act('piyus'); if (tapes) await act('Kunin ang tape');
    await act('Tingnan ang pisara');
    await put(0, 2.3, 26); await walk([[-1, 10], [3, -2], [6, -9.5]]);
    await act(door('istasyon')); await go(7, -13, { near: 0.8 }); await wait(300); want('hy-kuryente');
    await act('Basahin ang paalala'); await act(item((i) => i.itemId === 'tape-log'));
    await put(6, 6.5, -9.5); await walk([[14, -11.4]]);
    await act('Lagyan ng gasolina'); await act('Palitan ang piyus'); await act('Paandarin'); want('hy-panel');
    await act('Buksan ang panel', 'DECK'); await act('Buksan ang panel', 'ILAW', 'DECK', 'TRANSMITTER'); want('hy-tape');
    for (let i = 0; i < (tapes ? 3 : 1); i++) await act('Patugtugin'); want('hy-tawag');
    await act('Tumawag'); want('hy-akyat');
    await put(4, 6.4, -8); await walk([[-1, -14], [-4, -26]]); await go(-3, -44, { near: 1 });
    await arrive('itaas');
    return [game.state.inventory, game.state.journal.length];
  },
  async itaas({ honest = true } = {}) {
    want('tk-akyat');
    await walk([[2, 40], [9, 30], [-5, 20], [8, 9], [-3, -1], [2, -12], [0, -21]], { near: 0.9 });
    want('tk-tatay');
    const heard = await act('Tumabi', '(Umupo'); want('tk-hintay');
    for (let i = 0; i < 60 && !game.talking && game.level.id === 'itaas'; i++) await wait(1000);
    if (!game.talking) throw new Error('Nobody came');
    heard.push(await chat());
    await wait(100);
    await arrive('uwi');
    if (game.state.decisions.wakas !== (honest ? 'lahat' : 'dalawa')) throw new Error('Wrong ending');
    return heard;
  },
  async uwi() {
    want('uwi-radyo');
    await act(door('uwi.isko')); await act('Kausapin si Tatay'); await act('Buksan ang radyo'); want('uwi-mesa');
    await act('Umupo sa mesa');
    await new Promise((r) => setTimeout(r, 400));
    if (game.ui.top?.name !== 'ending') throw new Error(`No ending screen: ${game.ui.top?.name}`);
    return document.querySelector('.ending-text').innerText;
  },
};

const KIT = ['dyaket', 'programa', 'bag', 'flashlight', 'tinapay', 'tubig', 'mapa'];
const ALL = { gubat: { inventory: KIT }, 'san-roque': { inventory: KIT.slice(0, 4) }, hiraya: { inventory: KIT, flags: { tawid: true } }, itaas: { inventory: [...KIT, 'tape-log', 'tape-paaralan', 'tape-kapilya'], flags: { tawag: true } }, uwi: { inventory: [...KIT, 'tape-log', 'tape-paaralan', 'tape-kapilya'] } };
/** Start a chapter directly, carrying what a player would have by then. */
export async function jump(level, extra = {}) {
  if (!game.inGame) await newGame();
  const s = structuredClone(game.state);
  game.begin({ ...s, player: null, objective: null, completedObjectives: [], journal: [], decisions: {}, flags: {}, ...ALL[level], ...extra, location: level });
  await settle();
  await wait(300);
}
/** Look from one place to another, for screenshots. */
export async function look(x, z, tx, ty, tz, y = null) {
  await put(x, y ?? game.level.height(x, z) + 0.1, z);
  aim(tx, ty, tz);
  await wait(120);
}

/** The whole game from the title screen. In two halves, because one browser call is limited to 45 seconds. */
export async function first(honest) {
  await newGame();
  await PLAY.bahay();
  await PLAY.sanRoque({ honest });
  return [game.level.id, game.state.decisions];
}
export async function rest(honest, tapes) {
  await PLAY.gubat();
  await PLAY.hiraya({ tapes });
  await PLAY.itaas({ honest });
  return PLAY.uwi();
}
