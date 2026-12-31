// The cap: far too large, as regulations require. Units are centimetres in head space.
import * as THREE from 'three';
import { brass, cloth, cord, patent, surface } from './cloth';
import type { FaceData } from './faceData';

export interface CapColors { crown: number; band: number; /** For people who only direct traffic: smaller, with a strap where a General has gold. */ plain?: boolean }

/** Half-widths of the skull at the height where the cap sits. */
function fit(face: FaceData, y0: number) {
  const p = face.base; let w = 0, front = -99, back = 99;
  for (let i = 0; i < p.length; i += 3) { if (Math.abs(p[i + 1]! - y0) > 1.6) continue; w = Math.max(w, Math.abs(p[i]!)); front = Math.max(front, p[i + 2]!); back = Math.min(back, p[i + 2]!); }
  return { w: w + 0.45, d: (front - back) / 2 + 0.45, z: (front + back) / 2 };
}

export function badge() {
  const g = new THREE.Group(), m = brass(), add = (geo: THREE.BufferGeometry, mat: THREE.Material = m) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; g.add(o); return o; };
  // Rays, a wreath of leaves, and in the middle the emblem of the Traffic Directorate: a cone.
  for (let i = 0; i < 24; i++) { const r = add(new THREE.ConeGeometry(0.13, i % 2 ? 1.5 : 1.95, 4)); const a = (i / 24) * Math.PI * 2; r.position.set(Math.sin(a) * 1.05, Math.cos(a) * 1.05, -0.05); r.rotation.z = -a; r.scale.z = 0.55; }
  add(new THREE.CylinderGeometry(1.12, 1.2, 0.22, 48)).rotation.x = Math.PI / 2;
  const en = add(new THREE.CylinderGeometry(0.98, 0.98, 0.06, 48), new THREE.MeshPhysicalMaterial({ color: 0xc0304c, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 })); en.rotation.x = Math.PI / 2; en.position.z = 0.11;
  const cone = add(new THREE.CylinderGeometry(0.07, 0.42, 1.0, 24)); cone.position.set(0, 0.06, 0.16); cone.scale.z = 0.5; add(new THREE.BoxGeometry(1.12, 0.12, 0.24)).position.set(0, -0.46, 0.2);
  for (const y of [-0.12, 0.2]) { const b = add(new THREE.TorusGeometry(0.33 - (y + 0.12) * 0.42, 0.035, 8, 32)); b.rotation.x = Math.PI / 2; b.position.set(0, y, 0.16); b.scale.y = 0.5; }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.29, l = add(new THREE.SphereGeometry(0.2, 12, 8)); l.position.set(Math.sin(a) * 1.42 * s, -Math.cos(a) * 1.42, 0.12); l.scale.set(0.45, 1.25, 0.4); l.rotation.z = s * (a + 1.1); }
  return g;
}

