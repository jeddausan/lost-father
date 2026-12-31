import * as story from './content';
import { DIALOGUE, SPEAKERS } from './dialogue';
import * as enStory from './en/content';
import { SPEAKERS as EN_SPEAKERS, WORDS } from './en/dialogue';
import { TEXT } from './en/text';
import { T } from './text';

export const LANGUAGES = ['fil', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];
/** Each language in its own words, whatever is being played. */
export const LANGUAGE_NAMES: Record<Language, string> = { fil: 'Filipino', en: 'English' };

type Table = Record<string, unknown>;
const isTable = (v: unknown): v is Table => !!v && typeof v === 'object' && !Array.isArray(v);

/** Write `from` over `to`, leaving alone whatever `from` does not mention (ids, chapter numbers). */
function overlay(to: Table, from: Table): void {
  for (const [k, v] of Object.entries(from)) {
    if (isTable(v) && isTable(to[k])) overlay(to[k], v);
    else to[k] = v;
  }
}
const copy = (t: Table): Table => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, isTable(v) ? copy(v) : v]));

/** Conversations with the speaker put back in front of each English line. */
function englishTalks(): Table {
  return Object.fromEntries(Object.entries(DIALOGUE).map(([id, c]) => [id, {
    talks: Object.fromEntries(Object.entries(c.talks).map(([name, t]) => {
      const [lines, answers = []] = WORDS[id][name];
      return [name, {
        say: t.say.map((line, i) => `${line.slice(0, line.indexOf(':'))}: ${lines[i]}`),
        ...(t.choices ? { choices: t.choices.map((x, i) => ({ ...x, text: answers[i] })) } : {}),
      }];
    })),
  }]));
}

const live: Table = {
  T, DIALOGUE, SPEAKERS,
  ITEMS: story.ITEMS, DOCUMENTS: story.DOCUMENTS, LOGS: story.LOGS, OBJECTIVES: story.OBJECTIVES, THOUGHTS: story.THOUGHTS,
  CHAPTERS: story.CHAPTERS, ENDINGS: story.ENDINGS, NAMES: story.NAMES, DO: story.DO,
};
/** The tables as written are Filipino; the copy is taken before anything can change them. */
const WORDING: Record<Language, Table> = {
  fil: copy(live),
  en: { ...enStory, T: TEXT, SPEAKERS: EN_SPEAKERS, DIALOGUE: englishTalks() },
};

/** Put every table into this language, in place, so everything that already reads them follows. */
export function setLanguage(language: Language): void {
  overlay(live, WORDING[language]);
  if (typeof document !== 'undefined') document.documentElement.lang = language;
}
