// What bends: gloves with bones, and tubes of cloth that are re-tailored every time a limb moves, so that they crease at the joint.
// Centimeters, facing +Z.
import * as THREE from 'three';
import { surface } from './cloth';

export const UPPER = 30, FORE = 28;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface GloveHeader { joints: number[][]; tips: number[][]; vertices: number; indices: number }
const tq = new THREE.Quaternion(), tx = V(1, 0, 0);
export class Glove {
  readonly mesh: THREE.SkinnedMesh; private fingers: { bone: THREE.Bone; axis: THREE.Vector3; finger: number; joint: number }[] = [];
  constructor(buf: ArrayBuffer, left: boolean, mat: THREE.Material) {
    const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as GloveHeader; let at = 4 + n; const s = left ? 1 : -1;
    const pos = new Float32Array(buf.slice(at, at + h.vertices * 12)); at += h.vertices * 12; const idx = new Uint16Array(buf.slice(at, at + h.indices * 2)); at += h.indices * 2 + (h.indices % 2) * 2;
    const si = new Uint8Array(buf.slice(at, at + h.vertices * 4)); at += h.vertices * 4; const sw = new Uint8Array(buf.slice(at, at + h.vertices * 4));
    // The file holds a left hand with its palm toward +X and its thumb toward -Z. Here the back is +X on the left and -X on the right, and the thumb is +Z on both.
    const at3 = (j: readonly number[]) => V(-j[0]! * s, j[1]!, -j[2]!); for (let i = 0; i < pos.length; i += 3) { pos[i] = -pos[i]! * s; pos[i + 2] = -pos[i + 2]!; }
    if (!left) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]!; idx[i] = idx[i + 1]!; idx[i + 1] = t; } }
    const g = new THREE.BufferGeometry(), uv = new Float32Array(h.vertices * 2); for (let i = 0; i < h.vertices; i++) { uv[i * 2] = pos[i * 3 + 2]! * 0.09 + pos[i * 3]! * 0.05; uv[i * 2 + 1] = pos[i * 3 + 1]! * 0.09; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
    const J = h.joints.map(at3), bones = J.map(() => new THREE.Bone()); bones[0]!.position.copy(J[0]!);
    for (let k = 1; k < 16; k++) { const f = Math.floor((k - 1) / 3), j = (k - 1) % 3, parent = j ? k - 1 : 0; bones[parent]!.add(bones[k]!); bones[k]!.position.copy(J[k]!).sub(J[parent]!); const to = j < 2 ? J[k + 1]! : at3(h.tips[f]!); const dir = to.clone().sub(J[k]!).normalize(); this.fingers.push({ bone: bones[k]!, finger: f, joint: j, axis: f ? V(1, 0, 0).cross(dir).normalize() : /* Across the palm. */ dir.clone().cross(V(-0.6, 0, -s)).normalize() }); }
    this.mesh = new THREE.SkinnedMesh(g, mat); this.mesh.add(bones[0]!); this.mesh.bind(new THREE.Skeleton(bones)); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.sign = left ? 1 : -1;
  }
  private sign: number;
  /** 0 is a flat salute, 1 a fist. */
  curl(c: number, thumb = c, close = 0) { for (const f of this.fingers) { const a = f.finger ? (c * (f.joint === 0 ? 1.25 : f.joint === 1 ? 1.65 : 1.0) + 0.05) * (1 + (f.finger - 2.5) * 0.05 * (1 - c)) : thumb * 0.55 + (f.joint ? 0.1 : 0); f.bone.quaternion.setFromAxisAngle(f.axis, a * this.sign); if (f.finger && !f.joint) f.bone.quaternion.premultiply(tq.setFromAxisAngle(tx, (f.finger - 2.6) * -0.13 * close)); } }
}

