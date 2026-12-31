# Lost Father

First-person story adventure for desktop browsers. An 11-year-old Filipino boy, Isko, looks for his missing Tatay. No combat, no conspiracy, nothing supernatural.

Read `docs/PROJECT_MEMORY.md` first: status, decisions, next tasks.

- `npm run dev` (port 5183), `npm test`, `npm run typecheck`, `npm run build`, `npm run assets` (Blender)
- Setting, characters, buildings and all player-facing text are Filipino. Interface strings: `src/data/text.ts`. Story text: `src/data/content.ts`, conversations: `src/data/dialogue.ts`. Never hard-code text elsewhere.
- Movement and saves have headless tests. Run them after touching `src/player` or `src/core/Save*`.
- Browser testing: in a dev build, `await import('/tests/helpers.js')`, then `newGame()`, `put()`, `use()`, `hold()`. `tests/play.js` plays whole chapters: `first(honest)`, `rest(honest, tapes)`, `jump(level)`.
- Only call something tested if it was run. Record gaps in `docs/KNOWN_ISSUES.md`.
- Update PROJECT_MEMORY, CHANGELOG and KNOWN_ISSUES after meaningful work.
