import { describe, expect, it } from 'vitest';
import { newGameState } from '../src/core/GameState';
import { SaveManager, type SaveBackend } from '../src/core/SaveManager';
import { checksum, decodeSave, encodeSave } from '../src/core/SaveSchema';
import { DEFAULT_BINDINGS, DEFAULT_SETTINGS, rebind, sanitizeSettings } from '../src/core/Settings';

class Memory implements SaveBackend {
  data = new Map<string, unknown>();
  async get(k: string) {
    return this.data.get(k);
  }
  async rotate(k: string, b: string, v: unknown, keep: boolean) {
    if (keep && this.data.has(k)) this.data.set(b, this.data.get(k));
    this.data.set(k, v);
  }
}
const pack = (o: unknown) => ({ payload: JSON.stringify(o), checksum: checksum(JSON.stringify(o)) });
const at = (playSeconds: number) => ({ ...newGameState(), playSeconds });

describe('save format', () => {
  it('round-trips', () => {
    const s = { ...at(5), player: { x: 1, y: 2, z: 3, yaw: 0.5, pitch: 0, crouched: true }, inventory: ['key'], flags: { a: true, b: 2 } };
    expect(decodeSave(encodeSave(s))).toEqual(s);
  });
  it('rejects damaged, unreadable and newer saves', () => {
    const rec = encodeSave(at(5));
    expect(decodeSave({ ...rec, payload: rec.payload.replace('5', '6') })).toBeNull();
    expect(decodeSave({ payload: '{oops', checksum: checksum('{oops') })).toBeNull();
    expect(decodeSave(undefined)).toBeNull();
    expect(decodeSave(pack({ ...at(1), version: 99 }))).toBeNull();
  });
  it('fills missing or wrong fields with safe values', () => {
    const s = decodeSave(pack({ version: 2, inventory: ['key', 7], player: { x: 1 }, flags: { ok: true, bad: {} } }))!;
    expect(s.inventory).toEqual(['key']);
    expect(s.player).toBeNull();
    expect(s.flags).toEqual({ ok: true });
    expect(s.chapter).toBe(1);
  });
  it('migrates step by step, and refuses a gap in the chain', () => {
    const steps = { 1: (o: any) => ({ ...o, journal: ['one'] }), 2: (o: any) => ({ ...o, journal: [...o.journal, 'two'] }) };
    const old = pack({ ...at(1), version: 1 });
    const out = decodeSave(old, steps, 3)!;
    expect(out.version).toBe(3);
    expect(out.journal).toEqual(['one', 'two']);
    expect(decodeSave(old, { 2: steps[2] }, 3)).toBeNull();
  });
});

describe('version 1 saves', () => {
  it('open at the start of Chapter 1, without anything from the test yard', () => {
    const s = decodeSave(pack({ ...at(90), version: 1, location: 'yard', inventory: ['susi'], flags: { x: true }, player: { x: 1, y: 2, z: 3, yaw: 0, pitch: 0, crouched: false } }))!;
    expect(s).toMatchObject({ version: 2, location: 'bahay', chapter: 1, inventory: [], player: null, playSeconds: 90 });
  });
});

describe('save slots', () => {
  it('falls back to the previous copy when the newest is damaged', async () => {
    const mem = new Memory();
    const m = new SaveManager(mem);
    await m.save('slot1', at(10));
    await m.save('slot1', at(20));
    expect((await m.read('slot1')).state?.playSeconds).toBe(20);
    mem.data.set('slot1', { payload: 'x', checksum: 'y' });
    const r = await m.read('slot1');
    expect(r.status).toBe('recovered');
    expect(r.state?.playSeconds).toBe(10);
    // Saving over the damaged copy must keep the good backup.
    await m.save('slot1', at(30));
    mem.data.set('slot1', null);
    expect((await m.read('slot1')).state?.playSeconds).toBe(10);
  });
  it('tells empty from corrupt, and keeps slots apart', async () => {
    const mem = new Memory();
    const m = new SaveManager(mem);
    mem.data.set('slot2', { nonsense: 1 });
    await m.save('slot3', at(3));
    expect((await m.list()).map((s) => s.status)).toEqual(['empty', 'empty', 'corrupt', 'ok']);
    expect((await m.latest())?.slot).toBe('slot3');
  });
  it('applies overlapping saves in order and survives a failed one', async () => {
    const mem = new Memory();
    const m = new SaveManager(mem);
    const real = mem.rotate.bind(mem);
    let calls = 0;
    mem.rotate = async (...a) => {
      if (++calls === 1) throw new Error('disk full');
      return real(...a);
    };
    const first = m.save('auto', at(1));
    const rest = [m.save('auto', at(2)), m.save('auto', at(3))];
    await expect(first).rejects.toThrow('disk full');
    await Promise.all(rest);
    expect((await m.read('auto')).state?.playSeconds).toBe(3);
  });
});

describe('settings', () => {
  it('repairs bad values', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    const s = sanitizeSettings({ fov: 500, brightness: 'x', quality: 'ultra', bindings: { run: [] } });
    expect(s.fov).toBe(95);
    expect(s.brightness).toBe(1);
    expect(s.quality).toBe('medium');
    expect(s.bindings.run).toEqual(DEFAULT_BINDINGS.run);
  });
  it('never leaves an action without a key when rebinding', () => {
    const b = rebind(DEFAULT_BINDINGS, 'interact', 'KeyF');
    expect(b.interact).toEqual(['KeyF']);
    expect(b.flashlight).toEqual(['KeyE']);
  });
});

describe('settings from before the HUD', () => {
  it('get the HUD switched on, and a key for it', () => {
    const { hud: _key, ...bindings } = DEFAULT_BINDINGS;
    const s = sanitizeSettings({ fov: 80, bindings });
    expect([s.fov, s.hud, s.stats, s.compass, s.keyHints, s.showFps]).toEqual([80, true, true, true, true, false]);
    expect(s.bindings.hud).toEqual(['KeyH']);
    expect(sanitizeSettings({ hud: false }).hud).toBe(false);
  });
});
