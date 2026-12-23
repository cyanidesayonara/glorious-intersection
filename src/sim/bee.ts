// The only thing in the country that does what it wants.
export interface Vec { x: number; y: number; z: number }
export type Spot = 'nose' | 'left' | 'right' | 'hat';
export type BeeState = 'gone' | 'orbit' | 'dive' | 'land' | 'flee' | 'exit';
/** Where things are, answered by the picture. Tests answer with fixed points. */
export interface Places { site(spot: Spot, out: Vec): Vec; head(out: Vec): Vec }
export interface BeeRules { spots: readonly Spot[]; stay: number; rest: number; motion: number; /** Stick speed it puts up with. */ calm?: number }
const set = (a: Vec, x: number, y: number, z: number) => { a.x = x; a.y = y; a.z = z; return a; };
export const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export class Bee {
  state: BeeState = 'gone'; anger = 0; timer = 0; t = 0; spot: Spot = 'nose'; readonly pos: Vec = { x: 0, y: 0, z: 0 }; readonly vel: Vec = { x: 0, y: 0, z: 0 }; private tmp: Vec = { x: 0, y: 0, z: 0 };
  constructor(private places: Places, private random: () => number, private on: { land(s: Spot): void; sting(s: Spot): void }) {}
  get near() { return this.state === 'orbit' || this.state === 'dive' || this.state === 'land'; }
  arrive() { if (this.state === 'gone' || this.state === 'exit') { if (this.state === 'gone') set(this.pos, 7, 6, -7); this.go('orbit', 2.5 + this.random() * 1.5); } }
  leave() { if (this.state !== 'gone') this.go('exit', 3); }
  private go(s: BeeState, t: number) { this.state = s; this.timer = t; if (s !== 'land') this.anger = 0; }
  /** Returns whether there was anything to swat. */
  swat(rest: number) { if (!this.near) return false; this.go('flee', rest); return true; }
  update(dt: number, r: BeeRules) {
    if (this.state === 'gone') return; this.t += dt; this.timer -= dt; const t = this.t, p = this.pos, old = { ...p }, fly = (x: number, y: number, z: number, k: number) => { const e = 1 - Math.exp(-dt * k); p.x += (x - p.x) * e; p.y += (y - p.y) * e; p.z += (z - p.z) * e; };
    if (this.state === 'orbit') { const h = this.places.head(this.tmp); fly(h.x + Math.sin(t * 2.1) * 0.55 + Math.sin(t * 5.3) * 0.14, h.y + 0.12 + Math.sin(t * 3.1) * 0.2, h.z + Math.cos(t * 1.7) * 0.5, 4); if (this.timer <= 0) { this.spot = r.spots[Math.floor(this.random() * r.spots.length)]!; this.go('dive', 1.2); } }
    else if (this.state === 'dive') { const s = this.places.site(this.spot, this.tmp); fly(s.x, s.y, s.z, 6); if (distance(p, s) < 0.03 || this.timer <= 0) { this.go('land', r.stay); this.on.land(this.spot); } }
    else if (this.state === 'land') {
      const s = this.places.site(this.spot, this.tmp); set(p, s.x, s.y, s.z);
      // It tolerates slow corrections. It does not tolerate flicks.
      this.anger = Math.max(0, this.anger + (r.motion > (r.calm ?? 1.5) ? Math.min(6, r.motion - (r.calm ?? 1.5)) * 1.1 : -0.3) * dt); if (this.anger >= 1) { const at = this.spot; this.go('flee', r.rest); this.on.sting(at); } else if (this.timer <= 0) this.go('orbit', 2 + this.random() * 2);
    } else if (this.state === 'flee') { fly(Math.sin(t * 6) * 6, 7, -6 + Math.cos(t * 5) * 3, 2.2); if (this.timer <= 0) this.go('orbit', 2); }
    else { fly(30, 16, -30, 1.1); if (this.timer <= 0) this.state = 'gone'; }
    if (dt > 0) set(this.vel, (p.x - old.x) / dt, (p.y - old.y) / dt, (p.z - old.z) / dt);
  }
}
