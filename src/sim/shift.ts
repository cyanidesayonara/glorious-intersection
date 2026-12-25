// One shift: the rules of standing in a road. No pictures, sounds or page elements here, so tests can play whole days in milliseconds.
import { Bee, type Places, type Spot } from './bee';
import { LANE, MOVE, Traffic, type Car, type CarType } from './traffic';

export type Pose = 'down' | 'out' | 'up' | 'salute' | 'mid';
export type Act = 'turnL' | 'turnR' | 'swat' | 'whistle';
export type PhotoKind = 'vipcrash' | 'sting' | 'whistle' | 'crash' | 'caught' | 'vipstop' | 'drop' | 'empty' | 'folded' | 'none';
export interface Hands { sticks: readonly { x: number; y: number }[]; speed: readonly number[]; take(a: Act): boolean; /** Below 1 the arm drifts less: keys cannot make fine corrections. */ drift: number }
export interface Reporter { say(text: string, secs?: number): void; hint(raw: string): void; pop(text: string, bad?: boolean): void; sound(name: string, arg?: number, /** Clockwise from the front, 0 to 3. */ side?: number): void; bump(strong: number, weak: number, ms: number): void; photo(kind: PhotoKind, severity: number, delay: number, at?: [number, number]): void; honk(side: number): void; tip(i: number): void; crash(x: number, z: number): void; restart(track: string): void; folded(x: number, z: number): void }
export type Wait = (dt: number) => boolean;
export type Script = Generator<Wait, void, unknown>;
const DEG = 180 / Math.PI, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function readPose(i: number, x: number, y: number): Pose {
  if (Math.hypot(x, y) < 0.5) return 'down'; const a = Math.atan2(y, x * (i ? 1 : -1)) * DEG;
  if (Math.abs(a) < 32) return 'out'; if (Math.abs(a - 90) <= 24) return 'up'; if (a > 114 && a < 166) return 'salute'; if (a < -58 && a > -122) return 'down'; return 'mid';
}
/** The Pedestrian: a cardboard citizen on a rope, towed across one arm of the junction. */
export interface Walker { side: number; u: number; v: number; dir: 1 | -1; fallen: number; x: number; z: number }
export const CROSSING = 10.6, KERB = 14.5;
const wander = (t: number, i: number) => (Math.sin(t * 0.83 + i * 2) + Math.sin(t * 1.37 + i * 5) * 0.7 + Math.sin(t * 2.9 + i) * 0.3) / 1.7;

export type Setpiece = 'none' | 'maintenance' | 'festival' | 'exchange' | 'parade' | 'roundabout' | 'drought';
/** Seconds it takes to read a line while also directing traffic. */
export const reading = (text: string) => 1 + text.length / 16;
export class Shift {
  t = 0; dignity = 100; over = false; cone = false; heading = 0;
  /** What the statue demands right now, left hand then right. Null outside ceremonies. */
  demand: [Pose, Pose] | null = null; hintZones: [Pose | null, Pose | null] | null = null;
  silence: number | null = null; motorcade = false; anthem = false; busy: number | null = null; quota: number | null = null; setpiece: Setpiece = 'none'; prop: 'fish' | 'cake' | null = null; /** How dark it is, how thick the fog, and how heavy the official drought. 0 to 1. */ night = 0; fog = 0; rain = 0; walkers: Walker[] = []; private grace = 0;
  watch = true; yaw = 0; turning = false; private yawTo = 0; private watchT = 5; private fake = false;
  arms = [{ x: 0, y: 0, pose: 'down' as Pose }, { x: 0, y: 0, pose: 'down' as Pose }]; tired = [0, 0]; /** Gymnastics: the bee expects movement. */ gym = false; flail = 0; swat = 0; hurry = 0; ok = true; still = 0; bestStill = 0; quiet = 0; emptyT = 0;
  readonly stats = { through: 0, crashes: 0, stings: 0, honks: 0, swats: 0, landed: false, hadCeremony: false }; readonly traffic: Traffic; readonly bees: Bee[]; beeTold = false; open = [false, false, false, false];
  private script: Script | null; private wait: Wait | null = null; private dropT = 0; private vipStop = 0; private scold = 0; private crispT = 0; private lastDown = [0, 0]; private was: Pose[] = ['down', 'down'];
  constructor(script: (s: Shift) => Script, places: Places, readonly out: Reporter, readonly random: () => number = Math.random, /** 0 on the first day, 1 on the last. */ readonly level = 0.5) {
    this.traffic = new Traffic(random); this.traffic.patience = 8 - 3.5 * level; const bee = () => new Bee(places, random, { land: s => this.landed(s), sting: () => this.stung() }); this.bees = [bee(), bee()]; this.script = script(this);
  }
  get bee() { return this.bees.find(b => b.state === 'land') ?? this.bees.find(b => b.near) ?? this.bees[0]!; }
  get beeNear() { return this.bees.some(b => b.near); }
  get ceremony() { return this.demand !== null; }

