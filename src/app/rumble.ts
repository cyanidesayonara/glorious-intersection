// What the hands feel. Two motors in the grips (a heavy one on the left, a light one on the right) and, on some controllers, one in each trigger.
// Everything that lasts is a layer; everything that happens is a pattern played over the layers. All numbers are proposals until somebody has held them.
import type { Bump } from '../sim/shift';

/** Heavy grip, light grip, left trigger, right trigger. 0 to 1. */
export type Force = [number, number, number, number];
/** From, to (ms), and the force between. */
type Beat = readonly [number, number, number, number, number?, number?];
interface Pattern { beats: readonly Beat[]; /** Milliseconds for a phone, on and off in turn. */ phone?: number[] }

export const PATTERNS: Record<Bump, Pattern> = {
  snap: { beats: [[0, 60, 0, 0.35]] }, crisp: { beats: [[0, 60, 0.15, 0.55]] },
  turn: { beats: [[0, 70, 0.32, 0], [110, 170, 0.22, 0]], phone: [20] },
  slap: { beats: [[0, 80, 0.6, 0.35]], phone: [55] },
  // Three quick strokes. Rather nice.
  scratch: { beats: [[0, 60, 0.05, 0.5], [90, 150, 0.05, 0.6], [180, 260, 0.05, 0.45]], phone: [15, 30, 15, 30, 20] },
  land: { beats: [[0, 50, 0, 0.3], [80, 180, 0, 0.7]], phone: [15] },
  sting: { beats: [[0, 180, 1, 1, 1, 1], [180, 420, 0.7, 1, 0.5, 0.5], [420, 900, 0.35, 0.6, 0.2, 0.2]], phone: [200] },
  // It draws breath, waits, and lets go.
  sneeze: { beats: [[0, 160, 1, 0.9, 0.8, 0.8], [160, 380, 0.45, 0.3], [440, 520, 0.25, 0.1]], phone: [160] },
  horn: { beats: [[0, 170, 0.2, 0.35]] },
  crash: { beats: [[0, 140, 1, 1, 0.7, 0.7], [140, 300, 0.8, 0.3], [360, 440, 0.6, 0.2], [520, 580, 0.35, 0.1]], phone: [200] },
  folded: { beats: [[0, 90, 0.75, 0.3], [160, 260, 0.35, 0.5]], phone: [150] },
  // The pea in the whistle rattles under the finger that blows it.
  whistle: { beats: [[0, 60, 0, 0.7, 0, 0.9], [75, 135, 0, 0.5, 0, 0.6], [150, 210, 0, 0.7, 0, 0.9], [225, 380, 0, 0.55, 0, 0.7]], phone: [40, 20, 40] },
  puff: { beats: [[0, 120, 0, 0.12, 0, 0.25]] },
  scold: { beats: [[0, 110, 0.6, 0], [190, 380, 0.7, 0]], phone: [60, 60, 90] },
  perfect: { beats: [[0, 60, 0.35, 0.8]], phone: [18] }, good: { beats: [[0, 60, 0.12, 0.4]], phone: [10] }, miss: { beats: [[0, 200, 0.5, 0]], phone: [70] },
  leg: { beats: [[0, 60, 0.3, 0.1]] }, squat: { beats: [[0, 120, 0.5, 0.1]] },
  stamp: { beats: [[0, 90, 0.8, 0.25]], phone: [50] }, refuse: { beats: [[0, 60, 0.18, 0.12]], phone: [11] }, click: { beats: [[0, 60, 0.2, 0.45]], phone: [22] }, nothing: { beats: [[0, 60, 0.18, 0.28]], phone: [13] },
  deny: { beats: [[0, 120, 0.8, 0.2], [180, 320, 0.8, 0.3]], phone: [160] },
  // The settings menu shows off everything it has, one motor after the other.
  test: { beats: [[0, 160, 0.9, 0], [200, 360, 0, 0.9], [400, 560, 0, 0, 1, 0], [600, 760, 0, 0, 0, 1], [820, 1000, 0.8, 0.8, 0.8, 0.8]], phone: [60, 40, 60, 40, 120] },
};

