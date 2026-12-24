// The phone is the conductor: turn it and he turns, flick it and he swats, shake and the bee notices.
// Fed by the page's sensor events; holds no page code itself, so tests can move a pretend phone.
// Every number here is a first guess until somebody has stood up with a real phone.
import type { Act } from '../sim/shift';

export type MotionMode = 'off' | 'sitting' | 'standing';
/** How far the player turns for a quarter turn of the conductor, in degrees. */
export const QUARTER: Record<Exclude<MotionMode, 'off'>, number> = { sitting: 40, standing: 90 };
/** Share of a quarter that must be passed. Above a half, so the way back is longer than a wobble. */
const TURN_AT = 0.6;
/** Seconds past that point before it counts: a flick swings the phone round and back quicker than this. */
const TURN_HOLD = 0.12;
/** Seconds over which a crooked way of sitting becomes the new straight ahead. */
const SETTLE = 25;
/** m/s2 without gravity. Turning on the spot stays well below it. */
const FLICK = 18, FLICK_REST = 0.6;
/** Degrees a second. Thumbs at work rock a phone up to about QUIET; each PER_UNIT above it is one unit of the stick speed the bee already judges. */
const QUIET = 25, PER_UNIT = 25;
/** Seconds without a sensor event before the last reading is forgotten. */
const STALE = 0.3;
/** A vibration goes on shaking the phone a little after it ends. */
const AFTERSHOCK = 0.1;

type Quat = readonly [w: number, x: number, y: number, z: number];
const RAD = Math.PI / 180, mul = (a: Quat, b: Quat): Quat => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
/** The browser's three angles are applied about Z, then X, then Y. Z is up. */
export function pose(alpha: number, beta: number, gamma: number): Quat { const h = RAD / 2; return mul(mul([Math.cos(alpha * h), 0, 0, Math.sin(alpha * h)], [Math.cos(beta * h), Math.sin(beta * h), 0, 0]), [Math.cos(gamma * h), 0, Math.sin(gamma * h), 0]); }
const wrap = (d: number) => ((d + 180) % 360 + 360) % 360 - 180;
/** Degrees turned about the vertical from a to b, to the left, whatever tilting went on as well. */
export function turned(a: Quat, b: Quat) { const q = mul(b, [a[0], -a[1], -a[2], -a[3]]); return wrap(2 * Math.atan2(q[3], q[0]) / RAD); }

export class Motion {
  mode: MotionMode = 'sitting';
  /** Only while a shift is being worked. Going live takes the way the player faces as straight ahead. */
  private live = false;
  /** In a ceremony the conductor may not turn, so the player's turning is forgotten too. */
  private held = false;
  private from: Quat | null = null; private over = 0; private rate = 0; private seen = -9; private moved = -9; private quiet = -9; private deaf = -9;
  constructor(private readonly act: (a: Act) => void) {}

  run(live: boolean, held: boolean) { if (live !== this.live || held !== this.held) this.recenter(); if (!live) this.rate = 0; this.live = live; this.held = held; }
  recenter() { this.from = null; this.over = 0; }
  /** The phone's own vibration must not count as shaking or as a flick. */
  buzz(now: number, seconds: number) { this.deaf = Math.max(this.deaf, now + seconds + AFTERSHOCK); }
  /** True once this phone has shown that it can tell which way it points, and how it moves. */
  ready = { points: false, moves: false };
  get works() { return this.ready.points && this.ready.moves; }

  /** Which way the phone points. Angles in degrees, time in seconds. */
  point(alpha: number, beta: number, gamma: number, now: number) {
    this.ready.points = true; const q = pose(alpha, beta, gamma), dt = Math.min(0.1, Math.max(0, now - this.seen)); this.seen = now; if (!this.live || this.held || this.mode === 'off') return;
    if (!this.from) { this.from = q; return; }
    const quarter = QUARTER[this.mode], d = turned(this.from, q);
    if (Math.abs(d) < quarter * TURN_AT) { this.over = 0; this.shift(d * Math.min(1, dt / SETTLE)); return; }
    if (now < this.quiet) return; this.over += dt; if (this.over < TURN_HOLD) return;
    this.over = 0; this.shift(Math.sign(d) * quarter); this.act(d > 0 ? 'turnL' : 'turnR');
  }
  /** Turns straight ahead by some degrees to the left. */
  private shift(d: number) { if (this.from) this.from = mul([Math.cos(d * RAD / 2), 0, 0, Math.sin(d * RAD / 2)], this.from); }

  /** How the phone moves: acceleration without gravity in m/s2, rotation in degrees a second. */
  move(accel: number, rate: number, now: number) {
    this.ready.moves = true; const dt = Math.min(0.1, Math.max(0, now - this.moved)); this.moved = now; if (!this.live || this.mode === 'off') return;
    if (now < this.deaf) { this.rate = 0; return; }
    this.rate += (rate - this.rate) * (1 - Math.exp(-dt / 0.08)); if (accel > FLICK && now >= this.quiet) { this.quiet = now + FLICK_REST; this.over = 0; this.act('swat'); }
  }
  /** How hard the player is shaking, on the same scale as the speed of a stick. */
  shake(now: number) { return !this.live || this.mode === 'off' || now - this.moved > STALE || now < this.deaf ? 0 : Math.max(0, this.rate - QUIET) / PER_UNIT; }
}

/** Asks the phone to report its movements. Safari wants to be asked from a tap; Android just does it. */
export async function askForMotion() { for (const k of ['DeviceMotionEvent', 'DeviceOrientationEvent']) { const e = (globalThis as unknown as Record<string, { requestPermission?: () => Promise<string> } | undefined>)[k]; try { await e?.requestPermission?.(); } catch { /* refused: the buttons are still there */ } } }
export function listen(m: Motion, on: () => void) {
  const now = () => performance.now() / 1000, size = (...v: (number | null | undefined)[]) => Math.hypot(...v.map(x => x ?? 0)); let told = false; const tell = () => { if (!told && m.works) { told = true; on(); } };
  addEventListener('deviceorientation', e => { if (e.alpha === null || e.beta === null || e.gamma === null) return; m.point(e.alpha, e.beta, e.gamma, now()); tell(); });
  addEventListener('devicemotion', e => { const a = e.acceleration, r = e.rotationRate; if (a?.x == null || r?.alpha == null) return; m.move(size(a.x, a.y, a.z), size(r.alpha, r.beta, r.gamma), now()); tell(); });
}