  // Words for the day scripts.
  sec(n: number): Wait { let t = n; return dt => (t -= dt) <= 0; }
  until(fn: () => boolean, max = 1e9): Wait { let t = max; return dt => (t -= dt) <= 0 || fn(); }
  private heardAt = 0; /** Seconds the warning about the bee still has to itself. */ private beeTip = 0;
  say(text: string, secs = 5) { const n = Math.max(secs, reading(text)); this.heardAt = this.t + n; this.out.say(text, n); }
  /** Until the last thing said has had time to be read. */
  heard(): Wait { return () => this.t >= this.heardAt; }
  hint(raw = '', zones: Shift['hintZones'] = null) { this.hintZones = zones ?? this.demand; if (!raw && this.beeTip > 0) return; this.beeTip = 0; this.out.hint(raw); }
  spawn(from: number, type?: CarType, d?: number) { return this.traffic.spawn(from, type, d); }
  /** His head is on its way back, but he cannot see you yet. */
  get returning() { return !this.watch && this.yawTo === 0; }
  begin(demand: [Pose, Pose]) { this.demand = demand; this.hintZones = demand; this.stats.hadCeremony = true; this.watch = true; this.watchT = 5.5; this.yawTo = 0; }
  end() { this.demand = null; this.hintZones = null; }
  buzz(n = 1) { this.bees.slice(0, n).forEach(b => b.arrive()); }
  hush() { this.bees.forEach(b => b.leave()); }
  /** A new pose is demanded. Nobody is punished for the first moments. */
  call(demand: [Pose, Pose], grace: number, show = true) { this.demand = demand; this.hintZones = show ? demand : null; this.grace = grace; }
  walk(side: number, v = 1.9) { const dir = this.random() < 0.5 ? 1 : -1, w: Walker = { side, u: -KERB * dir, v, dir, fallen: 0, x: 0, z: 0 }; this.place(w); this.walkers.push(w); return w; }
  private place(w: Walker) { const [mx, mz] = MOVE[w.side]!; w.x = -mx * CROSSING - mz * w.u; w.z = -mz * CROSSING + mx * w.u; }
  /** Nothing comes back from zero, or holding the pose would undo the last blow before anybody has seen it. */
  score(n: number, text?: string) { if (this.dignity > 0) this.dignity = clamp(this.dignity + n, 0, 100); if (text) this.out.pop(text, n < 0); }
  turn(k: number) { this.heading = (this.heading + k + 4) % 4; }

  private landed(_: Spot) { this.stats.landed = true; this.out.bump(0, 0.6, 120); if (!this.beeTold) { const tip = this.ceremony ? 'Bee! Move slowly. Press {swat}, but only while the statue looks away' : 'Bee! Sudden moves make it sting. Press {swat} while the statue looks away'; this.beeTold = true; this.beeTip = reading(tip) + 1; this.out.hint(tip); } }
  private stung() { this.stats.stings++; this.flail = 1.35; this.quiet = 1.5; this.score(-10, 'Stung'); this.out.sound('sting'); this.out.bump(1, 1, 900); this.still = 0; this.out.photo('sting', 8, 0.33); }
  private readonly events = {
    // During a ceremony nobody may be sent, so nobody can be blamed for the noise.
    honk: (c: Car) => { const side = (c.from - this.heading + 4) % 4; this.stats.honks++; this.out.sound('horn', c.id, side); this.out.bump(0.1, 0.35, 180); if (!this.ceremony) this.score(-0.6 - 0.9 * this.level); this.out.honk(side); },
    through: (c: Car) => { this.stats.through++; if (this.quota !== null && this.quota > 0) this.quota--; if (!c.vip) { this.score(2 - 1.4 * this.level); this.out.sound('good'); } },
    screech: () => this.out.sound('screech'),
    crash: (x: number, z: number, a: Car, b: Car) => { this.stats.crashes++; const vip = a.vip || b.vip; this.score(vip ? -30 : -14, vip ? 'That was the motorcade' : 'Collision'); this.out.sound('crash'); this.out.bump(1, 1, 480); this.out.crash(x, z); this.out.photo(vip ? 'vipcrash' : 'crash', vip ? 9 : 6, 0.22, [x, z]); this.out.tip(Math.floor(this.random() * 7)); },
  };

