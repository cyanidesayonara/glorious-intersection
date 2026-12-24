// State vehicles. There is one model of car. It was designed by a committee, from memory.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NAMES } from '../data/names';
import type { CarType } from '../sim/traffic';
import { buildMarshal, type MarshalAssets } from './marshal';
import { board } from './materials';
import { live, weld } from './weld';

const paint = (c: number) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.12 });
const M = { ink: paint(0x0b0b0d), glass: new THREE.MeshPhysicalMaterial({ color: 0x0c1114, roughness: 0.04, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02 }), chrome: new THREE.MeshStandardMaterial({ color: 0xd9d6cf, metalness: 1, roughness: 0.14 }), rubber: new THREE.MeshStandardMaterial({ color: 0x151414, roughness: 0.9 }), lamp: new THREE.MeshStandardMaterial({ color: 0xfff3d8, emissive: 0xffdca0, emissiveIntensity: 5 }), tail: new THREE.MeshStandardMaterial({ color: 0x5a0a08, emissive: 0xff2a14, emissiveIntensity: 1.8 }), pink: paint(0xe0506c), olive: new THREE.MeshStandardMaterial({ color: 0x5c5f4c, roughness: 0.75, metalness: 0.25 }), cork: new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 1 }), skin: new THREE.MeshPhysicalMaterial({ color: 0xd8a78a, roughness: 0.5 }), cloth: new THREE.MeshStandardMaterial({ color: 0x64748a, roughness: 0.9 }) };
const PAINTS = [0x8a8f8c, 0xa79d8a, 0x6f7a80, 0xb7b0a2].map(paint);

/** Side view, front towards -Z, rounded in the other direction. */
function shell(pts: [number, number][], width: number, bevel: number) {
  const s = new THREE.Shape(); pts.forEach(([z, y], i) => { const n = pts[(i + 1) % pts.length]!, p = pts[(i + pts.length - 1) % pts.length]!, r = 0.16, cut = (a: [number, number]) => { const l = Math.hypot(a[0] - z, a[1] - y), k = Math.min(r, l * 0.4) / l; return [z + (a[0] - z) * k, y + (a[1] - y) * k] as const; }, a = cut(p), b = cut(n); if (i) s.lineTo(a[0], a[1]); else s.moveTo(a[0], a[1]); s.quadraticCurveTo(z, y, b[0], b[1]); }); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelSegments: 5, curveSegments: 6, steps: 1 }); g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2); return g;
}
const wheelG = (() => { const tyre = new THREE.TorusGeometry(0.235, 0.095, 14, 30); tyre.scale(1, 1, 1.15); tyre.rotateY(Math.PI / 2); return tyre; })(), hubG = (() => { const a = new THREE.CylinderGeometry(0.17, 0.17, 0.16, 24); a.rotateZ(Math.PI / 2); const b = new THREE.SphereGeometry(0.075, 16, 10); b.translate(0.08, 0, 0); const c = b.clone(); c.translate(-0.16, 0, 0); return mergeGeometries([a.toNonIndexed(), b.toNonIndexed(), c.toNonIndexed()])!; })();
export interface Vehicle extends THREE.Group { body: THREE.Group; wheels: THREE.Object3D[]; driver?: THREE.Object3D }
let count = 0;

