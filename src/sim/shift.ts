// One shift: the rules of standing in a road. No pictures, sounds or page elements here, so tests can play whole days in milliseconds.
import { Bee, type Places, type Spot } from './bee';
import { Routine, type Step } from './routine';
import { LANE, MOVE, Traffic, type Car, type CarType } from './traffic';
import { Breath, Itch, Smile } from './urges';

export type Pose = 'down' | 'out' | 'up' | 'salute' | 'mid';
export type Act = 'turnL' | 'turnR' | 'swat' | 'whistle';
export type PhotoKind = 'vipcrash' | 'sting' | 'whistle' | 'crash' | 'caught' | 'vipstop' | 'drop' | 'empty' | 'folded' | 'sneeze' | 'none';
/** Things the hands should feel. The rules only say what happened; `app/rumble.ts` decides how it feels. */
export type Bump = 'snap' | 'crisp' | 'land' | 'sting' | 'horn' | 'crash' | 'folded' | 'turn' | 'slap' | 'scratch' | 'sneeze' | 'whistle' | 'puff' | 'scold' | 'perfect' | 'good' | 'miss' | 'leg' | 'squat' | 'stamp' | 'refuse' | 'click' | 'nothing' | 'deny' | 'test';
export interface Hands { sticks: readonly { x: number; y: number }[]; speed: readonly number[]; take(a: Act): boolean; /** Below 1 the arm drifts less: keys cannot make fine corrections. */ drift: number; /** How wide the player wants to smile, 0 to 1. */ smile?: number }
export interface Reporter { say(text: string, secs?: number): void; hint(raw: string): void; pop(text: string, bad?: boolean): void; sound(name: string, arg?: number, /** Clockwise from the front, 0 to 3. */ side?: number): void; /** `side` counts clockwise from the front. */ bump(kind: Bump, side?: number): void; photo(kind: PhotoKind, severity: number, delay: number, at?: [number, number]): void; honk(side: number): void; tip(i: number): void; crash(x: number, z: number): void; restart(track: string): void; folded(x: number, z: number): void }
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

