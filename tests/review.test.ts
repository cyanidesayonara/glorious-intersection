import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { figures, marks, OFFENSES, report } from '../src/data/review';
import type { Shift } from '../src/sim/shift';

const seen = (stats: Partial<Shift['stats']> = {}, more = {}) => ({ stats: { through: 4, crashes: 0, stings: 0, honks: 0, swats: 0, landed: false, hadCeremony: false, sneezes: 0, marks: 0, faults: {}, watched: 30, raised: 20, turns: 2, whistles: 0, scratched: 0, delivered: 0, ...stats }, bestStill: 0, t: 74, cone: false, dignity: 100, ...more });

describe('the review on page 9', () => {
  it('has a sentence for everything a conductor can be blamed for', () => {
    const src = readFileSync('src/sim/shift.ts', 'utf8'), named = new Set<string>();
    for (const m of src.matchAll(/this\.score\(-([^;]*?)\);/g)) for (const t of m[1]!.matchAll(/'([A-Z][^']+)'/g)) named.add(t[1]!); for (const m of src.matchAll(/this\.reproach\((.*?)\); this/g)) for (const t of m[1]!.matchAll(/'([A-Z][^']+)'/g)) named.add(t[1]!);
    expect(named.size).toBeGreaterThan(15); for (const n of named) expect(OFFENSES[n], n).toBeTypeOf('function'); for (const n of Object.keys(OFFENSES)) expect(src, n).toContain(n);
  });
  it('praises a clean shift, names what went wrong in another, and never stops at a loose end', () => {
    for (let d = 0; d < 16; d++) for (const g of ['good', 'fair', 'poor', 'cone'] as const) { const r = report(seen({ faults: { Collision: 2, Stung: 1, 'Hold the pose': 3 } }, { cone: g === 'cone' }), g, d); expect(r.text).toContain('Cars met without permission twice.'); expect(r.text).toContain('stung once'); expect(r.text).not.toContain('arm wandered'); expect(r.advice).toMatch(/\.$/); }
    expect(report(seen(), 'good', 0).text).toMatch(/mistake/);
  });
  it('gives five cones to the spotless and not more than one to a cone', () => {
    expect(marks(seen()).map(m => m[1])).toEqual([5, 5, 5, 5]); expect(Math.max(...marks(seen({}, { cone: true })).map(m => m[1]))).toBe(1); for (const [, n] of marks(seen({ faults: { Collision: 9, Stung: 9 } }))) expect(n).toBeGreaterThan(0);
  });
  it('does not count stings before there is a bee, and always measures the distance', () => {
    const names = (met: boolean) => figures(seen(), 0, met).map(f => f[0]); expect(names(false)).not.toContain('Stings'); expect(names(true)).toContain('Stings'); expect(figures(seen(), 0, true).at(-1)).toEqual(['Distance covered', '0 m']);
    expect(figures(seen({}, { bestStill: 34 }), 20, true).find(f => f[0] === 'Longest pose')![1]).toBe('34 s, a record');
  });
});
