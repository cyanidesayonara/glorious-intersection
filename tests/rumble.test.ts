import { describe, expect, it } from 'vitest';
import { layers, NOTHING, PATTERNS, Rumble, type Feel, type Force } from '../src/app/rumble';
import type { Bump } from '../src/sim/shift';

const peak = (f: Partial<Feel>, secs = 6) => { const m: Force = [0, 0, 0, 0]; for (let t = 0; t < secs; t += 0.02) layers({ ...NOTHING, ...f }, t).forEach((v, i) => { m[i] = Math.max(m[i]!, v); }); return m; };
const felt = (kind: Bump, side = 0) => { const r = new Rumble(), m: Force = [0, 0, 0, 0]; r.play(kind, 1000, side); for (let t = 1000; t < 2200; t += 50) r.at(t).forEach((v, i) => { m[i] = Math.max(m[i]!, v); }); return m; };

describe('what the hands feel', () => {
  it('is nothing when nothing happens, and never more than a motor can do', () => {
    expect(peak({})).toEqual([0, 0, 0, 0]); const all = peak({ arm: 1, bee: 1, anger: 2, landed: true, itch: 1, cheeks: 1, smiling: true, dread: 1, heart: 1, ground: 1, wrong: true, beat: 0, breath: 0 }); for (const v of all) { expect(v).toBeGreaterThan(0.04); expect(v).toBeLessThanOrEqual(1); }
  });
  it('puts everything in its place', () => {
    const [arm, bee, cheeks] = [peak({ arm: 1, side: -1 }), peak({ landed: true, anger: 0.2 }), peak({ smiling: true, cheeks: 0.7 })]; expect(arm[0]).toBeGreaterThan(arm[1] * 2); expect(bee[1]).toBeGreaterThan(0.2); expect(bee[0]).toBe(0); expect(cheeks[2]).toBeGreaterThan(0.15); expect(cheeks[3]).toBe(0);
    expect(peak({ arm: 1, side: 1 })[1]).toBeGreaterThan(arm[1]);
  });
  it('tells a horn on the left from one on the right', () => { expect(felt('horn', 3)[1]).toBe(0); expect(felt('horn', 1)[0]).toBe(0); expect(felt('horn', 3)[0]).toBeGreaterThan(0.3); expect(felt('horn', 1)[1]).toBeGreaterThan(0.3); });
  it('has a pattern for everything that happens, all different, none too short to feel', () => { const all = Object.entries(PATTERNS); expect(new Set(all.map(([, p]) => JSON.stringify(p.beats))).size).toBe(all.length); for (const [k, p] of all) { expect(Math.max(...felt(k as Bump)), k).toBeGreaterThan(0.1); expect(p.beats.at(-1)![1], k).toBeLessThanOrEqual(1000); } });
  it('goes quiet after it has happened', () => { const r = new Rumble(); r.play('sting', 0); expect(r.at(950)).toEqual([0, 0, 0, 0]); r.play('crash', 1000); r.stop(); expect(r.at(1010)).toEqual([0, 0, 0, 0]); });
});
