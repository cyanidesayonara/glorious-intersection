// What makes a face a woman's: finer bones, and hair that has been told where to stay. Head space, centimeters.
import * as THREE from 'three';
import { normalTile, rng, surface } from './cloth';
import type { FaceData } from './faceData';
import { ss, V } from './limbs';

const bell = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
/** Moves a point of any scanned head. Leaves the eyeballs where they are. */
export function finer(p: THREE.Vector3) {
  const { x, y, z } = p, s = Math.sign(x), a = Math.abs(x), front = ss(3, 7.5, z);
  // Brow: the ridge goes, and the forehead stands up straight.
  p.z -= 0.34 * bell(y, 7.0, 1.0) * bell(a, 2.6, 3) * front; p.z += 0.25 * bell(y, 9.5, 2) * front;
  // Nose: narrower, shorter, a little lifted.
  const nose = bell(a, 0, 1.7) * ss(4.2, 1.2, y) * ss(-2.6, -1.4, y) * ss(9.6, 11.4, z); p.x -= s * a * 0.18 * nose; p.z -= 0.34 * nose * ss(3, 0, y); p.y += 0.16 * nose * ss(2, 0, y);
  // Jaw and chin: narrower, rounder, shorter.
  const low = ss(0.5, -5.5, y) * ss(-13, -8, y); p.x -= s * Math.min(a, 6) * 0.13 * low * ss(1.2, 4.5, a); p.x -= s * a * 0.1 * bell(y, -7, 1.8) * front; p.y += 0.45 * ss(-4.6, -7.2, y) * front * ss(-11, -8, y); p.z += 0.12 * bell(y, -6.8, 1.2) * bell(a, 0, 2) * front;
  // Cheekbones up, the cheeks under them in.
  p.x += s * 0.22 * bell(y, 0.9, 1.6) * bell(a, 5.6, 1.6) * front; p.z += 0.16 * bell(y, 0.9, 1.5) * bell(a, 4.4, 1.5) * front; p.x -= s * 0.2 * bell(y, -3, 1.6) * bell(a, 5, 1.6) * front;
  // Mouth: less wide, and set back a little, as the nose is.
  const lips = bell(a, 0, 3) * bell(y, -3, 1.7) * front; p.x -= s * a * 0.08 * lips; p.z -= 0.3 * lips; p.y += (y + 3.55) * 0.1 * bell(a, 0, 2) * bell(y, -3.55, 0.8) * front;
  // A thinner neck.
  const neck = ss(-6.5, -10, y); p.x *= 1 - 0.13 * neck; p.z = -0.5 + (p.z + 0.5) * (1 - 0.1 * neck); return p;
}

let streaks: THREE.DataTexture | undefined;
/** Hair seen as one mass: fine lines along it. */
export function mane() {
  streaks ??= (() => { const S = 256, h = new Float32Array(S * S), r = rng(31), rows = Array.from({ length: S }, () => r()); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const w = y + Math.sin(x / S * Math.PI * 2) * 3; h[y * S + x] = rows[((Math.floor(w) % S) + S) % S]! * 0.9 + rows[((Math.floor(w / 5) % S) + S) % S]! * 0.8; } return normalTile(S, 0.9, h); })();
  return new THREE.MeshPhysicalMaterial({ color: 0x14100e, roughness: 0.52, normalMap: streaks.clone(), normalScale: new THREE.Vector2(0.8, 0.8), sheen: 0.4, sheenRoughness: 0.4, sheenColor: new THREE.Color(0x443322), side: THREE.DoubleSide });
}
/** The middle of the bun, low on the back of the head. */
export function bunAt(f: FaceData) { const p = f.base, g = f.groups.get('back')!; let back = 99; for (let i = g.start; i < g.start + g.count; i++) { const v = f.index[i]! * 3; if (Math.abs(p[v]!) < 2 && Math.abs(p[v + 1]! - 1.5) < 1.5) back = Math.min(back, p[v + 2]!); } return V(0, 0.6, back - 0.35); }
/** A rope of hair wound round itself twice and pinned. `size` 0 to 2. */
export function buildBun(f: FaceData, size: number, m: THREE.Material) {
  const g = new THREE.Group(), R = 2.7 + size * 0.75, at = bunAt(f); g.position.copy(at); m = m; const add = (geo: THREE.BufferGeometry, q: THREE.Material) => { const o = new THREE.Mesh(geo, q); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const rope = (r: number, z: number, thick: number, turn: number) => add(surface(96, 20, (u, v, o) => { const a = u * Math.PI * 2 + turn, b = v * Math.PI * 2, q = thick * (1 + 0.1 * Math.sin(b * 3 + a * 5)); o.set(Math.cos(a) * (r + Math.cos(b) * q), Math.sin(a) * (r + Math.cos(b) * q) * 0.94, -z - Math.sin(b) * q * 0.9); }, [3, 1.4]), m);
  rope(R * 0.62, 0.25, R * 0.42, 0); rope(R * 0.3, R * 0.34, R * 0.34, 1.7); const core = add(new THREE.SphereGeometry(R * 0.5, 24, 16), m); core.position.z = -R * 0.32; core.scale.z = 0.7;
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd2, metalness: 1, roughness: 0.3 }); // Of a hairpin only the bend shows; the rest is holding everything together.
  for (const a of [0.5, 2.4, 4.1]) { const pin = add(new THREE.TorusGeometry(0.3, 0.055, 8, 20, Math.PI), steel); pin.position.set(Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.62, -0.2 - R * 0.37); pin.rotation.set(-Math.PI / 2, 0, 0); pin.rotateY(a + 0.5); }
  g.rotation.x = -0.22; return g;
}
