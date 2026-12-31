import { afterEach, describe, expect, it } from 'vitest';
import { sanitizeSettings } from '../src/core/Settings';
import * as story from '../src/data/content';
import { DIALOGUE, SPEAKERS } from '../src/data/dialogue';
import * as enStory from '../src/data/en/content';
import { WORDS } from '../src/data/en/dialogue';
import { TEXT } from '../src/data/en/text';
import { setLanguage } from '../src/data/language';
import { T } from '../src/data/text';

/** Every piece of wording as "path: words". Functions are called, so their words are seen too. */
function words(v: unknown, path = ''): [string, string][] {
  if (typeof v === 'string') return [[path, v]];
  if (typeof v === 'function') return [[path, String(v('1', '2', '3'))]];
  if (!v || typeof v !== 'object') return [];
  return Object.entries(v).flatMap(([k, x]) => words(x, `${path}.${k}`));
}
const paths = (v: unknown) => words(v).map(([p]) => p).sort();
/** Ids and other things that are the same in every language. */
const wording = (p: string) => !/\.(kind|thought|go)$/.test(p);
const TABLES = ['ITEMS', 'DOCUMENTS', 'LOGS', 'OBJECTIVES', 'THOUGHTS', 'CHAPTERS', 'ENDINGS', 'NAMES', 'DO'] as const;

afterEach(() => setLanguage('fil'));

describe('English', () => {
  it('has the same pieces as the Filipino, none missing and none left over', () => {
    expect(paths(TEXT)).toEqual(paths(T));
    for (const t of TABLES) expect(paths(enStory[t]), t).toEqual(paths(story[t]).filter(wording));
    for (const [p, w] of words({ TEXT, enStory })) if (!/SPEAKERS/.test(p)) expect(w.trim(), p).toBeTruthy();
  });
  it('has every line and answer of every conversation', () => {
    expect(Object.keys(WORDS)).toEqual(Object.keys(DIALOGUE));
    for (const [id, c] of Object.entries(DIALOGUE)) {
      expect(Object.keys(WORDS[id]), id).toEqual(Object.keys(c.talks));
      for (const [name, t] of Object.entries(c.talks)) {
        const [lines, answers = []] = WORDS[id][name];
        expect(lines.length, `${id}.${name}`).toBe(t.say.length);
        expect(answers.length, `${id}.${name} answers`).toBe(t.choices?.length ?? 0);
        for (const l of [...lines, ...answers]) expect(l.trim(), `${id}.${name}`).toBeTruthy();
      }
    }
  });
});

describe('setLanguage', () => {
  it('changes the words, keeps what they do, and changes back exactly', () => {
    const all = () => [words({ T, story, SPEAKERS }), JSON.stringify(DIALOGUE)];
    const before = all();
    const { start, talks } = DIALOGUE.nena;
    const { then } = talks.totoo;
    const go = talks.una.choices!.map((c) => c.go);
    setLanguage('en');
    expect([T.title.newGame, T.verbs.open(T.door), story.DO.tingnan(story.DO.kama)]).toEqual(['New game', 'Open the door', 'Look at Tatay’s bed']);
    expect(story.ITEMS.tinapay.use).toEqual({ label: 'Eat one', thought: 'kain-tinapay' });
    expect(story.CHAPTERS.gubat).toMatchObject({ chapter: 3, title: 'Beyond the Forest' });
    expect(DIALOGUE.nena.talks.una.say[1]).toBe('isko: Aling Nena, have you seen Tatay?');
    expect([DIALOGUE.nena.start, DIALOGUE.nena.talks.totoo.then, DIALOGUE.nena.talks.una.choices!.map((c) => c.go)]).toEqual([start, then, go]);
    expect(DIALOGUE.nena.talks.ulit.choices![0].if).toBeTypeOf('function');
    setLanguage('fil');
    expect(all()).toEqual(before);
  });
  it('is Filipino unless the player says otherwise', () => {
    expect(sanitizeSettings({}).language).toBe('fil');
    expect(sanitizeSettings({ language: 'en' }).language).toBe('en');
    expect(sanitizeSettings({ language: 'xx' }).language).toBe('fil');
  });
});
