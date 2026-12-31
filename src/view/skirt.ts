// The part of the jacket below the belt. It hangs, and it swings out of the way when a thigh comes up under it.
// Every column of cloth turns about its own place at the belt, so nothing on it ever gets longer or shorter.
// It is not buttoned below the belt: each thigh takes its own side along, and the front opens.
import * as THREE from 'three';
import type { Cut } from './cut';
import { ss, V } from './limbs';

const COLS = 60, TAU = Math.PI * 2, MOST = 1.75;
interface Piece { mesh: THREE.Mesh; flat: Float32Array; at: Float32Array; side: Float32Array }
export interface Thigh { hip: THREE.Vector3; knee: THREE.Vector3; r: number }

/** It bends over the first hand's breadth instead of breaking at the belt. */
const bend = (down: number) => (0.25 + 0.75 * ss(1, 13, down)) * ss(0, 2, down);

export class Skirt {
  private pieces: Piece[] = []; private base: THREE.Vector3[] = []; private out: THREE.Vector3[] = []; private rest: number[] = []; private turn = new Float32Array(COLS); private length: number;
  constructor(cut: Cut, belt: number, hem: number) {
    this.length = belt - hem;
    for (let i = 0; i < COLS; i++) { const a = i / COLS * TAU - Math.PI, b = cut.coat(a, belt, 0, V(), true), h = cut.facing(a, belt).setY(0).normalize(), e = cut.coat(a, hem, 0, V(), true).sub(b); this.base.push(b); this.out.push(h); this.rest.push(Math.atan2(e.dot(h), -e.y)); }
  }
  /** Anything that lies on this cloth moves with it. `side` says which half a point belongs to, 1 for the subject's left. */
  add(mesh: THREE.Mesh, side: (i: number) => number) {
    const flat = Float32Array.from(mesh.geometry.getAttribute('position').array), n = flat.length / 3, at = new Float32Array(n), d = V();
    // Which column a point belongs to: the one it hangs straight out from.
    for (let i = 0; i < n; i++) { let best = 1e9, k = 0; for (let j = 0; j < COLS; j++) { d.fromArray(flat, i * 3).sub(this.base[j]!); const h = this.out[j]!, side = Math.abs(d.x * h.z - d.z * h.x), front = d.x * h.x + d.z * h.z; if (front > -9 && side < best) { best = side; k = j; } }
      const s = (j: number) => { const q = (j + COLS) % COLS, h = this.out[q]!, b = this.base[q]!; return (flat[i * 3]! - b.x) * h.z - (flat[i * 3 + 2]! - b.z) * h.x; }, c = s(k), l = s(k - 1), r = s(k + 1), toR = c * r < 0 ? c / (c - r) : 0, toL = c * l < 0 ? c / (c - l) : 0; at[i] = k + (toR || -toL); }
    mesh.frustumCulled = false; this.pieces.push({ mesh, flat, at, side: at.map((_, i) => side(i)) });
  }
  /** How far column `i` has to swing out so that no thigh is in it. */
  private clear(i: number, thighs: readonly Thigh[]) {
    const b = this.base[i]!, h = this.out[i]!, p = V(), seg = V(), q = V();
    const r = this.rest[i]!, free = (a: number) => { for (let k = 1; k <= 8; k++) { const s = this.length * k / 8, e = r + (a - r) * bend(Math.cos(r) * s); p.copy(b).addScaledVector(h, Math.sin(e) * s); p.y -= Math.cos(e) * s; for (const t of thighs) { seg.copy(t.knee).sub(t.hip); const u = Math.min(1, Math.max(0, q.copy(p).sub(t.hip).dot(seg) / seg.lengthSq())); if (q.copy(t.hip).addScaledVector(seg, u).distanceTo(p) < t.r * ss(0, 0.4, k / 8)) return false; } } return true; };
    let a = MOST; if (!free(a)) return MOST - r; while (a > r && free(a - 0.12)) a -= 0.12; if (a <= r) return 0; let lo = a - 0.12, hi = a; for (let n = 0; n < 4; n++) { const m = (lo + hi) / 2; if (free(m)) hi = m; else lo = m; } return Math.max(0, hi - r);
  }
  drape(thighs: readonly Thigh[]) {
    const need = Array.from({ length: COLS }, (_, i) => this.clear(i, thighs)), W = 5, wide = need.map((_, i) => { let m = 0; for (let k = -3; k <= 3; k++) m = Math.max(m, need[(i + k + COLS) % COLS]!); return m; });
    // Cloth does not turn sharply: what one column does, its neighbors do a little less.
    for (let i = 0; i < COLS; i++) { let s = 0, w = 0; for (let k = -W; k <= W; k++) { const g = Math.exp(-((k / 2.6) ** 2)); s += wide[(i + k + COLS) % COLS]! * g; w += g; } this.turn[i] = Math.max(need[i]!, s / w); }
    // How far each front is pulled aside, by the most that its own side has to turn.
    const pull = [1, -1].map(s => 10.5 * Math.min(1, 1.2 * Math.max(0, this.turn.reduce((m, t, i) => this.base[i]!.x * s > 0 ? Math.max(m, t) : m, 0) - 0.15)));
    const b = V(), h = V(), d = V();
    for (const { mesh, flat, at, side } of this.pieces) {
      const p = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const c = at[i]!, j = Math.floor(c), f = c - j, k = (j + COLS) % COLS, l = (k + 1) % COLS, t = this.turn[k]! * (1 - f) + this.turn[l]! * f; b.copy(this.base[k]!).lerp(this.base[l]!, f); h.copy(this.out[k]!).lerp(this.out[l]!, f).normalize(); d.fromArray(flat, i * 3).sub(b);
        const e = t * bend(-d.y), x = d.dot(h), y = d.y, x2 = x * Math.cos(e) - y * Math.sin(e), y2 = y * Math.cos(e) + x * Math.sin(e); d.addScaledVector(h, x2 - x); d.y = y2; d.add(b);
        const from = Math.abs(c - COLS / 2) / COLS * TAU, w = side[i]!, aside = pull[w > 0 ? 0 : 1]! * ss(1.5, 0.1, from) * ss(1, this.length, -y) ** 0.8; d.x += w * aside * Math.abs(h.z); d.z -= w * aside * h.x * Math.sign(h.z || 1); p.setXYZ(i, d.x, d.y, d.z);
      }
      p.needsUpdate = true; mesh.geometry.computeVertexNormals();
    }
  }
}
