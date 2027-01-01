// Loads a .head file (see tools/assets/build_heads.py) and deforms it on the CPU.
// Few enough vertices that this is cheap, and it gives exact normals for every expression.
import * as THREE from 'three';
import { COLLAR } from './cut';
import { surface } from './cloth';
import { ss } from './limbs';
import { bytes } from './fetching';

interface Header {
  vertices: number; indices: number; position: number; uv: number; index: number; weld: number;
  groups: [string, number, number][]; morphs: { name: string; count: number; scale: number; index: number; delta: number }[];
  eyeL: [number, number, number]; eyeR: [number, number, number]; eyeRadius: number; aimL: [number, number]; aimR: [number, number]; grow: Record<'beard' | 'scalp' | 'fuzz', number>; landmarks: [number, number, number][];
}
interface Morph { index: Uint16Array; delta: Int16Array | Float32Array; scale: number }

export class FaceData {
  readonly base: Float32Array; readonly geometry = new THREE.BufferGeometry(); readonly morphs = new Map<string, Morph>();
  readonly groups = new Map<string, { start: number; count: number }>(); readonly index: Uint32Array; readonly weld: Uint32Array;
  readonly position: Float32Array; readonly normal: Float32Array; readonly grow: Record<'beard' | 'scalp' | 'fuzz', Uint8Array>; private welded: Float32Array; private last = new Map<string, number>();

