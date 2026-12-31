import { describe, expect, it } from 'vitest';
import { reels } from '../src/data/film';
import { randomPerson, seeded } from '../src/data/people';
import { framing } from '../src/view/film';

describe('the film about you', () => {
  it('is over in half a minute, and every caption can be read in time', () => { for (let i = 1; i < 60; i++) { const all = reels(randomPerson(seeded(i))); expect(all.reduce((a, r) => a + r.secs, 0)).toBeLessThan(35); for (const r of all) { expect(r.text.length / r.secs, r.text).toBeLessThan(23); expect(r.text).not.toMatch(/undefined|\.\./); } } });
  it('names the person who signed the form', () => { const p = { ...randomPerson(seeded(3)), name: 'Zella Drabb' }, t = reels(p).map(r => r.text).join(' '); expect(t).toContain('Zella Drabb.'); expect(t).toContain('Zella will be standing.'); });
  it('has a place for the camera in every shot, on any screen', () => { for (const r of reels(randomPerson(seeded(4)))) for (const a of [0.45, 1, 2.2]) for (const k of [0, 1]) { const f = framing(r.take, k, a); expect(f.eye.distanceTo(f.look)).toBeGreaterThan(1); expect(f.eye.y).toBeGreaterThan(0.3); expect(f.fov).toBeLessThan(90); } });
});
