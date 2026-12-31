import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { CHAPTERS, DOCUMENTS, ITEMS, LOGS, OBJECTIVES, THOUGHTS } from '../data/content';
import { setLanguage, type Language } from '../data/language';
import { T } from '../data/text';
import type { SeatPlace, World } from '../interaction/Interactable';
import { InteractionSystem } from '../interaction/InteractionSystem';
import type { Npc } from '../npc/Npc';
import { Person } from '../npc/Person';
import { Torch } from '../npc/Tool';
import { chapterProgress, currentStep } from '../story/steps';
import { DialogueScreen } from '../ui/DialogueScreen';
import { Flashlight } from '../player/Flashlight';
import { PlayerCamera } from '../player/PlayerCamera';
import { PlayerController } from '../player/PlayerController';
import { Hud } from '../ui/Hud';
import type { StatsView } from '../ui/Stats';
import { keyName } from '../ui/keys';
import { savesScreen } from '../ui/SavesScreen';
import { cardScreen, creditsScreen, documentScreen, endingScreen, inventoryScreen, journalScreen, pauseScreen, titleScreen } from '../ui/Screens';
import { settingsScreen } from '../ui/SettingsScreen';
import { TouchControls } from '../ui/TouchControls';
import { UI, type Screen } from '../ui/UI';
import type { Level } from '../world/Level';
import { createLevel, LEVEL_IDS, type LevelId } from '../world/levels';
import { AudioManager, type Cue } from './AudioManager';
import { newGameState, type FlagValue, type GameState } from './GameState';
import { InputManager, toggleFullscreen } from './InputManager';
import type { Tune } from './Music';
import { QUALITY, Renderer } from './Renderer';
import { IndexedDbBackend, SaveManager, type SlotId } from './SaveManager';
import { Settings, type Action, type SettingsData } from './Settings';

const STEP = 1 / 60;
const AUTOSAVE_SECONDS = 60;

/** Owns every system and decides what runs when. */
export class Game implements World {
  state: GameState = newGameState();
  readonly settings = new Settings();
  readonly input: InputManager;
  readonly ui: UI;
  readonly player!: PlayerController;
  readonly view = new PlayerCamera();
  readonly renderer: Renderer;
  readonly saves = new SaveManager(new IndexedDbBackend());

