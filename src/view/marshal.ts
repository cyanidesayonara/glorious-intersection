// Marshal Gridlock in person: the same face, scowl and monumental moustache as his statue, seated in his pink car.
import * as THREE from 'three';
import { coat, HEAD_Y, SHOULDER } from './body';
import { buildCap } from './cap';
import { brass, cloth, cord, surface } from './cloth';
import { Eye } from './eyes';
import type { FaceData } from './faceData';
import type { HeadMaps } from './head';
import { SkinMaterial } from './skin';

export interface MarshalAssets { face: FaceData; maps: HeadMaps }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** The Marshal's monumental moustache and furrowed brows, shared by his statue and his person. */
export function marshalHair(face: FaceData, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group(), lm = face.head.landmarks, lip = lm[33]!, top = lm[51]!;
  const add = (geo: THREE.BufferGeometry) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; g.add(o); };
  for (const s of [-1, 1]) add(surface(60, 40, (u, w, o) => {
    const a = w * Math.PI * 2, x = 0.05 + u * 7.4, drop = 0.3 + 1.5 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62) - 3.1 * Math.max(0, u - 0.66) ** 1.25 * 3;
    const r = (0.35 + 1.05 * Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI) ** 0.8) * (1 - u ** 7) + 0.03, groove = 1 + 0.1 * Math.sin(a * 11 + u * 9);
    o.set(s * x, (lip[1] + top[1]) / 2 + 0.35 - drop + Math.sin(a) * r * groove, (lip[2] + top[2]) / 2 + 0.75 - 2.3 * u * u + Math.cos(a) * r * 0.85 * groove);
  }));
  for (const s of [-1, 1]) add(surface(40, 24, (u, w, o) => {
    const ids = s > 0 ? [22, 23, 24, 25, 26] : [21, 20, 19, 18, 17], i = u * 4, k = Math.min(3, Math.floor(i)), t = i - k, A = lm[ids[k]!]!, B = lm[ids[k + 1]!]!;
    const a = w * Math.PI * 2, r = 0.62 * Math.sin(Math.min(1, u * 0.9 + 0.1) * Math.PI) ** 0.5 * (1 + 0.12 * Math.sin(a * 7 + u * 20));
    o.set(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + 0.1 - 0.5 * (1 - u) + Math.sin(a) * r * 0.9, A[2] + (B[2] - A[2]) * t + 0.15 + Math.cos(a) * r * 0.7);
  }));
  return g;
}

