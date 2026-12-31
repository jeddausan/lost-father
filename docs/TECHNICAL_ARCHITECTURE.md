# Technical architecture

TypeScript, Three.js, Rapier, Vite. No framework, no server.

**Loop.** `Game.frame` renders every frame. Physics, player and object updates run in fixed 1/60 s steps; the camera blends between the last two. Nothing advances while a menu is open.

**Player.** `PlayerController` takes an intent (direction, run, crouch, heading) and knows nothing of the DOM or rendering, so tests drive it directly. `PlayerCamera` adds head movement; footsteps come from distance walked.

**Interaction.** An `Interactable` has a target, a prompt and an action. `InteractionSystem` picks the nearest one under the crosshair within reach (1.7 m, people 2.6 m) that no wall hides. Reach is measured from Isko's head, so it is the same in third person, where a near miss also counts. Seats are `minor`: anything else on the same line wins. Objects reach the game only through the `World` interface.

**Levels.** A `Level` supplies its scene, colliders, interactables, surfaces and exposure. Object state lives in `GameState.flags`, never in the level, so saving is just saving the state.

**Saves.** IndexedDB: `auto`, `slot1` to `slot3`, each with a `.bak`. Records carry a checksum and version. To change the format, raise `SAVE_VERSION` and add a step to `MIGRATIONS`. Preferences are in LocalStorage.

**Languages.** `setLanguage` swaps the wording of every text table in place. Prompts are fixed when a place is built, so changing language in a game rebuilds the place from the current state, as loading a save does. A place's walls and props never change language.

**Interface.** Plain DOM. `Hud` holds the prompt, goal and thoughts; `Stats` the compass, panel, status and key reminders, fed by `Game.statsView`. While Settings is open over a game, the view and body keep updating so changes show. `UI` holds a stack of screens; the game runs when it is empty.

**Views.** `PlayerCamera.head` is where his eyes are; `camera` is there too, or behind him on a boom that a swept ball keeps out of walls. Seats set `view.seat`; the physics body stays where he stood.

**Rendering.** `WorldPass` draws the scene and shades corners from its depth, then bloom, tone mapping, and one lens pass (colour, fisheye, blur, dark edges, grain). Reflections are redrawn from the sky dome when the light shifts. The ground's colours are painted into a texture at load. Quality presets are in `Renderer.ts`.

**Places.** Each file in `src/world/levels/` is one place, built on `Stage`, which supplies props, doors, drawers, papers, people, trigger zones, lamps and water. Only one is loaded at a time. `Terrain` shapes the ground, `Sky` handles light, fog and rain and can shift between moods. The epilogue (`uwi`) is the house again with its own door state.

**Story.** `src/story/steps.ts` lists the objectives in order with the condition that completes each, so the current objective is always worked out from the flags and can never disagree with them. Optional clues never hold one up. `DialogueRun` walks the conversations in `src/data/dialogue.ts` (conditions, choices, effects).

**People.** `Person` poses a jointed model in code, so poses blend. A `Tool` says where it is and where it is gripped; `bendArm` solves shoulder, elbow and wrist, and the fingers close to its thickness; `Npc` adds routes, looking at the player and talking.

**Models.** Python scripts in `blender/scripts/assets/` generate every model. `npm run assets` builds, exports and validates them and rewrites the asset register. Boxes named `COL_*` become colliders. In development the GLBs are fetched one by one; a build packs them into one script (`vite.config.ts`).

**Sound.** `AudioManager` synthesises effects and ambience, `Music` the five piano pieces. Nothing is recorded.

**Tests.** `npm test` covers movement, saves and the story data, including playing the story to both endings without graphics. In a dev build, `tests/play.js` plays the real game: `first(honest)` then `rest(honest, tapes)`, moving only where Isko can walk. `jump(level)` starts any chapter, `traps()` in the helpers finds places he could not get back from.
