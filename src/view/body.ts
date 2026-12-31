// The uniform of a General: every medal there is. Only his statue wears it. What conductors wear is in uniform.ts.
// Units are centimetres, feet at y = 0, facing +Z like the head model.
import * as THREE from 'three';
import { brass, cloth, cord, patent, surface } from './cloth';
import { Arms, Glove, ss, Tube, V } from './limbs';

export const SHOULDER = { x: 19.5, y: 146, z: -2 }, HEAD_Y = 169.5;

/** Half-width, half-depth and forward offset of the coat at each height, from hem to collar. */
const PROFILE: [number, number, number, number][] = [[52, 27, 21, -1], [70, 24.5, 19, -0.8], [88, 21.5, 16, -0.5], [100, 19, 13.6, 0], [106, 18.4, 13, 0.2], [114, 19.6, 13.8, 0.4], [126, 21.4, 14.8, 0.4], [136, 21.8, 14.4, -0.4], [143, 20.4, 12.6, -1.6], [148, 16.4, 10.4, -2.4], [151.5, 11.6, 9.2, -2.6], [153.5, 9.4, 8.9, -2.2]];
function section(y: number) {
  let i = 0; while (i < PROFILE.length - 2 && PROFILE[i + 1]![0] < y) i++; const p = (k: number) => PROFILE[Math.min(PROFILE.length - 1, Math.max(0, k))]!, a = p(i), b = p(i + 1), t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), o = p(i - 1), q = p(i + 2);
  const c = (k: number) => 0.5 * (2 * a[k]! + (b[k]! - o[k]!) * t + (2 * o[k]! - 5 * a[k]! + 4 * b[k]! - q[k]!) * t * t + (3 * a[k]! - o[k]! - 3 * b[k]! + q[k]!) * t * t * t); return [c(1), c(2), c(3)] as const;
}
/** A point on the coat. Angle 0 is the front, positive towards the subject's left. */
export function coat(a: number, y: number, grow = 0, out = V(0, 0, 0)) {
  const [w, d, z] = section(y), c = Math.sin(a), s = Math.cos(a), e = 2.35, k = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e), skirt = ss(100, 56, y);
  const fold = skirt * (Math.sin(a * 11 + 0.6) * 1.25 + Math.sin(a * 17 + 2) * 0.55) * (0.35 + 0.65 * Math.abs(c)), crease = Math.exp(-(((y - 103) / 5) ** 2)) * Math.sin(a * 23 + y * 0.2) * 0.28 + Math.exp(-(((y - 121) / 14) ** 2)) * Math.sin(y * 0.55 + Math.abs(a) * 3) * 0.22 * Math.abs(c);
  return out.set(c * k * (w + grow + fold + crease), y, z + s * k * (d + grow + fold * 0.8 + crease));
}

