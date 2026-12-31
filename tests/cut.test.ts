import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DAYS } from '../src/data/days';
import { PRIZES } from '../src/data/prizes';
import { Cut, HEM, NECK } from '../src/view/cut';
import { finer } from '../src/view/madam';
import { surface } from '../src/view/cloth';
import { ss } from '../src/view/limbs';
import { Skirt } from '../src/view/skirt';
import { pinned } from '../src/view/prizes';

const ALL = [false, true].flatMap(woman => [0, 1, 2].map(size => ({ woman, size }))), width = (c: Cut, y: number) => c.coat(Math.PI / 2, y, 0, undefined, true).x;
describe('the measurements', () => {
  it('give everybody a whole jacket', () => { for (const b of ALL) { const c = new Cut(b); for (let y = HEM; y <= NECK; y += 0.5) { const mid = (c.coat(0, y).z + c.coat(Math.PI, y).z) / 2; for (let a = -3.1; a < 3.2; a += 0.2) { const p = c.coat(a, y); expect(Number.isFinite(p.x + p.y + p.z)).toBe(true); expect(Math.hypot(p.x, p.z - mid)).toBeGreaterThan(5); } } } });
  it('differ from one build to the next, and between a woman and a man', () => { for (const woman of [false, true]) { const w = [0, 1, 2].map(size => width(new Cut({ woman, size }), 103)); expect(w[1]! - w[0]!).toBeGreaterThan(1); expect(w[2]! - w[1]!).toBeGreaterThan(1); } const [m, f] = [false, true].map(woman => new Cut({ woman, size: 1 })) as [Cut, Cut]; expect(f.shoulder.x).toBeLessThan(m.shoulder.x); expect(width(f, 84) / width(f, 103)).toBeGreaterThan(width(m, 84) / width(m, 103)); });
  it('find the place on the front that was asked for', () => { const c = new Cut({ woman: false, size: 1 }); for (const x of [-12, -4, 0, 7, 14]) expect(c.coat(c.angle(x, 130), 130, 0, undefined, true).x).toBeCloseTo(x, 1); });
});
describe('a finer face', () => {
  it('has the same eyes, so that the lids still fit them', () => { for (const s of [-1, 1]) for (const [x, y, z] of [[3.3, 4.07, 9.8], [2.1, 3.5, 9.2], [4.8, 3.6, 8.7], [2.9, 4.3, 9.7]]) { const p = new THREE.Vector3(s * x!, y, z), q = finer(p.clone()); expect(q.distanceTo(p)).toBeLessThan(0.12); } });
});
describe('prizes', () => { it('exist for every shift, on paper and on the chest', () => { DAYS.forEach((d, i) => { expect(PRIZES[d.id]?.name, d.id).toBeTruthy(); const g = pinned(d.id, i); expect(g.children.at(-1)!.children.length, d.id).toBeGreaterThan(0); }); }); });
describe('the jacket below the belt', () => {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), BELT = 103, W = 80, H = 20;
  const made = (woman: boolean, size: number) => { const c = new Cut({ woman, size }), s = new Skirt(c, BELT, HEM), m = new THREE.Mesh(surface(W, H, (u, v, o) => { c.coat(u * Math.PI * 2, HEM + v * (BELT - HEM), 0, o, true); })); s.add(m, i => (i % (W + 1) < W / 2 ? 1 : -1)); return { c, s, m }; };
  it('lets every thigh through without a hole in the cloth', () => { for (const b of ALL) { const { c, s, m } = made(b.woman, b.size), p = m.geometry.getAttribute('position'), q = V(0, 0, 0); for (const k of [0, 0.3, 0.7, 1]) {
    const r = 9.1 * c.limb, thighs = [1, -1].map(x => ({ hip: V(x * c.hip, 93, -1.6), knee: V(x * (c.hip + 22 * k), 51 + 14 * k, -1.6 + 24 * k), r })); s.drape(thighs);
    for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); if (q.y > 90) continue; for (const t of thighs) { const d = t.knee.clone().sub(t.hip), at = q.clone().sub(t.hip).dot(d) / d.lengthSq(); if (at > 0.1 && at < 1) expect(q.distanceTo(t.hip.clone().addScaledVector(d, at))).toBeGreaterThan((9.1 - 1.6 * ss(6, 40, 9.1 + at * 42)) * c.limb + 0.2); } } } } });
  it('hangs nearly as it was cut while nobody moves', () => { const { c, s, m } = made(false, 1), p = m.geometry.getAttribute('position'), was = Float32Array.from(p.array); s.drape([1, -1].map(x => ({ hip: V(x * c.hip, 93, -1.6), knee: V(x * c.hip, 51, -1.6), r: 9.1 }))); let far = 0; for (let i = 0; i < was.length; i++) far = Math.max(far, Math.abs(was[i]! - p.array[i]!)); expect(far).toBeLessThan(3); });
});
