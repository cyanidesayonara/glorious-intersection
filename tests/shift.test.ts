import { describe, expect, it } from 'vitest';
import { DAYS } from '../src/data/days';
import type { Places, Vec } from '../src/sim/bee';
import { readPose, Shift, type Act, type Hands, type PhotoKind, type Pose, type Reporter } from '../src/sim/shift';
import { Traffic } from '../src/sim/traffic';

function rng(seed: number) { let a = seed; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
const places: Places = { site: (_, o) => Object.assign(o, { x: 0, y: 2.2, z: -0.2 }), head: o => Object.assign(o, { x: 0, y: 2.2, z: 0 }) as Vec };
function reporter() { const log = { said: [] as string[], photos: [] as PhotoKind[] }; const n = () => {}; const out: Reporter = { say: t => log.said.push(t), hint: n, pop: n, sound: n, bump: n, photo: k => log.photos.push(k), honk: n, tip: n, crash: n, restart: n }; return { log, out }; }
const AIM: Record<Pose, [number, number]> = { out: [1, 0], up: [0, 1], salute: [-0.77, 0.64], down: [0, 0], mid: [0.7, 0.7] };

/** Plays a day like a careful person: corrects drift late, faces cars, swats when unseen. */
function play(day: number, seed: number, skill: 'good' | 'idle') {
  const { log, out } = reporter(), s = new Shift(DAYS[day]!.script, places, out, rng(seed)), sticks = [{ x: 0, y: 0 }, { x: 0, y: 0 }], speed = [0, 0], acts = new Set<Act>(), dt = 1 / 60; let think = 0;
  const hands: Hands = { sticks, speed, drift: 1, take: a => acts.delete(a) }; let want: [Pose, Pose] = ['down', 'down'];
  while (!s.over && !s.cone && s.t < 400) {
    if (skill === 'good') {
      if ((think -= dt) <= 0) {
        think = 0.25; const z = s.demand ?? (s.hintZones?.every(p => p) ? s.hintZones as [Pose, Pose] : null);
        if (z) { want = [...z]; if (s.heading && !s.demand) acts.add('turnR'); }
        else { const inside = s.traffic.cars.filter(c => !c.wreck && c.committed && c.d > -14), ax = inside[0] ? inside[0].from % 2 : -1, q = s.traffic.cars.filter(c => !c.committed && !c.wreck && c.d < 60).sort((a, b) => b.wait - a.wait || a.d - b.d).find(c => ax < 0 || c.from % 2 === ax); want = ['down', 'down']; if (q) { const rel = (q.from - s.heading + 4) % 4; if (rel === 3) want[0] = 'out'; else if (rel === 1) want[1] = 'out'; else if (!inside.length) acts.add('turnR'); } }
        if (s.bee.state === 'land' && !s.watch) acts.add('swat');
      }
      want.forEach((p, i) => { const [x, y] = AIM[p], tx = i ? x : -x, st = sticks[i]!, a = s.arms[i]!, m = Math.hypot(a.x, a.y) > 0.4 && p !== 'down', ex = m ? tx - a.x : tx - st.x, ey = m ? y - a.y : y - st.y, k = Math.min(1, dt * 5); const nx = st.x + ex * k, ny = st.y + ey * k, l = Math.max(1, Math.hypot(nx, ny)); speed[i]! += (Math.hypot(nx / l - st.x, ny / l - st.y) / dt - speed[i]!) * 0.2; st.x = nx / l; st.y = ny / l; });
    }
    s.step(dt, hands); expect(Number.isFinite(s.dignity)).toBe(true);
  }
  return { s, log };
}

describe('reading arms', () => {
  it('mirrors left and right', () => { expect(readPose(0, -1, 0)).toBe('out'); expect(readPose(1, 1, 0)).toBe('out'); expect(readPose(1, -0.77, 0.64)).toBe('salute'); expect(readPose(0, 0.77, 0.64)).toBe('salute'); expect(readPose(0, 0, 1)).toBe('up'); expect(readPose(0, 0.1, 0.1)).toBe('down'); });
});
describe('traffic', () => {
  it('stops at the line until told, then leaves', () => { const t = new Traffic(rng(1)), c = t.spawn(3); for (let i = 0; i < 900; i++) t.update(1 / 60, [false, false, false, false], false, false, {}); expect(c.stuck).toBe(true); expect(c.d - c.len / 2).toBeGreaterThan(12); for (let i = 0; i < 900; i++) t.update(1 / 60, [false, false, false, true], false, false, {}); expect(t.cars.length).toBe(0); });
  it('crashes when crossed', () => { const t = new Traffic(rng(2)); t.spawn(3, 'car', 40); t.spawn(0, 'car', 33.5); let n = 0; for (let i = 0; i < 400; i++) t.update(1 / 60, [true, true, true, true], false, false, { crash: () => { n++; } }); expect(n).toBe(1); });
});
describe('the week', () => {
  it.each(DAYS.map((d, i) => [d.title, i] as const))('%s can be finished by a careful player', (_, i) => {
    const runs = [11, 222, 3333].map(seed => play(i, seed, 'good')); console.log(DAYS[i]!.id, runs.map(r => `${Math.round(r.s.t)}s dignity ${Math.round(r.s.dignity)} crashes ${r.s.stats.crashes} stings ${r.s.stats.stings}`).join(' | '));
    expect(runs.filter(r => r.s.over).length).toBe(3); for (const r of runs) expect(r.s.t).toBeLessThan(240);
  });
  it('doing nothing makes you a cone on ceremony days', () => { for (const i of [1, 3, 4]) { const { s, log } = play(i, 5, 'idle'); expect(s.cone, DAYS[i]!.id).toBe(true); expect(log.photos.length).toBeGreaterThan(0); } });
});
