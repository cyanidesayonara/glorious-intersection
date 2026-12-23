// Six jointed legs. Each foot is given a place to stand and the knee sorts itself out.
import * as THREE from 'three';
import { rng } from './cloth';
import { Strands, type Strand } from './strands';
import { live, weld } from './weld';

/** Height of whatever is under the bee at a point beside it, in the bee's own space. */
export type Ground = (x: number, z: number) => number;
/** How high the body is carried. */
export const STAND = 0.64;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), THIGH = 0.36, SHIN = 0.46, FOOT = 0.2, DOWN = V(0, -1, 0);
interface Leg { side: number; row: number; hip: THREE.Vector3; hold: THREE.Vector3; parts: THREE.Group[]; toe: THREE.Vector3; at: THREE.Vector3 }

export class BeeLegs {
  private turn = 0; private stood = false;
  readonly root = live(new THREE.Group()); readonly legs: Leg[] = [];
  constructor(chitin: THREE.Material, black: THREE.Color, rust: THREE.Color) {
    const r = rng(88), sr = () => r() * 2 - 1, pollen = new THREE.MeshPhysicalMaterial({ color: 0xf09a12, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xffd070) });
    for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
      const parts = [THIGH, SHIN, FOOT].map((l, k) => {
        const g = live(new THREE.Group()), add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); g.add(o); return o; };
        // Thigh thick at the hip, shin flattened, foot in little beads with two claws.
        if (k === 0) { add(new THREE.CapsuleGeometry(0.045, l - 0.03, 6, 16), chitin, 0, -l / 2, 0); add(new THREE.SphereGeometry(0.058, 18, 14), chitin, 0, 0, 0); }
        else if (k === 1) { add(new THREE.CapsuleGeometry(0.036, l, 6, 16), chitin, 0, -l / 2, 0).scale.set(0.8, 1, row === 2 ? 1.9 : 1.15); add(new THREE.SphereGeometry(0.043, 18, 14), chitin, 0, 0, 0); }
        else { for (let i = 0; i < 4; i++) add(new THREE.CapsuleGeometry(0.021 - i * 0.0025, 0.03, 5, 12), chitin, 0, -0.025 - i * 0.047, 0); for (const c of [-1, 1]) { const q = add(new THREE.ConeGeometry(0.009, 0.06, 8), chitin, c * 0.016, -l - 0.005, 0); q.rotation.z = Math.PI - c * 0.55; } }
        if (k === 1 && row === 2) for (let j = 0; j < 60; j++) { const a = r() * 7, d = Math.sqrt(r()); add(new THREE.IcosahedronGeometry(0.026 + r() * 0.018, 1), pollen, side * (0.03 + r() * 0.05), -l * 0.55 + Math.sin(a) * d * 0.12, Math.cos(a) * d * 0.07); }
        const pos: number[] = [], nor: number[] = [], list: Strand[] = [], R = [0.043, 0.034, 0.017][k]!;
        for (let j = 0; j < [150, 190, 50][k]!; j++) { const a = r() * Math.PI * 2, n = V(Math.cos(a), 0, Math.sin(a)); pos.push(n.x * R, -r() * l, n.z * R); nor.push(n.x, 0, n.z); list.push({ vert: list.length, offset: V(), dir: V(n.x, -0.75 + sr() * 0.25, n.z).normalize(), bend: V(0, -0.2, 0), length: [0.075, 0.1, 0.035][k]!, width: 0.0045, tint: r() * 0.9, color: k === 1 && row === 2 ? rust : black }); }
        const f = new Strands({ position: Float32Array.from(pos), normal: Float32Array.from(nor) }, list, 2, { shade: 0.15 }); f.uniforms.uColor.value.set(1, 1, 1); f.uniforms.uGrey.value = 0; g.add(f.mesh); this.root.add(weld(g)); return g;
      });
      this.legs.push({ side, row, parts, hip: V(side * 0.17, -0.27, -0.2 + row * 0.19), hold: V(side * [0.46, 0.66, 0.56][row]!, 0, [-0.42, 0.04, 0.46][row]!), toe: V(), at: V() });
    }
  }

  /** ground: null in the air. */
  update(t: number, ground: Ground | null, anger: number) {
    // Looking for skin is slow work, so one foot checks its footing per frame. On landing, all of them do.
    const all = !!ground && !this.stood; this.stood = !!ground; this.turn = (this.turn + 1) % 6;
    this.legs.forEach((l, i) => {
      const s = l.side, toe = l.toe; if (ground) {
        // Prefer the usual stance; if there is nothing there, stand narrower, then step back.
        if (all || i === this.turn) { let x = l.hold.x, z = l.hold.z, y = -9; look: for (const b of [1, 0.6, 0.25, -0.1]) for (const k of [1, 0.8, 0.6, 0.4, 0.25]) { x = l.hold.x * k; z = l.hold.z * b; y = ground(x, z); if (y > -0.98) break look; } l.at.set(x, Math.min(-0.34, Math.max(-1.08, y)), z); }
        const lift = Math.max(0, Math.sin(t * (1.3 + anger * 9) + i * 2.4) - 0.86) * (0.9 + anger); toe.set(l.at.x, l.at.y + lift, l.at.z - lift * 0.4);
      } else toe.set(s * 0.32, -0.66 - l.row * 0.03, l.hip.z + 0.14 + l.row * 0.16 + Math.sin(t * 7 + i) * 0.015);
      const ankle = toe.clone().add(V(-s * 0.08, 0.155, l.hip.z > toe.z ? 0.09 : -0.09)), d = ankle.clone().sub(l.hip), n = Math.min(THIGH + SHIN - 0.02, Math.max(0.14, d.length())); d.normalize(); ankle.copy(l.hip).addScaledVector(d, n);
      const a = (THIGH * THIGH - SHIN * SHIN + n * n) / (2 * n), h = Math.sqrt(Math.max(0, THIGH * THIGH - a * a)), pole = V(s, ground ? 0.75 : 0.1, [-0.5, 0.05, 0.6][l.row]!); pole.addScaledVector(d, -pole.dot(d)).normalize(); const knee = l.hip.clone().addScaledVector(d, a).addScaledVector(pole, h);
      const P = [l.hip, knee, ankle, toe]; l.parts.forEach((p, k) => { p.position.copy(P[k]!); p.quaternion.setFromUnitVectors(DOWN, P[k + 1]!.clone().sub(P[k]!).normalize()); });
    });
  }
}
