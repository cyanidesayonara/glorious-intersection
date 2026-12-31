import { describe, expect, it } from 'vitest';
import { Pace } from '../src/view/pace';

/** A screen shows a frame only when it is due, so times come in steps. `cost` is what the drawing takes at a scale. */
const card = (cost: (scale: number) => number, step = 1000 / 60, least = 1) => (k: number) => Math.max(least, Math.ceil(cost(k) / step - 1e-6)) * step;
function watch(ms: (scale: number) => number, frames: number, p = new Pace()) { let changes = 0; for (let i = 0; i < frames; i++) if (p.frame(ms(p.scale))) changes++; return { scale: p.scale, changes, p }; }

describe('how finely it is drawn', () => {
  it('is left alone on a computer that keeps up', () => { expect(watch(card(() => 9), 20000)).toMatchObject({ scale: 1, changes: 0 }); expect(watch(() => 1000 / 144, 20000)).toMatchObject({ scale: 1, changes: 0 }); });
  it('goes down until a slow one keeps up', () => { const slow = card(k => 4 + 26 * k * k), r = watch(slow, 3000); expect(slow(r.scale)).toBeLessThan(17); expect(r.scale).toBeGreaterThan(0.55); });
  it('does not swing up and down for ever', () => { const r = watch(card(k => 3 + 15 * k * k), 60 * 60 * 5); expect(r.changes).toBeLessThan(22); expect(r.scale).toBeGreaterThan(0.8); });
  it('comes back when the heavy part is over', () => { const { p, scale } = watch(card(k => 4 + 26 * k * k), 3000); expect(scale).toBeLessThan(0.8); expect(watch(card(() => 6), 12000, p).scale).toBe(1); });
  it('reacts within seconds, however long all was well', () => { const { p } = watch(card(() => 6), 60 * 60 * 10); expect(watch(card(k => 4 + 26 * k * k), 60 * 6, p).changes).toBeGreaterThan(1); });
  it('stays sharp on a phone that is held at thirty frames', () => { const saver = card(() => 8, 1000 / 60, 2), r = watch(saver, 3000); expect(r.scale).toBe(1); expect(watch(saver, 60000, r.p).changes).toBe(0); });
  it('tries again if such a phone gets into real trouble', () => { const { p } = watch(card(() => 8, 1000 / 60, 2), 3000), hard = card(k => 10 + 50 * k * k, 1000 / 60, 2); expect(watch(hard, 3000, p).scale).toBeLessThan(0.75); });
  it('does not wait when it is stuck', () => { const { p } = watch(card(() => 6), 3000), bad = card(k => 10 + 110 * k * k); let n = 0, ms = 0; while (p.scale === 1 && n < 100) { ms += bad(p.scale); p.frame(bad(p.scale)); n++; } expect(ms).toBeLessThan(800); expect(watch(bad, 60, p).scale).toBeLessThan(0.6); });
  it('takes one slow picture for what it is', () => { const p = new Pace(); for (let i = 0; i < 600; i++) p.frame(i === 300 ? 250 : 1000 / 60); expect(p.scale).toBe(1); });
  it('begins where the measuring ended, and stays there a while', () => { const p = new Pace(); p.start(0.7); expect(watch(card(() => 6), 3000, p).scale).toBeCloseTo(0.7); expect(watch(card(() => 6), 9000, p).scale).toBe(1); });
});