  private crossings(dt: number) {
    for (const w of this.walkers) {
      if (w.fallen) { w.fallen += dt; continue; } w.u += w.v * w.dir * dt; this.place(w);
      const hit = this.traffic.cars.find(c => !c.wreck && c.v > 0.5 && c.from % 2 === w.side % 2 && Math.abs(c.d - (c.from === w.side ? CROSSING : -CROSSING)) < c.len / 2 + 0.2 && Math.abs(w.u - (c.from === w.side ? LANE : -LANE)) < c.wid / 2 + 0.45);
      if (hit) { w.fallen = 0.01; this.score(-12, 'Citizen folded'); this.out.sound('slap'); this.out.bump(0.7, 0.5, 220); this.out.folded(w.x, w.z); this.out.photo('folded', 6, 0.15, [w.x, w.z]); }
      else if (w.u * w.dir > KERB) { w.fallen = 9; this.score(4, 'Pedestrian delivered'); this.out.sound('good'); }
    }
    this.walkers = this.walkers.filter(w => w.fallen < 3);
  }
  private lookAround(dt: number) {
    this.watchT -= dt; if (this.motorcade) this.yawTo = 0;
    else if (this.watchT <= 0) {
      if (this.fake) { this.yawTo = 0; this.fake = false; this.watchT = 3 + this.random() * 2; }
      else if (this.yawTo === 0) { const side = this.random() < 0.5 ? -1 : 1; this.fake = this.ceremony && this.random() < 0.1 + 0.3 * this.level; this.yawTo = side * (this.fake ? 0.3 : 1.25); this.watchT = this.fake ? 0.8 : this.ceremony ? (3.4 + this.random() * 1.6) * (1.3 - 0.4 * this.level) : 6 + this.random() * 3; }
      else { this.yawTo = 0; this.watchT = this.ceremony ? (5 + this.random() * 3.5) * (0.8 + 0.4 * this.level) : 5 + this.random() * 2; }
    }
    const d = this.yawTo - this.yaw; this.turning = Math.abs(d) > 0.01; this.yaw += clamp(d, -1.5 * dt, 1.5 * dt); this.watch = Math.abs(this.yaw) < 0.42;
  }