/** A tube of cloth over two bones. `r` is its radius at a distance from its own top, `long` how far it hangs past the second joint. */
export interface TubeCut { upper: number; lower: number; long: number; r: (s: number) => number; crease: number; tile: [number, number]; /** How sharply it was ironed, front and back. */ press?: number }
export const SLEEVE: TubeCut = { upper: UPPER, lower: FORE, long: -0.5, r: s => 7.5 - 1.3 * ss(6, 26, s) - 0.9 * ss(34, 58, s), crease: 1, tile: [3, 5] };
export class Tube {
  readonly mesh: THREE.Mesh; private pos: THREE.BufferAttribute; readonly NU = 40; readonly NV = 48;
  constructor(mat: THREE.Material, private cut: TubeCut = SLEEVE) {
    const g = surface(this.NU, this.NV, (u, v, o) => { o.set(u, v, 0); }, cut.tile); this.pos = g.getAttribute('position') as THREE.BufferAttribute; this.pos.setUsage(THREE.DynamicDrawUsage);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  update(a: THREE.Vector3, e: THREE.Vector3, w: THREE.Vector3, side: number) {
    const d1 = e.clone().sub(a).normalize(), d2 = w.clone().sub(e).normalize(), bend = Math.acos(THREE.MathUtils.clamp(d1.dot(d2), -1, 1)) / Math.PI, inner = d2.clone().sub(d1); if (inner.lengthSq() < 1e-4) inner.set(0, 0, 1); inner.normalize();
    const { upper, lower, long, crease, press: iron = 0 } = this.cut, R = this.cut.r(0), p0 = a.clone().addScaledVector(d1, -R), c = V(0, 0, 0), t = V(0, 0, 0), n = V(0, 0, 0), b = V(0, 0, 0), ref = V(0, 0, 1), o = V(0, 0, 0), U = upper + R, L = U + lower + long;
    const at = (s: number, out: THREE.Vector3) => { const k = 6.5, m = s - U; if (m < -k) return out.copy(p0).addScaledVector(d1, s); if (m > k) return out.copy(e).addScaledVector(d2, m); const q = (m + k) / (2 * k), A = p0.clone().addScaledVector(d1, U - k), B = e.clone().addScaledVector(d2, k); return out.copy(A).multiplyScalar((1 - q) ** 2).addScaledVector(e, 2 * q * (1 - q)).addScaledVector(B, q * q); };
    n.copy(ref).addScaledVector(d1, -ref.dot(d1)); if (n.lengthSq() < 0.05) n.set(1, 0, 0).addScaledVector(d1, -d1.x); n.normalize();
    for (let j = 0; j <= this.NV; j++) {
      const v = j / this.NV, s = v * L; at(s, c); at(s + 0.4, t).sub(at(Math.max(0, s - 0.4), o)).normalize(); n.addScaledVector(t, -n.dot(t)).normalize(); b.crossVectors(t, n);
      const elbow = Math.exp(-(((s - U) / 8.5) ** 2)), r = this.cut.r(s) * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - s / R) ** 2)); // the top is round, like the shoulder in it
      for (let i = 0; i <= this.NU; i++) {
        const an = (i / this.NU) * Math.PI * 2, ca = Math.cos(an), sa = Math.sin(an), dx = n.x * ca + b.x * sa, dy = n.y * ca + b.y * sa, dz = n.z * ca + b.z * sa, inn = dx * inner.x + dy * inner.y + dz * inner.z;
        const wr = (elbow * (0.18 + bend * 1.9) * (0.5 + 0.5 * inn) * Math.sin(s * 1.25 + inn * 1.1) * 0.75 + Math.sin(s * 0.33 + an * 2 + side + Math.sin(s * 0.21 - an) * 1.3) * 0.2 * ss(3, 12, s) + Math.sin(s * 1.15 - an * 2 + Math.sin(s * 0.37 + an * 2) * 1.8) * 0.1 * ss(L * 0.6, L * 0.95, s) * (0.6 + 0.4 * Math.sin(an + s * 0.3)) + Math.sin(s * 0.7 + Math.sin(an + side) * 3.1) * 0.1 * elbow) * crease;
        const q = r <= 0 ? 0 : r + wr * ss(0, R * 1.2, s) - elbow * bend * 1.2 * Math.max(0, inn) + elbow * bend * 0.9 * Math.max(0, -inn) - dy * 0.3 * (1 - v) + iron * ss(8, 22, s) * (1 - elbow * Math.min(1, bend * 4)) * (Math.exp(-((Math.min(an, Math.PI * 2 - an) / 0.2) ** 2)) + 0.8 * Math.exp(-(((an - Math.PI) / 0.2) ** 2)));
        this.pos.setXYZ(j * (this.NU + 1) + i, c.x + dx * q, c.y + dy * q, c.z + dz * q);
      }
    }
    this.pos.needsUpdate = true; const g = this.mesh.geometry; g.computeVertexNormals(); const nn = g.getAttribute('normal') as THREE.BufferAttribute;
    for (let j = 0; j <= this.NV; j++) { const p = j * (this.NU + 1), q = p + this.NU; n.set(nn.getX(p) + nn.getX(q), nn.getY(p) + nn.getY(q), nn.getZ(p) + nn.getZ(q)).normalize(); nn.setXYZ(p, n.x, n.y, n.z); nn.setXYZ(q, n.x, n.y, n.z); }
  }
}

