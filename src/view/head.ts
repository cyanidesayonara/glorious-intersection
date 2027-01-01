// The whole head: skin, eyes, mouth, hair and cap, driven by a small set of feelings.
import * as THREE from 'three';
import { buildCap, type CapColors } from './cap';
import { buildBobble, buildFlatCap, buildScarf } from './hats';
import { rng } from './cloth';
import { Eye } from './eyes';
import { buildBun, bunAt, mane } from './madam';
import { throat, FaceData } from './faceData';
import { picture } from './fetching';
import { SkinMaterial } from './skin';
import { Strands, type Strand } from './strands';
import { coarsen, weld } from './weld';

export interface HeadLook { tone: number; iris: number; hair: number; grey: number; age: number; stubble: number; woman?: boolean; /** How large, 0 to 2. */ bun?: number; hat?: 'cap' | 'scarf' | 'flat' | 'bobble'; hatColor?: number }
export interface HeadMaps { face: Record<'color' | 'normal' | 'mask', THREE.Texture>; back: Record<'color' | 'normal' | 'mask', THREE.Texture> }

export async function loadMaps(base: string, name: string, renderer: THREE.WebGLRenderer, fine = false): Promise<HeadMaps> {
  const l = new THREE.TextureLoader(), one = async (p: string, k: string) => { const t = await picture(l, `${base}${name}_${p}_${k}${fine && p === 'face' && k !== 'mask' ? '_4k' : ''}.webp`); if (k === 'color') t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  const set = async (p: string) => { const [color, normal, mask] = await Promise.all(['color', 'normal', 'mask'].map(k => one(p, k))); return { color: color!, normal: normal!, mask: mask! }; };
  const [face, back] = await Promise.all([set('face'), set('back')]); return { face, back };
}

const V = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);

