// What the rest of the family wears.
import * as THREE from 'three';
import { cloth, surface } from './cloth';
import type { FaceData } from './faceData';
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Group) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); return o; };

function skull(f: FaceData) { const p = f.base, b = { x: 0, top: -99, back: 99 }; for (let i = 0; i < p.length; i += 3) { const y = p[i + 1]!; if (y > 5 && y < 11) b.x = Math.max(b.x, Math.abs(p[i]!)); b.top = Math.max(b.top, y); if (y > 0) b.back = Math.min(b.back, p[i + 2]!); } return b; }

/** Knotted under the chin, with spots. */
export function buildScarf(f: FaceData, color: number) {
  const g = new THREE.Group(), s = skull(f), chin = f.head.landmarks[8]!, brow = f.head.landmarks[19]![1], c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = `#${color.toString(16).padStart(6, '0')}`; x.fillRect(0, 0, 256, 256); x.fillStyle = '#f1eee6'; for (const [a, b] of [[64, 64], [192, 192]]) { x.beginPath(); x.arc(a!, b!, 20, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 6); const m = cloth(0xffffff, 'twill', 20, 0.5); m.map = t; m.side = THREE.DoubleSide; m.sheenColor.set(0x886666);
  const top = brow + 3.2, low = chin[1] - 1.4, mid = (top + low) / 2, h = (top - low) / 2, w = s.x + 0.5;
  mesh(surface(150, 50, (u, v, o) => { // from the opening round the face to the back of the head
    const a = (u - 0.5) * Math.PI * 2, ox = Math.sin(a) * w * (1 - 0.18 * ss(-0.2, -1, Math.cos(a))), oy = mid + Math.cos(a) * h, oz = 4.6 - 1.9 * Math.abs(Math.sin(a)) + 3.8 * ss(0.5, 1, Math.cos(a)) + 1.5 * ss(-0.6, -1, Math.cos(a)), e = Math.sin(v * Math.PI / 2), k = Math.cos(v * Math.PI / 2), fold = Math.sin(a * 16 + v * 5) * 0.13 * Math.sin(v * Math.PI) + Math.sin(a * 7) * 0.2 * Math.sin(v * 3);
    const puff = 1 + 0.17 * Math.sin(v * Math.PI * 0.8), cy = 5.5 - 2.5 * v; o.set(ox * k * puff + fold * Math.sin(a), cy + (oy - cy) * k * (Math.cos(a) > 0 ? 1 + 0.42 * Math.sin(v * Math.PI * 0.75) : 1) + fold * Math.cos(a), oz + (s.back - 1.4 - oz) * e);
  }), m, g);
  const knot = mesh(new THREE.SphereGeometry(1.35, 28, 20), m, g); knot.position.set(0, low - 0.6, chin[2] - 1.2); knot.scale.set(1.25, 0.9, 0.9);
  for (const k of [-1, 1]) mesh(surface(16, 24, (u, v, o) => { const q = 0.7 + v * 2.4; o.set(k * (0.6 + v * 3.2) + (u - 0.5) * q, low - 0.8 - v * 5.6, chin[2] - 1 + Math.sin(u * 9 + v * 3) * 0.3 + v * 0.5); }), m, g);
  return g;
}

/** A flat cap, worn since the last time it was allowed off. */
export function buildFlatCap(f: FaceData, color: number) {
  const g = new THREE.Group(), s = skull(f), y = f.head.landmarks[19]![1] + 3.4, m = cloth(color, 'twill', 16, 1.1); m.side = THREE.DoubleSide; const z0 = (s.back + 10) / 2, d = (10.4 - s.back) / 2 + 0.6;
  mesh(surface(120, 40, (u, v, o) => { const a = u * Math.PI * 2, k = Math.cos(v * Math.PI / 2) ** 0.75, fr = Math.max(0, Math.cos(a)), r = 1 + 0.13 * Math.sin(Math.min(1, v * 2.6) * Math.PI), wr = Math.sin(a * 9 + v * 6) * 0.1 * Math.sin(v * Math.PI); o.set(Math.sin(a) * (s.x + 0.6 + wr) * k * r, y - 1.6 * (1 - Math.cos(a)) * 0.5 + (s.top + 1.6 - y) * Math.sin(v * Math.PI / 2) * (1 - 0.2 * fr), z0 + Math.cos(a) * (d + wr) * k * r + fr * 1.6 * Math.sin(v * Math.PI)); }), m, g);
  mesh(surface(60, 14, (u, v, o) => { const a = (u * 2 - 1) * 0.95, side = Math.max(0, Math.cos((u * 2 - 1) * Math.PI / 2)) ** 0.6, r = 4.4 * side * v; o.set(Math.sin(a) * (s.x + 0.7 + r * 0.6), y - 0.1 - r * 0.38, z0 + Math.cos(a) * (d + r)); }), m, g); const b = mesh(new THREE.SphereGeometry(0.5, 16, 12), m, g); b.position.set(0, s.top + 1.7, z0); return g;
}
