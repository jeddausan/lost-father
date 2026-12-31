import { isHandheld } from './device';
import { LANGUAGES, type Language } from '../data/language';

export const ACTIONS = [
  'forward', 'back', 'left', 'right', 'run', 'crouch',
  'interact', 'flashlight', 'sit', 'view', 'inventory', 'journal', 'hud',
] as const;
export type Action = (typeof ACTIONS)[number];
export type Bindings = Record<Action, string[]>;
export type Quality = 'low' | 'medium' | 'high';

export interface SettingsData {
  language: Language;
  mouseSensitivity: number;
  invertY: boolean;
  fov: number;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  quality: Quality;
  resolutionScale: number;
  brightness: number;
  motionBlur: boolean;
  filmGrain: number;
  vignette: number;
  fisheye: number;
  cameraShake: number;
  toggleCrouch: boolean;
  toggleRun: boolean;
  textScale: number;
  crosshair: boolean;
  /** Seen from behind instead of through his eyes. */
  thirdPerson: boolean;
  /** The extra corners of the screen as a whole, then each of them. */
  hud: boolean;
  stats: boolean;
  compass: boolean;
  keyHints: boolean;
  showFps: boolean;
  bindings: Bindings;
}

export const DEFAULT_BINDINGS: Bindings = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  run: ['ShiftLeft', 'ShiftRight'],
  crouch: ['KeyC', 'ControlLeft'],
  interact: ['KeyE'],
  flashlight: ['KeyF'],
  sit: ['KeyX'],
  view: ['KeyV'],
  inventory: ['Tab', 'KeyI'],
  journal: ['KeyJ'],
  hud: ['KeyH'],
};

export const DEFAULT_SETTINGS: SettingsData = {
  language: 'fil',
  mouseSensitivity: 1,
  invertY: false,
  fov: 72,
  masterVolume: 0.8,
  musicVolume: 0.7,
  sfxVolume: 0.9,
  quality: 'medium',
  resolutionScale: 1,
  brightness: 1,
  motionBlur: false,
  filmGrain: 0.35,
  vignette: 0.5,
  fisheye: 0.4,
  cameraShake: 0.7,
  toggleCrouch: false,
  toggleRun: false,
  textScale: 1,
  crosshair: true,
  thirdPerson: false,
  hud: true,
  stats: true,
  compass: true,
  keyHints: true,
  showFps: false,
  bindings: DEFAULT_BINDINGS,
};

/** Phones start with the light graphics; anyone can turn them up. */
export function defaultSettings(handheld: boolean): SettingsData {
  return { ...structuredClone(DEFAULT_SETTINGS), ...(handheld ? { quality: 'low' as const, cameraShake: 0.4 } : {}) };
}

/** Allowed ranges. The settings screen builds its sliders from these too. */
export const RANGES = {
  mouseSensitivity: [0.2, 3],
  fov: [55, 95],
  masterVolume: [0, 1],
  musicVolume: [0, 1],
  sfxVolume: [0, 1],
  resolutionScale: [0.5, 1],
  brightness: [0.6, 1.8],
  filmGrain: [0, 1],
  vignette: [0, 1],
  fisheye: [0, 1],
  cameraShake: [0, 1],
  textScale: [0.9, 1.5],
} as const;
export type RangeKey = keyof typeof RANGES;

const KEY = 'lost-father.settings';

/** Turn anything (old, partial, damaged) into valid settings. */
export function sanitizeSettings(raw: unknown, defaults: SettingsData = DEFAULT_SETTINGS): SettingsData {
  const out: SettingsData = structuredClone(defaults);
  if (!raw || typeof raw !== 'object') return out;
  const src = raw as Record<string, unknown>;
  for (const key of Object.keys(RANGES) as RangeKey[]) {
    const v = src[key];
    const [min, max] = RANGES[key];
    if (typeof v === 'number' && Number.isFinite(v)) out[key] = Math.min(max, Math.max(min, v));
  }
  for (const key of ['invertY', 'motionBlur', 'toggleCrouch', 'toggleRun', 'crosshair', 'thirdPerson', 'hud', 'stats', 'compass', 'keyHints', 'showFps'] as const) {
    if (typeof src[key] === 'boolean') out[key] = src[key] as boolean;
  }
  if (LANGUAGES.includes(src.language as Language)) out.language = src.language as Language;
  if (src.quality === 'low' || src.quality === 'medium' || src.quality === 'high') out.quality = src.quality;
  if (src.bindings && typeof src.bindings === 'object') {
    const b = src.bindings as Record<string, unknown>;
    for (const a of ACTIONS) {
      const codes = b[a];
      if (Array.isArray(codes) && codes.length && codes.every((c) => typeof c === 'string')) out.bindings[a] = codes;
    }
  }
  return out;
}

/**
 * Give `code` to `action`. If another action owned the key it loses it, and if
 * that would leave the other action with no key it receives the old one instead.
 */
export function rebind(bindings: Bindings, action: Action, code: string): Bindings {
  const next = structuredClone(bindings);
  const previous = next[action];
  for (const other of ACTIONS) {
    if (other === action || !next[other].includes(code)) continue;
    next[other] = next[other].filter((c) => c !== code);
    if (!next[other].length) next[other] = [previous.find((c) => c !== code) ?? DEFAULT_BINDINGS[other][0]];
  }
  next[action] = [code];
  return next;
}

export class Settings {
  data: SettingsData;
  private defaults = defaultSettings(isHandheld());
  private listeners = new Set<(s: SettingsData) => void>();

  constructor() {
    let raw: unknown = null;
    try {
      raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    } catch {
      raw = null; // unreadable preferences fall back to defaults
    }
    this.data = sanitizeSettings(raw, this.defaults);
  }

  update(patch: Partial<SettingsData>): void {
    this.data = sanitizeSettings({ ...this.data, ...patch });
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch (e) {
      console.warn('Preferences could not be stored', e);
    }
    for (const l of this.listeners) l(this.data);
  }

  /** Everything but the language, which is not something to be put right. */
  reset(): void {
    this.update({ ...structuredClone(this.defaults), language: this.data.language });
  }

  subscribe(fn: (s: SettingsData) => void): void {
    this.listeners.add(fn);
    fn(this.data);
  }
}