  step(dt: number, hands: Hands) {
    this.t += dt; const alive = !this.cone && !this.over;
    if (this.script && alive && (!this.wait || this.wait(dt))) { const n = this.script.next(); if (n.done) { this.script = null; this.wait = null; this.over = true; } else this.wait = n.value; }
    if (this.beeTip > 0 && (this.beeTip -= dt) <= 0) this.out.hint('');
    this.flail = Math.max(0, this.flail - dt); this.swat = Math.max(0, this.swat - dt); this.quiet -= dt; this.lookAround(dt); const landed = this.bee.state === 'land';
    this.arms.forEach((st, i) => {
      const r = hands.sticks[i]!, up = Math.hypot(r.x, r.y) > 0.4; let x = r.x, y = r.y; this.tired[i] = clamp(this.tired[i]! + dt * (up ? (this.ceremony ? 1 / 11 : 1 / 45) : -1 / 1.8), 0, 1);
      // Tiredness makes the arm drift; correcting it is the player's job.
      if (up && alive) { const f = this.tired[i]! ** 1.2, a = (f * (this.ceremony ? (i ? 46 : 26) : 14) * wander(this.t, i) * (landed ? 1.3 : 1) * hands.drift * (0.62 + 0.6 * this.level) + Math.sin(this.t * 47 + i) * f * 2.2) / DEG, c = Math.cos(a), s = Math.sin(a); x = r.x * c - r.y * s; y = r.x * s + r.y * c; }
      if (!alive) x = y = 0; if (this.flail > 0) { const p = this.t * 21 + i; x = Math.cos(p); y = Math.sin(p); } st.x = x; st.y = y; st.pose = readPose(i, x, y); if (st.pose === 'down') this.lastDown[i] = this.t;
      if (st.pose !== this.was[i]) { const since = this.t - this.lastDown[i]!; if (alive && this.flail <= 0 && ['out', 'up', 'salute'].includes(st.pose)) { if (since < 0.15 && this.t > this.crispT && !this.ceremony) { this.crispT = this.t + 2.5; this.score(1, 'Crisp'); } if (since < 0.4) { this.out.sound('snap'); this.out.bump(0, 0.35, 70); } } this.was[i] = st.pose; }
    });
    if (!alive) { this.traffic.update(dt, [true, false, true, false], false, false, {}); this.hush(); for (const b of this.bees) b.update(dt, { spots: ['nose'], stay: 1, rest: 9, motion: 0 }); this.crossings(dt); return; }
    if (this.flail <= 0) this.acts(hands, landed); else for (const a of ['turnL', 'turnR', 'swat', 'whistle'] as const) hands.take(a);
    this.hurry = Math.max(0, this.hurry - dt);
    // Arms pointing out release the road on that side. A flailing conductor releases all of them.
    const h = this.heading, open = [false, false, false, false]; if (this.arms[0]!.pose === 'out') open[(h + 3) % 4] = true; if (this.arms[1]!.pose === 'out') open[(h + 1) % 4] = true; if (this.flail > 0) open.fill(true); if (this.silence !== null) open.fill(false);
    this.open = open; this.traffic.update(dt, open, this.flail <= 0 && !this.ceremony && this.arms.some(a => a.pose === 'up'), this.hurry > 0, this.events); this.crossings(dt);
    if (this.demand) this.ceremonyRules(dt, this.demand); else this.ok = true; if (this.busy !== null) this.busyRules(dt); if (this.silence !== null) this.silence = Math.max(0, this.silence - dt);
    this.bees.forEach((b, i) => b.update(dt, { spots: i ? ['hat', 'left'] : this.ceremony ? ['nose', 'nose', 'nose', 'right', 'hat'] : ['nose', 'left', 'right', 'hat'], stay: this.ceremony ? 9 : 6, rest: this.ceremony ? 7 : 10, motion: this.gym ? 0 : Math.max(...hands.speed), calm: 2 - 0.7 * this.level }));
    if (this.dignity <= 0) { this.cone = true; this.end(); this.silence = null; this.busy = null; this.anthem = this.motorcade = false; this.prop = null; this.script = null; this.out.hint(''); this.out.photo('drop', 1, 0); }
  }
  private acts(hands: Hands, landed: boolean) {
    for (const [act, k] of [['turnL', -1], ['turnR', 1]] as const) if (hands.take(act)) { if (this.ceremony) { if (this.watch) { this.score(-2, 'Do not turn your back'); this.out.sound('tut'); } } else { this.turn(k); this.out.sound('heel'); this.out.bump(0.25, 0, 80); if (landed) this.bee.anger += 0.5; } }
    if (hands.take('swat')) { this.stats.swats++; this.swat = 0.34; this.still = 0; this.out.sound('slap'); this.out.bump(0.5, 0.3, 110); const hit = this.bees.map(b => b.swat(this.ceremony ? 5 + this.random() * 3 : 9)).some(Boolean); if (this.watch) { this.score(-8, 'He saw that'); this.out.sound('tut'); this.out.photo('caught', 5, 0.08); } else if (hit) this.out.pop('Unseen'); }
    if (hands.take('whistle')) { this.out.sound('whistle'); this.out.bump(0, 0.8, 380); if (this.silence !== null) { this.score(-12, 'It was a minute of silence'); this.out.photo('whistle', 7, 0.1); } else { this.hurry = 2; for (const c of this.traffic.cars) c.wait = 0; } }
  }
  private ceremonyRules(dt: number, want: [Pose, Pose]) {
    if (this.grace > 0) { this.grace -= dt; this.dropT = 0; this.ok = true; return; }
    const ok = this.ok = this.arms.every((a, i) => a.pose === want[i]) && this.swat <= 0 && this.flail <= 0;
    if (this.watch && !ok && this.flail <= 0) { this.dropT += dt; if (this.dropT > 0.35) { this.score(-(this.gym ? 11 : this.motorcade ? 4 + 2 * this.level : 5 + 4 * this.level) * dt); if (this.t > this.scold) { this.scold = this.t + 1.8; this.out.pop(this.gym ? 'He did not say that' : 'Hold the pose', true); this.out.sound('tut'); } if (this.dropT > 1) this.out.photo('drop', 3, 0.05); } } else this.dropT = 0;
    if (ok) { this.still += dt; this.score((1 - 0.5 * this.level) * dt); this.bestStill = Math.max(this.bestStill, this.still); } else if (this.watch) this.still = 0;
    if (this.motorcade && this.traffic.cars.some(c => c.vip && c.stuck && c.d < 20)) { this.vipStop += dt; this.score(-9 * dt); if (this.vipStop > 0.5 && this.t > this.scold) { this.scold = this.t + 1.8; this.out.pop('The motorcade has stopped', true); } if (this.vipStop > 1) this.out.photo('vipstop', 4, 0.05); } else this.vipStop = 0;
  }
  /** The foreign press is here: something must be moving through the junction at all times. The cars go round the block. */
  private busyRules(dt: number) {
    this.busy = Math.max(0, this.busy! - dt); const lively = this.traffic.cars.some(c => !c.wreck && c.v > 3 && Math.abs(c.d) < 34); this.emptyT = lively ? 0 : this.emptyT + dt;
    if (this.emptyT > 2.2) { this.score(-6 * dt); if (this.t > this.scold) { this.scold = this.t + 2; this.out.pop('It looks empty', true); this.out.sound('tut'); } if (this.emptyT > 3) this.out.photo('empty', 4, 0.05); }
  }
}
