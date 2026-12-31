// How a conductor is measured. Everybody gets the same uniform; only the tape says different things.
// Centimeters, feet at y = 0, facing +Z.
import type * as THREE from 'three';
import { ss, V } from './limbs';

export interface Build { woman: boolean; /** 0 narrow, 1 regular, 2 wide. */ size: number }
/** The hole for the neck: half-width, half-depth and where its middle is. Every head is fitted to it, and every collar is cut around it. */
export const COLLAR = { x: 6.5, z: 6.8, at: -4.9 };
export const REGULAR: Build = { woman: false, size: 1 };
/** Half-width, half-depth and forward offset at each height, from the hem of the jacket to the neck. */
type Row = [y: number, w: number, d: number, z: number];
const MAN: Row[] = [[76, 18.0, 13.4, -1.6], [84, 17.6, 13.2, -1.8], [93, 16.5, 12.2, -1.4], [103, 15.4, 11.2, -0.8], [112, 16.2, 11.7, -0.7], [122, 17.7, 12.4, -0.7], [132, 18.6, 12.7, -1.0], [140, 18.6, 12.0, -1.7], [145.5, 17.8, 10.4, -2.6], [149.4, 15.6, 8.9, -3.3], [152.4, 11.6, 7.6, -4.3], [155, 6.5, 6.6, -4.9]];
const WOMAN: Row[] = [[76, 19.0, 13.6, -1.8], [84, 18.6, 13.4, -2.0], [93, 16.4, 11.9, -1.5], [103, 13.4, 9.8, -0.9], [112, 14.4, 10.5, -0.6], [122, 15.9, 11.9, -0.1], [132, 16.7, 12.0, -0.6], [140, 16.7, 10.9, -1.6], [145.5, 15.4, 9.3, -2.6], [149.4, 13.0, 8.2, -3.4], [152.4, 9.6, 6.9, -4.3], [155, 5.8, 5.9, -4.9]];
const LOW = 76, TOP = 155;

