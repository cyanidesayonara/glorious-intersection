// The careful bot sees through fog and reacts at once. This one has ordinary eyes and hands: it knows only what is on the screen,
// and everything it does answers to how things were a moment ago. The numbers it prints are for tuning.
import { describe, expect, it } from 'vitest';
import { DAYS, level } from '../src/data/days';
import type { Places } from '../src/sim/bee';
import { Shift, type Act, type Pose, type Reporter } from '../src/sim/shift';
import type { Car } from '../src/sim/traffic';
import { dancer } from './dance';

interface Seen { smile: boolean; itch: boolean; demand: [Pose, Pose] | null; zones: Shift['hintZones']; watch: boolean; bee: boolean; cars: Car[]; walks: number[]; slip: { x: number; y: number }[] }
const AIM: Record<Pose, [number, number]> = { out: [1, 0], up: [0, 1], salute: [-0.77, 0.64], down: [0, 0], mid: [0.7, 0.7] }, STEP = 1 / 60;
const places: Places = { site: (_, o) => Object.assign(o, { x: 0, y: 2.2, z: -0.2 }), head: o => Object.assign(o, { x: 0, y: 2.2, z: 0 }) };
const seeded = (a: number) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };

/** `delay` in seconds is how late it notices anything, its own drifting arm included. */
function person(day: number, seed: number, delay: number, pad: boolean) {
  const n = () => {}, heard = [-9, -9, -9, -9], out: Reporter = { say: n, hint: n, pop: n, sound: n, bump: n, photo: n, honk: rel => { heard[(rel + s.heading) % 4] = s.t; }, tip: n, crash: n, restart: n, folded: n };
  const s: Shift = new Shift(DAYS[day]!.script, places, out, seeded(seed), level(day)), sticks = [{ x: 0, y: 0 }, { x: 0, y: 0 }], speed = [0, 0], acts = new Set<Act>(), past: Seen[] = []; const luck = seeded(seed + 3), dance = dancer(acts, () => (luck() + luck() - 1) * delay * 0.45); let smile = 0, think = 0, want: [Pose, Pose] = ['down', 'down'], turned = -9;
  // As the notes at the edge of the screen have it: nearer in fog and at night, and further when somebody honks.
  const visible = (c: Car) => { const murk = Math.max(s.fog, s.night * 0.6), ahead = c.from === s.heading; return c.d < 14 ? c.d > -16 : c.d < 60 - (ahead ? 42 : 38) * murk || (!ahead && s.t - heard[c.from]! < 1.5); };
  while (!s.over && !s.cone && s.t < 400) {
    past.push({ smile: s.mood === 'smile' && (s.watch || s.returning), itch: s.itch.level > 0.15, demand: s.demand, zones: s.hintZones, watch: s.watch || s.returning, bee: s.bee.state === 'land', cars: s.traffic.cars.filter(c => !c.wreck && visible(c)).map(c => ({ ...c })), walks: s.walkers.filter(w => !w.fallen).map(w => w.side % 2), slip: s.arms.map((a, i) => ({ x: sticks[i]!.x - a.x, y: sticks[i]!.y - a.y })) });
    if (past.length > Math.round(delay / STEP) + 1) past.shift(); const seen = past[0]!; smile = seen.smile ? 1 : 0; if (!s.ceremony && s.breath.full >= 1 && s.traffic.cars.some(c => c.stuck && c.wait > s.traffic.patience - 1.6)) acts.add('whistle');
    // The cards of the routine are seen coming from far away. What is late there is the hand, not the eye.
    if (s.routine) { const d = dance(s.routine); want = d.want; smile = d.smile; } else if ((think -= STEP) <= 0) {
      think = 0.12; const pose = seen.demand ?? (seen.zones?.every(p => p) ? seen.zones as [Pose, Pose] : null), turn = () => { if (s.t - turned > delay) { acts.add('turnR'); turned = s.t; } };
      if (pose) { want = s.demand && !s.motorcade && !seen.watch ? ['down', 'down'] : [...pose]; if (s.heading && !s.demand) turn(); }
      else {
        const inside = seen.cars.find(c => c.committed), next = seen.cars.filter(c => !c.committed).sort((a, b) => b.wait - a.wait || a.d - b.d).find(c => (!inside || c.from % 2 === inside.from % 2) && !seen.walks.includes(c.from % 2)); want = ['down', 'down'];
        if (next) { const rel = (next.from - s.heading + 4) % 4; if (rel === 3) want[0] = 'out'; else if (rel === 1) want[1] = 'out'; else if (!inside) turn(); }
      }
      if (!seen.watch && !s.watch && ((seen.bee && s.bee.state === 'land') || (seen.itch && s.itch.level > 0))) acts.add('swat');
    }
    want.forEach((p, i) => {
      const [ax, y] = AIM[p], x = i ? ax : -ax, st = sticks[i]!, there = p !== 'down' && Math.hypot(st.x - x, st.y - y) < 0.7, fix = there && pad ? seen.slip[i]! : { x: 0, y: 0 }, k = 1 - Math.exp(-STEP * (there ? 5 : 12));
      let nx = st.x + (x + fix.x - st.x) * k, ny = st.y + (y + fix.y - st.y) * k; const l = Math.max(1, Math.hypot(nx, ny)); nx /= l; ny /= l; speed[i]! += (Math.hypot(nx - st.x, ny - st.y) / STEP - speed[i]!) * (1 - Math.exp(-STEP * 16)); st.x = nx; st.y = ny;
    });
    s.step(STEP, { sticks, speed, drift: pad ? 0.85 : 0.5, take: a => acts.delete(a), smile });
  }
  return s;
}
const mean = (day: number, delay: number, pad: boolean) => { const runs = [101, 1078, 2055, 3032, 4009].map(seed => person(day, seed, delay, pad)); return { dignity: runs.reduce((a, s) => a + (s.cone ? 0 : s.dignity), 0) / runs.length, cones: runs.filter(s => s.cone).length }; };

describe('somebody with ordinary eyes and hands', () => {
  it.each(DAYS.map((d, i) => [d.title, i] as const))('gets through %s', (_, i) => {
    const quick = mean(i, 0.35, true), slow = mean(i, 0.75, true), keys = mean(i, 0.75, false); console.log(`${DAYS[i]!.id.padEnd(12)} controller ${quick.dignity.toFixed(0)}, slow ${slow.dignity.toFixed(0)}${slow.cones ? ` (${slow.cones} of 5 cones)` : ''}, slow on keys ${keys.dignity.toFixed(0)}`);
    expect(quick.dignity).toBeGreaterThan(80); expect(keys.dignity).toBeGreaterThan(65); expect(slow.dignity).toBeGreaterThan(40);
  });
});