export type Setpiece = 'none' | 'maintenance' | 'festival' | 'exchange' | 'parade' | 'roundabout' | 'drought' | 'rest';
/** Seconds it takes to read a line while also directing traffic. */
export const reading = (text: string) => 1 + text.length / 16;
export class Shift {
  t = 0; dignity = 100; over = false; cone = false; heading = 0;
  /** What the statue demands right now, left hand then right. Null outside ceremonies. */
  demand: [Pose, Pose] | null = null; hintZones: [Pose | null, Pose | null] | null = null;
  silence: number | null = null; motorcade = false; anthem = false; busy: number | null = null; quota: number | null = null; setpiece: Setpiece = 'none'; prop: 'fish' | 'cake' | null = null; /** How dark it is, how thick the fog, and how heavy the official drought. 0 to 1. */ night = 0; fog = 0; rain = 0; walkers: Walker[] = []; private grace = 0;
  watch = true; yaw = 0; turning = false; private yawTo = 0; private watchT = 5; private fake = false;
  arms = [{ x: 0, y: 0, pose: 'down' as Pose }, { x: 0, y: 0, pose: 'down' as Pose }]; tired = [0, 0]; flail = 0; swat = 0; /** Seconds the whistle stays between his lips. */ blown = 0; /** How swollen the nose is, 0 to 1. It goes down slowly. */ swollen = 0; hurry = 0; ok = true; still = 0; bestStill = 0; quiet = 0; emptyT = 0;
  readonly stats = { through: 0, crashes: 0, stings: 0, honks: 0, swats: 0, landed: false, hadCeremony: false, sneezes: 0, /** Offences with a name. Horns have none. A shift without any earns the pin. */ marks: 0, /** How often each one was committed, by its name. */ faults: {} as Record<string, number>, /** Seconds: looked at, and with an arm up. */ watched: 0, raised: 0, turns: 0, whistles: 0, scratched: 0, delivered: 0 }; readonly traffic: Traffic; readonly bees: Bee[]; beeTold = false; private itchTold = false; open = [false, false, false, false];
  /** What his face should show while he is looked at. */ mood: 'smile' | 'grave' | null = null; readonly smile = new Smile(); readonly itch: Itch; readonly breath: Breath; /** The exercise routine, on Sundays. */ routine: Routine | null = null; /** The same, kept for the review once the music has stopped. */ danced: Routine | null = null; private feint = false; private sour = 0;
  private script: Script | null; private wait: Wait | null = null; private dropT = 0; private vipStop = 0; private scold = 0; private crispT = 0; private lastDown = [0, 0]; private was: Pose[] = ['down', 'down'];
  constructor(script: (s: Shift) => Script, places: Places, readonly out: Reporter, readonly random: () => number = Math.random, /** 0 on the first day, 1 on the last. */ readonly level = 0.5) {
    this.traffic = new Traffic(random); this.traffic.patience = 8 - 3.5 * level; const bee = () => new Bee(places, random, { land: s => this.landed(s), sting: s => this.stung(s) }); this.bees = [bee(), bee()]; this.itch = new Itch(random, () => this.sneezed()); this.breath = new Breath(level); this.script = script(this);
  }
  get bee() { return this.bees.find(b => b.state === 'land') ?? this.bees.find(b => b.near) ?? this.bees[0]!; }
  get beeNear() { return this.bees.some(b => b.near); }
  get ceremony() { return this.demand !== null || this.routine !== null; }
  get gym() { return this.routine !== null; }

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
  /** Said to his face, and written down. */
  private blame(text: string) { this.stats.marks++; this.stats.faults[text] = (this.stats.faults[text] ?? 0) + 1; }
  private reproach(text: string) { this.scold = this.t + 1.8; this.blame(text); this.out.pop(text, true); }
  /** Nothing comes back from zero, or holding the pose would undo the last blow before anybody has seen it. */
  score(n: number, text?: string) { if (n < 0 && text) this.blame(text); if (this.dignity > 0) this.dignity = clamp(this.dignity + n, 0, 100); if (text) this.out.pop(text, n < 0); }
  /** Compulsory Rest begins. The cards are written by the day script. */
  exercise() {
    const lose = 3 + 4 * this.level; this.hush(); this.stats.hadCeremony = true; return this.routine = this.danced = new Routine(this.random, (v, c, step) => {
      if (v === 'perfect' || v === 'good') { this.score(v === 'perfect' ? 0.25 : 0.1); this.out.bump(v); this.out.sound(v === 'perfect' ? 'clap' : 'step', this.routine!.streak); if (this.routine!.streak % 12 === 0) this.out.pop(['In step', 'Alarmingly healthy', 'The nation sweats'][Math.floor(this.routine!.streak / 12 - 1) % 3]!); }
      else if (v === 'miss') { this.score(-lose, c!.arms ? 'Wrong arms' : 'Missed'); this.out.bump('miss'); this.out.sound('tut'); if (this.routine!.misses > 2) this.out.photo('drop', 3, 0.05); }
      else if (v === 'trap') { this.score(-lose - 2, 'Nobody ordered that'); this.out.bump('scold'); this.out.sound('tut'); }
      else if (v === 'stray') { this.score(-1.5, step === 'whistle' ? 'Unordered whistle' : 'Unordered leg'); this.out.bump('leg'); }
    });
  }
  turn(k: number) { this.heading = (this.heading + k + 4) % 4; }

  private landed(_: Spot) { this.stats.landed = true; this.out.bump('land'); if (!this.beeTold) { const tip = this.ceremony ? 'Bee! Move slowly. Press {swat}, but only while the statue looks away' : 'Bee! Sudden moves make it sting. Press {swat} while the statue looks away'; this.beeTold = true; this.tip(tip); } }
  /** A warning that a script may not wipe away before it has been read. */
  private tip(text: string) { this.beeTip = reading(text) + 1; this.out.hint(text); }
  private stung(at: Spot) { this.stats.stings++; if (at === 'nose') this.swollen = 1; this.flail = 1.35; this.quiet = 1.5; this.score(-10, 'Stung'); this.out.sound('sting'); this.out.bump('sting'); this.still = 0; this.out.photo('sting', 8, 0.33); }
  private sneezed() { this.stats.sneezes++; this.flail = 0.75; this.still = 0; this.out.sound('achoo'); this.out.bump('sneeze'); this.out.photo('sneeze', 5, 0.12); this.bees.forEach(b => b.swat(8)); if (this.watch) this.score(-7, 'Sneezed at the statue'); else this.out.pop('Achoo. Nobody saw'); }
  private readonly events = {
    // During a ceremony nobody may be sent, so nobody can be blamed for the noise.
    honk: (c: Car) => { const side = (c.from - this.heading + 4) % 4; this.stats.honks++; this.out.sound('horn', c.id, side); this.out.bump('horn', side); if (!this.ceremony) this.score(-0.6 - 0.9 * this.level); this.out.honk(side); },
    through: (c: Car) => { this.stats.through++; if (this.quota !== null && this.quota > 0) this.quota--; if (!c.vip) { this.score(0.5 - 0.3 * this.level); this.out.sound('good'); } },
    screech: () => this.out.sound('screech'),
    crash: (x: number, z: number, a: Car, b: Car) => { this.stats.crashes++; const vip = a.vip || b.vip; this.score(vip ? -30 : -14, vip ? 'That was the motorcade' : 'Collision'); this.out.sound('crash'); this.out.bump('crash'); this.out.crash(x, z); this.out.photo(vip ? 'vipcrash' : 'crash', vip ? 9 : 6, 0.22, [x, z]); this.out.tip(Math.floor(this.random() * 7)); },
  };

