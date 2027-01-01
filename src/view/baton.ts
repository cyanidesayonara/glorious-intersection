// The baton: what a conductor points with, and what a nose is hit with. It is a child of the left glove, so it goes wherever the fist goes.
import * as THREE from 'three';
import { brass, cloth } from './cloth';
import { live, weld } from './weld';

/** From the fist toward the tip, in the space of the left glove: fingers along -Y, thumb along +Z, palm along -X. */
export const BATON = new THREE.Vector3(0, -0.74, 0.67).normalize(), GRIP = new THREE.Vector3(-2.1, -8.2, 0.2);
const TAU = Math.PI * 2;

export function baton(red: number): THREE.Group {
  const g = live(new THREE.Group()), white = new THREE.MeshPhysicalMaterial({ color: 0xf3efe4, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25 }), stripe = white.clone(), grip = cloth(0x1b1a1d, 'felt', 1, 0.6), gold = brass(); stripe.color.set(red); grip.sheen = 0;
  // Half a width for every height, turned like a chair leg. The fist is at 0.
  const turn = (m: THREE.Material, ...p: [number, number][]) => { const o = new THREE.Mesh(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 28), m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  turn(gold, [0, -7.9], [0.7, -7.8], [1.28, -7.2], [1.34, -6.6], [1.1, -6.1], [0.98, -5.9]); turn(grip, [0.98, -6], [1.12, -5.2], [1.06, -2], [1.06, 2], [1.14, 5], [1.05, 5.6]); turn(gold, [1.05, 5.4], [1.5, 5.6], [1.56, 6.1], [1.5, 6.6], [1.1, 6.8]);
  const r = (y: number) => 1.12 + 0.34 * ((y - 6.6) / 29.4); turn(white, [r(6.6), 6.6], [r(36), 36]); for (const y of [12, 27]) turn(stripe, [r(y), y], [r(y) + 0.05, y + 0.05], [r(y + 4) + 0.05, y + 3.95], [r(y + 4), y + 4]);
  turn(gold, [1.46, 35.6], [1.66, 35.8], [1.72, 36.4], [1.6, 37.1], [1.1, 37.8], [0, 38.1]);
  // A loop for the wrist, because the last one was dropped.
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return new THREE.Vector3(Math.sin(a) * 1.5, -7.6 - (1 - Math.cos(a)) * 2.6, Math.sin(a * 2) * 0.3); }), true), 64, 0.17, 6, true), grip));
  g.position.copy(GRIP); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), BATON); weld(g); return g;
}
