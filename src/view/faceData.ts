// Loads a .head file (see tools/assets/build_heads.py) and deforms it on the CPU.
// Few enough vertices that this is cheap, and it gives exact normals for every expression.
import * as THREE from 'three';
import { bytes } from './fetching';

interface Header {
  vertices: number; indices: number; position: number; uv: number; index: number; weld: number;
  groups: [string, number, number][]; morphs: { name: string; count: number; scale: number; index: number; delta: number }[];
  eyeL: [number, number, number]; eyeR: [number, number, number]; eyeRadius: number; aimL: [number, number]; aimR: [number, number]; grow: Record<'beard' | 'scalp' | 'fuzz', number>; landmarks: [number, number, number][];
}
interface Morph { index: Uint16Array; delta: Int16Array; scale: number }

export class FaceData {
  readonly base: Float32Array; readonly geometry = new THREE.BufferGeometry(); readonly morphs = new Map<string, Morph>();
  readonly groups = new Map<string, { start: number; count: number }>(); readonly index: Uint32Array; readonly weld: Uint32Array;
  readonly position: Float32Array; readonly normal: Float32Array; readonly grow: Record<'beard' | 'scalp' | 'fuzz', Uint8Array>; private welded: Float32Array; private last = new Map<string, number>();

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
  variant(offsets: Float32Array, shape?: (p: THREE.Vector3) => THREE.Vector3): FaceData {
    const base = this.base.slice(), h: Header = structuredClone(this.head); for (let i = 0; i < this.weld.length; i++) for (let k = 0; k < 3; k++) base[i * 3 + k]! += offsets[this.weld[i]! * 3 + k]!;
    if (shape) { const p = new THREE.Vector3(); for (let i = 0; i < base.length; i += 3) shape(p.fromArray(base, i)).toArray(base, i); }
    if (!this.marks.length) this.marks = h.landmarks.map(l => this.nearest(...l)); h.landmarks = this.marks.map(v => [base[v * 3]!, base[v * 3 + 1]!, base[v * 3 + 2]!]);
    for (const [eye, part] of [['eyeL', 'scleraL'], ['eyeR', 'scleraR']] as const) { const r = this.groups.get(part)!, d = [0, 0, 0]; for (let i = r.start; i < r.start + r.count; i++) for (let k = 0; k < 3; k++) d[k]! += offsets[this.weld[this.index[i]!]! * 3 + k]! / r.count; h[eye] = [h[eye][0] + d[0]!, h[eye][1] + d[1]!, h[eye][2] + d[2]!]; }
    return new FaceData(this.buf, h, this.at, base);
  }

  /** Leaves out the shoulders of the scan, which the uniform replaces. */
  private trimmed(r: { start: number; count: number }) {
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

  /** Names without _L/_R apply to both sides. Returns false when nothing changed. */
  pose(weights: Record<string, number>): boolean {
    const want = new Map<string, number>();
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
