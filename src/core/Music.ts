/** Original melodies: [beats, note, or null for a rest]. A kundiman turn, from D minor to D major. */
type Note = [number, string | null];
const MINOR: Note[] = [
  [1, 'A4'], [1, 'D5'], [1, 'E5'], [2, 'F5'], [1, 'E5'], [2, 'D5'], [1, 'C#5'], [3, 'A4'],
  [1, 'A#4'], [1, 'D5'], [1, 'E5'], [2, 'F5'], [1, 'G5'], [2, 'E5'], [1, 'D5'], [3, 'C#5'],
];
const MAJOR: Note[] = [
  [1, 'A4'], [1, 'D5'], [1, 'E5'], [2, 'F#5'], [1, 'E5'], [2, 'D5'], [1, 'B4'], [3, 'A4'],
  [1, 'G4'], [1, 'B4'], [1, 'D5'], [2, 'C#5'], [1, 'E5'], [3, 'D5'], [3, null],
];
const MINOR_BASS = ['D3', 'D3', 'A2', 'D3', 'A#2', 'G2', 'A2', 'A2'];
const MAJOR_BASS = ['D3', 'D3', 'G2', 'D3', 'G2', 'A2', 'D3', 'D3'];
const MINOR_MID = ['F3 A3', 'F3 A3', 'E3 G3', 'F3 A3', 'D3 F3', 'D3 A#3', 'E3 G3', 'C#3 G3'];
const MAJOR_MID = ['F#3 A3', 'F#3 A3', 'D3 B3', 'F#3 A3', 'D3 B3', 'E3 G3', 'F#3 A3', 'F#3 A3'];

interface Piece {
  beat: number;
  loud: number;
  parts: { tune: Note[]; bass: string[]; mid: string[]; thin?: boolean }[];
}
const PIECES = {
  /** An empty house: the tune can't get past its first phrase. */
  bahay: { beat: 1.05, loud: 0.5, parts: [{ tune: MINOR.slice(0, 8), bass: MINOR_BASS.slice(0, 4), mid: [], thin: true }] },
  daan: { beat: 0.62, loud: 0.45, parts: [{ tune: MINOR, bass: MINOR_BASS, mid: MINOR_MID }] },
  alaala: { beat: 0.9, loud: 0.62, parts: [{ tune: MINOR, bass: MINOR_BASS, mid: [] }, { tune: MAJOR, bass: MAJOR_BASS, mid: MAJOR_MID }] },
  gabi: { beat: 1.2, loud: 0.42, parts: [{ tune: MINOR.slice(8), bass: MINOR_BASS.slice(4), mid: [], thin: true }] },
  uwi: { beat: 0.78, loud: 0.75, parts: [{ tune: MAJOR, bass: MAJOR_BASS, mid: MAJOR_MID }, { tune: MINOR.slice(0, 8), bass: MINOR_BASS.slice(0, 4), mid: MINOR_MID.slice(0, 4) }, { tune: MAJOR, bass: MAJOR_BASS, mid: MAJOR_MID }] },
} satisfies Record<string, Piece>;
export type Tune = keyof typeof PIECES;

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export function pitch(note: string): number {
  const [, name, octave] = /^([A-G]#?)(\d)$/.exec(note)!;
  return 440 * 2 ** ((NAMES.indexOf(name) + (Number(octave) - 4) * 12 - 9) / 12);
}
/** Seconds a piece lasts. */
export const lengthOf = (t: Tune): number => PIECES[t].parts.reduce((s, p) => s + p.tune.reduce((n, [b]) => n + b, 0), 0) * PIECES[t].beat;

/** A small felt piano, played now and then. Most of the game has no music. */
export class Music {
  private busyUntil = 0;
  private current: GainNode | null = null;
  constructor(private ctx: AudioContext, private out: AudioNode) {}

  play(name: Tune): void {
    const { ctx } = this;
    const piece: Piece = PIECES[name];
    const start = ctx.currentTime + 0.25;
    if (this.current && ctx.currentTime < this.busyUntil) this.current.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
    const bus = (this.current = ctx.createGain());
    bus.gain.value = piece.loud;
    bus.connect(this.out);
    let t = start;
    for (const part of piece.parts) {
      let at = t;
      for (const [beats, note] of part.tune) {
        if (note) this.note(bus, at, pitch(note), 0.3, beats * piece.beat);
        at += beats * piece.beat;
      }
      const bars = Math.round((at - t) / (3 * piece.beat));
      for (let bar = 0; bar < bars; bar++) {
        const s = t + bar * 3 * piece.beat;
        if (part.bass[bar] && (!part.thin || bar % 2 === 0)) this.note(bus, s, pitch(part.bass[bar]), 0.24, 3 * piece.beat);
        for (const n of part.mid[bar]?.split(' ') ?? []) {
          this.note(bus, s + piece.beat, pitch(n), 0.1, piece.beat);
          this.note(bus, s + 2 * piece.beat, pitch(n), 0.08, piece.beat);
        }
      }
      t = at;
    }
    this.busyUntil = t + 3;
  }

  private note(bus: AudioNode, t: number, f: number, gain: number, hold: number): void {
    const { ctx } = this;
    const out = ctx.createGain();
    const ring = 1.2 + hold * 0.9;
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    out.gain.exponentialRampToValueAtTime(gain * 0.35, t + 0.35);
    out.gain.exponentialRampToValueAtTime(0.0001, t + ring);
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.setValueAtTime(Math.min(5200, f * 6), t);
    soft.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.6), t + 0.6);
    out.connect(soft).connect(bus);
    for (const [k, level, detune] of [[1, 1, 0], [1, 0.5, 4], [2, 0.32, 0], [3, 0.12, 0], [4, 0.05, 0]]) {
      const o = ctx.createOscillator();
      o.frequency.value = f * k;
      o.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = level;
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + ring + 0.05);
    }
  }
}