  private scene = new THREE.Scene();
  private audio = new AudioManager();
  private hud: Hud;
  private touch: TouchControls;
  private torch: Flashlight;
  private interaction = new InteractionSystem();
  private physics!: RAPIER.World;
  /** The sky the reflections were last drawn from. */
  private mirrored = -1;
  private level!: Level;
  private inGame = false;
  private language: Language;
  /** The save that Continue opens. */
  private latest: GameState | null = null;
  private last = 0;
  private time = 0;
  private bank = 0;
  private sinceSave = 0;
  private sinceStats = 0;
  private crouchOn = false;
  private runOn = false;
  private body!: Person;
  private lamp!: Torch;
  /** His head, which the camera sits inside unless it is behind him. */
  private head: { mesh: THREE.Mesh; real: THREE.Material | THREE.Material[] }[] = [];
  private unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  /** Where he is sitting, and whether a movement key will now get him up. */
  private seat: SeatPlace | null = null;
  private readyToStand = false;
  /** The conversation on screen, and whoever it is with. */
  private talking: { screen: DialogueScreen; npc?: Npc } | null = null;
  private travelling = false;
  /** Recent dry footing, oldest first, to climb back to after falling in water. */
  private footing: { x: number; y: number; z: number }[] = [];
  private sinceFooting = 0;
  /** How out of breath Isko is, 0 to 1, and the time to his next breath. */
  private winded = 0;
  private nextBreath = 0;
  private breathOut = false;
  /** Isko's path through this place, a few metres between points, for getting out of a tight spot. */
  private crumbs: { x: number; y: number; z: number }[] = [];

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.language = this.settings.data.language;
    setLanguage(this.language);
    this.input = new InputManager(canvas);
    this.ui = new UI(uiRoot);
    this.hud = new Hud(this.ui.hud);
    this.touch = new TouchControls(uiRoot, this.ui.hud, this.input, (a) => this.action(a), () => this.escape());
    this.renderer = new Renderer(canvas, this.scene, this.view.camera);
    this.torch = new Flashlight(this.scene);
  }

  start(resume?: GameState | null): void {
    this.body = new Person('isko');
    this.body.joints.head.traverse((o) => {
      if (o instanceof THREE.Mesh) this.head.push({ mesh: o, real: o.material });
    });
    this.lamp = new Torch();
    // It would only stand in its own light.
    this.lamp.object.traverse((o) => (o.castShadow = false));
    const ball = new RAPIER.Ball(0.16);
    this.view.clear = (from, dir, far) => {
      const hit = this.physics.castShape(from, { x: 0, y: 0, z: 0, w: 1 }, dir, ball, 0, far, false, undefined, undefined, this.player.collider);
      // Roofs are only drawn, not solid, so indoors the camera keeps under them by itself.
      const roof = this.level.indoors(this.player.feet) > 0.5 && dir.y > 0.01 ? Math.max(0, this.player.feet.y + 1.95 - from.y) / dir.y : far;
      return Math.max(0, Math.min(far, roof, hit ? hit.time_of_impact : far));
    };
    this.scene.add(this.body.root);
    this.loadLevel('bahay');
    this.settings.subscribe((s) => this.applySettings(s));
    this.ui.onChange = () => this.syncMode();
    this.input.onAction = (a) => this.action(a);
    this.input.onEscape = () => this.escape();
    this.input.onKey = (code) => this.talking?.screen.key(code);
    this.input.onTouch = () => this.syncMode();
    matchMedia('(orientation: portrait)').addEventListener('change', (e) => {
      if (e.matches && this.input.touch && this.playing) this.pause();
    });
    this.input.onLockLost = () => {
      if (this.playing) this.pause();
    };
    this.view.onStep = (effort) => this.audio.footstep(this.level.surface(this.player.feet), effort);
    // Phones only let sound begin as a finger lifts.
    for (const e of ['pointerdown', 'pointerup', 'click']) addEventListener(e, () => this.audio.start());
    addEventListener('keydown', () => this.audio.start());
    document.addEventListener('visibilitychange', () => this.audio.setHidden(document.hidden));
    addEventListener('beforeunload', (e) => {
      if (this.playing) e.preventDefault(); // catches an accidental Ctrl+W
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return;
      if (this.playing) this.pause();
      if (this.inGame) this.autosave();
    });
    if (resume) this.begin(resume);
    else void this.showTitle();
    this.renderer.gl.setAnimationLoop((t) => this.frame(t));
  }

  // --- what interactable objects can do ---------------------------------

  get playerFeet() {
    return this.player.feet;
  }
  sound(cue: Cue): void {
    this.audio.cue(cue);
  }
  notify(text: string): void {
    this.hud.notify(text);
  }
  has(id: string): boolean {
    return this.state.inventory.includes(id);
  }
  give(id: string): void {
    if (!this.has(id)) this.state.inventory.push(id);
    const light = id === 'flashlight' ? (this.input.touch ? T.touch.flashlight : T.flashlightHint(keyName(this.settings.data.bindings.flashlight[0]))) : '';
    this.notify(`${ITEMS[id].name}${light}`);
    this.progress();
    void this.autosave();
  }
  drop(id: string): void {
    this.state.inventory = this.state.inventory.filter((x) => x !== id);
    this.progress();
  }
  flag(id: string): boolean {
    return !!this.state.flags[id];
  }
  set(id: string, value: FlagValue = true): void {
    if (this.state.flags[id] === value) return;
    this.state.flags[id] = value;
    this.progress();
  }
  decide(id: string, value: string): void {
    this.state.decisions[id] ??= value;
  }
  think(id: string): void {
    if (!THOUGHTS[id]) throw new Error(`Unknown thought: ${id}`);
    this.hud.think(THOUGHTS[id]);
  }
  log(id: string): void {
    if (!LOGS[id]) throw new Error(`Unknown journal entry: ${id}`);
    if (!this.state.journal.includes(id)) this.state.journal.push(id);
  }
  read(id: string): void {
    if (!DOCUMENTS[id]) throw new Error(`Unknown document: ${id}`);
    if (!this.state.journal.includes(id)) this.state.journal.push(id);
    this.ui.push(documentScreen(this.ui, id));
    this.progress();
    void this.autosave();
  }
  sit(seat: SeatPlace): void {
    if (!seat.floor) this.sound('sit');
    this.seat = this.view.seat = seat;
    this.crouchOn = this.readyToStand = false;
  }
  private stand(): void {
    this.seat = this.view.seat = null;
  }
  music(tune: Tune): void {
    this.audio.play(tune);
  }
  talk(id: string, npc?: Npc): void {
    if (this.talking) return;
    const screen = new DialogueScreen(id, this, this.input.touch ? T.touch.next : T.nextHint(keyName(this.settings.data.bindings.interact[0])), () => {
      this.talking = null;
      npc?.release();
      this.ui.pop(screen);
      this.progress();
      void this.autosave();
    });
    screen.onLine = (who) => {
      if (npc) npc.person.talking = who !== 'isko' && who !== 'isip';
      this.syncMode();
    };
    this.talking = { screen, npc };
    npc?.halt();
    this.ui.push(screen);
  }
  /** Black card, build the next place behind it, save, go on. */
  travel(to: LevelId): void {
    if (this.travelling) return;
    this.travelling = true;
    const card = cardScreen(to);
    this.ui.push(card);
    // Two frames, so the card is on screen before the work starts.
    requestAnimationFrame(() => setTimeout(() => {
      this.state.location = to;
      this.state.chapter = CHAPTERS[to].chapter;
      this.state.player = null;
      this.enter();
      this.renderer.gl.compile(this.scene, this.view.camera);
      void this.autosave();
      setTimeout(() => {
        this.travelling = false;
        this.ui.pop(card);
      }, 3000);
    }, 60));
  }
  finish(): void {
    this.set('wakas');
    void this.autosave();
    this.inGame = false;
    setTimeout(() => {
      this.ui.clear();
      this.ui.push(endingScreen(this.state, () => void this.showTitle()));
    }, 0);
  }

  /** The objective always follows from what has actually happened. */
  private progress(): void {
    const id = currentStep(this.state, this.level.id);
    const { objective, completedObjectives } = this.state;
    if (objective === id) return;
    if (objective && !completedObjectives.includes(objective)) completedObjectives.push(objective);
    this.state.objective = id;
    this.hud.setObjective(OBJECTIVES[id]);
  }

  // --- flow ---------------------------------------------------------------

  get playing(): boolean {
    return this.inGame && !this.ui.open;
  }

  /** The settings are open over the game, which shows what they do. */
  private get previewing(): boolean {
    return this.inGame && this.ui.top?.name === 'settings';
  }

  private async showTitle(): Promise<void> {
    this.inGame = false;
    this.hud.clear();
    const latest = await this.saves.latest().catch((e) => {
      console.warn('Saves could not be read', e);
      return null;
    });
    if (this.inGame) return;
    this.latest = latest?.state ?? null;
    this.ui.clear();
    this.ui.push(this.titleMenu());
  }
  private titleMenu(): Screen {
    const { latest } = this;
    return titleScreen([
      { label: T.title.continue, disabled: !latest, run: () => this.begin(latest!) },
      { label: T.title.newGame, run: () => void this.askNewGame() },
      { label: T.title.load, disabled: !latest, run: () => this.openLoad() },
      { label: T.title.settings, run: () => this.openSettings() },
      ...(this.input.touch && document.fullscreenEnabled ? [{ label: T.settings.fullscreen, run: () => void toggleFullscreen().catch(() => undefined) }] : []),
      { label: T.title.credits, run: () => this.ui.push(creditsScreen(this.ui)) },
    ], this.language, (language) => this.settings.update({ language }));
  }

  /** Everything on screen, and every prompt in this place, said again in the chosen language. */
  private translate(language: Language): void {
    this.language = language;
    setLanguage(language);
    this.ui.hud.replaceChildren();
    this.hud = new Hud(this.ui.hud);
    this.touch.relabel();
    if (this.inGame) {
      this.note();
      this.enter();
    }
    if (!this.ui.open) return;
    const settings = this.ui.top!.name === 'settings';
    this.ui.replace([this.inGame ? this.pauseMenu() : this.titleMenu(), ...(settings ? [settingsScreen(this.ui, this.settings, this.input)] : [])]);
  }

  private async askNewGame(): Promise<void> {
    const fresh = () => this.begin(newGameState(), true);
    const auto = await this.saves.read('auto').catch(() => null);
    if (!auto?.state) return fresh();
    this.ui.confirm(T.startOver.title, T.startOver.body, T.startOver.yes, fresh);
  }

  private begin(state: GameState, opening = false): void {
    this.state = structuredClone(state);
    if (!LEVEL_IDS.includes(this.state.location as LevelId)) Object.assign(this.state, { location: 'bahay', player: null });
    this.inGame = true;
    this.talking?.npc?.release();
    this.talking = null;
    this.hud.clear();
    this.enter();
    this.ui.clear();
    if (!opening) return;
    const card = cardScreen('bahay');
    this.ui.push(card);
    setTimeout(() => {
      this.ui.pop(card);
      const { view, sit } = this.settings.data.bindings;
      this.notify(this.input.touch ? T.touch.tips : T.keyTips(keyName(view[0]), keyName(sit[0])));
    }, 3200);
  }

  /** Build the place the state names and stand Isko in it. */
  private enter(): void {
    this.loadLevel(this.state.location as LevelId);
    const p = this.state.player;
    const at = p ?? this.level.spawn;
    this.player.teleport({ x: at.x, y: at.y, z: at.z }, p?.crouched ?? false);
    this.view.yaw = at.yaw;
    this.view.pitch = p?.pitch ?? 0;
    this.view.snap(this.player);
    this.seat = null;
    this.crouchOn = this.stickyCrouch && !!p?.crouched;
    this.runOn = false;
    this.torch.on = this.state.flashlightOn;
    this.bank = this.sinceSave = this.sinceFooting = 0;
    this.footing = [];
    this.crumbs = [];
    this.hud.clear();
    this.state.objective ??= currentStep(this.state, this.level.id);
    this.progress();
    this.hud.setObjective(OBJECTIVES[this.state.objective!] ?? null);
  }

  private pause(): void {
    this.ui.push(this.pauseMenu());
  }
  private pauseMenu(): Screen {
    return pauseScreen([
      { label: T.pause.resume, run: () => this.ui.pop() },
      { label: T.pause.pockets, run: () => this.ui.push(inventoryScreen(this.ui, this.state, (id) => this.useItem(id))) },
      { label: T.pause.journal, run: () => this.ui.push(journalScreen(this.ui, this.state)) },
      { label: T.pause.save, run: () => this.openSave() },
      { label: T.title.settings, run: () => this.openSettings() },
      { label: T.pause.stuck, run: () => this.unstick() },
      {
        label: T.pause.menu,
        run: () => this.ui.confirm(T.leave.title, T.leave.body, T.leave.yes, () => {
          void this.autosave().then((ok) => {
            if (ok) return this.showTitle();
            this.ui.confirm(T.leaveUnsaved.title, T.leaveUnsaved.body, T.leaveUnsaved.yes, () => void this.showTitle());
            return undefined;
          });
        }),
      },
    ]);
  }

  private openSettings(): void {
    this.ui.push(settingsScreen(this.ui, this.settings, this.input));
  }
  private openLoad(): void {
    this.ui.push(savesScreen(this.ui, this.saves, 'load', (_slot, state) => state && this.begin(state)));
  }
  private openSave(): void {
    const screen = savesScreen(this.ui, this.saves, 'save', (slot) => {
      this.ui.pop(screen);
      void this.store(slot).then((ok) => this.notify(ok ? T.saved : T.saveFailed));
    });
    this.ui.push(screen);
  }

  /** The state to carry on from if the page reloads, or null at the title screen. */
  snapshot(): GameState | null {
    if (!this.inGame) return null;
    this.note();
    return structuredClone(this.state);
  }
  private note(): void {
    const { feet, crouched } = this.player;
    this.state.player = { x: feet.x, y: feet.y + 0.02, z: feet.z, yaw: this.view.yaw, pitch: this.view.pitch, crouched };
    this.state.flashlightOn = this.torch.on;
    this.state.location = this.level.id;
  }
  private async store(slot: SlotId): Promise<boolean> {
    this.note();
    try {
      await this.saves.save(slot, structuredClone(this.state));
      return true;
    } catch (e) {
      console.error('Save failed', e);
      return false;
    }
  }
  private autosave(): Promise<boolean> {
    this.sinceSave = 0;
    return this.store('auto');
  }

  private useItem(id: string): void {
    this.set(`gamit.${id}`);
    this.think(ITEMS[id].use!.thought);
  }

  /** One press to crouch and one to rise, as a button on glass cannot be held while looking about. */
  private get stickyCrouch(): boolean {
    return this.input.touch || this.settings.data.toggleCrouch;
  }

  private action(a: Action): void {
    const top = this.ui.top?.name;
    if (!this.inGame) return;
    if (this.talking && top === 'dialogue') {
      if (a === 'interact') this.talking.screen.next();
      return;
    }
    if (a === 'inventory' || a === 'journal') {
      if (top === a) this.ui.pop();
      else if (this.playing) this.ui.push(a === 'inventory' ? inventoryScreen(this.ui, this.state, (id) => this.useItem(id)) : journalScreen(this.ui, this.state));
      return;
    }
    if (a === 'interact' && top === 'document') return this.ui.pop();
    if (!this.playing) return;
    if (a === 'interact') {
      const { focus } = this.interaction;
      if (!focus) return this.stand();
      if (!focus.minor) this.body.reach = 1;
      focus.interact(this);
    }
    else if (a === 'hud') this.settings.update({ hud: !this.settings.data.hud });
    else if (a === 'view') this.settings.update({ thirdPerson: !this.settings.data.thirdPerson });
    else if (a === 'sit') {
      const { focus } = this.interaction;
      if (this.seat) this.stand();
      else if (focus?.minor) focus.interact(this);
      else if (this.player.grounded) this.sit({ ...this.player.feet, yaw: this.view.yaw + Math.PI, floor: true });
    }
    else if (a === 'crouch') this.crouchOn = this.stickyCrouch && !this.crouchOn;
    else if (a === 'run') this.runOn = this.settings.data.toggleRun && !this.runOn;
    else if (a === 'flashlight') {
      if (!this.has('flashlight')) return this.notify(T.noFlashlight);
      this.torch.on = !this.torch.on;
      this.sound('click');
    }
  }

  private escape(): void {
    if (this.playing) this.pause();
    else if (this.ui.top?.dismissable !== false) this.ui.pop();
  }

  private syncMode(): void {
    const playing = this.playing;
    this.hud.setVisible(playing, this.previewing);
    document.body.classList.toggle('touching', this.input.touch);
    this.touch.setVisible(playing && this.input.touch);
    this.interaction.forgiving = this.input.touch;
    // Mouse look is kept through a conversation, and let go only when there is an answer to click.
    const keep = this.ui.top?.name === 'dialogue' && !this.talking?.screen.asking;
    if (this.input.enabled !== playing) {
      this.input.enabled = playing;
      this.input.clear();
    }
    if (playing) {
      if (!this.input.locked) this.input.lock();
    } else if (!keep) this.input.unlock();
  }

  private applySettings(s: SettingsData): void {
    if (s.language !== this.language) this.translate(s.language);
    this.input.bindings = s.bindings;
    if (!this.stickyCrouch) this.crouchOn = false;
    if (!s.toggleRun) this.runOn = false;
    this.view.apply(s);
    this.renderer.apply(s);
    this.audio.setVolumes(s);
    this.level.setQuality(s.quality);
    this.torch.light.castShadow = QUALITY[s.quality].torchShadow;
    this.hud.setCrosshair(s.crosshair);
    this.hud.stats.apply(s);
    this.sinceStats = 1; // so renamed keys show at once
    document.documentElement.style.setProperty('--text', String(s.textScale));
  }

  /** Build a place from scratch, so no state leaks between chapters or playthroughs. */
  private loadLevel(id: LevelId): void {
    if (this.level) {
      this.scene.remove(this.level.root);
      this.level.root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose();
        for (const mat of [m.material].flat()) {
          if (!mat || mat.userData.shared) continue;
          (mat as THREE.MeshStandardMaterial).map?.dispose();
          (mat as THREE.MeshStandardMaterial).normalMap?.dispose();
          mat.dispose();
        }
        if (o instanceof THREE.InstancedMesh) o.dispose();
        if (o instanceof THREE.DirectionalLight || o instanceof THREE.PointLight) o.dispose();
      });
      this.physics.free();
    }
    this.physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.physics.timestep = STEP;
    this.level = createLevel(id, this.physics, this.scene);
    this.level.setQuality(this.settings.data.quality);
    this.mirrored = -1;
    this.level.root.updateMatrixWorld(true); // so things can be looked at before the first frame is drawn
    (this as { player: PlayerController }).player = new PlayerController(this.physics);
    this.player.onLand = (v) => this.view.land(v);
    this.player.teleport(this.level.spawn);
    this.physics.step(); // makes the new colliders visible to queries
  }

  // --- every frame ----------------------------------------------------------

  private frame(ms: number): void {
    const now = ms / 1000;
    const dt = this.last ? Math.max(0, Math.min(0.1, now - this.last)) : 0;
    this.last = now;
    this.time += dt;
    if (this.playing) this.play(dt);
    else if (this.talking) this.listen(dt);
    else if (this.previewing) {
      this.view.update(this.player, 1, dt, true);
      this.pose(dt, 0);
      this.showStats(dt);
    }
    else if (!this.inGame) {
      this.level.titleView(this.time, this.view.camera);
      this.view.turn.set(0, 0);
    }
    const p = this.player.feet;
    this.level.update(this.time, dt, this.view.camera.position, this);
    this.torch.light.visible = this.inGame && (this.torch.on || this.torch.light.intensity > 0);
    this.renderer.exposure = this.inGame ? this.level.exposure(p) : 1;
    this.audio.ambience(this.inGame ? this.level.ambience(p) : { birds: 0.3 }, this.time);
    this.body.root.visible = this.inGame;
    this.audio.updateWind(this.time, this.inGame ? this.level.indoors(p) : 0);
    this.renderer.sheltered = this.inGame ? this.level.indoors(p) : 0;
    if (this.level.sky.changes !== this.mirrored) {
      this.mirrored = this.level.sky.changes;
      this.renderer.reflect(this.level.sky.dome);
    }
    this.renderer.render(this.time, dt, this.view.turn);
  }

  /** Turn to whoever is speaking while the world waits. */
  private listen(dt: number): void {
    const { view } = this;
    const face = this.talking!.npc?.person.face();
    if (face) {
      const d = face.sub(view.showsBody ? view.camera.position : view.head);
      const yaw = Math.atan2(-d.x, -d.z);
      const k = 1 - Math.exp(-4 * dt);
      view.yaw += Math.atan2(Math.sin(yaw - view.yaw), Math.cos(yaw - view.yaw)) * k;
      view.pitch += (Math.atan2(d.y, Math.hypot(d.x, d.z)) - view.pitch) * k;
    }
    view.update(this.player, 1, dt, true);
    this.pose(dt, 0);
  }

  /** Isko's own body: seen when he looks down, or whole from behind. */
  private pose(dt: number, speed: number): void {
    const { body, view, seat, player } = this;
    const whole = view.showsBody;
    for (const { mesh, real } of this.head) mesh.material = whole ? real : this.unseen;
    const { rotation, position } = body.root;
    let yaw = view.yaw + Math.PI;
    if (seat) yaw = seat.yaw;
    else if (whole && !this.talking) {
      const [dx, dz] = [player.feet.x - player.prevFeet.x, player.feet.z - player.prevFeet.z];
      if (speed > 0.3 && Math.hypot(dx, dz) > 0.002) yaw = Math.atan2(dx, dz);
      else if (!this.torch.on) yaw = rotation.y;
    }
    const gap = Math.atan2(Math.sin(yaw - rotation.y), Math.cos(yaw - rotation.y));
    rotation.y += whole || view.settled > 0.02 ? gap * (1 - Math.exp(-9 * dt)) : gap;
    // Through his eyes, the camera is at the front of his face, so the body stands a little behind it.
    const back = whole ? 0 : player.crouched ? 0.2 : 0.13;
    position.set(view.base.x - Math.sin(rotation.y) * back, view.base.y, view.base.z - Math.cos(rotation.y) * back);
    body.pose = seat ? (seat.floor ? 'floor' : 'sit') : player.crouched ? 'crouch' : 'idle';
    body.lookAt = new THREE.Vector3(0, 0, -6).applyQuaternion(view.camera.quaternion).add(view.head);
    const { lamp } = this;
    lamp.pitch = view.pitch;
    lamp.raised = !whole;
    const aside = view.yaw + Math.PI - rotation.y;
    lamp.yaw = THREE.MathUtils.clamp(Math.atan2(Math.sin(aside), Math.cos(aside)), -0.9, 0.9);
    body.hold(this.torch.on ? lamp : null);
    body.animate(dt, speed);
    body.root.updateMatrixWorld(true);
    const lens = lamp.object.localToWorld(new THREE.Vector3(-0.12, 0.0375, 0));
    // Up against a wall his hand may be past it; the light must not be.
    const d = lens.clone().sub(view.head);
    const far = d.length();
    const wall = this.physics.castRay(new RAPIER.Ray(view.head, d.normalize()), far + 0.1, true, undefined, undefined, this.player.collider);
    if (wall) lens.copy(view.head).addScaledVector(d, Math.max(0, wall.timeOfImpact - 0.1));
    const hit = this.physics.castRay(new RAPIER.Ray(lens, new THREE.Vector3(0, 0, -1).applyQuaternion(view.camera.quaternion)), 4, true, undefined, undefined, this.player.collider);
    this.torch.update(view.camera, dt, lens, hit?.timeOfImpact ?? 4);
  }

  private showStats(dt: number): void {
    const { stats } = this.hud;
    stats.turn(this.view.yaw, dt);
    this.sinceStats += dt;
    if (this.sinceStats < 0.2) return;
    this.sinceStats = 0;
    stats.show(this.statsView());
  }
  private statsView(): StatsView {
    const { state, player } = this;
    const { chapter, title } = CHAPTERS[this.level.id];
    const { at, of } = chapterProgress(state, this.level.id);
    const seconds = Math.floor(state.playSeconds);
    const pad = (n: number) => String(n).padStart(2, '0');
    const clock = `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
    const rows: StatsView['rows'] = [
      [`${T.hud.chapter} ${chapter}`, title],
      [T.hud.goals, `${at} / ${of}`],
      [T.hud.notes, String(state.journal.length)],
      [T.hud.items, String(state.inventory.length)],
    ];
    // Kept quiet until he has found one, so the panel gives nothing away.
    const tapes = Object.keys(ITEMS).filter((id) => id.startsWith('tape-'));
    const found = tapes.filter((id) => this.has(id)).length;
    if (found) rows.push([T.hud.tapes, `${found} / ${tapes.length}`]);
    rows.push([T.hud.time, clock]);
    const { bindings } = this.settings.data;
    const keys = (['inventory', 'journal', 'flashlight', 'crouch', 'sit', 'view', 'hud'] as const)
      .filter((a) => a !== 'flashlight' || this.has('flashlight'))
      .map((a): [string, string] => [keyName(bindings[a][0]), T.hud.keys[a]]);
    const doing = this.seat ? T.hud.sitting : !player.grounded ? T.hud.falling : player.crouched ? T.hud.crouching
      : player.speed > 2.6 ? T.hud.running : player.speed > 0.3 ? T.hud.walking : T.hud.standing;
    return { rows, doing, breath: 1 - this.winded, keys };
  }

  private breathe(dt: number): void {
    this.winded = Math.min(1, Math.max(0, this.winded + (this.player.speed > 2.6 ? dt / 9 : -dt / 7)));
    this.nextBreath -= dt;
    if (this.winded < 0.35 || this.nextBreath > 0) return;
    this.nextBreath = 0.75 - this.winded * 0.3;
    this.breathOut = !this.breathOut;
    this.audio.breath(this.winded, this.breathOut);
  }

  private play(dt: number): void {
    const { input, view, settings } = this;
    const look = input.takeLook();
    view.look(look.dx, look.dy);
    const axis = (plus: Action, minus: Action) => Number(input.held(plus)) - Number(input.held(minus));
    const intent = {
      strafe: axis('right', 'left') + input.push.strafe,
      forward: axis('forward', 'back') + input.push.forward,
      run: input.push.run || (settings.data.toggleRun ? this.runOn : input.held('run')),
      crouch: this.stickyCrouch ? this.crouchOn : input.held('crouch'),
      yaw: view.yaw,
    };
    if (this.seat) {
      const wants = intent.strafe !== 0 || intent.forward !== 0 || intent.crouch;
      if (wants && this.readyToStand) this.stand();
      else {
        this.readyToStand ||= !wants;
        Object.assign(intent, { strafe: 0, forward: 0, run: false, crouch: false });
      }
    }
    this.bank += dt;
    while (this.bank >= STEP) {
      this.bank -= STEP;
      this.player.step(intent, STEP);
      for (const i of this.level.interactables) i.update?.(STEP, this);
      this.level.step(STEP, this);
      if (!this.playing) break; // a trigger opened a screen or left this place
      this.footholds();
      this.physics.step();
    }
    if (!this.playing) return;
    view.update(this.player, Math.min(1, this.bank / STEP), dt);
    this.pose(dt, this.player.speed);
    this.breathe(dt);
    this.showStats(dt);
    this.hud.tick(dt);
    view.camera.updateMatrixWorld();
    const label = this.interaction.update(view.camera, view.head, this.level.interactables, this.physics, this.player.collider, this);
    this.hud.setPrompt(keyName(settings.data.bindings.interact[0]), label ?? (this.seat ? T.verbs.stand : null));
    this.hud.setHint(!input.locked && !input.touch);
    if (input.touch) this.touch.show({ prompt: !!label || !!this.seat, crouched: this.player.crouched, sitting: !!this.seat, lit: this.torch.on, flashlight: this.has('flashlight') });

    this.state.playSeconds += dt;
    this.sinceSave += dt;
    if (this.sinceSave > AUTOSAVE_SECONDS) void this.autosave();
  }

  /** Deep water carries nobody off: Isko scrambles back to where he last stood dry. */
  private footholds(): void {
    const { feet, grounded } = this.player;
    if (this.level.inWater(feet) || feet.y < -40) {
      const back = this.footing[0] ?? this.level.spawn;
      this.player.teleport({ ...back, y: back.y + 0.05 });
      this.view.snap(this.player);
      this.footing = [{ ...back }];
      if (feet.y > -40) {
        this.sound('splash');
        this.think('agos');
      }
      return;
    }
    this.sinceFooting += STEP;
    if (!grounded || this.sinceFooting < 0.5) return;
    this.sinceFooting = 0;
    this.footing.push({ ...feet });
    if (this.footing.length > 5) this.footing.shift();
    const last = this.crumbs[this.crumbs.length - 1];
    if (last && Math.hypot(last.x - feet.x, last.z - feet.z) < 3) return;
    this.crumbs.push({ ...feet });
    if (this.crumbs.length > 60) this.crumbs.shift();
  }

  /** Back along his own path, further each time it is used, and in the end to where he came in. */
  private unstick(): void {
    const { feet } = this.player;
    let back = this.crumbs.pop();
    while (back && Math.hypot(back.x - feet.x, back.z - feet.z) < 5) back = this.crumbs.pop();
    const to = back ?? this.level.spawn;
    this.player.teleport({ x: to.x, y: to.y + 0.05, z: to.z });
    this.view.snap(this.player);
    this.seat = null;
    this.footing = [];
    this.ui.clear();
  }
}
