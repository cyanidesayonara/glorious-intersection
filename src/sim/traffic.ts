// Cars come out of an arch, obey the arms far too literally, and leave through another arch. No pictures here: see view/trafficView.ts.
export type CarType = 'car' | 'limo' | 'tank' | 'marshal' | 'float' | 'bus';
export const LANE = 3.25, STOP = 12, END = 118;
/** Travel direction of a car arriving from the north, east, south, west. */
export const MOVE = [[0, 1], [-1, 0], [0, -1], [1, 0]] as const;
export const LENGTH: Record<CarType, number> = { car: 3.2, limo: 5.9, tank: 5, marshal: 3.2, float: 5.2, bus: 6.2 };
export interface Car { id: number; from: number; type: CarType; len: number; wid: number; d: number; v: number; wait: number; honk: number; vip: boolean; committed: boolean; out: boolean; gone: boolean; stuck: boolean; screeched: boolean; t: number; x: number; y: number; z: number; pitch: number; yaw: number; roll: number; wreck: number; vx: number; vy: number; vz: number; spin: number }
export interface TrafficEvents { honk(c: Car): void; through(c: Car): void; screech(): void; crash(x: number, z: number, a: Car, b: Car): void }
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export class Traffic {
  cars: Car[] = []; /** Seconds a driver waits before using the horn. */ patience = 6.5; private n = 0;
  constructor(private random: () => number) {}
  clear() { this.cars = []; }
  spawn(from: number, type: CarType = 'car', d = END): Car {
    const len = LENGTH[type]; for (const c of this.cars) if (c.from === from && !c.wreck && !c.out) d = Math.max(d, c.d + (c.len + len) / 2 + 1.6);
    const c: Car = { id: ++this.n, from, type, len, wid: 1.7, d, v: 16, wait: 0, honk: 0, vip: type === 'limo' || type === 'tank' || type === 'marshal', committed: false, out: false, gone: false, stuck: false, screeched: false, t: 0, x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0, wreck: 0, vx: 0, vy: 0, vz: 0, spin: 0 };
    this.cars.push(c); this.place(c); return c;
  }
  private place(c: Car) { const [mx, mz] = MOVE[c.from]!, m = c.type === 'marshal', off = LANE + (m ? Math.sin(c.t * 4.2) * 0.55 : 0); c.x = -mx * c.d - mz * off; c.z = -mz * c.d + mx * off; c.yaw = Math.atan2(-mx, -mz) + (m ? -Math.cos(c.t * 4.2) * 0.16 : 0); }

  /** open: which of the four approaches may go. halt: everyone brakes, even in the middle. */
  update(dt: number, open: readonly boolean[], halt: boolean, hurry: boolean, ev: Partial<TrafficEvents>) {
    for (const c of this.cars) {
      c.t += dt;
      if (c.wreck) { c.wreck += dt; c.vy -= 18 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; if (c.y < 0) { c.y = 0; c.vy = c.vy < -3 ? -c.vy * 0.35 : 0; c.vx *= 0.6; c.vz *= 0.6; c.spin *= 0.5; } c.yaw += c.spin * dt; if (c.y > 0) c.roll += c.spin * 0.5 * dt; if (c.wreck > 3.1) c.gone = true; continue; }
      const front = c.d - c.len / 2, vmax = c.vip ? 9.5 : hurry ? 24 : 17; if (front < STOP + 0.1) c.committed = true; let limit = Infinity;
      if (!c.committed && (!open[c.from] || halt)) { const room = front - STOP, brake = (c.v * c.v) / 52; if (room >= brake - 0.15) limit = room - 0.25; else c.committed = true; }
      for (const o of this.cars) if (o !== c && o.from === c.from && !o.wreck && o.d < c.d) limit = Math.min(limit, c.d - o.d - (c.len + o.len) / 2 - 1);
      let want = Math.min(vmax, limit === Infinity ? vmax : Math.sqrt(Math.max(0, 2 * 15 * limit))); if (halt && c.committed && c.d > -STOP) want = 0;
      const old = c.v; c.v += clamp(want - c.v, -34 * dt, 12 * dt); if (old > 9 && c.v < old - 0.3 && !c.screeched && c.committed && halt) { c.screeched = true; ev.screech?.(); }
      c.d -= c.v * dt; this.place(c); c.pitch += (clamp((old - c.v) / Math.max(dt, 0.004) * 0.0035, -0.045, 0.085) - c.pitch) * Math.min(1, dt * 10); c.stuck = c.v < 0.6 && c.d > -STOP;
      if (c.stuck) { c.wait += dt; c.honk -= dt; if (c.wait > this.patience && c.honk <= 0 && !c.vip) { c.honk = 2.2 + this.random() * 1.6; ev.honk?.(c); } } else if (c.v > 3) c.wait = Math.max(0, c.wait - dt * 3);
      if (!c.out && c.d < -STOP) { c.out = true; ev.through?.(c); } if (c.d < -END) c.gone = true;
    }
    const live = this.cars.filter(c => !c.wreck && Math.abs(c.d) < STOP + 4);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i]!, b = live[j]!; if (a.wreck || b.wreck || a.from % 2 === b.from % 2) continue; const w = (c: Car) => c.from % 2 ? c.len : c.wid, h = (c: Car) => c.from % 2 ? c.wid : c.len;
      if (Math.abs(a.x - b.x) >= (w(a) + w(b)) / 2 - 0.1 || Math.abs(a.z - b.z) >= (h(a) + h(b)) / 2 - 0.1) continue;
      for (const [c, o] of [[a, b], [b, a]] as const) { const [mx, mz] = MOVE[c.from]!, [ox, oz] = MOVE[o.from]!; c.vx = mx * c.v * 0.3 + ox * o.v * 0.55; c.vz = mz * c.v * 0.3 + oz * o.v * 0.55; c.wreck = 0.01; c.vy = 6 + this.random() * 3; c.spin = (this.random() < 0.5 ? -1 : 1) * (4 + this.random() * 4); }
      ev.crash?.((a.x + b.x) / 2, (a.z + b.z) / 2, a, b);
    }
    this.cars = this.cars.filter(c => !c.gone);
  }
  get done() { return this.cars.every(c => c.out || c.wreck > 0 || c.gone); }
}