  private crossings(dt: number) {
    for (const w of this.walkers) {
      if (w.fallen) { w.fallen += dt; continue; } w.u += w.v * w.dir * dt; this.place(w);
      const hit = this.traffic.cars.find(c => !c.wreck && c.v > 0.5 && c.from % 2 === w.side % 2 && Math.abs(c.d - (c.from === w.side ? CROSSING : -CROSSING)) < c.len / 2 + 0.2 && Math.abs(w.u - (c.from === w.side ? LANE : -LANE)) < c.wid / 2 + 0.45);
      if (hit) { w.fallen = 0.01; this.score(-12, 'Citizen folded'); this.out.sound('slap'); this.out.bump('folded'); this.out.folded(w.x, w.z); this.out.photo('folded', 6, 0.15, [w.x, w.z]); }
      else if (w.u * w.dir > KERB) { w.fallen = 9; this.stats.delivered++; this.score(4, 'Pedestrian delivered'); this.out.sound('good'); }
    }
    this.walkers = this.walkers.filter(w => w.fallen < 3);
  }
  private lookAround(dt: number) {
    this.watchT -= dt; if (this.motorcade || this.routine) this.yawTo = 0;
    else if (this.watchT <= 0) {
      if (this.fake) { this.yawTo = 0; this.fake = false; this.watchT = 3 + this.random() * 2; }
      else if (this.yawTo === 0) { const side = this.random() < 0.5 ? -1 : 1; this.fake = this.ceremony && this.random() < 0.1 + 0.3 * this.level && !(this.feint && this.mood === 'smile'); this.feint = this.fake; this.yawTo = side * (this.fake ? 0.3 : 1.25); this.watchT = this.fake ? 0.8 : this.ceremony ? (3.4 + this.random() * 1.6) * (1.3 - 0.4 * this.level) : 6 + this.random() * 3; }
      else { this.yawTo = 0; this.watchT = this.ceremony ? (5 + this.random() * 3.5) * (0.8 + 0.4 * this.level) : 5 + this.random() * 2; }
    }
    const d = this.yawTo - this.yaw; this.turning = Math.abs(d) > 0.01; this.yaw += clamp(d, -1.5 * dt, 1.5 * dt); this.watch = Math.abs(this.yaw) < 0.42;
  }

