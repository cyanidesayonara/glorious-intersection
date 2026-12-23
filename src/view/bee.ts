// The bee. Units are centimetres, facing -Z like the conductor. It is the only creature in the country with nothing to hide.
import * as THREE from 'three';
import { normalTile, rng } from './cloth';
import { patch } from './skin';
import { Strands, type Strand } from './strands';

const YELLOW = new THREE.Color(1.0, 0.56, 0.035), BLACK = new THREE.Color(0.018, 0.014, 0.012), WHITE = new THREE.Color(0.85, 0.78, 0.64), RUST = new THREE.Color(0.8, 0.24, 0.03);

function hexNormal() {
  const S = 128, h = new Float32Array(S * S), n = 8;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let best = 9; for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { const cx = ((i + (j % 2 ? 0.5 : 0)) / n) * S, cy = (j / n) * S; best = Math.min(best, Math.hypot(x - cx, y - cy) / (S / n)); } h[y * S + x] = Math.sqrt(Math.max(0, 0.42 - best * best)) * 9; }
  return normalTile(S, 1, h);
}

/** Forewing or hindwing: clear membrane, brown veins, drawn once. */
function wingTexture(fore: boolean) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!; g.clearRect(0, 0, 1024, 512);
  const outline = () => { g.beginPath(); if (fore) { g.moveTo(16, 210); g.bezierCurveTo(260, 120, 640, 70, 860, 96); g.bezierCurveTo(1010, 118, 1030, 220, 960, 300); g.bezierCurveTo(870, 400, 640, 420, 480, 380); g.bezierCurveTo(300, 335, 120, 270, 16, 240); } else { g.moveTo(16, 210); g.bezierCurveTo(300, 130, 640, 130, 780, 190); g.bezierCurveTo(850, 240, 790, 330, 640, 350); g.bezierCurveTo(420, 370, 180, 290, 16, 240); } g.closePath(); };
  outline(); g.save(); g.clip(); const f = g.createLinearGradient(0, 0, 1024, 0); f.addColorStop(0, 'rgba(120,84,40,.42)'); f.addColorStop(0.5, 'rgba(190,170,130,.20)'); f.addColorStop(1, 'rgba(96,72,48,.40)'); g.fillStyle = f; g.fillRect(0, 0, 1024, 512);
  const r = rng(fore ? 3 : 5); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(60,40,24,${0.05 + r() * 0.12})`; g.fillRect(r() * 1024, r() * 512, 2, 2); }
  g.strokeStyle = '#3a2412'; g.lineCap = 'round'; const line = (w: number, ...p: number[]) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0]!, p[1]!); for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i]!, p[i + 1]!, p[i + 2]!, p[i + 3]!); g.stroke(); };
  if (fore) { line(13, 16, 214, 300, 130, 640, 100); line(9, 16, 224, 300, 160, 560, 140); line(9, 560, 140, 620, 120, 640, 100); line(8, 16, 232, 260, 220, 430, 232); line(7, 430, 232, 600, 250, 760, 330); line(8, 330, 176, 350, 210, 330, 226); line(6, 330, 226, 360, 300, 420, 350); line(7, 560, 140, 700, 130, 860, 110); line(6, 700, 128, 740, 170, 720, 210); line(6, 540, 142, 560, 180, 545, 240); line(6, 545, 190, 640, 170, 730, 180); line(6, 720, 210, 700, 260, 640, 262); line(5, 545, 240, 560, 300, 540, 380); line(5, 640, 262, 700, 330, 700, 390); }
  else { line(10, 16, 216, 300, 150, 560, 150); line(7, 16, 228, 260, 210, 430, 220); line(6, 430, 220, 560, 230, 700, 300); line(6, 340, 160, 360, 190, 350, 214); line(5, 350, 214, 420, 290, 520, 350); }
  g.restore(); outline(); g.lineWidth = 6; g.strokeStyle = 'rgba(58,36,18,.9)'; g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class Bee {
  readonly root = new THREE.Group(); private wings: { pivot: THREE.Group; side: number; fore: boolean; blur: THREE.Mesh[] }[] = []; private abdomen = new THREE.Group(); private antennae: THREE.Group[] = []; private legs: THREE.Group[] = []; private head = new THREE.Group();
  constructor() {
    const chitin = new THREE.MeshPhysicalMaterial({ color: 0x0b0908, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.2, sheen: 0.4, sheenColor: new THREE.Color(0x5a4630) });
    const m = (g: THREE.BufferGeometry, mat: THREE.Material, to: THREE.Object3D) => { const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
    const ball = new THREE.SphereGeometry(1, 40, 28), r = rng(21), sr = () => r() * 2 - 1;
    /** Fur over an ellipsoid. `band` chooses a colour (or none) from the unit position. */
    const fur = (to: THREE.Object3D, c: THREE.Vector3, rad: THREE.Vector3, n: number, len: number, back: number, band: (u: THREE.Vector3) => THREE.Color | null, w = 0.0052) => {
      const pos: number[] = [], nor: number[] = [], list: Strand[] = [];
      for (let i = 0; i < n; i++) {
        const z = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + r() * 0.3, q = Math.sqrt(1 - z * z), u = new THREE.Vector3(Math.cos(a) * q, Math.sin(a) * q, z), col = band(u); if (!col) continue;
        const N = u.clone().divide(rad).normalize(), dir = N.clone().multiplyScalar(0.85).add(new THREE.Vector3(sr() * 0.26, sr() * 0.26 - 0.05, back + sr() * 0.26)).normalize(); pos.push(...u.multiply(rad).multiplyScalar(0.985).add(c).toArray()); nor.push(...N.toArray());
        list.push({ vert: list.length, offset: new THREE.Vector3(), dir, bend: new THREE.Vector3(sr() * 0.12, sr() * 0.12 - 0.05, back * 0.35), length: len * (0.65 + r() * 0.6), width: w, tint: r() * 0.9, color: col });
      }
      const s = new Strands({ position: Float32Array.from(pos), normal: Float32Array.from(nor) }, list, 3); s.uniforms.uColor.value.set(1, 1, 1); s.uniforms.uGrey.value = 0; to.add(s.mesh);
    };
    // Thorax: yellow collar, black saddle, yellow rear.
    const th = new THREE.Vector3(0.43, 0.41, 0.46); m(ball, chitin, this.root).scale.copy(th);
    fur(this.root, new THREE.Vector3(), th, 6200, 0.17, 0.12, u => { const e = u.z + 0.1 * Math.sin(u.x * 9); return e < -0.28 ? YELLOW : e > 0.62 ? YELLOW : BLACK; });
    // Abdomen: overlapping plates under bands of fur, white tail.
    this.abdomen.position.set(0, -0.02, 0.36); this.root.add(this.abdomen); const ab = new THREE.Vector3(0.50, 0.46, 0.66), ac = new THREE.Vector3(0, -0.07, 0.52);
    for (let i = 0; i < 6; i++) { const z = -0.75 + i * 0.3, q = Math.sqrt(1 - z * z), p = m(new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), chitin, this.abdomen); p.scale.set(ab.x * (q * 0.45 + 0.55) * 1.0, ab.z * 0.5, ab.y * (q * 0.45 + 0.55)); p.rotation.x = -Math.PI / 2; p.position.copy(ac).add(new THREE.Vector3(0, 0, z * ab.z * 0.55)); p.visible = i === 0; }
    m(ball, chitin, this.abdomen).scale.copy(ab); this.abdomen.children[this.abdomen.children.length - 1]!.position.copy(ac);
    fur(this.abdomen, ac, ab, 8200, 0.15, 0.55, u => { const e = u.z + 0.04 * Math.sin(u.x * 14); if (u.y < -0.75 && r() < 0.6) return null; return e < -0.42 ? BLACK : e < 0.02 ? YELLOW : e < 0.52 ? BLACK : e < 0.60 ? RUST : WHITE; });
    const sting = m(new THREE.ConeGeometry(0.022, 0.2, 10), new THREE.MeshPhysicalMaterial({ color: 0x120a06, roughness: 0.15, clearcoat: 1 }), this.abdomen); sting.rotation.x = Math.PI / 2; sting.position.set(0, -0.12, 1.22);
    // Head, seen from closer than anyone would like.
    this.head.position.set(0, -0.07, -0.50); this.root.add(this.head); const hs = new THREE.Vector3(0.27, 0.29, 0.19); m(ball, chitin, this.head).scale.copy(hs); const muzzle = m(ball, chitin, this.head); muzzle.scale.set(0.13, 0.16, 0.12); muzzle.position.set(0, -0.2, -0.05);
    fur(this.head, new THREE.Vector3(), hs, 1700, 0.10, -0.1, u => Math.abs(u.x) > 0.62 ? null : u.y > 0.35 || (u.y > -0.25 && u.z < -0.5) ? YELLOW : BLACK, 0.004);
    const hex = hexNormal(); hex.repeat.set(16, 12); const eye = new THREE.MeshPhysicalMaterial({ color: 0x140b07, roughness: 0.16, normalMap: hex, normalScale: new THREE.Vector2(0.5, 0.5), clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0.5, iridescenceIOR: 1.5 });
    for (const s of [-1, 1]) {
      const e = m(new THREE.SphereGeometry(1, 48, 36), eye, this.head); e.scale.set(0.085, 0.19, 0.125); e.position.set(s * 0.225, 0.015, -0.035); e.rotation.set(0.12, s * 0.28, s * 0.16);
      const jaw = m(new THREE.CapsuleGeometry(0.03, 0.12, 6, 12), chitin, this.head); jaw.position.set(s * 0.045, -0.35, -0.08); jaw.rotation.z = s * 0.5;
      const a = new THREE.Group(); a.position.set(s * 0.07, 0.06, -0.18); const scape = m(new THREE.CapsuleGeometry(0.0155, 0.2, 4, 10), chitin, a); scape.position.set(s * 0.05, 0.09, -0.05); scape.rotation.set(-0.5, 0, -s * 0.45); const from = new THREE.Vector3(s * 0.1, 0.18, -0.1);
      for (let i = 0; i < 11; i++) { const seg = m(new THREE.CapsuleGeometry(0.0165, 0.018, 4, 10), chitin, a); seg.position.copy(from).add(new THREE.Vector3(s * (0.016 * i), -0.0035 * i * i * 0.28, -0.030 * i)); seg.rotation.set(-1.45, 0, -s * 0.4); } this.head.add(a); this.antennae.push(a);
    }
    for (const [x, y] of [[0, 0.22], [-0.05, 0.19], [0.05, 0.19]]) { const o = m(new THREE.SphereGeometry(0.018, 12, 8), eye, this.head); o.position.set(x!, y!, -0.13); }
    const tongue = m(new THREE.CapsuleGeometry(0.014, 0.18, 4, 8), new THREE.MeshPhysicalMaterial({ color: 0x5c2b14, roughness: 0.3, clearcoat: 1 }), this.head); tongue.position.set(0, -0.42, 0.0); tongue.rotation.x = 0.5;
    // Legs: hip, thigh, shin with bristles, foot, claw. The back pair carries pollen, undeclared.
    const pollen = new THREE.MeshPhysicalMaterial({ color: 0xf09a12, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xffd070) });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const L = new THREE.Group(), z = -0.2 + i * 0.2, out = 0.42 + i * 0.1, P = [new THREE.Vector3(s * 0.18, -0.3, z), new THREE.Vector3(s * (0.42 + i * 0.03), -0.28, z - 0.12 + i * 0.16), new THREE.Vector3(s * out * 1.42, -0.50, z - 0.22 + i * 0.32), new THREE.Vector3(s * out * 1.55, -0.70, z - 0.30 + i * 0.42), new THREE.Vector3(s * out * 1.68, -0.735, z - 0.38 + i * 0.5)];
      const R = [0.05, 0.042, 0.03, 0.016]; const list: Strand[] = [], pos: number[] = [], nor: number[] = [];
      for (let k = 0; k < 4; k++) {
        const a = P[k]!, b = P[k + 1]!, d = b.clone().sub(a), l = d.length(); d.normalize(); const c = m(new THREE.CapsuleGeometry(R[k]!, l, 6, 14), chitin, L); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); if (k === 2) c.scale.set(i === 2 ? 1.6 : 1, 1, 0.8);
        for (let j = 0; j < 90; j++) { const n = new THREE.Vector3(sr(), sr(), sr()).cross(d).normalize(), at = a.clone().addScaledVector(d, r() * l).addScaledVector(n, R[k]! * 0.9); pos.push(...at.toArray()); nor.push(...n.toArray()); list.push({ vert: list.length, offset: new THREE.Vector3(), dir: n.clone().addScaledVector(d, 0.7).normalize(), bend: d.clone().multiplyScalar(0.2), length: k === 2 ? 0.09 : 0.05, width: 0.0045, tint: r() * 0.9, color: k === 2 && i === 2 ? RUST : BLACK }); }
      }
      const f = new Strands({ position: Float32Array.from(pos), normal: Float32Array.from(nor) }, list, 2); f.uniforms.uColor.value.set(1, 1, 1); f.uniforms.uGrey.value = 0; L.add(f.mesh);
      for (const k of [-1, 1]) { const cl = m(new THREE.ConeGeometry(0.008, 0.05, 6), chitin, L); cl.position.copy(P[4]!).add(new THREE.Vector3(s * 0.015, -0.01, k * 0.014)); cl.rotation.z = s * 1.9; }
      if (i === 2) { const c = P[1]!.clone().lerp(P[2]!, 0.72); for (let j = 0; j < 46; j++) { const g = m(new THREE.IcosahedronGeometry(0.03 + r() * 0.02, 1), pollen, L); g.position.copy(c).add(new THREE.Vector3(sr() * 0.055 + s * 0.03, sr() * 0.085, sr() * 0.065)); } }
      this.root.add(L); this.legs.push(L);
    }
    for (const fore of [false, true]) for (const s of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(s * 0.24, 0.30, fore ? -0.03 : 0.12); const w = fore ? 1.55 : 1.05, h = w / 2, g = new THREE.PlaneGeometry(w, h, 24, 8), a = g.getAttribute('position') as THREE.BufferAttribute; g.translate(w / 2 - 0.02, -h * 0.06, 0);
      for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setZ(i, 0.035 * Math.sin(x * 7 + y * 9) * x + 0.012 * Math.sin(y * 40) - 0.05 * x * x); } g.computeVertexNormals();
      const mat = new THREE.MeshPhysicalMaterial({ map: wingTexture(fore), transparent: true, side: THREE.DoubleSide, roughness: 0.12, iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 520, specularIntensity: 1, depthWrite: false });
      patch(mat, [['#include <opaque_fragment>', 'diffuseColor.a = clamp(diffuseColor.a + dot(totalSpecular, vec3(.33))*.8*step(.02,diffuseColor.a), 0., 1.);\n#include <opaque_fragment>']], {}, 'wing');
      const blur: THREE.Mesh[] = []; for (let k = 0; k < 5; k++) { const q = new THREE.Mesh(g, k ? mat.clone() : mat); if (k) { const c = q.material as THREE.MeshPhysicalMaterial; c.opacity = 0.35; c.onBeforeCompile = mat.onBeforeCompile; c.customProgramCacheKey = mat.customProgramCacheKey; } q.renderOrder = 4; q.rotation.x = -Math.PI / 2; const hold = new THREE.Group(); hold.add(q); if (s < 0) hold.rotation.y = Math.PI; if (s < 0) q.scale.y = -1; p.add(hold); blur.push(q); }
      this.root.add(p); this.wings.push({ pivot: p, side: s, fore, blur });
    }
  }
  /** flying: 0 folded to 1 full beat. anger: 0 to 1, shows as shivering. */
  update(t: number, flying: number, anger: number) {
    this.wings.forEach(w => {
      const fly = flying > 0.5; w.pivot.rotation.set(0, 0, 0);
      const fold = w.side * (w.fore ? -1.12 : -1.28), twitch = Math.sin(t * (30 + anger * 60)) * (0.02 + anger * 0.22) * Math.max(0, Math.sin(t * 1.9) + anger);
      w.blur.forEach((b, k) => { const g = b.parent!; b.visible = fly || k === 0; const s = w.side, base = s < 0 ? Math.PI : 0; const beat = fly ? Math.sin(t * 190 + k * 1.25) * 0.85 + 0.15 : 0.42 + twitch; g.rotation.set(0, base + (fly ? s * (w.fore ? 0.1 : -0.35) : fold), 0, 'ZYX'); g.rotation.z = s * beat * (s < 0 ? 1 : 1); (b.material as THREE.MeshPhysicalMaterial).opacity = fly ? 0.42 : 1; });
    });
    this.abdomen.rotation.x = Math.sin(t * 5.2) * 0.035 - anger * 0.55; this.abdomen.scale.set(1, 1, 1 + Math.sin(t * 5.2) * 0.02);
    this.antennae.forEach((a, i) => a.rotation.set(Math.sin(t * 2.3 + i * 2) * 0.2 + Math.sin(t * 7.1 + i) * 0.06, Math.sin(t * 1.7 + i * 4) * 0.2, 0)); this.head.rotation.set(Math.sin(t * 1.1) * 0.1, Math.sin(t * 0.8) * 0.2, Math.sin(t * 1.4) * 0.1);
    this.legs.forEach((l, i) => l.rotation.set(flying > 0.5 ? 0.35 : Math.max(0, Math.sin(t * 3 + i * 2.1) - 0.6) * 0.25, 0, 0));
  }
}