export function buildCap(face: FaceData, colors: CapColors): THREE.Group {
  const g = new THREE.Group(), brow = face.head.landmarks[19]![1], y0 = brow + 3.3, f = fit(face, y0 + 0.6), plain = !!colors.plain, BAND = plain ? 3.7 : 4.3;
  const ring = (a: number, grow: number, y: number, out: THREE.Vector3) => { const c = Math.sin(a), s = Math.cos(a), e = 2.25, k = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e); return out.set(c * k * (f.w + grow), y, f.z + s * k * (f.d + grow)); };
  const low = (a: number) => y0 - 1.5 * (1 - Math.cos(a)) * 0.55; // sits lower at the back
  const mesh = (geo: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const crownM = cloth(colors.crown, 'felt', 1, 0.7), bandM = cloth(colors.band, 'felt', 1, 0.55); crownM.side = bandM.side = THREE.DoubleSide;
  mesh(surface(160, 12, (u, v, o) => { const a = u * Math.PI * 2, b = Math.sin(v * Math.PI) * 0.14; ring(a, b, low(a) + v * BAND, o); }, [26, 2]), bandM);
  mesh(surface(120, 4, (u, v, o) => { const a = u * Math.PI * 2; ring(a, -0.12 - v * 0.3, low(a) + 0.02 + v * 1.4, o); }, [10, 1]), new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.6, side: THREE.DoubleSide }));
  // Crown: flares from the band to a wide rim that rears up at the front, then dips in the middle.
  const big = plain ? 0.66 : 1, lift = (a: number) => (3.6 + 3.1 * Math.cos(a) + 0.5 * Math.cos(2 * a)) * (plain ? 0.8 : 1), wide = (a: number) => (5.1 + 0.7 * Math.sin(a) ** 2 - 0.9 * Math.max(0, Math.cos(a))) * big, soft = (a: number, t: number) => (Math.sin(a * 5 + 1.3) * 0.13 + Math.sin(a * 9 + 4) * 0.08 + Math.sin(a * 17) * 0.03) * t;
  mesh(surface(220, 36, (u, v, o) => { const a = u * Math.PI * 2, y = low(a) + BAND, t = v; ring(a, 0.16 + wide(a) * (t ** 1.35) + 0.5 * Math.sin(t * Math.PI) + soft(a, Math.sin(t * 3.1)), y - 0.1 + lift(a) * (1 - (1 - t) ** 1.25) + 0.05, o); }, [30, 8]), crownM);
  mesh(surface(220, 40, (u, v, o) => { const a = u * Math.PI * 2, t = 1 - v; ring(a, 0, 0, o); const e = (0.16 + wide(a)); const cx = o.x, cz = o.z - f.z, l = Math.hypot(cx, cz); const R = (l + e) * t; o.set((cx / l) * R, low(a) * t + (y0 - 0.8) * v + BAND + lift(a) * t + 3.45 * v - 0.9 * Math.sin(v * Math.PI) * 0.8 + 0.28 * Math.sin(Math.min(1, v * 7) * Math.PI) + 0.06 * Math.sin(cx * R * 0.05 + 2), f.z + (cz / l) * R); }, [30, 12]), crownM);
  const loop = (grow: number, y: (a: number) => number, n = 96) => new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, v = new THREE.Vector3(); return ring(a, typeof grow === 'number' ? grow : 0, y(a), v); }), true);
  const pipe = (c: THREE.CatmullRomCurve3, r: number, m: THREE.Material) => mesh(new THREE.TubeGeometry(c, 300, r, 10, true), m);
  const rim = new THREE.CatmullRomCurve3(Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * Math.PI * 2; return ring(a, 0.2 + wide(a), low(a) + BAND + lift(a), new THREE.Vector3()); }), true), piping = cloth(colors.band, 'twill', 40, 0.4); piping.normalMap!.repeat.set(120, 2);
  pipe(rim, 0.17, piping); pipe(loop(0.14, a => low(a) + BAND), 0.13, piping); pipe(loop(0.1, a => low(a) + 0.05), 0.1, piping);
  // Visor.
  const HALF = 1.12, REACH = 5.2, visor = (inset: number) => surface(90, 26, (u, v, o) => { const a = (u * 2 - 1) * HALF, side = Math.cos((u * 2 - 1) * Math.PI / 2) ** 0.62, reach = REACH * side * v; ring(a, 0.12 + reach * 0.9, 0, o); o.y = low(a) + 0.32 - reach * 0.30 - reach * reach * 0.022 - Math.abs(Math.sin(a)) ** 2 * reach * 0.12 - inset; });
  const pv = patent(); pv.side = THREE.DoubleSide; mesh(visor(0), pv); const under = mesh(visor(0.13), new THREE.MeshStandardMaterial({ color: 0x1c1a19, roughness: 0.55, side: THREE.DoubleSide })); under.castShadow = false;
  const edge = Array.from({ length: 70 }, (_, i) => { const u = i / 69, a = (u * 2 - 1) * HALF, side = Math.max(0, Math.cos((u * 2 - 1) * Math.PI / 2)) ** 0.62, r = REACH * side, o = new THREE.Vector3(); ring(a, 0.12 + r * 0.9, 0, o); o.y = low(a) + 0.26 - r * 0.30 - r * r * 0.022 - Math.sin(a) ** 2 * r * 0.12; return o; });
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 160, 0.13, 10), patent());
  // Gold cord across the front with a button at each end.
  const gold = new THREE.MeshStandardMaterial({ color: 0xe0aa3e, metalness: 0.85, roughness: 0.38 }), cordPts = Array.from({ length: 40 }, (_, i) => { const a = ((i / 39) * 2 - 1) * (HALF + 0.06), o = new THREE.Vector3(); return ring(a, 0.42 + 0.1 * Math.cos(a), low(a) + 1.0 - 0.25 * Math.cos(a * 1.3), o); });
  if (plain) mesh(surface(39, 4, (u, v, o) => { const q = cordPts[Math.min(39, Math.round(u * 39))]!; o.copy(q); o.x *= 1 + Math.sin(v * Math.PI) * 0.012; o.y += v * 0.95 - 0.1; o.z += Math.sin(v * Math.PI) * 0.12; }), pv); else for (const dy of [0, 0.46]) g.add(cord(new THREE.CatmullRomCurve3(cordPts.map(p => p.clone().setY(p.y + dy))), 0.27, 34, gold));
  for (const e of [cordPts[0]!, cordPts[39]!]) { const b = mesh(new THREE.SphereGeometry(0.62, 32, 16), brass()); b.position.copy(e).setY(e.y + (plain ? 0.35 : 0.2)); b.scale.setScalar(plain ? 0.85 : 1); }
  const bd = badge(), at = ring(0, 1.35, y0 + BAND + 2.5, new THREE.Vector3()); bd.position.copy(at); bd.position.z += 0.55; bd.rotation.x = 0.26; bd.scale.setScalar(plain ? 0.95 : 1.3); if (plain) bd.position.y -= 0.7; g.add(bd);
  g.position.set(0, 0, 0); g.rotation.x = -0.02; return g;
}
