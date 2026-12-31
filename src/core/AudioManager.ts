import { Music, type Tune } from './Music';
import type { SettingsData } from './Settings';

export type Surface = 'wood' | 'grass' | 'dirt' | 'stone';
export type Cue = 'door-open' | 'door-close' | 'locked' | 'unlock' | 'drawer' | 'paper' | 'pickup' | 'click' | 'static' | 'engine' | 'thunder' | 'splash' | 'wood' | 'bark' | 'rooster' | 'sit';

/** Continuous sounds, each 0 to 1. A level says how loud each is where the player stands. */
export const AMBIENCE = ['birds', 'insects', 'crickets', 'river', 'rain', 'hiss', 'hum', 'village', 'fan'] as const;
export type Ambience = Partial<Record<(typeof AMBIENCE)[number], number>>;

interface Burst {
  freq: number;
  q: number;
  gain: number;
  decay: number;
  type?: BiquadFilterType;
  delay?: number;
}

const STEP: Record<Surface, Burst[]> = {
  wood: [{ freq: 150, q: 2.5, gain: 0.9, decay: 0.09 }, { freq: 900, q: 1.2, gain: 0.12, decay: 0.03 }],
  grass: [{ freq: 2600, q: 0.6, gain: 0.16, decay: 0.12 }, { freq: 240, q: 1, gain: 0.25, decay: 0.06 }],
  dirt: [{ freq: 1300, q: 0.7, gain: 0.2, decay: 0.09 }, { freq: 190, q: 1.2, gain: 0.45, decay: 0.07 }],
  stone: [{ freq: 1900, q: 1.4, gain: 0.25, decay: 0.04 }, { freq: 320, q: 1.5, gain: 0.4, decay: 0.05 }],
};

/** Narrow filters remove most of the noise's energy; this brings bursts back up. */
const BURST_GAIN = 3.5;

