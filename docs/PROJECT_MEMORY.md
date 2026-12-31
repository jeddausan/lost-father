# Project memory

Last updated: 2026-12-31

## Status
**Version 1.4: all milestones built, playable from title to both endings.** What still needs a person to check is in KNOWN_ISSUES.
Play online: https://jeddausan.github.io/lost-father/ (GitHub Pages, public). Every push to `main` tests, builds and publishes it (`.github/workflows/pages.yml`).
Private artifact: https://claude.ai/artifact/XgK5nbwtswemURBrjmnVij. To update it, run `npm run build` and replace its files with `dist/`.

## Decisions
| Decision | Reason |
|---|---|
| Filipino setting, people, buildings and language | The project owner asked for it |
| Filipino by default, English by choice | The owner asked for it. `src/data/language.ts` overwrites the Filipino tables in place with the words from `src/data/en/`; ids, conditions and speakers exist once, in the Filipino files |
| Boy is Isko, father is Tatay (Ramon) | See STORY_BIBLE |
| Own step-climbing instead of Rapier's autostep | Rapier's crept up risers at a crawl; ours holds full speed. Tests cover it |
| Light downward push when grounded, plus snap | A stronger push dragged the player down slopes |
| Ctrl crouches only in fullscreen; C always works | Ctrl+W closes a browser tab and a page cannot prevent it |
| Saves keep one backup per slot, with checksums | A damaged save falls back to the previous one |
| Level is rebuilt on every load | No state can leak between playthroughs |
| All sound is synthesised | No licensing, nothing to download |
| Objectives are worked out from story flags | They cannot get out of step with what the player did |
| Models are packed into one script in builds | Public artifact links do not serve .glb files; it is also a smaller download |
| Tatay is always found alive | The endings differ in who comes to help, not in whether he lives |
| Tools lead, hands follow | A `Tool` decides where it is; `bendArm` puts the hands on it. Hanging things off an arm bone made the broom cross Ate Baby's face |
| Seats give way to anything else under the crosshair | Benches must never block a story object lying on them |
| Sitting leaves the player's body where he stood | Saves and getting up can never put him inside furniture |
| Stats are about the search, not health or points | The owner asked for on-screen stats; there is no combat to count. Tapes stay off the panel until one is found, so it spoils nothing |
| First person is the default | The worn-camera view is the original brief; V changes it |
| No flashlight battery | It would add nuisance, not story |

## Environment (audited 2026-12-31)
- The folder was empty: no earlier code, assets, skills or memory to preserve.
- Node 24.13, npm 11.6, Python 3.11, ffmpeg, git.
- Blender 5.3.1 at `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`. Runs headless and has the glTF exporter. Its live MCP link was not connected; scripts do not need it.
- three 0.188, Rapier 0.21, Vite 8.4, TypeScript 7.1, Vitest 5.1.
- Source: https://github.com/jeddausan/lost-father (public), branch `main`. Never commit personal details; `build.py` keeps the user's folder out of the .blend files.

## Where things are
| Area | File |
|---|---|
| Game flow, main loop | `src/core/Game.ts` |
| Movement, body size, speeds | `src/player/PlayerController.ts` |
| Head movement, look | `src/player/PlayerCamera.ts` |
| Lens effects, colour, quality presets | `src/core/Renderer.ts`; corner shade in `src/core/WorldPass.ts` |
| Save format and migrations | `src/core/SaveSchema.ts` |
| Doors, drawers, pickups, readables | `src/interaction/` |
| The places | `src/world/levels/`, built on `src/world/Stage.ts` |
| Objectives, conversations | `src/story/steps.ts`, `src/data/dialogue.ts` |
| People | `src/npc/`: `Person` (poses), `Tool` (things carried), `arm` (reaching) |
| Models | `blender/scripts/assets/`, built by `npm run assets` |
| Automated playthrough | `tests/play.js`, `tests/helpers.js` |

## Next tasks
1. Play it through by hand and note where the hints fail.
2. Native-speaker pass over `src/data/`, and a read of the English in `src/data/en/`.
3. Anything else from KNOWN_ISSUES.
