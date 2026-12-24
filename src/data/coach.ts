// Somebody to say what to do next, on the first two shifts only. It watches the road and the arms, and speaks when nothing is moving.
import type { Pose, Shift, Wait } from '../sim/shift';
import type { Car } from '../sim/traffic';

type Zones = [Pose | null, Pose | null] | null;
interface Advice { text: string; zones: Zones; /** The car it is about. */ car: Car }

/** What a stuck player should do now, or null when the right thing is already happening. */
export function advise(s: Shift): Advice | null {
  const cars = s.traffic.cars.filter(c => !c.wreck && !c.out), waiting = cars.filter(c => c.stuck);
  if (!waiting.length || s.ceremony) return null;
  if (s.arms.some(a => a.pose === 'up')) return { text: 'Your arm is up, so everybody waits. Let go, then point at the car you want to send', zones: null, car: waiting[0]! };
  if (s.walkers.some(w => !w.fallen)) return null;
  const side = (from: number) => (from - s.heading + 4) % 4, car = waiting.find(q => !q.committed && side(q.from) % 2) ?? waiting.find(q => !q.committed);
  // Never send anybody into a car that is still crossing.
  if (!car || cars.some(o => o.committed && o.from % 2 !== car.from % 2)) return null;
  const rel = side(car.from); if (rel % 2 === 0) return { text: `A car is waiting ${rel ? 'behind you' : 'in front of you'}. Turn with {turnL} or {turnR} until it is beside you, then point at it`, zones: null, car };
  const i = rel === 3 ? 0 : 1, pose = s.arms[i]!.pose, zones: Zones = i ? [null, 'out'] : ['out', null], how = i ? '{outR}' : '{outL}'; if (pose === 'out') return null;
  return { text: pose === 'down' ? `A car is waiting on your ${i ? 'right' : 'left'}. Point at it until it has passed: ${how}` : `Almost. Straight out to the side: ${how}`, zones, car };
}

export class Coach {
  private base = ''; private zones: Zones = null; private shown = ''; private idle = 0; private held: Advice | null = null;
  /** `slow` is how long nothing may move before it speaks. `free` lets drivers wait as long as it takes to read. */
  constructor(private s: Shift, private slow: number, private free = false) {}
  /** What to say while all is well. */
  show(text = '', zones: Zones = null) { this.base = text; this.zones = zones; this.idle = 0; this.held = null; this.put(text, zones); }
  private put(text: string, zones: Zones) { if (text === this.shown) return; this.shown = text; this.s.hint(text, zones); }
  /** Lets the drivers wait, and keeps to what is being shown: for steps where a waiting car is not the point. */
  hush(wait: Wait): Wait { return dt => { if (this.free) for (const c of this.s.traffic.cars) c.wait = 0; return wait(dt); }; }
  /** Watches over a wait. */
  mind(wait: Wait): Wait {
    const next = this.hush(wait); return dt => {
      // A bee on the nose has its own hint, and the shift gives that one.
      if (this.s.bee.state === 'land') { this.shown = 'bee'; this.idle = 0; this.held = null; return next(dt); }
      const tip = advise(this.s); this.idle = tip ? this.idle + dt : 0; if (tip && (this.held || this.idle > this.slow)) this.held = tip;
      // Advice stays until its car has gone. If it left the moment it was followed, nobody would know whether to go on.
      else if (this.held && (this.held.car.out || this.held.car.wreck || this.held.car.gone)) this.held = null;
      if (this.held) this.put(this.held.text, this.held.zones); else this.put(this.base, this.zones); return next(dt);
    };
  }
}