export class Head {
  readonly group = new THREE.Group(); readonly skin: SkinMaterial[]; readonly eyes: [Eye, Eye]; readonly cap: THREE.Group; private hair: Strands[] = []; private bun: THREE.Object3D | null = null; private mane = mane(); private follow: Strands[] = []; private lids: number[][];
  constructor(readonly data: FaceData, maps: HeadMaps, look: HeadLook, cap: CapColors) {
    const h = data.head, add = (part: string, m: THREE.Material) => { const o = new THREE.Mesh(data.part(part), m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.group.add(o); return o; };
    this.skin = [new SkinMaterial(maps.face), new SkinMaterial(maps.back)]; this.skin[1]!.u.uThin.value = 0.15; for (const s of this.skin) s.u.uNose.value.set(...data.sting); /* The ears are painted a little beside the ears. */ add('face', this.skin[0]!); add('back', this.skin[1]!); if (data.neck) { const n = new THREE.Mesh(throat(data), this.skin[0]); n.receiveShadow = true; this.group.add(n); }
    add('mouth', new THREE.MeshPhysicalMaterial({ color: 0x6d2a26, roughness: 0.35, side: THREE.DoubleSide })); add('teeth', new THREE.MeshPhysicalMaterial({ color: 0xc9b899, roughness: 0.22, clearcoat: 0.6 }));
    const wet = add('fluid', new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.03, depthWrite: false })); wet.castShadow = false;
    this.eyes = [new Eye(h.eyeL, h.eyeRadius * 0.992, 1), new Eye(h.eyeR, h.eyeRadius * 0.992, -1)]; this.eyes.forEach(e => this.group.add(e.pivot));
    this.lids = [[42, 43, 44, 45, 46, 47], [36, 37, 38, 39, 40, 41]].map(a => a.map(i => data.nearest(...h.landmarks[i]!)));
    const own = !look.hat || look.hat === 'cap'; if (look.woman && own) { this.bun = weld(buildBun(data, look.bun ?? 0, this.mane)); this.group.add(this.bun); }
    this.grow(look.hat ?? 'cap', !!look.woman); this.cap = !look.hat || look.hat === 'cap' ? buildCap(data, cap) : look.hat === 'scarf' ? buildScarf(data, look.hatColor ?? 0xc0304c) : look.hat === 'flat' ? buildFlatCap(data, look.hatColor ?? 0x5b5148) : buildBobble(data, look.hatColor ?? 0x3f6470); this.group.add(weld(this.cap)); this.look(look); this.gaze(0, 0);
  }

  look(l: HeadLook) {
    const tone = new THREE.Color(l.tone), hair = new THREE.Color(l.hair); this.skin.forEach((s, i) => s.look({ tone, age: l.woman ? l.age * 0.65 : l.age, stubble: l.woman ? i : l.stubble, hair })); this.mane.color.copy(hair).multiplyScalar(1.5).lerp(new THREE.Color(0.22, 0.21, 0.2), l.grey * 0.7); this.mane.specularColor.copy(hair).multiplyScalar(3.5).addScalar(0.12); this.mane.sheenColor.copy(hair);
    for (const e of this.eyes) e.u.uIris.value.set(l.iris); for (const s of this.hair) { s.uniforms.uColor.value.copy(hair); s.uniforms.uGrey.value = l.grey * s.greyScale; } this.hair[2]!.mesh.visible = !l.woman && l.stubble > 0.3;
    // Down takes after the skin it grows on, or dark faces glitter.
    const f = this.follow[3]!.uniforms; f.uColor.value.copy(tone).lerp(new THREE.Color(0xd8b896), 0.25 * Math.min(1, tone.r * 1.6)); f.uGrey.value = 0;
  }

  private grow(hat: string, woman: boolean) {
    const d = this.data, L = d.head.landmarks, r = rng(7), sr = () => r() * 2 - 1;
    const strand = (p: THREE.Vector3, dir: THREE.Vector3, bend: THREE.Vector3, length: number, width: number, part = 'face', lift = 0): Strand => {
      const vert = d.nearest(p.x, p.y, p.z, part), at = new THREE.Vector3().fromArray(d.base, vert * 3), n = new THREE.Vector3().fromArray(d.normal, vert * 3), off = p.clone().sub(at); off.addScaledVector(n, -off.dot(n) + lift);
      return { vert, offset: off, dir, bend, length, width, tint: r() };
    };
    const brows: Strand[] = [], lashes: Strand[] = [];
    for (const s of [1, -1]) {
      const c = new THREE.CatmullRomCurve3((s > 0 ? [22, 23, 24, 25, 26] : [21, 20, 19, 18, 17]).map(i => V(L[i]!)));
      for (let i = 0; i < (woman ? 330 : 430); i++) { // bushy, untidy, combed outwards; upper hairs lie down, lower hairs lie up. Hers have been plucked into a verdict
        const t = r() ** 0.85, across = sr() * (woman ? 0.27 - 0.17 * t : 0.42 - 0.2 * t) + 0.06, p = c.getPoint(t * 0.98), T = c.getTangent(t); p.y += across + (woman ? 0.02 + 0.2 * Math.sin(t * 2.3) * t : 0); p.x -= s * 0.15 * (1 - t);
        const up = (1 - t * 1.25) * 0.95 - across * 1.1, dir = T.clone().multiplyScalar(0.55 + 0.6 * t).add(new THREE.Vector3(sr() * 0.16, up + sr() * 0.2, 0.36 + 0.25 * r())).normalize();
        brows.push(strand(p, dir, new THREE.Vector3(s * 0.25, -0.26 - across * 0.4, -0.36), (woman ? 0.45 : 0.62) + 0.55 * r() * (woman ? 0.7 : 1), 0.0125));
      }
      for (const [ids, n, up] of [[s > 0 ? [42, 43, 44, 45] : [39, 38, 37, 36], 115, 1], [s > 0 ? [42, 47, 46, 45] : [39, 40, 41, 36], 62, -1]] as const) {
        const q = new THREE.CatmullRomCurve3(ids.map(i => V(L[i]!))), cx = (s > 0 ? d.head.eyeL : d.head.eyeR)[0];
        for (let i = 0; i < n; i++) { const t = 0.05 + 0.93 * r(), p = q.getPoint(t), fan = (p.x - cx) * 0.34 + sr() * 0.1; p.z += 0.04; lashes.push(strand(p, new THREE.Vector3(fan, up > 0 ? -0.12 : -0.45, 0.9).normalize(), new THREE.Vector3(fan * 0.25, up > 0 ? 0.55 : -0.05, -0.12), (up > 0 ? 0.52 + 0.3 * r() : 0.24 + 0.16 * r()) * (woman ? 1.4 : 1), (up > 0 ? 0.0125 : 0.008) * (woman ? 1.35 : 1), 'face', 0.01)); }
      }
    }
    const scatter = (part: string, mask: 'beard' | 'scalp' | 'fuzz', density: number, make: (p: THREE.Vector3, n: THREE.Vector3, v: number, m: number) => Strand | null) => {
      const out: Strand[] = [], g = d.groups.get(part)!, ix = d.index, m = d.grow[mask], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
      for (let i = g.start; i < g.start + g.count; i += 3) {
        const [a, b, c] = [ix[i]!, ix[i + 1]!, ix[i + 2]!], w = (m[a]! + m[b]! + m[c]!) / 765; if (w < 0.08) continue; A.fromArray(d.base, a * 3); B.fromArray(d.base, b * 3); C.fromArray(d.base, c * 3); N.copy(B).sub(A).cross(C.clone().sub(A)); const area = N.length() / 2; N.normalize();
        let n = area * density * w; n = Math.floor(n) + (r() < n % 1 ? 1 : 0); while (n--) { let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const p = A.clone().addScaledVector(B, u).addScaledVector(C, v).addScaledVector(A, -u - v), s = make(p, N, a, w); if (s) out.push(s); }
      }
      return out;
    };
    const on = (p: THREE.Vector3, v: number, dir: THREE.Vector3, bend: THREE.Vector3, length: number, width: number): Strand => ({ vert: v, offset: p.clone().sub(new THREE.Vector3().fromArray(d.base, v * 3)), dir, bend, length, width, tint: r() });
    const jitter = (k: number) => new THREE.Vector3(sr() * k, sr() * k, sr() * k), flat = (n: THREE.Vector3, d2: THREE.Vector3) => d2.addScaledVector(n, -d2.dot(n)).normalize();
    const beard = scatter('face', 'beard', 62, (p, n, v, w) => r() > w ? null : on(p, v, flat(n, new THREE.Vector3(p.x * 0.05, -1, 0.2)).multiplyScalar(0.75).add(n.clone().multiplyScalar(0.65)).add(jitter(0.3)).normalize(), new THREE.Vector3(), 0.035 + 0.065 * r(), 0.008));
    const fuzz = scatter('face', 'fuzz', 42, (p, n, v) => on(p, v, flat(n, new THREE.Vector3(p.x * 0.22, -1, -0.1)).multiplyScalar(0.8).add(n.clone().multiplyScalar(0.55)).add(jitter(0.25)).normalize(), n.clone().multiplyScalar(-0.35), 0.1 + 0.16 * r(), 0.0035));
    const lock = (p: THREE.Vector3, n: THREE.Vector3, v: number, w: number) => p.y > L[19]![1] + (hat === 'flat' ? 4.2 : hat === 'bobble' ? 1.8 : 3.4) || hat === 'scarf' || r() > w * 1.4 ? null : on(p, v, flat(n, new THREE.Vector3(p.y > 11 ? 0.6 : p.z > 0 ? 0 : -p.x * 0.05, p.y > 11 ? 0 : -1, p.y > 11 ? 0.8 : p.z > 0 ? -0.35 : -0.05)).add(n.clone().multiplyScalar(0.30)).add(jitter(0.16)).normalize(), n.clone().multiplyScalar(-0.22), (0.5 + 0.55 * r()) * (0.45 + 0.55 * w), 0.012);
    // Hers is combed straight back to the bun, and stays there.
    const knot = woman && hat === 'cap' ? bunAt(d) : null, combed = (p: THREE.Vector3, n: THREE.Vector3, v: number, w: number) => p.y > L[19]![1] + 3.6 || p.y < 3.6 && p.z > -2.4 || r() > w * 3 || p.distanceTo(knot!) < 1.6 ? null : on(p.clone().addScaledVector(n, 0.04 + 0.12 * r()), v, flat(n, knot!.clone().sub(p).add(jitter(0.5))).addScaledVector(n, 0.05), n.clone().multiplyScalar(-0.18), Math.min(p.distanceTo(knot!) * 0.8, 1.5 + 1.3 * r()), 0.016);
    const scalp = [...scatter('back', 'scalp', knot ? 95 : 62, knot ? combed : lock), ...scatter('face', 'scalp', knot ? 95 : 62, knot ? combed : lock)];
    this.hair = [new Strands(d, brows, 6, { keep: 0.6, fill: 0.5 }), new Strands(d, lashes, 6, { follow: 1.5, grey: 0, keep: 0.8 }), new Strands(d, beard, 2, { fill: 0.5, grey: 0.35, spec: 0.12, wrap: 0.02 }), new Strands(d, scalp, 4, { keep: 0.4, fill: 0.5 })];
    const f = new Strands(d, fuzz, 2, { opacity: 0.24, spec: 0.08, wrap: 0.02 }); this.fuzz = f.mesh; this.follow = [this.hair[0]!, this.hair[1]!, this.hair[2]!, f];
    for (const s of [...this.hair, f]) this.group.add(s.mesh);
  }
  fuzz!: THREE.Object3D;

  private plain: THREE.Mesh[] | null = null; private fine: THREE.Object3D[] = [];
  /** What the road camera, its mirror and its shadows get to see. `far` is for the back of him at eight metres: no eyes, lashes, teeth or down, and a cap without its threads. The face camera always sees everything. */
  distance(d: 'near' | 'far' | 'none') {
    if (!this.plain) {
      const caps: THREE.Mesh[] = []; this.cap.traverse(o => { if (o instanceof THREE.Mesh) caps.push(o); });
      this.plain = caps.map(m => { const c = new THREE.Mesh(m.geometry, m.material); c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; c.frustumCulled = m.frustumCulled; coarsen(c, 0.3); m.add(c); return c; });
      const skip = new Set<THREE.Object3D>([this.group.children[0]!, this.group.children[1]!, this.hair[3]!.mesh]); this.bun?.traverse(o => skip.add(o)); this.group.traverse(o => { if (o instanceof THREE.Mesh && !skip.has(o) && !this.plain!.includes(o)) this.fine.push(o); });
    }
    for (const o of this.fine) if (d === 'near') o.layers.enable(0); else o.layers.disable(0); for (const o of this.plain) if (d === 'far') o.layers.set(0); else o.layers.disableAll();
  }

  /** Radians away from looking straight ahead; +x is the subject's left. */
  /** `cross` turns both eyes inward, for what is too close to look at properly. */
  gaze(x: number, y: number, cross = 0) { const h = this.data.head, c = Math.sign(h.eyeL[0]) * cross; this.eyes[0].look(h.aimL[0] + x - c, h.aimL[1] + y); this.eyes[1].look(h.aimR[0] + x + c, h.aimR[1] + y); }

  pose(w: Record<string, number>) {
    if (this.data.pose(w)) for (const s of this.follow) s.update();
    this.eyes.forEach((e, i) => { const p = this.data.position, q = this.lids[i]!, c = this.data.head[i ? 'eyeR' : 'eyeL'][1], y = (k: number) => p[q[k]! * 3 + 1]! - c; e.u.uLid.value.set((y(1) + y(2)) / 2, (y(4) + y(5)) / 2); });
  }
}