export class Cut {
  readonly shoulder: { x: number; y: number; z: number }; readonly hip: number; /** How wide the collar is. */ readonly neck: number; /** Limbs are measured against this. */ readonly limb: number; private rows: Row[]; private belly: number; private bust: number;
  constructor(readonly build: Build) {
    const { woman, size } = build, k = size - 1, wide = 1 + k * (k > 0 ? 0.17 : 0.11), deep = 1 + k * (k > 0 ? 0.24 : 0.13), t = (y: number) => 1 - ss(143, 152, y);
    this.rows = (woman ? WOMAN : MAN).map(([y, w, d, z]) => [y, w * (1 + (wide - 1) * (y > 138 ? 0.55 : 1) * t(y)), d * (1 + (deep - 1) * t(y)), z]); this.belly = size > 1 ? 4.6 : size ? 0.5 : 0; this.bust = woman ? 1.5 + k * 0.4 : 0;
    this.neck = woman ? 0.9 : 1; this.shoulder = { x: (woman ? 15.2 : 17.2) + k * 1.1, y: woman ? 143.9 : 144.6, z: -2.4 }; this.hip = (woman ? 8.4 : 8.1) + Math.max(0, k) * 1.2; this.limb = (woman ? 0.9 : 1) * (1 + k * (k > 0 ? 0.14 : 0.1));
  }
  private section(y: number) {
    const R = this.rows; let i = 0; while (i < R.length - 2 && R[i + 1]![0] < y) i++; const p = (k: number) => R[Math.min(R.length - 1, Math.max(0, k))]!, a = p(i), b = p(i + 1), t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), o = p(i - 1), q = p(i + 2);
    const c = (k: 1 | 2 | 3) => 0.5 * (2 * a[k] + (b[k] - o[k]) * t + (2 * o[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t + (3 * a[k] - o[k] - 3 * b[k] + q[k]) * t * t * t); return [c(1), c(2), c(3)] as const;
  }
  /** Where the cloth falls in folds. Kept off the front edge, where the buttons pull it flat. */
  folds(a: number, y: number) {
    const side = Math.abs(Math.sin(a)), back = Math.max(0, -Math.cos(a)), up = Math.max(0, y - 104), low = Math.max(0, 102 - y);
    // The belt gathers the cloth above and below it.
    const gather = Math.exp(-up / 6) * (y > 103 ? 1 : 0) + Math.exp(-low / 9) * (y <= 103 ? 1 : 0), g = (Math.sin(a * 19 + 1.1 + Math.sin(a * 5) * 1.4) * 0.3 + Math.sin(a * 31 + 4) * 0.14) * gather * (0.35 + 0.65 * Math.max(side, back));
    // From the armpit the cloth pulls down and across, front and back.
    const h = Math.abs(a) - Math.PI / 2, drag = Math.exp(-(((y - 133 + Math.abs(h) * 9) / 9) ** 2)) * Math.exp(-((h / 0.75) ** 2)) * Math.sin(y * 0.62 + Math.abs(h) * 7 + (h > 0 ? 1 : 0)) * 0.34;
    const waist = Math.exp(-(((y - 114) / 7) ** 2)) * Math.sin(y * 0.95 + a * 2.2) * 0.2 * side, blouse = 0.55 * Math.exp(-(((y - 108.5) / 3.6) ** 2)), hem = ss(100, LOW, y) * (Math.sin(a * 7 + 0.8) * 0.4 + Math.sin(a * 12) * 0.2) * (0.3 + 0.7 * side);
    return g + drag + waist + blouse + hem;
  }
  /** A point on the jacket. Angle 0 is the front, positive towards the subject's left. */
  coat(a: number, y: number, grow = 0, out = V(), smooth = false) {
    const [w, d, z] = this.section(y), c = Math.sin(a), s = Math.cos(a), e = 2.25, k = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e), f = grow + (smooth ? 0 : this.folds(a, y)), front = Math.max(0, s);
    const more = this.belly * Math.exp(-(((y - 109) / 11) ** 2)) * front ** 1.5 + this.bust * Math.exp(-(((y - 128) / 7.5) ** 2)) * front * (0.75 + 0.25 * Math.cos((Math.abs(a) - 0.5) * 3));
    return out.set(c * k * (w + f), y, z + s * k * (d + f) + more);
  }
  /** Half the width at the hem, the widest part. */
  get side() { return this.rows[0]![1]; }
  /** The angle at which a point stands around the jacket. */
  around(p: THREE.Vector3) { const [w, d, z] = this.section(p.y); return Math.atan2(p.x / w, (p.z - z) / d); }
  /** How high the shoulder is there. */
  roof(x: number, z: number) { let lo = 138, hi = TOP; for (let i = 0; i < 14; i++) { const y = (lo + hi) / 2, [w, d, c] = this.section(y); if ((Math.abs(x) / w) ** 2.25 + (Math.abs(z - c) / d) ** 2.25 < 1) lo = y; else hi = y; } return lo; }
  /** The angle at which the front of the jacket is `x` from the middle. */
  angle(x: number, y: number, back = false) { const p = V(), t = Math.abs(x); let lo = 0, hi = Math.PI / 2; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (this.coat(m, y, 0, p, true).x < t) lo = m; else hi = m; } const a = Math.sign(x) * lo; return back ? Math.PI - a : a; }
  /** A point on the front, `x` from the middle. */
  front(x: number, y: number, grow = 0, out = V()) { return this.coat(this.angle(x, y), y, grow, out); }
  /** Which way the cloth faces there. */
  facing(a: number, y: number): THREE.Vector3 { const p = this.coat(a, y, 0, V(), true), q = this.coat(a + 0.03, y, 0, V(), true), r = this.coat(a, y + 0.8, 0, V(), true), n = q.sub(p).cross(r.sub(p)).normalize(); return n.dot(V(Math.sin(a), 0, Math.cos(a))) < 0 ? n.negate() : n; }
}
export const HEM = LOW, NECK = TOP;
