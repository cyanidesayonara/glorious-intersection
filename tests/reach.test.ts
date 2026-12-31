import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Cut } from '../src/view/cut';
import { joints, V } from '../src/view/limbs';
import { reach, type Stick } from '../src/view/reach';

const ALL = [false, true].flatMap(woman => [0, 1, 2].map(size => ({ woman, size }))), STICKS: Stick[] = [{ x: 0, y: 0 }, ...Array.from({ length: 36 }, (_, i) => ({ x: Math.cos(i * Math.PI / 18), y: Math.sin(i * Math.PI / 18) }))];
/** How far a point is outside the jacket, or inside if negative. Roughly, in centimeters. */
const outside = (c: Cut, p: THREE.Vector3) => { if (p.y > 152 || p.y < 78) return 99; const q = c.coat(c.around(p), p.y, 0, V(), true), m = (c.coat(0, p.y, 0, V(), true).z + c.coat(Math.PI, p.y, 0, V(), true).z) / 2; return Math.hypot(p.x, p.z - m) - Math.hypot(q.x, q.z - m); };
/** The middle of the sleeve and of the hand, from where it leaves the armhole to the fingertips. */
const along = (c: Cut, sticks: readonly Stick[], i: 0 | 1) => { const r = reach(sticks, i, { shoulder: c.shoulder, front: y => c.coat(0, y, 0, V(), true).z, side: c.side }), j = joints(c.shoulder, i, r.target, r.pole), f = r.fingers.normalize(), out: { p: THREE.Vector3; r: number }[] = []; for (let t = 0.5; t <= 1; t += 0.1) out.push({ p: j.shoulder.clone().lerp(j.elbow, t), r: -2 + 11 * (t - 0.5) }); for (let t = 0; t <= 1; t += 0.1) out.push({ p: j.elbow.clone().lerp(j.wrist, t), r: 3.5 }); for (let d = 3; d <= 17; d += 3) out.push({ p: j.wrist.clone().addScaledVector(f, d), r: 1.5 }); return out; };
const name = (b: object, s: readonly Stick[]) => `${JSON.stringify(b)} sticks ${s.map(q => `${q.x.toFixed(2)},${q.y.toFixed(2)}`).join(' and ')}`;

describe('arms', () => {
  it('never pass through the body or the head, whatever the sticks do', () => {
    let worst = 99, where = ''; for (const b of ALL) { const c = new Cut(b); for (const l of STICKS) for (const r of STICKS) for (const i of [0, 1] as const) for (const { p, r: thick } of along(c, [l, r], i)) {
      const head = Math.hypot(p.x / 8, (p.y - 168) / 11, (p.z - 0.5) / 9.5), d = Math.min(outside(c, p) - thick, (head - 1) * 8 - 1); if (!(d >= worst)) { worst = d; where = `${name(b, [l, r])} arm ${i} at ${p.toArray().map(Math.round)}`; }
    } } expect(worst, where).toBeGreaterThan(0);
  });
  it('do not pass through each other', () => {
    let worst = 99, where = ''; for (const b of ALL) { const c = new Cut(b); for (const l of STICKS) for (const r of STICKS) { const A = along(c, [l, r], 0), B = along(c, [l, r], 1); for (const p of A) for (const q of B) { const d = p.p.distanceTo(q.p) - p.r - q.r; if (!(d >= worst)) { worst = d; where = `${name(b, [l, r])} at ${p.p.toArray().map(Math.round)}`; } } } } expect(worst, where).toBeGreaterThan(0);
  });
  it('move smoothly from one position to the next', () => { const c = new Cut(ALL[1]!), f = { shoulder: c.shoulder, front: () => 11, side: c.side }; for (const i of [0, 1] as const) for (let a = 0; a < 720; a++) { const at = (k: number) => { const r = reach([0, 1].map(() => ({ x: Math.cos(k * Math.PI / 360), y: Math.sin(k * Math.PI / 360) })), i, f); return joints(c.shoulder, i, r.target, r.pole); }, p = at(a), q = at(a + 1); expect(p.wrist.distanceTo(q.wrist), `angle ${a / 2}`).toBeLessThan(4); expect(p.elbow.distanceTo(q.elbow), `elbow at ${a / 2}`).toBeLessThan(5); } });
});
