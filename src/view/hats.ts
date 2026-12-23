// What the rest of the family wears.
import * as THREE from 'three';
import { cloth, surface } from './cloth';
import type { FaceData } from './faceData';
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Group) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); return o; };

function skull(f: FaceData) { const p = f.base, b = { x: 0, top: -99, back: 99 }; for (let i = 0; i < p.length; i += 3) { const y = p[i + 1]!; if (y > 5 && y < 11) b.x = Math.max(b.x, Math.abs(p[i]!)); b.top = Math.max(b.top, y); if (y > 0) b.back = Math.min(b.back, p[i + 2]!); } return b; }

/** How far the head reaches in every direction from its middle, measured around the axis that points forwards. */
function reach(f: FaceData) {
  const NT = 40, NP = 72, z0 = 1, y0 = 5, m = new Float32Array(NT * NP).fill(0), p = f.base; for (const part of ['face', 'back']) { const g = f.groups.get(part)!; for (let i = g.start; i < g.start + g.count; i++) { const v = f.index[i]! * 3, x = p[v]!, y = p[v + 1]! - y0, z = p[v + 2]! - z0, r = Math.hypot(x, y, z); if (y < -13) continue; const T = Math.acos(z / r) / Math.PI * (NT - 1), P = ((Math.atan2(x, y) / Math.PI / 2 + 1) % 1) * NP, a = Math.round(T) * NP + Math.floor(P) % NP; m[a] = Math.max(m[a]!, r); } }
  for (let n = 0; n < 5; n++) { const q = m.slice(); for (let t = 0; t < NT; t++) for (let k = 0; k < NP; k++) { let s = 0, w = 0, top = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const v = q[Math.min(NT - 1, Math.max(0, t + a)) * NP + (k + b + NP) % NP]!; if (v) { s += v; w++; top = Math.max(top, v); } } if (w) m[t * NP + k] = q[t * NP + k] ? Math.max(q[t * NP + k]! * 0.4 + (s / w) * 0.6, n < 2 ? top * 0.985 : 0) : s / w; } }
  const at = (theta: number, phi: number) => { const T = Math.min(NT - 1.001, Math.max(0, theta / Math.PI * (NT - 1))), P = ((phi / Math.PI / 2 + 1) % 1) * NP - 0.5, t = Math.floor(T), k = Math.floor(P), g = (a: number, b: number) => m[Math.min(NT - 1, a) * NP + (b + NP) % NP]!; return (g(t, k) * (1 - P + k) + g(t, k + 1) * (P - k)) * (1 - T + t) + (g(t + 1, k) * (1 - P + k) + g(t + 1, k + 1) * (P - k)) * (T - t); };
  return { at, point: (theta: number, phi: number, r: number, o: THREE.Vector3) => o.set(Math.sin(theta) * Math.sin(phi) * r, y0 + Math.sin(theta) * Math.cos(phi) * r, z0 + Math.cos(theta) * r), y0, z0 };
}

