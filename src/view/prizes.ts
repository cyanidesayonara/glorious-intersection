// The prizes themselves, each on its own scrap of ribbon with a safety pin. Two centimeters is large for one.
import * as THREE from 'three';
import { cloth, surface } from './cloth';
import { V } from './limbs';

const RIBBONS = [0xc0304c, 0x35506e, 0xd9a93a, 0x3f6b4f, 0x7a3b6b, 0xe8e2d2], shine = (color: number, roughness = 0.25) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness }), dull = (color: number, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness }), glass = (color: number) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.72 });
const wire = (r: number, m: THREE.Material, ...p: number[]) => { const q: THREE.Vector3[] = []; for (let i = 0; i < p.length; i += 2) q.push(V(p[i]!, p[i + 1]!, 0)); return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 60, r, 7), m); };
const box = (w: number, h: number, d: number, m: THREE.Material) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), ball = (x: number, y: number, z: number, m: THREE.Material, fine = 20) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, fine, Math.round(fine * 0.7)), m); o.scale.set(x, y, z); return o; };
const rough = (r: number, m: THREE.Material) => { const g = new THREE.IcosahedronGeometry(r, 1), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const k = 1 + 0.22 * Math.sin(p.getX(i) * 9 + p.getY(i) * 13 + p.getZ(i) * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k * 0.7); } g.computeVertexNormals(); return new THREE.Mesh(g, m); };
const rod = (r: number, l: number, m: THREE.Material, y = 0, tip = r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(tip, r, l, 12), m); o.position.y = y; return o; };
const MAKE: Record<string, () => THREE.Object3D[]> = {
  first: () => [wire(0.075, shine(0xd2d5da), 0.35, -0.7, 0.35, 0.75, 0, 1.1, -0.38, 0.75, -0.38, -0.85, -0.05, -1.15, 0.6, -0.85, 0.6, 0.95)],
  rush: () => { const o = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.11, 8, 40), dull(0xb0793f, 0.6)); o.scale.set(0.7, 1.15, 1); o.rotation.z = 0.3; return [o]; },
  silence: () => { const m = new THREE.MeshPhysicalMaterial({ color: 0x46658a, roughness: 0.3, clearcoat: 0.6 }), o = rod(1.0, 0.22, m); o.rotation.x = Math.PI / 2; o.position.set(0, 0, 0); return [o, new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.12, 8, 32), m), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => { const h = ball(0.13, 0.13, 0.06, dull(0x10181f), 8); h.position.set(x! * 0.25, y! * 0.25, 0.11); return h; })]; },
  press: () => [rod(0.3, 1.5, dull(0xd9a93a, 0.4), 0.25), rod(0.3, 0.3, dull(0xd98a94), 1.15), rod(0.31, 0.2, shine(0xc9ccd2), 0.95), rod(0.05, 0.6, dull(0xe0c594), -0.8, 0.3), rod(0.02, 0.18, dull(0x222225), -1.05, 0.07)],
  crossing: () => { const s = box(0.9, 0.3, 0.05, dull(0x9e3450)); s.position.set(-0.1, 0.45, 0.02); const g = new THREE.Group(); g.add(box(1.3, 2, 0.05, dull(0xe8dcb8)), s); g.rotation.z = -0.12; return [g]; },
  fog: () => { const c = ball(0.3, 0.75, 0.08, dull(0x3f7f8f), 12); c.rotation.z = 0.5; return [ball(0.9, 0.9, 0.9, glass(0xd8eef0)), c]; }, gym: () => { const o = box(1.25, 1.25, 1.0, dull(0xfbf8f0, 0.95)); o.rotation.set(0.2, 0.35, 0.05); return [o]; }, motorcade: () => { const o = rough(1.0, dull(0x8b867c)); o.scale.set(1.05, 0.95, 0.9); return [o]; },
  blackout: () => [rod(0.09, 2.2, dull(0xd8b984)), Object.assign(ball(0.17, 0.28, 0.17, dull(0x1c1614)), {}).translateY(1.15)], maintenance: () => [rough(0.55, dull(0x3b3226, 0.3))], endless: () => [ball(0.26, 0.3, 0.2, dull(0x5d3a22, 0.5))],
  roundabout: () => { const o = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.27, 10, 40), shine(0xb9bcc2, 0.35)); o.scale.z = 0.35; return [o]; }, drought: () => { const v = rod(0.42, 1.6, glass(0xe4f3f7)), c = rod(0.36, 0.4, dull(0xa9784a), 0.95), d = ball(0.24, 0.2, 0.24, new THREE.MeshPhysicalMaterial({ color: 0x7fb6cc, roughness: 0.03, clearcoat: 1 }), 14); d.position.y = -0.62; return [d, v, c]; }, exchange: () => [rod(0.075, 2.7, dull(0xe0c594), 0, 0.02)],
  parade: () => [wire(0.07, dull(0xd8284a), -0.8, 0.9, 0.5, 0.6, -0.5, 0, 0.6, -0.4, -0.3, -1.1)], birthday: () => { const o = rough(0.6, dull(0xe7c98a)), i = ball(0.3, 0.16, 0.2, dull(0xf7dfe4, 0.5), 10); i.position.set(-0.1, 0.36, 0.2); return [o, i]; },
};

export function pinned(id: string, n: number) {
  const g = new THREE.Group(), m = cloth(RIBBONS[n % 6]!, 'twill', 1, 0.4), edge = cloth(RIBBONS[(n + 5) % 6]!, 'twill', 1, 0.4), w = 0.95, fold = (x0: number, x1: number, lift: number, q: THREE.Material) => new THREE.Mesh(surface(6, 10, (u, v, o) => { o.set(x0 + (x1 - x0) * u, 0.4 - v * 2.4, 0.12 + lift + 0.1 * Math.sin(v * 5 + n)); }, [0.5, 0.6]), q); m.side = edge.side = THREE.DoubleSide;
  g.add(fold(-w, w, 0, m), fold(-w * 0.28, w * 0.28, 0.03, edge)); const steel = shine(0xd2d5da); const pin = wire(0.06, steel, -1.15, 0.12, 0, 0.2, 1.2, 0.12, 1.32, -0.05, 1.1, -0.12, -1.1, -0.1); pin.position.z = 0.3; g.add(pin);
  const p = new THREE.Group(); p.position.set(0, -2.5, 0.42); p.rotation.z = Math.sin(n * 2.3) * 0.14; p.add(...(MAKE[id]?.() ?? [])); g.add(p); g.traverse(o => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; }); return g;
}