export interface Feel { /** How tired the raised arms are. */ arm: number; /** Which arm: -1 left, 1 right. */ side: number; bee: number; anger: number; landed: boolean; itch: number; cheeks: number; smiling: boolean; /** He is about to look. */ dread: number; /** Little dignity left. */ heart: number; /** Something heavy rolls past. */ ground: number; /** The pose is wrong, and he sees it. */ wrong: boolean; /** The routine: place within the beat, 0 to 1. */ beat: number | null; breath: number }
export const NOTHING: Feel = { arm: 0, side: 0, bee: 0, anger: 0, landed: false, itch: 0, cheeks: 0, smiling: false, dread: 0, heart: 0, ground: 0, wrong: false, beat: null, breath: 1 };
const wave = (t: number, hz: number) => 0.5 + 0.5 * Math.sin(t * hz * Math.PI * 2), bump = (x: number, at: number, w: number) => Math.max(0, 1 - Math.abs(x - at) / w);

/** Everything that lasts, felt at once. The strongest wins in each motor, so that nothing turns to mush. */
export function layers(f: Feel, t: number): Force {
  const heavy: number[] = [], light: number[] = [], left: number[] = [], right: number[] = [];
  // Muscles shake faster the more tired they are, in the hand that holds them up.
  const a = Math.max(0, f.arm - 0.35) * 0.6, shake = a * (0.55 + 0.45 * wave(t, 3 + f.arm * 2.5)); heavy.push(shake * (f.side > 0 ? 0.6 : 1)); light.push(shake * (f.side > 0 ? 0.55 : 0.1));
  // Wings are heard before the feet are felt. Then the feet: small, uneven, and quicker with temper.
  if (f.landed) { const step = wave(t, 2.3) * wave(t, 5.1 + f.anger * 5); light.push(0.1 + f.anger * 0.65 + step * 0.28); heavy.push(f.anger > 0.6 ? (f.anger - 0.6) * 0.8 : 0); } else light.push(f.bee * (0.6 + 0.4 * wave(t, 6.5)));
  // An itch tickles in flutters that come closer together, and near the end it draws in breath.
  if (f.itch > 0) { const on = wave(t, 0.7 + f.itch * 2.6) > 0.55 ? 1 : 0; light.push(on * (0.08 + f.itch * 0.3)); if (f.itch > 0.8) { const g = (f.itch - 0.8) * 2.2; light.push(g); left.push(g * 0.7); right.push(g * 0.7); } }
  if (f.smiling) { left.push(0.06 + Math.max(0, f.cheeks - 0.4) * (0.7 + 0.5 * wave(t, 4 + f.cheeks * 5))); if (f.cheeks > 0.75) light.push((f.cheeks - 0.75) * wave(t, 7)); }
  heavy.push(f.dread * 0.4); right.push(f.breath < 1 ? 0.05 : 0);
  if (f.heart > 0) { const x = (t * (1.1 + f.heart * 0.7)) % 1; heavy.push(f.heart * 0.5 * Math.max(bump(x, 0.08, 0.08), 0.65 * bump(x, 0.32, 0.08))); }
  heavy.push(f.ground * (0.75 + 0.25 * wave(t, 5))); if (f.wrong) heavy.push(0.5);
  if (f.beat !== null) heavy.push(0.34 * Math.max(0, 1 - f.beat * 5));
  return [heavy, light, left, right].map(l => Math.min(1, Math.max(0, ...l))) as Force;
}

export class Rumble {
  private playing: { kind: Bump; at: number; side: number }[] = []; feel: Feel = NOTHING;
  play(kind: Bump, now: number, side = 0) { this.playing = this.playing.filter(p => p.kind !== kind); this.playing.push({ kind, at: now, side }); }
  stop() { this.playing = []; this.feel = NOTHING; }
  /** The force at a moment, in milliseconds. A slice lasts as long as `slice`, so short beats are not lost between two of them. */
  at(now: number, slice = 60): Force {
    const f = layers(this.feel, now / 1000); this.playing = this.playing.filter(p => now - p.at < PATTERNS[p.kind].beats.at(-1)![1]);
    for (const p of this.playing) for (const [from, to, h, l, lt = 0, rt = 0] of PATTERNS[p.kind].beats) {
      const x = now - p.at; if (x >= to || x + slice <= from) continue; let a = h, b = l;
      // A horn is felt on the side it comes from: 1 is right, 3 is left.
      if (p.kind === 'horn') { a = p.side === 1 ? 0 : p.side === 3 ? 0.45 : 0.15; b = p.side === 3 ? 0 : p.side === 1 ? 0.5 : 0.2; }
      [a, b, lt, rt].forEach((v, i) => { f[i] = Math.max(f[i]!, v); });
    } return f;
  }
}
