import { describe, expect, it } from 'vitest';
import { advise } from '../src/data/coach';
import { DAYS, level } from '../src/data/days';
import type { Places, Vec } from '../src/sim/bee';
import { Shift, type Act, type Hands, type Pose, type Reporter, type Script } from '../src/sim/shift';

const places: Places = { site: (_, o) => Object.assign(o, { x: 0, y: 2.2, z: -0.2 }), head: o => Object.assign(o, { x: 0, y: 2.2, z: 0 }) as Vec };
const AIM: Record<Pose, [number, number]> = { out: [1, 0], up: [0, 1], salute: [-0.77, 0.64], down: [0, 0], mid: [0.7, 0.7] };
const seeded = (a: number) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
function setup(script: (s: Shift) => Script, seed = 7, hard = 0) {
  const told: string[] = [], n = () => {}, out: Reporter = { say: n, hint: t => { told.push(t); }, pop: n, sound: n, bump: n, photo: n, honk: n, tip: n, crash: n, restart: n, folded: n }, sticks = [{ x: 0, y: 0 }, { x: 0, y: 0 }], acts = new Set<Act>();
  const s = new Shift(script, places, out, seeded(seed), hard), hands: Hands = { sticks, speed: [0, 0], drift: 0.5, take: a => acts.delete(a) };
  const pose = (l: Pose, r: Pose) => [l, r].forEach((p, i) => { const [x, y] = AIM[p as Pose]; sticks[i] = { x: i ? x : -x, y }; });
  return { s, told, acts, pose, step: () => s.step(1 / 60, hands) };
}

/** Knows nothing. Does what the yellow box says, a little late, and otherwise returns to `habit`. */
function newcomer(day: number, seed: number, habit: Pose) {
  const g = setup(DAYS[day]!.script, seed, level(day)); let think = 0, turned = 0;
  while (!g.s.over && !g.s.cone && g.s.t < 300) {
    if ((think -= 1 / 60) <= 0) {
      think = 0.6; const t = g.told.at(-1) ?? '', z = g.s.hintZones; if (z) g.pose(z[0] ?? 'down', z[1] ?? 'down'); else if (/Let go/.test(t)) g.pose('down', 'down'); else if (/Turn with/.test(t)) { g.pose('down', 'down'); if (g.s.t > turned) { turned = g.s.t + 1.5; g.acts.add('turnL'); } } else g.pose(habit, 'down');
    }
    g.step();
  }
  return g;
}

describe('the coach', () => {
  it.each([['lets go when told nothing', 'down'], ['keeps an arm in the air when unsure', 'up']] as const)('gets a newcomer who %s through the first two shifts', (_, habit) => {
    for (const day of [0, 1]) for (const seed of [3, 44, 505]) { const { s } = newcomer(day, seed, habit); console.log('newcomer', habit, DAYS[day]!.id, `${Math.round(s.dignity)} in ${Math.round(s.t)}s, ${s.stats.through} through, ${s.stats.crashes}c ${s.stats.stings}s`); expect(s.over).toBe(true); expect(s.stats.crashes).toBe(0); expect(s.stats.through).toBe(day ? 11 : 8); expect(s.dignity).toBeGreaterThan(60); }
  });
  it('teaches every meaning of an arm on the first day', () => { const { told } = newcomer(0, 3, 'down'), all = told.join('\n'); for (const w of [/stops at the line by itself/, /keep pointing until it has passed/, /makes the next car wait/, /freezes everybody/, /only point to the sides/, /No need to turn back/]) expect(all).toMatch(w); });

  const wait = (from: number, l: Pose, r: Pose, more?: (s: Shift) => void) => { const g = setup(function* (s) { s.spawn(from, 'car', 30); yield s.sec(99); }); g.pose(l, r); for (let i = 0; i < 300; i++) g.step(); more?.(g.s); return advise(g.s)?.text ?? null; };
  it('says what fits the mistake', () => {
    expect(wait(3, 'down', 'down')).toMatch(/on your left/); expect(wait(1, 'down', 'down')).toMatch(/on your right/); expect(wait(3, 'up', 'down')).toMatch(/arm is up/); expect(wait(3, 'mid', 'down')).toMatch(/Almost/);
    expect(wait(0, 'down', 'down')).toMatch(/in front of you/); expect(wait(2, 'down', 'down')).toMatch(/behind you/);
  });
  it('waits for a slow reader at every step', () => {
    const g = setup(DAYS[0]!.script, 7, 0); let honks = 0; const seen: string[] = []; for (let i = 0; i < 60 * 45; i++) { const z = g.s.hintZones, up = z?.[0] === 'up'; if (up) seen.push(g.told.at(-1)!); else g.pose(z?.[0] ?? 'down', z?.[1] ?? 'down'); g.step(); honks = g.s.stats.honks; }
    expect(seen.length).toBeGreaterThan(600); expect(new Set(seen).size).toBe(1); expect(honks).toBe(0); expect(g.s.dignity).toBe(100);
  });
  it('never sends one car into another', () => { expect(wait(3, 'down', 'down', s => { const c = s.spawn(0, 'car', 6); c.committed = true; })).toBeNull(); });
});