  step(dt: number, hands: Hands) {
    this.t += dt; const alive = !this.cone && !this.over;
    if (this.script && alive && (!this.wait || this.wait(dt))) { const n = this.script.next(); if (n.done) { this.script = null; this.wait = null; this.over = true; } else this.wait = n.value; }
    if (this.beeTip > 0 && (this.beeTip -= dt) <= 0) this.out.hint('');
    this.flail = Math.max(0, this.flail - dt); this.swat = Math.max(0, this.swat - dt); this.blown = Math.max(0, this.blown - dt); this.swollen = Math.max(0, this.swollen - dt / 45); this.quiet -= dt; this.lookAround(dt); this.smile.update(dt, alive ? hands.smile ?? 0 : 0); this.breath.update(dt); if (alive) this.itch.update(dt, !this.watch && this.flail <= 0); if (alive && !this.itchTold && this.itch.level > 0.1 && this.beeTip <= 0) { this.itchTold = true; this.tip('Your nose itches. Scratch it with {swat} while he looks away, or it will become a sneeze'); } const landed = this.bee.state === 'land'; if (alive) { if (this.watch) this.stats.watched += dt; if (hands.sticks.some(r => Math.hypot(r.x, r.y) > 0.4)) this.stats.raised += dt; }
    this.arms.forEach((st, i) => {
      const r = hands.sticks[i]!, up = Math.hypot(r.x, r.y) > 0.4; let x = r.x, y = r.y; this.tired[i] = clamp(this.tired[i]! + dt * (up ? (this.ceremony ? 1 / 11 : 1 / 45) : -1 / 1.8), 0, 1);
      // Tiredness makes the arm drift; correcting it is the player's job.
      if (up && alive) { const f = this.tired[i]! ** 1.2, a = (f * (this.gym ? 8 : this.ceremony ? (i ? 46 : 26) : 14) * wander(this.t, i) * (landed ? 1.3 : 1) * hands.drift * (0.62 + 0.6 * this.level) + Math.sin(this.t * 47 + i) * f * 2.2) / DEG, c = Math.cos(a), s = Math.sin(a); x = r.x * c - r.y * s; y = r.x * s + r.y * c; }
      if (!alive) x = y = 0; if (this.flail > 0) { const p = this.t * 21 + i; x = Math.cos(p); y = Math.sin(p); } st.x = x; st.y = y; st.pose = readPose(i, x, y); if (st.pose === 'down') this.lastDown[i] = this.t;
      if (st.pose !== this.was[i]) { const since = this.t - this.lastDown[i]!; if (alive && this.flail <= 0 && ['out', 'up', 'salute'].includes(st.pose)) { if (since < 0.15 && this.t > this.crispT && !this.ceremony) { this.crispT = this.t + 2.5; this.score(1, 'Crisp'); } if (since < 0.4) { this.out.sound('snap'); this.out.bump('snap'); } } this.was[i] = st.pose; }
    });
    if (!alive) { this.traffic.update(dt, [true, false, true, false], false, false, {}); this.hush(); for (const b of this.bees) b.update(dt, { spots: ['nose'], stay: 1, rest: 9, motion: 0 }); this.crossings(dt); return; }
    if (this.routine) this.drill(dt, hands); else if (this.flail <= 0) this.acts(hands, landed); else for (const a of ['turnL', 'turnR', 'swat', 'whistle'] as const) hands.take(a);
    this.hurry = Math.max(0, this.hurry - dt);
    // Arms pointing out release the road on that side. A flailing conductor releases all of them.
    const h = this.heading, open = [false, false, false, false]; if (this.arms[0]!.pose === 'out') open[(h + 3) % 4] = true; if (this.arms[1]!.pose === 'out') open[(h + 1) % 4] = true; if (this.flail > 0) open.fill(true); if (this.silence !== null) open.fill(false);
    this.open = open; this.traffic.update(dt, open, this.flail <= 0 && !this.ceremony && this.arms.some(a => a.pose === 'up'), this.hurry > 0, this.events); this.crossings(dt);
    if (this.demand) this.ceremonyRules(dt, this.demand); else this.ok = true; this.faceRules(dt); if (this.busy !== null) this.busyRules(dt); if (this.silence !== null) this.silence = Math.max(0, this.silence - dt);
    this.bees.forEach((b, i) => b.update(dt, { spots: i ? ['hat', 'left'] : this.ceremony ? ['nose', 'nose', 'nose', 'right', 'hat'] : ['nose', 'left', 'right', 'hat'], stay: this.ceremony ? 9 : 6, rest: this.ceremony ? 7 : 10, motion: Math.max(...hands.speed), calm: 2 - 0.7 * this.level }));
    if (this.dignity <= 0) { this.cone = true; this.end(); this.silence = null; this.busy = null; this.anthem = this.motorcade = false; this.prop = this.mood = this.routine = null; this.itch.stop(); this.script = null; this.out.hint(''); this.out.photo('drop', 1, 0); }
  }
  private drill(dt: number, hands: Hands) {
    const r = this.routine!, hit = new Set<Step>(); for (const [act, step] of [['turnL', 'legL'], ['turnR', 'legR'], ['swat', 'squat'], ['whistle', 'whistle']] as const) if (hands.take(act)) { hit.add(step); if (step === 'whistle') { this.blown = 0.5; this.out.sound('whistle'); this.out.bump('whistle'); } }
    r.update(dt, { arms: this.arms, smile: this.smile.width, pressed: s => hit.has(s) }); this.hintZones = r.zones;
  }
  /** The face counts too, but only while he looks, and not in the first moment. */
  private faceRules(dt: number) {
    const wrong = this.watch && this.flail <= 0 && (this.mood === 'smile' ? !this.smile.on : this.mood === 'grave' && this.smile.on); this.sour = wrong ? this.sour + dt : 0; if (this.sour < 0.7) return;
    this.score(-(3 + 4 * this.level) * dt); if (this.t > this.scold) { this.reproach(this.mood === 'grave' ? 'Nobody smiles at a goldfish’s funeral' : this.smile.gone ? 'Your cheeks gave up' : 'Look happier'); this.out.sound('tut'); this.out.bump('scold'); }
  }
  private acts(hands: Hands, landed: boolean) {
    for (const [act, k] of [['turnL', -1], ['turnR', 1]] as const) if (hands.take(act)) { if (this.ceremony) { if (this.watch) { this.score(-2, 'Do not turn your back'); this.out.sound('tut'); } } else { this.turn(k); this.stats.turns++; this.out.sound('heel'); this.out.bump('turn'); if (landed) this.bee.anger += 0.5; } }
    if (hands.take('swat')) { this.stats.swats++; this.swat = 0.34; this.still = 0; this.out.sound(this.prop ? 'slap' : 'bonk'); const itched = this.itch.scratch(); this.out.bump(itched ? 'scratch' : 'slap'); const hit = this.bees.map(b => b.swat(this.ceremony ? 5 + this.random() * 3 : 9)).some(Boolean); if (this.watch) { this.score(-8, 'He saw that'); this.out.sound('tut'); this.out.bump('scold'); this.out.photo('caught', 5, 0.08); } else if (hit || itched) this.stats.scratched += Number(itched), this.out.pop(itched ? 'Scratched, unseen' : 'Unseen'); }
    if (hands.take('whistle')) { if (!this.breath.blow()) { this.out.sound('puff'); this.out.bump('puff'); return; } this.blown = 0.5; this.stats.whistles++; this.out.sound('whistle'); this.out.bump('whistle'); if (this.silence !== null) { this.score(-12, 'It was a minute of silence'); this.out.photo('whistle', 7, 0.1); } else { this.hurry = 2; for (const c of this.traffic.cars) c.wait = 0; } }
  }
  private ceremonyRules(dt: number, want: [Pose, Pose]) {
    if (this.grace > 0) { this.grace -= dt; this.dropT = 0; this.ok = true; return; }
    const ok = this.ok = this.arms.every((a, i) => a.pose === want[i]) && this.swat <= 0 && this.flail <= 0;
    if (this.watch && !ok && this.flail <= 0) { this.dropT += dt; if (this.dropT > 0.35) { this.score(-(this.motorcade ? 4 + 2 * this.level : 5 + 4 * this.level) * dt); if (this.t > this.scold) { this.reproach('Hold the pose'); this.out.bump('scold'); this.out.sound('tut'); } if (this.dropT > 1) this.out.photo('drop', 3, 0.05); } } else this.dropT = 0;
    if (ok) { this.still += dt; this.score((0.25 - 0.15 * this.level) * dt); this.bestStill = Math.max(this.bestStill, this.still); } else if (this.watch) this.still = 0;
    if (this.motorcade && this.traffic.cars.some(c => c.vip && c.stuck && c.d < 20)) { this.vipStop += dt; this.score(-9 * dt); if (this.vipStop > 0.5 && this.t > this.scold) { this.reproach('The motorcade has stopped'); } if (this.vipStop > 1) this.out.photo('vipstop', 4, 0.05); } else this.vipStop = 0;
  }
  /** The foreign press is here: something must be moving through the junction at all times. The cars go round the block. */
  private busyRules(dt: number) {
    this.busy = Math.max(0, this.busy! - dt); const lively = this.traffic.cars.some(c => !c.wreck && c.v > 3 && Math.abs(c.d) < 34); this.emptyT = lively ? 0 : this.emptyT + dt;
    if (this.emptyT > 2.2) { this.score(-6 * dt); if (this.t > this.scold) { this.reproach('It looks empty'); this.out.sound('tut'); } if (this.emptyT > 3) this.out.photo('empty', 4, 0.05); }
  }
}
