import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Board } from '../src/view/board';

/** A flat board, nine long and a quarter thick, on a shoulder that ends where the sleeve begins. */
function board() {
  const g = new THREE.Group(); g.position.set(5, 150, 0); const b = new Board(g, 1, 9, () => 0, () => 149.9, 6), m = new THREE.Mesh(new THREE.BoxGeometry(9, 0.25, 4, 24, 1, 4).translate(4.5, 0.1, 0)); g.add(m); b.add(m); return { b, m, g };
}
const A = new THREE.Vector3(12, 144, 0), to = (deg: number) => new THREE.Vector3(Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180), 0).multiplyScalar(30).add(A);

describe('shoulder boards', () => {
  it('neither sink into the sleeve nor stand off it, whatever the arm does', () => {
    for (const deg of [-85, -40, 0, 30, 60, 85]) {
      const { b, m, g } = board(), E = to(deg); b.drape(A, E, 0); const p = m.geometry.getAttribute('position'), q = new THREE.Vector3(), line = new THREE.Line3(A, E), near = new THREE.Vector3(); let low = 99, tip = 0;
      for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).add(g.position); line.closestPointToPoint(q, true, near); low = Math.min(low, q.distanceTo(near)); expect(Number.isFinite(q.x + q.y + q.z)).toBe(true); if (q.x > 13 || q.y > 156) tip = Math.max(tip, q.distanceTo(near)); }
      expect(low, `sinks at ${deg}`).toBeGreaterThan(5.7); expect(tip, `stands off at ${deg}`).toBeLessThan(8.5);
    }
  });
  it('comes back to where it was when the arm goes down again', () => {
    const { b, m } = board(), a = to(-85), read = () => Array.from(m.geometry.getAttribute('position').array); b.drape(A, a, 0); const before = read(); b.drape(A, to(80), 0); expect(read()).not.toEqual(before); b.drape(A, a, 0); expect(read()).toEqual(before);
  });
});