  /** What the neck of the scan has too much of, and the size of the collar it was fitted to. */
  private spare: Uint8Array | null = null; neck = 0;
  private marks: number[] = [];
  constructor(private buf: ArrayBuffer, readonly head: Header, private at: number, base?: Float32Array) {
    const f = (o: number, n: number) => new Float32Array(buf, at + o, n), u = (o: number, n: number) => new Uint32Array(buf, at + o, n);
    const mask = (k: 'beard' | 'scalp' | 'fuzz') => new Uint8Array(buf, at + head.grow[k], head.vertices); this.grow = { beard: mask('beard'), scalp: mask('scalp'), fuzz: mask('fuzz') };
    this.base = base ?? f(head.position, head.vertices * 3); this.index = u(head.index, head.indices); this.weld = u(head.weld, head.vertices);
    this.position = this.base.slice(); this.normal = new Float32Array(head.vertices * 3);
    this.welded = new Float32Array((this.weld.reduce((a, b) => Math.max(a, b), 0) + 1) * 3);
    for (const [n, start, count] of head.groups) this.groups.set(n, { start, count });
    for (const m of head.morphs) this.morphs.set(m.name, { index: new Uint16Array(buf, at + m.index, m.count), delta: new Int16Array(buf, at + m.delta, m.count * 3), scale: m.scale });
    const g = this.geometry; g.setAttribute('position', new THREE.BufferAttribute(this.position, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.normal, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(f(head.uv, head.vertices * 2), 2));
    g.setIndex(new THREE.BufferAttribute(this.index, 1)); this.updateNormals(); g.computeBoundingSphere();
  }

  static async load(url: string): Promise<FaceData> {
    const buf = await bytes(url), n = new DataView(buf).getUint32(0, true);
    return new FaceData(buf, JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Header, 4 + n);
  }

  /** The same head with another person's bones. `offsets` moves each scan point, in centimetres. */
  variant(offsets: Float32Array, shape?: (p: THREE.Vector3) => THREE.Vector3, neck = 0): FaceData {
    const base = this.base.slice(), h: Header = structuredClone(this.head); for (let i = 0; i < this.weld.length; i++) for (let k = 0; k < 3; k++) base[i * 3 + k]! += offsets[this.weld[i]! * 3 + k]!;
    if (shape) { const p = new THREE.Vector3(); for (let i = 0; i < base.length; i += 3) shape(p.fromArray(base, i)).toArray(base, i); }
    if (!this.marks.length) this.marks = h.landmarks.map(l => this.nearest(...l)); h.landmarks = this.marks.map(v => [base[v * 3]!, base[v * 3 + 1]!, base[v * 3 + 2]!]);
    for (const [eye, part] of [['eyeL', 'scleraL'], ['eyeR', 'scleraR']] as const) { const r = this.groups.get(part)!, d = [0, 0, 0]; for (let i = r.start; i < r.start + r.count; i++) for (let k = 0; k < 3; k++) d[k]! += offsets[this.weld[this.index[i]!]! * 3 + k]! / r.count; h[eye] = [h[eye][0] + d[0]!, h[eye][1] + d[1]!, h[eye][2] + d[2]!]; }
    const spare = neck ? fit(base, h, neck) : null, made = new FaceData(this.buf, h, this.at, base); if (spare) { made.spare = spare; made.neck = neck; } return made;
  }

  /** Leaves out the shoulders of the scan, which the uniform replaces. */
  private trimmed(r: { start: number; count: number }) {
    const S = this.spare; if (S) { const keep: number[] = []; for (let i = r.start; i < r.start + r.count; i += 3) { const a = this.index[i]!, b = this.index[i + 1]!, c = this.index[i + 2]!; if (!S[a] && !S[b] && !S[c]) keep.push(a, b, c); } return keep; }
    const chin = this.head.landmarks[8]![1], p = this.base, out: number[] = [], bad = (v: number) => p[v * 3 + 1]! < chin - 4.2 && Math.hypot(p[v * 3]!, p[v * 3 + 2]! + 0.5) > 8.4 || p[v * 3 + 1]! < chin + 1 && Math.abs(p[v * 3]!) > 8.6 || p[v * 3 + 1]! < chin - 9;
    // Some scans have their shoulders up. What lies outside a shirt collar goes, wherever that collar ends.
    const L = this.head.landmarks, up = 169.5 - (L[36]![1] + L[45]![1]) / 2, out2 = (v: number) => { const x = p[v * 3]!, y = p[v * 3 + 1]! + up, z = p[v * 3 + 2]! - 2.1; return y < 156.6 - 1.6 * Math.max(0, z / 8.6) && Math.hypot(x / 7.4, z / 8.2) > 1; };
    for (let i = r.start; i < r.start + r.count; i += 3) if (![0, 1, 2].some(k => out2(this.index[i + k]!) || bad(this.index[i + k]!))) out.push(this.index[i]!, this.index[i + 1]!, this.index[i + 2]!); return out;
  }

  /** One material group as its own geometry, sharing every buffer. */
  part(name: string): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), r = this.groups.get(name); if (!r) throw new Error(`No part ${name}`);
    for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, this.geometry.getAttribute(k));
    if (name === 'face' || name === 'back') g.setIndex(this.trimmed(r)); else { g.setIndex(this.geometry.index); g.setDrawRange(r.start, r.count); } g.boundingSphere = this.geometry.boundingSphere; return g;
  }

  nearest(x: number, y: number, z: number, part = 'face'): number {
    const r = this.groups.get(part)!, p = this.base; let best = 1e9, at = 0;
    for (let i = r.start; i < r.start + r.count; i++) { const v = this.index[i]!, d = (p[v * 3]! - x) ** 2 + (p[v * 3 + 1]! - y) ** 2 + (p[v * 3 + 2]! - z) ** 2; if (d < best) { best = d; at = v; } }
    return at;
  }

  /** Where a bee stings, and how the skin around it rises. The underside of the nose stays where it is, or the nostrils would close. */
  get sting() { const a = this.head.landmarks[30]!; return [a[0]!, a[1]! + 0.15, a[2]! - 0.5] as const; }
  private swelling(): Morph {
    const [x, y, z] = this.sting, p = this.base, index: number[] = [], delta: number[] = [];
    for (let i = 0; i < p.length; i += 3) { const d = [p[i]! - x, (p[i + 1]! - y) * 0.9, p[i + 2]! - z], r = Math.hypot(...d); if (r > 2.6 || p[i + 2]! < z - 1.6) continue; const k = (1 - (r / 2.6) ** 2) ** 2 * 0.62, n = Math.max(0.6, r); index.push(i / 3); delta.push(d[0]! / n * k * 1.15, d[1]! / n * k * (d[1]! < 0 ? 0.5 : 0.9) + k * 0.12, Math.max(-0.1, d[2]! / n) * k * 0.9 + k * 0.25); }
    return { index: Uint16Array.from(index), delta: Float32Array.from(delta), scale: 1 };
  }

  /** Names without _L/_R apply to both sides. Returns false when nothing changed. */
  pose(weights: Record<string, number>): boolean {
    const want = new Map<string, number>(); if (weights.noseSwell && !this.morphs.has('noseSwell')) this.morphs.set('noseSwell', this.swelling());
    for (const [k, w] of Object.entries(weights)) for (const n of this.morphs.has(k) ? [k] : [`${k}_L`, `${k}_R`]) if (this.morphs.has(n)) want.set(n, (want.get(n) ?? 0) + w);
    let same = true; for (const n of new Set([...want.keys(), ...this.last.keys()])) if (Math.abs((want.get(n) ?? 0) - (this.last.get(n) ?? 0)) > 0.002) { same = false; break; }
    if (same) return false; this.last = want; const p = this.position; p.set(this.base);
    for (const [n, w] of want) {
      if (Math.abs(w) < 0.002) continue; const m = this.morphs.get(n)!, s = m.scale * w, ix = m.index, d = m.delta;
      for (let i = 0, j = 0; i < ix.length; i++, j += 3) { const v = ix[i]! * 3; p[v]! += d[j]! * s; p[v + 1]! += d[j + 1]! * s; p[v + 2]! += d[j + 2]! * s; }
    }
    this.updateNormals(); this.geometry.getAttribute('position').needsUpdate = true; this.geometry.getAttribute('normal').needsUpdate = true; return true;
  }

  private updateNormals() {
    const w = this.welded, p = this.position, ix = this.index, weld = this.weld, n = this.normal; w.fill(0);
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i]! * 3, b = ix[i + 1]! * 3, c = ix[i + 2]! * 3, ax = p[a]!, ay = p[a + 1]!, az = p[a + 2]!;
      const ux = p[b]! - ax, uy = p[b + 1]! - ay, uz = p[b + 2]! - az, vx = p[c]! - ax, vy = p[c + 1]! - ay, vz = p[c + 2]! - az, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (const k of [a, b, c]) { const q = weld[k / 3]! * 3; w[q]! += x; w[q + 1]! += y; w[q + 2]! += z; }
    }
    for (let i = 0; i < weld.length; i++) { const q = weld[i]! * 3, x = w[q]!, y = w[q + 1]!, z = w[q + 2]!, l = 1 / (Math.hypot(x, y, z) || 1); n[i * 3] = x * l; n[i * 3 + 1] = y * l; n[i * 3 + 2] = z * l; }
  }
}