/** Knotted under the chin, with spots. */
export function buildScarf(f: FaceData, color: number) {
  const g = new THREE.Group(), chin = f.head.landmarks[8]!, brow = f.head.landmarks[19]![1], c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = `#${color.toString(16).padStart(6, '0')}`; x.fillRect(0, 0, 256, 256); x.fillStyle = '#f1eee6'; for (const [a, b] of [[64, 64], [192, 192]]) { x.beginPath(); x.arc(a!, b!, 20, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 6); const m = cloth(0xffffff, 'twill', 20, 0.5); m.map = t; m.side = THREE.DoubleSide; m.sheenColor.set(0x886666);
  const R = reach(f), low = chin[1] - 1.2, open = (phi: number) => { const c = Math.cos(phi); return c > 0 ? 0.86 + 0.12 * (1 - c) + (brow - 9) * 0.02 : 0.98 + 0.30 * c * c; };
  mesh(surface(170, 60, (u, v, o) => { const phi = (u - 0.5) * Math.PI * 2, t0 = open(phi), th = t0 + (Math.PI - t0) * v, down = Math.max(0, -Math.cos(phi)), fold = (Math.sin(phi * 15 + v * 4) * 0.12 + Math.sin(phi * 7 - v * 3) * 0.16) * Math.sin(Math.min(1, v * 1.4) * Math.PI) + 0.25 * Math.sin(v * 22 + Math.cos(phi) * 3) * down * ss(0, 0.2, v), hem = 0.35 * (1 - ss(0, 0.05, v)); R.point(th, phi, Math.min(R.at(th, phi), 13.5) + 0.75 - hem + 0.9 * Math.sin(v * Math.PI) + fold, o); }), m, g);
  const knot = mesh(new THREE.SphereGeometry(1.35, 28, 20), m, g); knot.position.set(0, low - 0.6, chin[2] - 1.2); knot.scale.set(1.25, 0.9, 0.9);
  for (const k of [-1, 1]) mesh(surface(16, 24, (u, v, o) => { const q = 0.7 + v * 2.4; o.set(k * (0.6 + v * 3.2) + (u - 0.5) * q, low - 0.8 - v * 5.6, chin[2] - 1 + Math.sin(u * 9 + v * 3) * 0.3 + v * 0.5); }), m, g);
  return g;
}

/** Knitted by the grandmother, who had views on it. */
export function buildBobble(f: FaceData, color: number) {
  const g = new THREE.Group(), R = reach(f), m = cloth(color, 'felt', 14, 1.2); m.side = THREE.DoubleSide; const cream = cloth(0xf1eee6, 'felt', 14, 1.2); cream.side = THREE.DoubleSide; const brow = f.head.landmarks[19]![1] + 2.2 - R.y0, dir = new THREE.Vector3(), at = (a: number, up: number, off: number, o: THREE.Vector3) => { const cy = Math.sin(up), c = Math.cos(up); dir.set(Math.sin(a) * c, cy, Math.cos(a) * c); const th = Math.acos(dir.z), ph = Math.atan2(dir.x, dir.y); R.point(th, ph, R.at(th, ph) + off, o); };
  const e0 = Math.asin(Math.min(0.9, brow / 11)), rim = (a: number) => e0 - 0.42 * (1 - Math.cos(a)) * 0.5; mesh(surface(200, 60, (u, v, o) => { const a = u * Math.PI * 2, e = rim(a); at(a, e + (Math.PI / 2 - e) * v, 0.55 + 0.13 * Math.abs(Math.sin(a * 34)) + 1.6 * v * v, o); }), m, g); mesh(surface(200, 16, (u, v, o) => { const a = u * Math.PI * 2; at(a, rim(a) - 0.06 + v * 0.33, 0.7 + 0.5 * Math.sin(v * Math.PI) + 0.16 * Math.abs(Math.sin(a * 30)), o); }), cream, g);
  const p = new THREE.Vector3(); at(0, Math.PI / 2, 3, p); mesh(surface(60, 40, (u, v, o) => { const a = u * Math.PI * 2, b = v * Math.PI, r = 2.5 * (1 + 0.09 * Math.sin(a * 17 + b * 9) + 0.07 * Math.sin(b * 23 - a * 5)); o.set(p.x + Math.sin(b) * Math.sin(a) * r, p.y + 1 + Math.cos(b) * r, p.z + Math.sin(b) * Math.cos(a) * r); }), cream, g); return g;
}

/** A flat cap, worn since the last time it was allowed off. */
export function buildFlatCap(f: FaceData, color: number) {
  const g = new THREE.Group(), s = skull(f), y = f.head.landmarks[19]![1] + 3.4, m = cloth(color, 'twill', 16, 1.1); m.side = THREE.DoubleSide; const z0 = (s.back + 10) / 2, d = (10.4 - s.back) / 2 + 0.6;
  mesh(surface(120, 40, (u, v, o) => { const a = u * Math.PI * 2, k = Math.cos(v * Math.PI / 2) ** 0.75, fr = Math.max(0, Math.cos(a)), r = 1 + 0.13 * Math.sin(Math.min(1, v * 2.6) * Math.PI), wr = Math.sin(a * 9 + v * 6) * 0.1 * Math.sin(v * Math.PI); o.set(Math.sin(a) * (s.x + 0.6 + wr) * k * r, y - 1.6 * (1 - Math.cos(a)) * 0.5 + (s.top + 1.6 - y) * Math.sin(v * Math.PI / 2) * (1 - 0.2 * fr), z0 + Math.cos(a) * (d + wr) * k * r + fr * 1.6 * Math.sin(v * Math.PI)); }), m, g);
  mesh(surface(60, 14, (u, v, o) => { const a = (u * 2 - 1) * 0.95, side = Math.max(0, Math.cos((u * 2 - 1) * Math.PI / 2)) ** 0.6, r = 4.4 * side * v; o.set(Math.sin(a) * (s.x + 0.7 + r * 0.6), y - 0.1 - r * 0.38, z0 + Math.cos(a) * (d + r)); }), m, g); const b = mesh(new THREE.SphereGeometry(0.5, 16, 12), m, g); b.position.set(0, s.top + 1.7, z0); return g;
}