/** Seated upper uniform, head, cap, medals and gloved hands gripping the steering wheel. Metres, facing -Z. */
export function buildMarshal(assets: MarshalAssets): THREE.Group {
  const root = new THREE.Group(), fig = new THREE.Group(), S = 0.0114;
  // Built in centimetres facing +Z like Body and Head, then turned to face the road (-Z).
  fig.scale.setScalar(S); fig.rotation.y = Math.PI; fig.position.set(0, -98 * S, 0); root.add(fig);
  const wool = cloth(0x2d3744, 'twill', 12, 0.75), trim = cloth(0xc4405c, 'felt', 2, 0.55), gold = new THREE.MeshStandardMaterial({ color: 0xe0aa3e, metalness: 0.85, roughness: 0.36 }), br = brass(), glove = cloth(0xf1eee6, 'felt', 1, 0.45);
  wool.side = trim.side = THREE.DoubleSide;
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, at?: THREE.Vector3, to: THREE.Object3D = fig) => { const o = new THREE.Mesh(geo, m); if (at) o.position.copy(at); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const out = (o: THREE.Object3D, a: number, y: number) => { const p = coat(a, y), q = coat(a + 0.02, y), r = coat(a, y + 0.5), n = q.sub(p).cross(r.sub(p)).normalize(); if (n.dot(V(Math.sin(a), 0, Math.cos(a))) < 0) n.negate(); o.quaternion.setFromUnitVectors(V(0, 0, 1), n); };

  // Seated uniform chest, piping, buttons, collar, medals, epaulettes and gold cord.
  add(surface(72, 28, (u, v, o) => { coat((u - 0.5) * Math.PI * 2, 98 + v * 55.5, 0, o); }, [6, 5]), wool);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = 112 + i * 10, a = s * (0.3 + 0.05 * i), b = add(new THREE.SphereGeometry(1.25, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), br, coat(a, y, 0.1)); out(b, a, y); b.rotateX(Math.PI / 2); b.scale.y = 0.55; }
  const col = (a: number, v: number, grow: number, o: THREE.Vector3) => { const y = 151 + v * 5.4 - Math.cos(a) * 1.6 * (1 - v * 0.4), w = 9.6 - v * 1.1 + grow, d = 9.6 - v * 1.0 + grow; o.set(Math.sin(a) * w, y, -2.2 + v * 1.0 + Math.cos(a) * d); };
  for (const g of [0, 0.75]) add(surface(60, 6, (u, v, o) => { col(0.1 + u * (Math.PI * 2 - 0.2), v, g, o); }, [4, 1]), g ? wool : trim);
  for (const s of [-1, 1]) {
    add(surface(10, 4, (u, v, o) => { col(s * (0.17 + u * 0.62), 0.14 + v * 0.7, 0.98, o); }), trim);
    const ep = new THREE.Group(); ep.position.set(s * 16.5, 149.4, -2.4); ep.rotation.z = -s * 0.34; fig.add(ep);
    const bd = add(new THREE.CapsuleGeometry(3.1, 8.5, 6, 16), gold, V(), ep); bd.rotation.z = Math.PI / 2; bd.scale.set(0.28, 1, 1);
    add(new THREE.CylinderGeometry(4.6, 4.6, 1.0, 24), gold, V(s * 5.2, 0.1, 0), ep);
    add(new THREE.CylinderGeometry(3.4, 3.4, 1.2, 20), trim, V(s * 5.2, 0.15, 0), ep);
  }
  fig.add(cord(new THREE.CatmullRomCurve3([V(-15.5, 147, 5), V(-14.5, 137, 14), V(-9, 129, 16.2), V(-4.2, 131, 16.8), V(-3.2, 137, 15.6)]), 0.42, 18, gold, 80));
  const rib = [0xc0304c, 0x35506e, 0xd9a93a, 0x3f6b4f].map(c => cloth(c, 'twill', 2, 0.4));
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
    const y = 136 - row * 6, a = 0.5 + i * 0.13, m = new THREE.Group(); m.position.copy(coat(a, y, 0.5)); out(m, a, y); fig.add(m);
    add(new THREE.BoxGeometry(2, 2.5, 0.3), rib[(i + row) % 4]!, V(), m);
    const md = add(new THREE.CylinderGeometry(1.0, 1.0, 0.25, 16), br, V(0, -2.1, 0.2), m); md.rotation.x = Math.PI / 2;
  }

  // Arms reaching forward to grip the steering wheel, with red cuffs and white gloves.
  for (const s of [-1, 1]) {
    const sh = V(s * SHOULDER.x, SHOULDER.y, SHOULDER.z), el = V(s * 24, 125, 22), wr = V(s * 17.5, 135, 48);
    const curve = new THREE.CatmullRomCurve3([sh, el, wr]);
    add(new THREE.TubeGeometry(curve, 18, 6.2, 14, false), wool);
    const cuff = add(new THREE.CylinderGeometry(6.3, 6.5, 6.5, 18), trim, wr); cuff.quaternion.setFromUnitVectors(V(0, 1, 0), wr.clone().sub(el).normalize());
    const hand = add(new THREE.SphereGeometry(5.2, 16, 12), glove, wr.clone().addScaledVector(wr.clone().sub(el).normalize(), 6)); hand.scale.set(0.95, 0.8, 1.15);
  }

  // Head: same scan, skin shader, eyes, monumental moustache and real regulation cap.
  const f = assets.face; f.pose({ browDown: 1, noseSneer: 0.3, mouthFrown: 0.95, eyeSquint: 0.48, mouthPress: 0.6 });
  const lm = f.head.landmarks, eyesY = (lm[36]![1] + lm[45]![1]) / 2, neck = new THREE.Group(), head = new THREE.Group();
  // Turned slightly towards his right so the street camera catches his profile and moustache as he drives past.
  neck.position.set(0, 156, -4.5); neck.rotation.set(-0.04, -0.32, 0); head.position.set(0, HEAD_Y - 156 - eyesY, -4.3); neck.add(head); fig.add(neck);
  const tone = new THREE.Color(0xcfa389);
  for (const [part, map] of [['face', assets.maps.face], ['back', assets.maps.back]] as const) {
    const sm = new SkinMaterial(map); sm.look({ tone, age: 0.95, stubble: 0.35 }); add(f.part(part), sm, undefined, head);
  }
  const eyes = [new Eye(f.head.eyeL, f.head.eyeRadius * 0.992, 1), new Eye(f.head.eyeR, f.head.eyeRadius * 0.992, -1)];
  for (const e of eyes) { e.u.uIris.value.set(0x4b5e66); head.add(e.pivot); }
  eyes[0]!.look(f.head.aimL[0] - 0.14, f.head.aimL[1] - 0.04); eyes[1]!.look(f.head.aimR[0] - 0.14, f.head.aimR[1] - 0.04);
  const hair = cloth(0x282320, 'felt', 6, 0.5); hair.roughness = 0.82; hair.side = THREE.DoubleSide;
  head.add(marshalHair(f, hair));
  const cap = buildCap(f, { crown: 0x2d3744, band: 0xc4405c }); head.add(cap);
  return root;
}
