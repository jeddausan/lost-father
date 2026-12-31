// Browser test helpers. Load in a dev build with: await import('/tests/helpers.js')
// Waits are measured in game time, so a throttled tab gives the same results as a fast one.
// Places to look at on an object, middle first, in world space.
const points = (o) => {
  o.updateWorldMatrix(true, true);
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  o.traverse((m) => {
    if (!m.geometry) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
    ['x', 'y', 'z'].forEach((k, i) => { lo[i] = Math.min(lo[i], b.min[k]); hi[i] = Math.max(hi[i], b.max[k]); });
  });
  const at = (fx, fy, fz) => [fx, fy, fz].map((f, i) => lo[i] + (hi[i] - lo[i]) * f);
  return [at(0.5, 0.5, 0.5), ...[0.12, 0.88].flatMap((f) => [at(f, 0.5, 0.5), at(0.5, 0.5, f), at(0.5, f, 0.5)]), at(0.25, 0.4, 0.02), at(0.25, 0.4, 0.98), at(0.75, 0.4, 0.02), at(0.75, 0.4, 0.98)];
};
Object.assign(window, {
  points,
  door: (id) => item((i) => i.o?.id === id),
  frames: (n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); }),
  // While playing, step the real game loop directly; menus wait in real time.
  async wait(ms) {
    if (!game.playing) { await new Promise((r) => setTimeout(r, ms)); return; }
    for (let i = 0; i < Math.ceil((ms / 1000) * 60) && game.playing; i++) game.play(1 / 60);
  },
  item: (test) => game.level.interactables.find(test),
  key: (code, type = 'keydown') => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true })),
  async tap(code) { key(code); await wait(60); key(code, 'keyup'); await wait(80); },
  async hold(codes, ms) { codes.forEach((c) => key(c)); await wait(ms); codes.forEach((c) => key(c, 'keyup')); },
  btn(text) {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.startsWith(text));
    if (!b || b.disabled) throw new Error(`No usable button: ${text}`);
    b.click();
  },
  aim(x, y, z) {
    const c = game.view.camera.position;
    const [dx, dy, dz] = [x - c.x, y - c.y, z - c.z];
    game.view.yaw = Math.atan2(-dx, -dz);
    game.view.pitch = Math.atan2(dy, Math.hypot(dx, dz));
  },
  async put(x, y, z) { game.player.teleport({ x, y, z }); game.view.snap(game.player); await wait(250); },
  promptText() {
    const p = document.querySelector('.prompt');
    return p.classList.contains('on') ? p.querySelector('span').textContent : null;
  },
  notices: () => [...document.querySelectorAll('.notice')].map((n) => n.textContent),
  feet: () => ['x', 'y', 'z'].map((k) => +game.player.feet[k].toFixed(2)),
  async use(x, y, z) { aim(x, y, z); await wait(50); const p = promptText(); await tap('KeyE'); return p; },
  // Skip chapter cards and open notes; leaves conversations alone.
  async settle() {
    for (let i = 0; i < 60; i++) {
      const top = game.ui.top?.name;
      if (!top || top === 'dialogue' || top === 'ending') return top ?? null;
      if (top !== 'card') game.ui.pop();
      else await new Promise((r) => setTimeout(r, 150));
    }
    throw new Error(`Stuck on ${game.ui.top?.name}`);
  },
  // Read a conversation to its end; answers are matched by how they start.
  async chat(...answers) {
    const heard = [];
    for (let i = 0; game.talking; i++) {
      if (i > 120) throw new Error('Endless conversation');
      const { screen } = game.talking;
      heard.push(screen.line.text);
      if (screen.asking) {
        const n = screen.answers.findIndex((a) => answers.some((x) => a.startsWith(x)));
        key(`Digit${(n < 0 ? screen.answers.length - 1 : n) + 1}`);
      } else { screen.opened = 0; key('KeyE'); }
    }
    await settle();
    return heard;
  },
  // Walk there in a straight line through the real physics. Returns the distance left.
  async go(x, z, { near = 0.5, run = true, limit = 40 } = {}) {
    const left = () => Math.hypot(x - game.player.feet.x, z - game.player.feet.z);
    const codes = run ? ['KeyW', 'ShiftLeft'] : ['KeyW'];
    codes.forEach((c) => key(c));
    let best = left(), stuck = 0;
    const id = game.level.id;
    for (let i = 0; i < limit * 60 && left() > near; i++) {
      if (!game.playing || game.level.id !== id) break;
      game.view.yaw = Math.atan2(-(x - game.player.feet.x), -(z - game.player.feet.z));
      game.play(1 / 60);
      if (left() < best - 0.02) { best = left(); stuck = 0; } else if (++stuck > 150) break;
    }
    codes.forEach((c) => key(c, 'keyup'));
    return +left().toFixed(2);
  },
  // Everywhere Isko can walk to from a point, by flooding outward with his own body shape.
  flood(from) {
    const { physics, player, level } = game;
    const cell = 0.3, seen = new Map();
    const shape = player.collider.shape, me = player.collider;
    const down = { x: 0, y: -1, z: 0 }, flat = { x: 0, y: 0, z: 0, w: 1 };
    const ray = (origin) => ({ origin, dir: down });
    const half = player.crouched ? 0.46 : 0.71;
    const start = [Math.round(from.x / cell), Math.round(from.z / cell), from.y];
    seen.set(`${start[0]},${start[1]}`, from.y);
    const queue = [start];
    while (queue.length) {
      const [i, k, y] = queue.pop();
      for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = `${i + di},${k + dk}`;
        if (seen.has(key)) continue;
        const [x, z] = [(i + di) * cell, (k + dk) * cell];
        const hit = physics.castRay(ray({ x, y: y + 0.6, z }), 1.3, true, undefined, undefined, me);
        if (!hit) continue;
        const ground = y + 0.6 - hit.timeOfImpact;
        if (ground - y > 0.36) continue;
        if (level.inWater({ x, y: ground, z })) continue;
        let blocked = false;
        physics.intersectionsWithShape({ x, y: ground + half + 0.24, z }, flat, shape, () => { blocked = true; return false; }, undefined, undefined, me);
        if (blocked) continue;
        seen.set(key, ground);
        queue.push([i + di, k + dk, ground]);
      }
    }
    return { size: seen.size, *cells() { for (const k of seen.keys()) yield k.split(',').map((v) => v * cell); }, has: (x, z) => [0, 1, -1].some((a) => [0, 1, -1].some((b) => seen.has(`${Math.round(x / cell) + a},${Math.round(z / cell) + b}`))), at: (x, z) => seen.get(`${Math.round(x / cell)},${Math.round(z / cell)}`) };
  },
  // Every place Isko can walk or fall to from the start of this chapter, and which of them he cannot get back from.
  traps(from = game.level.spawn) {
    const { physics, player, level } = game;
    const cell = 0.4, up = 0.38, g = new Map(), back = new Map();
    const down = { x: 0, y: -1, z: 0 }, flat = { x: 0, y: 0, z: 0, w: 1 };
    const id = (i, k) => `${i},${k}`;
    const start = [Math.round(from.x / cell), Math.round(from.z / cell)];
    g.set(id(...start), from.y);
    const queue = [start];
    let wet = 0;
    while (queue.length) {
      const [i, k] = queue.pop();
      const y = g.get(id(i, k));
      for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [a, b] = [i + di, k + dk], [x, z] = [a * cell, b * cell];
        const hit = physics.castRay({ origin: { x, y: y + 0.6, z }, dir: down }, 40, true, undefined, undefined, player.collider);
        if (!hit) continue;
        const ground = y + 0.6 - hit.timeOfImpact;
        if (ground - y > up) continue;
        if (level.inWater({ x, y: ground, z })) { wet++; continue; }
        let blocked = false;
        physics.intersectionsWithShape({ x, y: ground + 0.95, z }, flat, player.collider.shape, () => { blocked = true; return false; }, undefined, undefined, player.collider);
        if (blocked) continue;
        const key = id(a, b);
        const seen = g.has(key);
        if (!seen) { g.set(key, ground); queue.push([a, b]); }
        if (Math.abs((seen ? g.get(key) : ground) - ground) < 0.5) { if (!back.has(key)) back.set(key, []); back.get(key).push(id(i, k)); }
      }
    }
    const home = new Set([id(...start)]), q = [id(...start)];
    while (q.length) for (const from of back.get(q.pop()) ?? []) if (!home.has(from)) { home.add(from); q.push(from); }
    const stuck = [...g.keys()].filter((c) => !home.has(c)).map((c) => c.split(',').map((v) => +(v * cell).toFixed(1)));
    const all = [...g.keys()].map((c) => c.split(',').map((v) => v * cell));
    const span = (n) => [Math.min(...all.map((c) => c[n])), Math.max(...all.map((c) => c[n]))].map((v) => +v.toFixed(1));
    return { places: g.size, wet, x: span(0), z: span(1), stuck: stuck.length, sample: stuck.filter((_, n) => n % Math.ceil(stuck.length / 8) === 0) };
  },
  // Stand where it can be reached, press E, read whatever opens. Returns the prompt, or throws.
  async act(match, ...answers) {
    const got = await reach(match);
    if (!got || got === 'interrupted') throw new Error(`Cannot reach "${typeof match === 'string' ? match : match.id}" (${got}) at ${feet()}`);
    await tap('KeyE');
    if (game.talking) return [got, await chat(...answers)];
    await settle();
    await wait(700);
    return got;
  },
  // Every prompt that can be reached by standing somewhere around the thing.
  async reach(match) {
    const i = typeof match === 'string' ? item((x) => x.prompt(game)?.includes(match)) : match;
    if (!i) throw new Error(`Nothing offers: ${match}`);
    const want = i.prompt(game);
    const spots = points(i.target);
    const [x, y, z] = spots[0];
    const land = flood(game.player.feet);
    const near = [...land.cells()].map(([px, pz]) => [px, pz, Math.hypot(px - x, pz - z)]).filter(([, , d]) => d < 2.5 && d > 0.35).sort((a, b) => Math.abs(a[2] - 1.05) - Math.abs(b[2] - 1.05));
    for (const [px, pz] of near) {
      const base = land.at(px, pz);
      if (base === undefined) continue;
      game.player.teleport({ x: px, y: base + 0.1, z: pz });
      game.view.snap(game.player);
      await wait(200);
      if (!game.playing) return 'interrupted';
      const f = game.player.feet;
      if (Math.hypot(f.x - px, f.z - pz) > 0.3) continue;
      game.level.root.updateMatrixWorld();
      for (const p of spots) {
        aim(...p);
        await wait(20);
        if (promptText() === want && game.interaction.focus === i) return want;
      }
    }
    return null;
  },
  async newGame() {
    btn('Bagong laro');
    await new Promise((r) => setTimeout(r, 300));
    if (document.querySelector('.layer.confirm')) btn('Bagong laro');
    await new Promise((r) => setTimeout(r, 300));
    await settle();
  },
});
