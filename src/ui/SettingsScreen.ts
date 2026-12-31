import { toggleFullscreen, type InputManager } from '../core/InputManager';
import { ACTIONS, RANGES, rebind, type Quality, type RangeKey, type Settings, type SettingsData } from '../core/Settings';
import { LANGUAGE_NAMES, LANGUAGES, type Language } from '../data/language';
import { T } from '../data/text';
import { keyName } from './keys';
import { button, el, type Screen, type UI } from './UI';

type ToggleKey = { [K in keyof SettingsData]: SettingsData[K] extends boolean ? K : never }[keyof SettingsData];

const S = T.settings;
const ACTION_NAMES = S.actions;
const percent = (v: number) => `${Math.round(v * 100)}%`;

export function settingsScreen(ui: UI, settings: Settings, input: InputManager): Screen {
  const node = el('div', 'panel wide');
  const body = el('div', 'settings');
  const screen: Screen = { name: 'settings', node, onClose: () => (input.capture = null) };

  const slider = (label: string, key: RangeKey, format = percent) => {
    const [min, max] = RANGES[key];
    const value = el('output', '', format(settings.data[key]));
    const range = el('input');
    range.type = 'range';
    range.min = String(min);
    range.max = String(max);
    range.step = max - min > 5 ? '1' : '0.05';
    range.value = String(settings.data[key]);
    range.addEventListener('input', () => {
      settings.update({ [key]: Number(range.value) });
      value.textContent = format(settings.data[key]);
    });
    return el('label', 'setting', el('span', '', label), range, value);
  };
  const toggle = (label: string, key: ToggleKey) => {
    const box = el('input');
    box.type = 'checkbox';
    box.checked = settings.data[key];
    box.addEventListener('change', () => settings.update({ [key]: box.checked }));
    return el('label', 'setting', el('span', '', label), box);
  };
  const group = (title: string, ...rows: HTMLElement[]) => el('section', '', el('h3', '', title), ...rows);

  const render = () => {
    const scroll = body.scrollTop;
    const quality = el('select');
    for (const q of ['low', 'medium', 'high'] as Quality[]) {
      const o = el('option', '', S[q]);
      o.value = q;
      quality.append(o);
    }
    quality.value = settings.data.quality;
    quality.addEventListener('change', () => settings.update({ quality: quality.value as Quality }));

    const language = el('select');
    for (const l of LANGUAGES) {
      const o = el('option', '', LANGUAGE_NAMES[l]);
      o.value = l;
      language.append(o);
    }
    language.value = settings.data.language;
    language.addEventListener('change', () => settings.update({ language: language.value as Language }));

    const keys = ACTIONS.map((a) => {
      const b = button(settings.data.bindings[a].map(keyName).join(S.or), () => {
        b.textContent = S.pressKey;
        input.capture = (code) => {
          input.capture = null;
          if (code !== 'Escape') settings.update({ bindings: rebind(settings.data.bindings, a, code) });
          render();
          body.querySelector<HTMLElement>(`[data-action="${a}"]`)?.focus();
        };
      }, 'key');
      b.dataset.action = a;
      b.setAttribute('aria-label', `${ACTION_NAMES[a]}: ${b.textContent}`);
      return el('div', 'setting', el('span', '', ACTION_NAMES[a]), b);
    });

    body.replaceChildren(
      el('label', 'setting', el('span', '', S.language), language),
      group(S.camera,
        toggle(S.thirdPerson, 'thirdPerson'),
        slider(input.touch ? T.touch.lookSpeed : S.sensitivity, 'mouseSensitivity'),
        toggle(S.invertY, 'invertY'),
        slider(S.fov, 'fov', (v) => `${Math.round(v)}°`),
        slider(S.shake, 'cameraShake'),
        slider(S.fisheye, 'fisheye'),
        slider(S.grain, 'filmGrain'),
        slider(S.vignette, 'vignette'),
        toggle(S.blur, 'motionBlur'),
      ),
      group(S.screen, toggle(S.hudOn, 'hud'), toggle(S.stats, 'stats'), toggle(S.compass, 'compass'), ...(input.touch ? [] : [toggle(S.keyHints, 'keyHints')]), toggle(S.showFps, 'showFps')),
      group(S.sound, slider(S.master, 'masterVolume'), slider(S.music, 'musicVolume'), slider(S.sfx, 'sfxVolume')),
      group(S.graphics,
        el('label', 'setting', el('span', '', S.quality), quality),
        slider(S.resolution, 'resolutionScale'),
        slider(S.brightness, 'brightness'),
        ...(input.touch && !document.fullscreenEnabled ? [] : [el('div', 'setting', el('span', '', S.fullscreen), button(S.toggleFullscreen, () => void toggleFullscreen().catch(() => undefined), 'key'))]),
      ),
      group(S.access,
        el('div', 'setting', el('span', '', S.effectsOff), button(S.effectsOffYes, () => {
          settings.update({ cameraShake: 0, fisheye: 0, filmGrain: 0, vignette: 0, motionBlur: false });
          render();
        }, 'key')),
        ...(input.touch ? [] : [toggle(S.toggleCrouch, 'toggleCrouch'), toggle(S.toggleRun, 'toggleRun')]),
        toggle(S.crosshair, 'crosshair'),
        slider(S.textScale, 'textScale'),
      ),
      ...(input.touch ? [] : [group(S.controls, ...keys, el('p', 'note', S.ctrlNote))]),
    );
    body.scrollTop = scroll;
  };
  render();
  node.append(
    el('h2', '', S.title),
    body,
    el('div', 'row', button(S.defaults, () => {
      settings.reset();
      render();
    }), button(T.done, () => ui.pop(screen), 'strong')),
  );
  return screen;
}