/** Shoulder, elbow and wrist of an arm that reaches for `target`, and how far the shoulder rose. */
export function joints(S: { x: number; y: number; z: number }, i: 0 | 1, target: THREE.Vector3, pole: THREE.Vector3) {
  const s = i ? -1 : 1, up = ss(-40, 45, target.y - S.y) * 4.2, sh = V(s * (S.x - up * 0.95), S.y + up * 1.1, S.z), d = target.clone().sub(sh), l = Math.min(UPPER + FORE - 0.4, Math.max(12, d.length())); d.normalize();
  const x = (UPPER * UPPER - FORE * FORE + l * l) / (2 * l), h = Math.sqrt(Math.max(0, UPPER * UPPER - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return { up, shoulder: sh, elbow: sh.clone().addScaledVector(d, x).addScaledVector(p, h), wrist: sh.clone().addScaledVector(d, l) };
}

/** Two sleeves, two gloves and whatever is worn at the wrist. */
export class Arms {
  readonly hand: [THREE.Vector3, THREE.Vector3] = [V(), V()]; /** Where each upper arm is, for what lies on it. */ readonly upper = [[V(), V()], [V(), V()]] as const; readonly cuffs = [new THREE.Group(), new THREE.Group()] as const;
  constructor(readonly gloves: [Glove, Glove], private sleeves: [Tube, Tube], readonly shoulder: { x: number; y: number; z: number }) {}
  /** Places a hand. `pole` is where the elbow points, `back` where the back of the hand faces, `fingers` where they point. Returns how far the shoulder rose. */
  place(i: 0 | 1, target: THREE.Vector3, pole: THREE.Vector3, fingers: THREE.Vector3, back: THREE.Vector3, curl: number, thumb?: number, close = 0) {
    const s = i ? -1 : 1, { up, shoulder: sh, elbow: e, wrist: w } = joints(this.shoulder, i, target, pole);
    this.upper[i][0].copy(sh); this.upper[i][1].copy(e); this.sleeves[i].update(sh, e, w, s); const f = fingers.clone().normalize(), Y = f.clone().negate(), X = back.clone().addScaledVector(Y, -back.dot(Y)).normalize().multiplyScalar(s), Z = X.clone().cross(Y), g = this.gloves[i], fore = w.clone().sub(e).normalize(); g.mesh.position.copy(w); g.mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); g.curl(curl, thumb, close);
    const c = this.cuffs[i]; c.position.copy(w); c.quaternion.setFromUnitVectors(V(0, -1, 0), fore); this.hand[i].copy(w).addScaledVector(f, 9); return up;
  }
}