/** Head to body: how much higher and further forward the head sits. */
const lift = (h: Header) => 169.5 - (h.landmarks[36]![1] + h.landmarks[45]![1]) / 2, FORTH = 6.3;
/** Some scans have a neck like a bottle, others like a bull. All of them have to fit the collar. `neck` is its size, 1 for the regular one. Returns what is not worn: shoulders, and the top of the head. */
function fit(p: Float32Array, h: Header, neck: number) {
  const up = lift(h), ax = COLLAR.x * neck - 0.3, az = COLLAR.z * neck - 0.3, crown = h.landmarks[19]![1] + 4.5 + up, spare = new Uint8Array(p.length / 3);
  for (let i = 0; i < p.length; i += 3) {
    // Whoever is fitted for a collar also wears a cap, and some skulls are taller than it is.
    const y = p[i + 1]! + up; if (y > crown) spare[i / 3] = 1; if (y > 164) continue; const x = p[i]! / ax, z = (p[i + 2]! - FORTH - COLLAR.at) / az, r = Math.hypot(x, z), front = ss(0.3, 0.8, z / r), top = 163.5 - 6.6 * front, w = ss(top, top - 5 + 2.6 * front, y) * ss(0.66, 0.92, r);
    // What is well inside the collar stays there: some necks sit far back. The plain one below fills the gap. The scan ends just inside the collar, where the edge cannot be seen.
    if (y < 154.3 - 1.5 * front) spare[i / 3] = 1; if (r < 0.2) continue; const k = 1 + (1 / r - 1) * w; p[i] = x * k * ax; p[i + 2] = z * k * az + FORTH + COLLAR.at;
  }
  return spare;
}

/** A plain neck inside the collar, for where the scan ends too early. It wears the painted neck at the scale it has on the scan: any other scale changes the shine, and with it the color. */
export function throat(d: FaceData) {
  const up = lift(d.head), ax = COLLAR.x * d.neck - 0.5, az = COLLAR.z * d.neck - 0.5;
  const g = surface(48, 14, (u, t, o) => { const a = u * Math.PI * 2, k = 1 - 0.42 * ss(0.3, 0.95, t); o.set(Math.sin(a) * ax * k, 152 + t * 9 - up, COLLAR.at + FORTH + Math.cos(a) * az * k); }, [1, 1], true), q = g.getAttribute('uv'), n = g.getAttribute('normal');
  // Lit as what it is, the underside of a jaw. By its real slope it would mirror the sky.
  for (let i = 0; i < q.count; i++) { const u = q.getX(i), t = q.getY(i); q.setXY(i, 0.5 + (u > 0.5 ? u - 1 : u) * 0.95, 0.04 + t * 0.17); const a = u * Math.PI * 2, down = 0.04 + (0.1 + 0.4 * ss(0.3, 0.8, t)) * ss(0.2, 0.9, Math.cos(a)), l = Math.hypot(1, down); n.setXYZ(i, Math.sin(a) / l, -down / l, Math.cos(a) / l); } return g;
}