export class Grand {
  readonly root = new THREE.Group(); private arms: Arms; private boards: THREE.Group[] = [];
  constructor(glove: ArrayBuffer, colors: { coat: number; trim: number }) {
    const wool = cloth(colors.coat, 'twill', 14, 0.8), trim = cloth(colors.trim, 'felt', 2, 0.6), gold = new THREE.MeshStandardMaterial({ color: 0xe0aa3e, metalness: 0.85, roughness: 0.36 }), black = patent(), br = brass(); wool.side = trim.side = THREE.DoubleSide;
    const add = (g: THREE.BufferGeometry, m: THREE.Material, at?: THREE.Vector3, to: THREE.Object3D = this.root) => { const o = new THREE.Mesh(g, m); if (at) o.position.copy(at); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
    const out = (o: THREE.Object3D, a: number, y: number) => { const p = coat(a, y), q = coat(a + 0.02, y), r = coat(a, y + 0.5), n = q.sub(p).cross(r.sub(p)).normalize(); if (n.dot(V(Math.sin(a), 0, Math.cos(a))) < 0) n.negate(); o.quaternion.setFromUnitVectors(V(0, 0, 1), n); return n; };
    add(surface(180, 110, (u, v, o) => { coat((u - 0.5) * Math.PI * 2, 52 + v * 101.5, 0, o); }, [9, 9]), wool);
    // The front flap, piped in red, with two rows of buttons.
    const flap = (a: (y: number) => number, y0: number, y1: number, r: number, m: THREE.Material) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / 39; return coat(a(y), y, 0.12); })), 120, r, 8), m);
    flap(y => 0.42 + 0.10 * ss(106, 140, y), 54, 142, 0.32, trim); flap(() => Math.PI, 54, 96, 0.3, trim);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const y = 91 + i * 10.2 + (i > 1 ? 1.6 : 0), a = s * (0.27 + 0.055 * i), b = add(new THREE.SphereGeometry(1.25, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), br, coat(a, y, 0.1)); out(b, a, y); b.rotateX(Math.PI / 2); b.scale.y = 0.55; }
    // Belt, cross-strap and buckle.
    add(surface(140, 6, (u, v, o) => { coat((u - 0.5) * Math.PI * 2, 100.5 + v * 5.4, 0.55 + 0.25 * Math.sin(v * Math.PI), o); }), black).geometry.computeVertexNormals();
    const bk = add(new THREE.BoxGeometry(7, 6.6, 1), br, coat(0, 103.2, 1)); out(bk, 0, 103.2); const cone = add(new THREE.ConeGeometry(1.3, 3.6, 24), gold, coat(0, 103, 1.7)); cone.scale.z = 0.4;
    const strap: THREE.Vector3[] = [], sn: THREE.Vector3[] = []; for (let i = 0; i < 40; i++) { const t = i / 39, a = -0.95 + t * 1.75, y = 106 + 38 * t; strap.push(coat(a, y, 0.35)); sn.push(coat(a, y, 1.4).sub(strap[i]!).normalize()); }
    add(surface(39, 2, (u, v, o) => { const i = Math.round(u * 39), T = strap[Math.min(39, i + 1)]!.clone().sub(strap[Math.max(0, i - 1)]!).normalize(), S = T.cross(sn[i]!); o.copy(strap[i]!).addScaledVector(S, (v - 0.5) * 3.6); }), Object.assign(patent(), { side: THREE.DoubleSide }));
    // Collar and tabs.
    const col = (a: number, v: number, grow: number, o: THREE.Vector3) => { const y = 151 + v * 5.4 - Math.cos(a) * 1.6 * (1 - v * 0.4), w = 9.6 - v * 1.1 + grow, d = 9.6 - v * 1.0 + grow; o.set(Math.sin(a) * w, y, -2.2 + v * 1.0 + Math.cos(a) * d); };
    for (const g of [0, 0.75]) add(surface(120, 8, (u, v, o) => { col(0.10 + u * (Math.PI * 2 - 0.20), v, g, o); }, [5, 1]), g ? wool : trim);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => { const o = V(0, 0, 0); col(0.10 + (i / 59) * (Math.PI * 2 - 0.20), 1, 0.38, o); return o; })), 160, 0.42, 10), trim);
    for (const s of [-1, 1]) { add(surface(16, 6, (u, v, o) => { col(s * (0.17 + u * 0.62), 0.14 + v * 0.7, 0.98, o); }), trim); for (let k = 0; k < 3; k++) { const o = V(0, 0, 0); col(s * (0.28 + k * 0.17), 0.49, 1.15, o); const st = add(new THREE.OctahedronGeometry(0.75), br, o); st.scale.set(1, 1, 0.45); st.rotation.y = s * (0.28 + k * 0.17); } }
    // Medals. For attendance, mostly.
    const rib = [0xc0304c, 0x35506e, 0xd9a93a, 0x3f6b4f, 0x7a3b6b, 0xe8e2d2].map(c => cloth(c, 'twill', 3, 0.5));
    for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - (row > 2 ? 2 : 0); i++) {
      const y = 134 - row * 6.2, a = 0.55 + i * 0.125, p = coat(a, y, 0.5), g = new THREE.Group(); g.position.copy(p); out(g, a, y); this.root.add(g); const rb = add(new THREE.BoxGeometry(2.0, 2.7, 0.3), rib[(i + row * 2) % 6]!, V(0, 0, 0), g); add(new THREE.BoxGeometry(0.45, 2.72, 0.32), rib[(i + row * 2 + 3) % 6]!, V(0, 0, 0.01), g); rb.receiveShadow = true;
      const k = (i * 7 + row * 3) % 4, md = add(k === 0 ? new THREE.CylinderGeometry(1.0, 1.0, 0.25, 28) : k === 1 ? new THREE.OctahedronGeometry(1.2) : k === 2 ? new THREE.ConeGeometry(0.9, 1.9, 20) : new THREE.CylinderGeometry(1.05, 1.05, 0.25, 6), i % 3 === 1 ? new THREE.MeshStandardMaterial({ color: 0xc9ccd2, metalness: 1, roughness: 0.25 }) : br, V(0, -2.3, 0.2), g); if (k === 0 || k === 3) md.rotation.x = Math.PI / 2; else md.scale.z = 0.35;
    }
    // Epaulettes with fringe, and a cord nobody can explain.
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 16.5, 149.4, -2.4); g.rotation.z = -s * 0.36; this.root.add(g); this.boards[s > 0 ? 0 : 1] = g; const bd = add(new THREE.CapsuleGeometry(3.1, 8.5, 8, 28), trim, V(0, 0, 0), g); bd.rotation.z = Math.PI / 2; bd.scale.set(0.28, 1, 1); const e2 = add(new THREE.CylinderGeometry(4.9, 4.9, 1.0, 48), gold, V(s * 5.2, 0.1, 0), g); e2.scale.set(1, 1, 1.1); add(new THREE.CylinderGeometry(3.7, 3.7, 1.2, 40), trim, V(s * 5.2, 0.15, 0), g); const star = add(new THREE.OctahedronGeometry(1.5), br, V(s * 5.2, 1, 0), g); star.scale.y = 0.4; const b = add(new THREE.SphereGeometry(0.9, 20, 12), br, V(-s * 5.2, 1, 0), g); b.scale.y = 0.6;
      const fr = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 4.2, 4, 8), gold, 54), m4 = new THREE.Matrix4(); for (let i = 0; i < 54; i++) { const a = -1.75 + (i / 53) * 3.5; m4.makeRotationFromEuler(new THREE.Euler(Math.sin(a * 7) * 0.05, 0, s * (0.36 + 0.14 * Math.cos(a)))); m4.setPosition(s * (5.2 + Math.cos(a) * 4.9), -2.3, Math.sin(a) * 5.3); fr.setMatrixAt(i, m4); } fr.castShadow = true; g.add(fr);
    }
    for (const [dy, dz] of [[0, 0], [6, 1.5]]) this.root.add(cord(new THREE.CatmullRomCurve3([V(-15.5, 147, 5), V(-14.5, 137 - dy!, 14 + dz!), V(-9, 129 - dy!, 16.2 + dz!), V(-4.2, 131 - dy! * 0.4, 16.8), V(-3.2, 137, 15.6)]), 0.42, 26, gold, 140));
    // Trousers and boots.
    for (const s of [-1, 1]) {
      const hip = this.root;
      add(surface(40, 24, (u, v, o) => { const a = u * Math.PI * 2, y = 6 + v * 60, r = 5.4 + 3 * ss(12, 34, y) - 0.9 * ss(38, 48, y) + 3 * ss(48, 62, y) + 0.12 * Math.sin(y * 2 + Math.sin(a) * 2) * ss(18, 9, y); o.set(s * (9.5 + v * 0.8) + Math.sin(a) * r, y, -1.5 + Math.cos(a) * r * 1.06 + (1 - v) * 0.5 + Math.sin(y * 1.1) * 0.25 * ss(20, 10, y)); }), Object.assign(patent(), { side: THREE.DoubleSide }), undefined, hip);
      const foot = add(surface(40, 16, (u, v, o) => { const a = u * Math.PI * 2, f = Math.max(0, Math.cos(a)), t = Math.sin((v * Math.PI) / 2); o.set(s * 9.8 + Math.sin(a) * 5.3 * Math.cos(t * 1.3) * (1 - 0.12 * f), 0.6 + t * (9 - 4.2 * f), 1 + Math.cos(a) * (f ? 17.5 : 7.4) * Math.cos(t * 1.25)); }), black, undefined, hip); foot.scale.set(1, 1, 1);
    }
    const kid = cloth(0xf1eee6, 'felt', 1, 0.45); kid.sheen = 0.3; kid.roughness = 0.75; const sleeves: [Tube, Tube] = [new Tube(wool), new Tube(wool)]; this.arms = new Arms([new Glove(glove, true, kid), new Glove(glove, false, kid)], sleeves, SHOULDER);
    for (const i of [0, 1]) {
      const c = this.arms.cuffs[i as 0 | 1]; this.root.add(sleeves[i]!.mesh, this.arms.gloves[i]!.mesh, c);
      add(surface(48, 6, (u, v, o) => { const a = u * Math.PI * 2, r = 6.1 + 0.35 * Math.sin(v * Math.PI); o.set(Math.sin(a) * r, 1.4 + v * 7, Math.cos(a) * r); }), trim, undefined, c); for (const y of [1.6, 8.2]) { const t = add(new THREE.TorusGeometry(6.1, 0.34, 8, 48), gold, V(0, y, 0), c); t.rotation.x = Math.PI / 2; }
      add(surface(48, 8, (u, v, o) => { const a = u * Math.PI * 2, r = 3.1 + 2.0 * v ** 1.4; o.set(Math.sin(a) * r, -1.2 + v * 4.6, Math.cos(a) * r * 1.08); }), Object.assign(cloth(0xf1eee6, 'felt', 1, 0.4), { side: THREE.DoubleSide }), undefined, c);
    }
  }

  /** Places a hand, once and for all: bronze does not move. */
  arm(...[i, ...rest]: Parameters<Arms['place']>) { const up = this.arms.place(i, ...rest), bd = this.boards[i]!; bd.rotation.z = (i ? -1 : 1) * (-0.36 + up * 0.10); bd.position.y = 149.4 + up * 0.95; }
}
