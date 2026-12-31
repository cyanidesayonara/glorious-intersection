import { describe, expect, it } from 'vitest';
import type { Places } from '../src/sim/bee';
import { Shift, type Act, type Reporter, type Script } from '../src/sim/shift';
import { Breath, Itch, Smile } from '../src/sim/urges';

const n = () => {}, places: Places = { site: (_, o) => Object.assign(o, { x: 0, y: 2, z: 0 }), head: o => Object.assign(o, { x: 0, y: 2, z: 0 }) }, seeded = (a: number) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
function setup(script: (s: Shift) => Script, level = 0.5, seed = 5) {
  const pops: string[] = [], hints: string[] = [], sounds: string[] = [], acts = new Set<Act>(), out: Reporter = { say: n, hint: t => { hints.push(t); }, pop: t => { pops.push(t); }, sound: x => { sounds.push(x); }, bump: n, photo: n, honk: n, tip: n, crash: n, restart: n, folded: n };
  const s = new Shift(script, places, out, seeded(seed), level), hands = { sticks: [{ x: 0, y: 0 }, { x: 0, y: 0 }], speed: [0, 0], drift: 1, smile: 0, take: (a: Act) => acts.delete(a) }; return { s, hands, acts, pops, hints, sounds, run: (secs: number, each: () => void = n) => { for (let i = 0; i < secs * 60; i++) { each(); s.step(1 / 60, hands); } } };
}
const waiting = function* (s: Shift): Script { yield s.sec(999); };

describe('a smile', () => {
  it('lasts longer than one look and not as long as two', () => { const m = new Smile(); let t = 0; while (!m.gone && t < 60) { m.update(1 / 60, 1); t += 1 / 60; } expect(t).toBeGreaterThan(14); expect(t).toBeLessThan(22); m.update(0.5, 1); expect(m.on).toBe(false); for (let i = 0; i < 180; i++) m.update(1 / 60, 0); for (let i = 0; i < 30; i++) m.update(1 / 60, 1); expect(m.on).toBe(true); });
  it('is enough for the longest stare there can be, if the cheeks rest whenever he looks away', () => {
    for (let seed = 1; seed < 40; seed++) for (const level of [0.2, 0.86, 1]) { const g = setup(function* (s) { s.begin(['down', 'down']); s.mood = 'smile'; yield s.sec(999); }, level, seed * 77); g.run(90, () => { g.hands.smile = g.s.watch || g.s.returning ? 1 : 0; }); expect(g.s.dignity, `seed ${seed}, level ${level}`).toBe(100); }
  });
  it('is wanted only while he looks, and never at a funeral', () => {
    const g = setup(function* (s) { s.mood = 'smile'; yield s.sec(999); }); let away = 0; g.run(60, () => { const d = g.s.dignity; void d; if (!g.s.watch) away++; }); expect(away).toBeGreaterThan(100); expect(g.pops).toContain('Look happier');
    const f = setup(function* (s) { s.mood = 'grave'; yield s.sec(999); }); f.run(3); expect(f.pops).toEqual([]); f.hands.smile = 1; f.run(3); expect(f.pops.join()).toMatch(/goldfish/);
  });
});
describe('an itch', () => {
  it('waits until there has been time to scratch it, and then does not', () => { let sneezes = 0; const i = new Itch(() => 0, () => { sneezes++; }); i.start(0, 10); for (let t = 0; t < 60 * 60; t++) i.update(1 / 60, false); expect(sneezes).toBe(0); for (let t = 0; t < 60 * 5; t++) i.update(1 / 60, true); expect(sneezes).toBe(1); expect(i.level).toBe(0); });
  it('is free to scratch unseen, and costs a mark while he looks', () => {
    const g = setup(function* (s) { s.itch.start(0, 12); yield s.sec(999); }); g.run(60, () => { if (g.s.itch.level > 0.2 && !g.s.watch) g.acts.add('swat'); }); expect(g.s.stats.sneezes).toBe(0); expect(g.s.stats.marks).toBe(0); expect(g.pops).toContain('Scratched, unseen'); expect(g.hints.join()).toMatch(/nose itches/);
    const b = setup(function* (s) { s.itch.start(0, 12); yield s.sec(999); }); b.run(60); expect(b.s.stats.sneezes).toBeGreaterThan(0);
  });
  it('that becomes a sneeze blows the bee off', () => { const g = setup(function* (s) { s.buzz(); yield s.sec(8); s.itch.start(0, 1); yield s.sec(999); }); g.run(40, () => { if (g.s.stats.sneezes === 1 && g.s.flail > 0.7) expect(g.s.bee.near).toBe(false); }); expect(g.s.stats.sneezes).toBeGreaterThan(0); });
});
describe('the whistle', () => {
  it('has one blow in it, and needs longer for the next as the weeks go on', () => { const wait = (level: number) => { const b = new Breath(level); expect(b.blow()).toBe(true); expect(b.blow()).toBe(false); let t = 0; while (!b.blow()) { b.update(1 / 60); t += 1 / 60; } return t; }; expect(wait(0)).toBeCloseTo(6, 0); expect(wait(1)).toBeCloseTo(11, 0); });
  it('only sighs when it is empty, and nobody minds', () => { const g = setup(waiting); g.acts.add('whistle'); g.run(0.1); g.acts.add('whistle'); g.run(0.1); expect(g.sounds).toEqual(['whistle', 'puff']); expect(g.s.dignity).toBe(100); });
});
describe('a prize', () => {
  it('is for a shift without a named offence; horns have no name', () => { const g = setup(function* (s) { s.spawn(3, 'car', 20); yield s.sec(999); }); g.run(20); expect(g.s.stats.honks).toBeGreaterThan(0); expect(g.s.stats.marks).toBe(0); g.s.score(-1, 'Unordered leg'); expect(g.s.stats.marks).toBe(1); });
});