export function buildVehicle(type: CarType, marshal?: MarshalAssets): Vehicle {
  const g = new THREE.Group() as Vehicle, body = new THREE.Group(); g.body = body; g.wheels = []; g.add(body); count++;
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, to: THREE.Object3D = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const wheels = (zs: number[], w: number, r = 1) => { for (const z of zs) for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * w, 0.33 * r, z); a.scale.setScalar(r); add(wheelG, M.rubber, 0, 0, 0, a); add(hubG, M.chrome, 0, 0, 0, a); g.add(a); g.wheels.push(a); } };
  const person = (x: number, y: number, z: number, hat = false) => { const p = new THREE.Group(); p.position.set(x, y, z); add(new THREE.SphereGeometry(0.13, 20, 16), M.skin, 0, 0, 0, p).scale.y = 1.2; add(new THREE.CapsuleGeometry(0.17, 0.2, 6, 16), M.cloth, 0, -0.32, 0, p); if (hat) add(new THREE.CylinderGeometry(0.2, 0.14, 0.09, 24), M.ink, 0, 0.14, 0, p); body.add(p); return p; };
  const plate = (z: number, y = 0.42) => { const b = board(0.52, 0.13, (c, w, h) => { c.fillStyle = '#eceadf'; c.fillRect(0, 0, w, h); c.fillStyle = '#23211f'; c.font = `700 ${h * 0.8}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.fillText(type === 'marshal' ? 'L' : `IN 00${(count % 3) + 1}`, w / 2, h * 0.79); }, { px: 256 }); b.position.set(0, y, z); if (z < 0) b.rotation.y = Math.PI; body.add(b); };
  const face = (z: number, w: number, y = 0.62) => { for (const s of [-1, 1]) { const l = add(new THREE.CylinderGeometry(0.125, 0.125, 0.08, 28), M.lamp, s * w, y, z); l.rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(0.135, 0.025, 10, 28), M.chrome, s * w, y, z - 0.03); } for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(w * 1.45, 0.022, 0.05), M.chrome, 0, y - 0.09 + i * 0.045, z); };
  const bumper = (z: number, w: number) => { const b = add(new THREE.CapsuleGeometry(0.065, w * 2, 6, 14), M.chrome, 0, 0.36, z); b.rotation.z = Math.PI / 2; };
  if (type === 'tank') {
    add(shell([[-1.95, 0.62], [-1.55, 1.12], [1.75, 1.12], [1.95, 0.7], [1.7, 0.42], [-1.6, 0.42]], 1.5, 0.06), M.olive); const turret = add(new THREE.CylinderGeometry(0.55, 0.85, 0.5, 8), M.olive, 0, 1.36, 0.1); turret.rotation.y = 0.39; const gun = add(new THREE.CylinderGeometry(0.09, 0.11, 2.4, 18), M.olive, 0, 1.4, -1.65); gun.rotation.x = Math.PI / 2;
    const cork = add(new THREE.CylinderGeometry(0.1, 0.13, 0.28, 18), M.cork, 0, 1.4, -2.92); cork.rotation.x = -Math.PI / 2; person(0, 1.85, 0.15, true); const cord = add(new THREE.CylinderGeometry(0.012, 0.012, 0.5), M.rubber, 0.04, 1.22, -2.75); cord.rotation.x = 0.3;
    for (const s of [-1, 1]) { add(shell([[-2.0, 0.55], [-1.55, 0.86], [1.6, 0.86], [2.0, 0.55], [1.6, 0.03], [-1.55, 0.03]], 0.46, 0.05), M.rubber, s * 0.95); for (let i = 0; i < 6; i++) { const w = add(new THREE.CylinderGeometry(0.26, 0.26, 0.5, 20), M.olive, s * 0.96, 0.36, -1.45 + i * 0.57); w.rotation.z = Math.PI / 2; } } face(-1.8, 0.5, 0.85);
  } else if (type === 'limo') {
    add(shell([[-2.75, 0.4], [-2.8, 0.82], [-1.35, 0.98], [2.2, 0.98], [2.75, 0.84], [2.75, 0.4]], 1.75, 0.13), M.ink); add(shell([[-1.35, 0.92], [-0.75, 1.5], [1.85, 1.5], [2.25, 0.92]], 1.5, 0.1), M.glass); add(shell([[-0.72, 1.46], [-0.66, 1.54], [1.76, 1.54], [1.86, 1.46]], 1.4, 0.05), M.ink); for (const z of [-0.1, 0.75, 1.5]) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.05, 0.56, 0.09), M.ink, s * 0.735, 1.2, z);
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.03, 0.035, 4.6), M.chrome, s * 0.885, 0.74, 0); add(new THREE.CylinderGeometry(0.012, 0.012, 0.6), M.chrome, s * 0.72, 1.2, -2.35); const f = add(new THREE.PlaneGeometry(0.42, 0.26, 8, 1), Object.assign(M.pink.clone(), { side: THREE.DoubleSide }), s * 0.72, 1.36, -2.13); f.rotation.y = Math.PI / 2; const t = add(new THREE.BoxGeometry(0.2, 0.12, 0.05), M.tail, s * 0.66, 0.72, 2.84); t.castShadow = false; } face(-2.86, 0.62, 0.66); bumper(-2.92, 0.8); bumper(2.9, 0.8); wheels([-1.85, 1.85], 0.82, 1.08); plate(2.96, 0.5);
  } else if (type === 'float') {
    const crimson = paint(0xb22a44), gold = new THREE.MeshStandardMaterial({ color: 0xe0aa3e, metalness: 0.85, roughness: 0.3 }), leaf = new THREE.MeshStandardMaterial({ color: 0x4e8a3a, roughness: 0.7 });
    const rootM = new THREE.MeshPhysicalMaterial({ color: 0xf3e8e4, roughness: 0.4, clearcoat: 0.4 }), topM = new THREE.MeshPhysicalMaterial({ color: 0xa9367a, roughness: 0.38 });
    add(shell([[-2.4, 0.38], [-2.45, 0.82], [-1.35, 0.92], [2.45, 0.92], [2.5, 0.38]], 1.85, 0.1), crimson);
    add(shell([[-1.95, 0.88], [-1.7, 1.48], [-0.95, 1.48], [-0.85, 0.88]], 1.44, 0.08), M.glass);
    add(shell([[-1.7, 1.44], [-1.64, 1.54], [-0.96, 1.54], [-0.9, 1.44]], 1.38, 0.04), crimson);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.04, 0.09, 4.7), gold, s * 0.94, 0.84, 0.05);
    add(new THREE.CylinderGeometry(0.75, 0.85, 0.55, 28), gold, 0, 1.2, 0.8);
    // The giant national turnip, carried in triumph.
    add(new THREE.SphereGeometry(0.95, 28, 20), rootM, 0, 2.25, 0.8);
    add(new THREE.SphereGeometry(0.965, 28, 12, 0, Math.PI * 2, 0, 1.28), topM, 0, 2.25, 0.8);
    for (let i = 0; i < 8; i++) { const l = add(new THREE.CapsuleGeometry(0.09, 1.1, 4, 8), leaf, Math.sin(i * 0.8) * 0.28, 3.35, 0.8 + Math.cos(i * 0.8) * 0.28); l.rotation.set(Math.cos(i * 0.8) * 0.45, 0, -Math.sin(i * 0.8) * 0.45); }
    person(-0.3, 1.15, -1.35, true); face(-2.52, 0.62, 0.64); bumper(-2.58, 0.84); bumper(2.58, 0.84); wheels([-1.65, 1.55], 0.86, 1.05); plate(2.62, 0.48);
  } else if (type === 'bus') {
    const crimson = paint(0xb22a44), cream = paint(0xe8e2d4);
    add(shell([[-2.95, 0.4], [-3.0, 1.38], [2.95, 1.38], [3.0, 0.4]], 1.9, 0.08), crimson);
    add(shell([[-2.92, 1.34], [-2.88, 2.38], [2.88, 2.38], [2.92, 1.34]], 1.84, 0.06), M.glass);
    add(shell([[-2.86, 2.32], [-2.8, 2.52], [2.8, 2.52], [2.86, 2.32]], 1.82, 0.06), cream);
    for (const z of [-1.8, -0.6, 0.6, 1.8]) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.06, 0.96, 0.14), cream, s * 0.91, 1.84, z);
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.04, 0.14, 5.85), cream, s * 0.96, 1.32, 0); add(new THREE.BoxGeometry(0.22, 0.16, 0.05), M.tail, s * 0.68, 0.84, 3.04).castShadow = false; }
    for (const z of [-1.3, 0.4, 1.7]) add(new THREE.BoxGeometry(0.9, 0.12, 0.7), cream, 0, 2.56, z);
    const sign = board(1.42, 0.28, (c, w, h) => {
      c.fillStyle = '#1b1a1d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc800'; c.textAlign = 'center';
      c.font = `700 ${h * 0.56}px "Archivo Variable", Arial`; c.fillText('1 · HERE TO HERE', w / 2, h * 0.72);
    }, { px: 220 });
    sign.position.set(0, 2.26, -2.97); sign.rotation.y = Math.PI; body.add(sign);
    person(-0.42, 1.68, -2.35, true);
    for (const z of [-1.1, 0.1, 1.3]) person(0.45, 1.72, z);
    face(-3.03, 0.68, 0.82); bumper(-3.08, 0.9); bumper(3.08, 0.9); wheels([-1.85, 1.85], 0.9, 1.15); plate(3.11, 0.52);
  } else {
    const boss = type === 'marshal', p = boss ? M.pink : PAINTS[count % 4]!; add(shell([[-1.42, 0.36], [-1.45, 0.76], [-0.62, 0.9], [1.25, 0.9], [1.45, 0.78], [1.42, 0.36]], 1.56, 0.12), p);
    if (boss) {
      add(new THREE.BoxGeometry(1.14, 0.04, 1.06), M.ink, 0, 0.975, 0.05); add(new THREE.BoxGeometry(1.06, 0.28, 0.14), M.ink, 0, 1.06, 0.52);
      const f = marshal ? buildMarshal(marshal) : person(0, 1.46, 0.18, true); f.position.set(0, 0.78, 0.18); body.add(f); g.driver = f;
      const w = add(new THREE.TorusGeometry(0.19, 0.026, 10, 28), M.ink, 0, 1.18, -0.39); w.rotation.x = -0.52;
      const col = add(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 10), M.chrome, 0, 1.08, -0.49); col.rotation.x = 0.86;
      const ws = new THREE.Group(); ws.position.set(0, 1.06, -0.58); ws.rotation.x = 0.35; body.add(ws);
      add(new THREE.BoxGeometry(1.24, 0.34, 0.03), Object.assign(M.glass.clone(), { transparent: true, opacity: 0.3 }), 0, 0, 0, ws);
      add(new THREE.BoxGeometry(1.28, 0.032, 0.04), M.chrome, 0, 0.18, 0, ws);
      for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.032, 0.36, 0.04), M.chrome, s * 0.625, 0, 0, ws);
    } else { add(shell([[-0.72, 0.84], [-0.36, 1.36], [0.82, 1.36], [1.12, 0.84]], 1.36, 0.1), M.glass); add(shell([[-0.36, 1.32], [-0.32, 1.42], [0.76, 1.42], [0.84, 1.32]], 1.28, 0.05), p); for (const z of [0.18]) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.05, 0.52, 0.08), p, s * 0.665, 1.1, z); person(-0.3, 1.1, -0.12); }
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.025, 0.03, 2.3), M.chrome, s * 0.79, 0.68, 0); add(new THREE.BoxGeometry(0.03, 0.03, 0.14), M.chrome, s * 0.8, 0.8, 0.3); add(new THREE.BoxGeometry(0.18, 0.11, 0.05), M.tail, s * 0.6, 0.66, 1.53).castShadow = false; } face(-1.52, 0.56); bumper(-1.6, 0.72); bumper(1.6, 0.72); wheels([-0.92, 0.92], 0.72); plate(1.67);
  }
  g.traverse(o => { o.frustumCulled = true; }); g.name = `${type} of ${NAMES.country}`; for (const o of [body, ...g.wheels, ...(g.driver ? [g.driver] : [])]) live(o); weld(g); return g;
}