/** All sound is synthesised, so there is nothing to license or download. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private noise!: AudioBuffer;
  private wind!: GainNode;
  private windFilter!: BiquadFilterNode;
  private musicBus!: GainNode;
  private music!: Music;
  private loops: Partial<Record<(typeof AMBIENCE)[number], GainNode>> = {};
  private nextBird = 0;
  private nextVillage = 0;
  private volumes = { master: 0.8, sfx: 0.9, music: 0.7 };

  /** Browsers only allow sound after a click or key press. */
  start(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const ctx = (this.ctx = new AudioContext());
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.sfx = ctx.createGain();
    this.sfx.connect(this.master);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 300;
    this.wind = ctx.createGain();
    this.wind.gain.value = 0;
    src.connect(this.windFilter).connect(this.wind).connect(this.sfx);
    src.start();
    this.musicBus = ctx.createGain();
    this.musicBus.connect(this.master);
    this.music = new Music(ctx, this.musicBus);
    this.buildLoops(ctx);
    this.applyVolumes();
  }

  play(tune: Tune): void {
    if (this.ctx) this.music.play(tune);
  }

  /** Called every frame with what should be heard here. */
  ambience(a: Ambience, time: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const [k, g] of Object.entries(this.loops)) g.gain.setTargetAtTime(a[k as keyof Ambience] ?? 0, ctx.currentTime, 0.5);
    if ((a.birds ?? 0) > 0.05 && time > this.nextBird) {
      this.nextBird = time + 1.5 + Math.random() * 6;
      this.bird(a.birds! * (0.3 + Math.random() * 0.7));
    }
    if ((a.village ?? 0) > 0.05 && time > this.nextVillage) {
      this.nextVillage = time + 9 + Math.random() * 16;
      this.cue(Math.random() < 0.5 ? 'bark' : 'rooster');
    }
  }

  /** Nothing should keep playing in a tab nobody is looking at. */
  setHidden(hidden: boolean): void {
    if (this.ctx) void (hidden ? this.ctx.suspend() : this.ctx.resume());
  }

  /** One breath, in or out, after running. */
  breath(effort: number, out: boolean): void {
    this.burst({ freq: out ? 900 : 1500, q: 0.8, gain: 0.03 * effort, decay: out ? 0.2 : 0.14 });
  }

  private buildLoops(ctx: AudioContext): void {
    const noise = (type: BiquadFilterType, freq: number, q: number, gain: number, wobble?: [number, number]) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const level = ctx.createGain();
      level.gain.value = gain;
      const out = ctx.createGain();
      out.gain.value = 0;
      src.connect(f).connect(level).connect(out).connect(this.sfx);
      if (wobble) {
        const lfo = ctx.createOscillator();
        lfo.frequency.value = wobble[0];
        const depth = ctx.createGain();
        depth.gain.value = gain * wobble[1];
        lfo.connect(depth).connect(level.gain);
        lfo.start();
      }
      src.start(0, Math.random() * 3);
      return out;
    };
    this.loops.river = noise('lowpass', 950, 0.5, 0.42, [0.31, 0.2]);
    this.loops.rain = noise('bandpass', 2600, 0.35, 0.36, [0.17, 0.15]);
    this.loops.insects = noise('bandpass', 5200, 14, 0.75, [21, 0.8]);
    this.loops.fan = noise('lowpass', 260, 0.8, 0.3, [5.5, 0.3]);
    this.loops.crickets = noise('bandpass', 4300, 40, 1.5, [13, 1]);
    // Someone talking, too far under the static to understand: uneven gates on a narrow band.
    const hiss = noise('bandpass', 1900, 0.5, 0.2);
    const voice = noise('bandpass', 620, 7, 0.75, [3.1, 0.95]);
    const slow = ctx.createOscillator();
    slow.frequency.value = 0.37;
    const depth = ctx.createGain();
    depth.gain.value = 0.35;
    slow.connect(depth).connect((voice as GainNode).gain);
    slow.start();
    voice.disconnect();
    const mixed = ctx.createGain();
    mixed.gain.value = 0;
    hiss.disconnect();
    hiss.gain.value = 1;
    voice.gain.value = 0.6;
    hiss.connect(mixed);
    voice.connect(mixed);
    mixed.connect(this.sfx);
    this.loops.hiss = mixed;
    const motor = ctx.createOscillator();
    motor.type = 'sawtooth';
    motor.frequency.value = 46;
    const muffled = ctx.createBiquadFilter();
    muffled.type = 'lowpass';
    muffled.frequency.value = 240;
    const hum = ctx.createGain();
    hum.gain.value = 0;
    const level = ctx.createGain();
    level.gain.value = 0.28;
    motor.connect(muffled).connect(level).connect(hum).connect(this.sfx);
    motor.start();
    this.loops.hum = hum;
  }

  private bird(gain: number): void {
    const ctx = this.ctx!;
    const base = 2100 + Math.random() * 1900;
    const count = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < count; i++) {
      const t = ctx.currentTime + i * (0.13 + Math.random() * 0.05);
      this.tone(t, 0.09, gain * 0.05, base * (1 + (i % 2) * 0.14), base * (1.12 - (i % 3) * 0.1));
    }
  }
  private tone(t: number, seconds: number, gain: number, from: number, to: number, type: OscillatorType = 'sine'): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + seconds);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + seconds * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    o.connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + seconds + 0.02);
  }

  setVolumes(s: SettingsData): void {
    this.volumes = { master: s.masterVolume, sfx: s.sfxVolume, music: s.musicVolume };
    this.applyVolumes();
  }

  /** indoors: 0 outside, 1 inside. Walls dull the wind and quieten it. */
  updateWind(time: number, indoors: number): void {
    if (!this.ctx) return;
    const gust = 0.5 + 0.3 * Math.sin(time * 0.23) + 0.2 * Math.sin(time * 0.61 + 1.3);
    const t = this.ctx.currentTime;
    this.wind.gain.setTargetAtTime((0.07 + 0.11 * gust) * (1 - 0.6 * indoors), t, 0.6);
    this.windFilter.frequency.setTargetAtTime((220 + 380 * gust) * (1 - 0.55 * indoors), t, 0.6);
  }

  footstep(surface: Surface, effort: number): void {
    for (const b of STEP[surface]) {
      this.burst({ ...b, gain: b.gain * effort * (0.85 + Math.random() * 0.3), freq: b.freq * (0.9 + Math.random() * 0.2) });
    }
  }

  cue(cue: Cue): void {
    switch (cue) {
      case 'door-open':
        this.burst({ freq: 700, q: 6, gain: 0.25, decay: 0.04 });
        this.creak(210, 330, 0.7, 0.08);
        break;
      case 'door-close':
        this.creak(300, 200, 0.5, 0.06);
        this.burst({ freq: 130, q: 2, gain: 0.9, decay: 0.14, delay: 0.5 });
        break;
      case 'locked':
        this.burst({ freq: 900, q: 5, gain: 0.35, decay: 0.04 });
        this.burst({ freq: 760, q: 5, gain: 0.35, decay: 0.05, delay: 0.12 });
        break;
      case 'unlock':
        this.burst({ freq: 2400, q: 8, gain: 0.35, decay: 0.03 });
        this.burst({ freq: 1100, q: 6, gain: 0.5, decay: 0.05, delay: 0.16 });
        break;
      case 'drawer':
        this.burst({ freq: 420, q: 1.5, gain: 0.3, decay: 0.3 });
        break;
      case 'paper':
        for (let i = 0; i < 4; i++) this.burst({ freq: 3800 + i * 500, q: 0.8, gain: 0.09, decay: 0.05, delay: i * 0.05 });
        break;
      case 'pickup':
        this.burst({ freq: 1500, q: 0.8, gain: 0.12, decay: 0.12 });
        this.burst({ freq: 300, q: 1.5, gain: 0.3, decay: 0.06, delay: 0.06 });
        break;
      case 'sit':
        this.burst({ freq: 520, q: 0.8, gain: 0.12, decay: 0.14 });
        this.creak(190, 160, 0.18, 0.03);
        break;
      case 'click':
        this.burst({ freq: 3000, q: 4, gain: 0.3, decay: 0.015 });
        break;
      case 'engine':
        for (let i = 0; i < 3; i++) this.burst({ freq: 180 + i * 30, q: 1.5, gain: 0.6, decay: 0.16, delay: i * 0.55 });
        for (let i = 0; i < 9; i++) this.burst({ freq: 120, q: 2, gain: 0.7, decay: 0.05, delay: 1.7 + i * (0.16 - i * 0.008) });
        break;
      case 'thunder':
        this.burst({ freq: 90, q: 0.5, gain: 1.2, decay: 1.6, type: 'lowpass' });
        this.burst({ freq: 60, q: 0.6, gain: 1.1, decay: 1.7, type: 'lowpass', delay: 0.7 });
        break;
      case 'splash':
        this.burst({ freq: 1100, q: 0.5, gain: 0.3, decay: 0.35 });
        this.burst({ freq: 480, q: 0.8, gain: 0.4, decay: 0.3, delay: 0.08 });
        break;
      case 'wood':
        this.burst({ freq: 210, q: 3, gain: 0.8, decay: 0.1 });
        this.burst({ freq: 260, q: 3, gain: 0.6, decay: 0.09, delay: 0.17 });
        break;
      case 'bark':
        for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) this.burst({ freq: 620 + Math.random() * 90, q: 3, gain: 0.07, decay: 0.05, delay: i * 0.3 });
        break;
      case 'rooster':
        if (this.ctx) [[0, 0.16, 640, 760], [0.2, 0.14, 800, 780], [0.38, 0.6, 900, 560]].forEach(([d, l, a, b]) => this.tone(this.ctx!.currentTime + d, l, 0.018, a, b, 'triangle'));
        break;
      case 'static':
        this.burst({ freq: 2200, q: 0.5, gain: 0.12, decay: 1.6 });
        this.burst({ freq: 1200, q: 9, gain: 0.25, decay: 0.7, delay: 0.5 });
        break;
    }
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(this.volumes.master, this.ctx.currentTime, 0.05);
    this.sfx.gain.setTargetAtTime(this.volumes.sfx, this.ctx.currentTime, 0.05);
    this.musicBus.gain.setTargetAtTime(this.volumes.music, this.ctx.currentTime, 0.05);
  }

  private burst(b: Burst): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + (b.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = b.type ?? 'bandpass';
    filter.frequency.value = b.freq;
    filter.Q.value = b.q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, b.gain * BURST_GAIN), t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.006 + b.decay * 2);
    src.connect(filter).connect(g).connect(this.sfx);
    src.start(t, Math.random() * 1.5, b.decay * 2 + 0.05);
  }

  private creak(from: number, to: number, seconds: number, gain: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.linearRampToValueAtTime(to, t + seconds);
    const wobble = ctx.createOscillator();
    wobble.frequency.value = 17;
    const depth = ctx.createGain();
    depth.gain.value = 25;
    wobble.connect(depth).connect(osc.frequency);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.08);
    g.gain.linearRampToValueAtTime(0.0001, t + seconds);
    osc.connect(filter).connect(g).connect(this.sfx);
    osc.start(t);
    wobble.start(t);
    osc.stop(t + seconds);
    wobble.stop(t + seconds);
  }
}
