// What a traffic conductor wears: a jacket, a tie, white leather and white gauntlets, all of it meant to be seen from a car.
// No medals. Those are for people who do not direct traffic. See cut.ts for the measurements and body.ts for the General.
// Centimeters, feet at y = 0, facing +Z like the head model.
import * as THREE from 'three';
import { brass, cloth, patent, surface } from './cloth';
import { Cut, HEM, NECK, REGULAR, type Build } from './cut';
import { Dye } from './dye';
import { Arms, Glove, ss, Tube, V } from './limbs';
import { pinned } from './prizes';
import { live, weld } from './weld';

export interface UniformColors { coat: number; trim: number }
const TAU = Math.PI * 2, TILE = 4, BELT = 103, THIGH = 42, SHIN = 41, HIP = 93, ANKLE = 11, LEATHER = 0xe9e4d6;
type P = readonly [number, number];
const between = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * (i / n)), mix = THREE.MathUtils.lerp;

export class Uniform {
  readonly root = new THREE.Group(); readonly arms: Arms; readonly shoulder: Cut['shoulder']; private boards: THREE.Group[] = []; private legs: [Tube, Tube]; private shoes: THREE.Group[] = []; private skirt!: THREE.Mesh; private flat!: Float32Array; private last = ''; private chest: THREE.Group | null = null; private cut: Cut;
  constructor(glove: ArrayBuffer, colors: UniformColors, readonly build: Build = REGULAR) {
    const cut = this.cut = new Cut(build), over = build.woman ? -1 : 1; this.shoulder = cut.shoulder;
    const wool = cloth(colors.coat, 'twill', 1, 0.55), trim = cloth(colors.trim, 'felt', 1, 0.5), linen = cloth(0xe6e3da, 'twill', 2, 0.25), silk = cloth(colors.trim, 'twill', 1.6, 0.3), hide = this.leather(), steel = new THREE.MeshStandardMaterial({ color: 0xd7dade, metalness: 1, roughness: 0.34 }), black = patent(), br = brass(); silk.roughness = 0.5; silk.color.multiplyScalar(0.72);
    for (const m of [wool, trim, linen, silk, hide]) m.side = THREE.DoubleSide;
    const add = (g: THREE.BufferGeometry, m: THREE.Material, at?: THREE.Vector3, to: THREE.Object3D = this.root) => { const o = new THREE.Mesh(g, m); if (at) o.position.copy(at); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
    /** A piece of cloth with a thickness: its rim is folded down to whatever it lies on. */
    const panel = (nu: number, nv: number, size: P, thick: number, m: THREE.Material, f: (u: number, v: number, lift: number, o: THREE.Vector3) => void) => add(surface(nu + 2, nv + 2, (u, v, o) => { const i = u * (nu + 2) - 1, j = v * (nv + 2) - 1, rim = i < -0.01 || j < -0.01 || i > nu + 0.01 || j > nv + 0.01; f(Math.min(1, Math.max(0, i / nu)), Math.min(1, Math.max(0, j / nv)), rim ? -0.12 : thick, o); }, [size[0] / TILE, size[1] / TILE], true), m);
    const sew: THREE.Matrix4[] = [], stitch = (pts: THREE.Vector3[]) => { const c = new THREE.CatmullRomCurve3(pts), n = Math.floor(c.getLength() / 0.42), q = new THREE.Quaternion(); for (let i = 0; i < n; i++) sew.push(new THREE.Matrix4().compose(c.getPointAt((i + 0.5) / n), q.setFromUnitVectors(V(0, 1, 0), c.getTangentAt((i + 0.5) / n)), V(1, 1, 1))); };
    const button = (at: THREE.Vector3, n: THREE.Vector3, r: number, to: THREE.Object3D = this.root) => { const g = new THREE.Group(); g.position.copy(at); g.quaternion.setFromUnitVectors(V(0, 1, 0), n); to.add(g); add(new THREE.SphereGeometry(r, 24, 10, 0, TAU, 0, Math.PI / 2), br, V(), g).scale.y = 0.42; const e = add(new THREE.TorusGeometry(r * 0.94, r * 0.13, 8, 28), br, V(0, 0.05, 0), g); e.rotation.x = Math.PI / 2; const k = add(new THREE.ConeGeometry(r * 0.32, r * 0.7, 12), br, V(0, r * 0.4, 0), g); k.rotation.x = -Math.PI / 2; k.scale.z = 0.35; };

    // The jacket, dyed first. The V in front shows the shirt, so everything that lies on the edge casts its shadow here.
    const OPEN = 127, dye = new Dye(2048, 1536, colors.coat, [-Math.PI, Math.PI], [HEM, NECK]), col = (x: number, y0: number, y1: number, back = false) => between(y0, y1, 30).map(y => [cut.angle(x, y, back), y] as P), ring = (y: number) => between(-Math.PI, Math.PI, 40).map(a => [a, y] as P);
    dye.shade(ring(BELT - 2.6), 34, 0.6); dye.shade(ring(BELT + 2.4), 30, 0.5); dye.shade(ring(HEM), 26, 0.3); dye.seam(ring(HEM + 1.6)); dye.seam(col(1.9 * over, HEM, OPEN), 5); dye.shade(col(3.2 * over, HEM, OPEN), 22, 0.25);
    for (const s of [-1, 1]) {
      const arm = between(0, 1, 24).map(t => { const y = 131 + 20 * t; return [s * (Math.PI / 2 - Math.sin(t * Math.PI) * 0.12), y] as P; }); dye.shade(arm, 60, 0.75); dye.seam(between(HEM, 132, 30).map(y => [s * (0.86 + 0.1 * ss(120, 132, y)), y] as P)); dye.seam(between(HEM, 138, 30).map(y => [s * (Math.PI - 0.62 - 0.3 * ss(118, 138, y)), y] as P), 4); dye.shade(between(118, 134, 12).map(y => [s * Math.PI / 2, y] as P), 70, 0.4);
    }
    dye.seam([[-Math.PI + 0.004, 99], [-Math.PI + 0.004, NECK]]); dye.seam([[Math.PI - 0.004, 99], [Math.PI - 0.004, NECK]]); dye.shade([[Math.PI, HEM], [Math.PI, 98]], 14, 0.9); dye.shade([[-Math.PI, HEM], [-Math.PI, 98]], 14, 0.9); const yoke = between(-1, 1, 30).map(t => t * 1.05); for (const s of [-1, 1]) dye.seam(yoke.filter(t => t * s >= 0).map(t => [s * (Math.PI - Math.abs(t)), 139 - Math.abs(t) * 2.2] as P), 4);
    const jacket = dye.onto(cloth(colors.coat, 'twill', 1, 0.55)); jacket.normalMap!.repeat.set(26, 20); jacket.side = THREE.DoubleSide;
    const shell = (y0: number, y1: number, nv: number) => { const g = surface(200, nv, (u, v, o) => { cut.coat((u - 0.5) * TAU, mix(y0, y1, v), 0, o); }), uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setY(i, (mix(y0, y1, uv.getY(i)) - HEM) / (NECK - HEM)); return g; };
    add(shell(BELT - 1.5, NECK, 92), jacket); this.skirt = live(add(shell(HEM, BELT, 30), jacket)); this.flat = Float32Array.from(this.skirt.geometry.getAttribute('position').array); this.skirt.frustumCulled = false;
    add(surface(48, 14, (u, v, o) => { const a = u * TAU; cut.coat(a, mix(79, BELT, v), -1.6 - 3 * ss(0.25, 0, v), o, true); }), wool);

    // Shirt, tie, and a jacket folded open over both.
    const wide = (y: number) => 0.4 + 5.4 * ss(OPEN - 6, 152, y) + (y > 145 ? (y - 145) * 0.1 : 0), LAPEL = 145.5;
    add(surface(28, 24, (u, v, o) => { const y = mix(OPEN + 1.8, 154.9, v); cut.front((u * 2 - 1) * (wide(y) + 0.9 + Math.max(0, y - 149) * 0.2), y, 0.12 + 0.6 * ss(147, 152, y), o); }, [3, 7]), linen);
    panel(10, 26, [4, 24], 0.42, silk, (u, v, lift, o) => { const y = mix(OPEN + 0.8, 152, v), w = Math.min(wide(y) + 0.5, mix(3.1, 1.7, v)); cut.front((u * 2 - 1) * w, y, 0.16 + lift * (1 - 0.35 * (u * 2 - 1) ** 2) + 0.12 * Math.sin(v * 9), o); });
    const knot = V(0, 152.6, cut.front(0, 151.6).z + 0.95); { const k = add(surface(28, 10, (u, v, o) => { const a = u * TAU, w = mix(1.25, 2.05, ss(0, 1, v)) * Math.sin(Math.min(1, v * 6 + 0.3) * 1.57) * Math.cos(Math.max(0, v - 0.8) * 3.4); o.set(Math.sin(a) * w, (v - 0.5) * 3.6, Math.cos(a) * w * 0.62 + v * -0.7); }, [2, 1]), silk, knot); k.rotation.x = -0.14; }
    for (const s of [-1, 1]) {
      const top = s * over > 0 ? 0.16 : 0, edge = (v: number) => { const y = mix(OPEN, LAPEL, v); return wide(y) + 6.1 * v ** 0.72; };
      panel(12, 26, [6, 19], 0.34, wool, (u, v, lift, o) => { const y = mix(OPEN, LAPEL, v), x0 = wide(y) - 0.25, x = mix(x0, edge(v), u); cut.front(s * x, y + u * v * 1.2, 0.22 + top + lift + 0.8 * (1 - u) ** 3 * Math.sin(Math.min(1, v * 2 + 0.55) * 1.57), o); });
      stitch(between(0.12, 0.98, 14).map(v => cut.front(s * (edge(v) - 0.5), mix(OPEN, LAPEL, v) + v * 1.1, 0.62 + top)));
      // The collar meets the lapel in a notch and goes round behind the neck.
      const fall = (a: number, v: number, lift: number, o: THREE.Vector3) => { const f = ss(1.7, 0.5, a), y = mix(156.4, 148.4, f), r = 8.5 * cut.neck, T = V(Math.sin(a) * r, y + 0.4, -4.0 + Math.cos(a) * (r + 0.4) * 1.02), low = cut.coat(mix(a, cut.angle(9.4, 145.8), f), mix(153.0, 145.8, f), 0.34, V(), true); T.lerp(low, v); T.x += Math.sin(a) * Math.sin(v * Math.PI) * 0.7; T.z += Math.cos(a) * Math.sin(v * Math.PI) * 0.7; T.y += Math.sin(v * Math.PI) * 0.5; o.copy(T).add(V(Math.sin(a) * lift, lift * 0.5, Math.cos(a) * lift)); o.x *= s; };
      panel(36, 8, [24, 5], 0.3, wool, (u, v, lift, o) => fall(mix(0.62, Math.PI, u), v, lift, o)); stitch(between(0.02, 1, 24).map(u => { const o = V(); fall(mix(0.62, Math.PI, u), 0.9, 0.36, o); return o; }));
      const patch = V(); panel(8, 4, [4, 3], 0.12, trim, (u, v, lift, o) => fall(mix(0.7, 1.12, u), mix(0.2, 0.86, v), 0.36 + lift, o)); fall(0.91, 0.55, 0.62, patch); { const c = new THREE.Group(); c.position.copy(patch); c.quaternion.setFromUnitVectors(V(0, 0, 1), V(s * 0.45, 0.55, 0.75).normalize()); this.root.add(c); add(new THREE.ConeGeometry(0.5, 1.35, 20), br, V(0, 0.1, 0), c).scale.z = 0.5; add(new THREE.BoxGeometry(1.35, 0.2, 0.4), br, V(0, -0.6, 0), c); }
      // Shirt collar.
      const pt = (a: number, v: number, lift: number, o: THREE.Vector3) => { const f = Math.exp(-(((a - 0.42) / 0.34) ** 2)), y = 157.3 - 1.5 * Math.max(0, Math.cos(a)), r = 7.5 * cut.neck + v * 0.75; o.set(s * Math.sin(a) * (r + lift), y - v * (3.6 + 2.4 * f), -4.05 + Math.cos(a) * (r + 0.55 + lift) + v * f * 0.5); };
      panel(40, 6, [22, 4], 0.22, linen, (u, v, lift, o) => pt(mix(0.09 + v * 0.13, Math.PI, u), v, lift, o));
    }
    for (const y of [124.2, 116.4, 108.6]) button(cut.front(0, y, 0.35), cut.facing(0, y), 1.02);

    // Pockets that nothing may be kept in.
    for (const s of [-1, 1]) {
      const X = 9.6, W = 5.1, tilt = (x: number) => (x - X) * 0.03; panel(12, 12, [10, 12], 0.3, wool, (u, v, lift, o) => { const x = mix(X - W, X + W, u), pleat = Math.exp(-(((u - 0.5) / 0.09) ** 2)) * 0.28; cut.front(s * x, mix(115.4, 128.6, v) + tilt(x) + 0.9 * Math.abs(u - 0.5) ** 3 * 8 * (1 - v), 0.12 + lift + pleat, o); });
      const flap = (x: number) => 127.0 - 2.3 * (1 - Math.abs(x - X) / W); panel(14, 5, [10, 4], 0.34, wool, (u, v, lift, o) => { const x = mix(X - W - 0.25, X + W + 0.25, u), u2 = Math.min(1, Math.abs(x - X) / W); cut.front(s * x, mix(127.0 - 2.3 * (1 - u2), 130.2, v) + tilt(x), 0.42 + lift, o); });
      stitch(between(X - W + 0.2, X + W - 0.2, 16).map(x => cut.front(s * x, flap(x) + 0.55 + tilt(x), 0.8))); button(cut.front(s * X, 126.2, 0.8), cut.facing(cut.angle(s * X, 126.2), 126.2), 0.72);
      dye.shade([[0, 0]], 0, 0); const low = (u: number, v: number, lift: number, o: THREE.Vector3) => cut.coat(s * mix(0.62, 1.22, u), mix(90.6 - Math.sin(u * Math.PI) * 0.9, 95.4, v), 0.2 + lift, o); panel(14, 5, [11, 5], 0.34, wool, low);
    }

    // White leather: a belt, and a strap that holds nothing up.
    panel(150, 3, [100, 5], 0.42, hide, (u, v, lift, o) => cut.coat((u - 0.5) * TAU, BELT + (v - 0.5) * 4.6, 0.5 + lift, o, true)); for (const y of [-1.8, 1.8]) stitch(between(-Math.PI, Math.PI, 90).map(a => cut.coat(a, BELT + y, 0.98, V(), true)));
    { const g = new THREE.Group(), n = cut.facing(0, BELT); g.position.copy(cut.coat(0, BELT, 1.3, V(), true)); g.quaternion.setFromUnitVectors(V(0, 0, 1), n); this.root.add(g); const f = new THREE.Shape(), H = 2.95, W = 3.4; f.moveTo(-W, -H); f.lineTo(W, -H); f.lineTo(W, H); f.lineTo(-W, H); const hole = new THREE.Path(); hole.moveTo(-W + 0.8, -H + 0.8); hole.lineTo(-W + 0.8, H - 0.8); hole.lineTo(W - 0.8, H - 0.8); hole.lineTo(W - 0.8, -H + 0.8); f.holes.push(hole); add(new THREE.ExtrudeGeometry(f, { depth: 0.25, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 3 }), br, V(), g); const pin = add(new THREE.CapsuleGeometry(0.24, 5, 6, 12), br, V(0.4, 0, 0.42), g); pin.rotation.z = Math.PI / 2; }
    // From his left hip over his right shoulder and down the back, so that it reads as well from behind.
    const mid = (t: number) => { const front = t < 0.5, k = front ? t * 2 : (1 - t) * 2, y = mix(BELT + 1, 151.6, Math.sin(k * 1.57) ** 0.94), a = front ? mix(1.1, -1.2, k ** 1.12) : mix(Math.PI - 1.0, TAU - 1.9, k ** 1.12); return cut.coat(a, y, front ? 0.5 + 0.85 * ss(116, 126, y) * ss(151, 146, y) : 0.5, V(), true).add(V(0, ss(148, 151.6, y) * 0.8, 0)); };
    const line = new THREE.CatmullRomCurve3(between(0, 1, 60).map(mid)), L = line.getLength(), at = V(), T = V(), N = V(), S = V();
    const band = (u: number, w: number, lift: number, o: THREE.Vector3) => { line.getPointAt(u, at); line.getTangentAt(u, T); N.set(at.x, 0, at.z + 2.5).normalize(); N.y = 1.6 * ss(142, 152, at.y); N.addScaledVector(T, -N.dot(T)).normalize(); S.crossVectors(T, N).normalize(); return o.copy(at).addScaledVector(S, w).addScaledVector(N, lift); };
    panel(120, 3, [L, 4], 0.36, hide, (u, v, lift, o) => band(u, (v - 0.5) * 3.8, 0.1 + lift, o)); for (const w of [-1.5, 1.5]) stitch(between(0.005, 0.995, 80).map(u => band(u, w, 0.52, V())));
    // The number everybody knows him by, on a reflector, because most people see him from behind.
    { const g = new THREE.Group(), p = band(0.735, 0, 0.62, V()); g.position.copy(p); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(N.clone(), V(), V(0, 1, 0))); this.root.add(g); const d = new Dye(256, 256, LEATHER, [-1, 1], [-1, 1]); d.text('7', [0, -0.06], 170, `#${new THREE.Color(colors.trim).getHexString()}`); const face = add(new THREE.CircleGeometry(3.7, 48), d.onto(this.leather()), V(0, 0, 0.32), g); face.receiveShadow = true; const rim = add(new THREE.TorusGeometry(3.75, 0.34, 10, 56), trim, V(0, 0, 0.12), g); rim.scale.z = 0.9; const plate = add(new THREE.CylinderGeometry(3.7, 3.7, 0.3, 48), hide, V(0, 0, 0.14), g); plate.rotation.x = Math.PI / 2; }
    // The whistle hangs on the strap by a chain, within reach of nobody's mouth.
    { const top = band(0.3, 0, 0.7, V()), g = new THREE.Group(); g.position.copy(top); this.root.add(g); add(new THREE.TorusGeometry(0.75, 0.16, 8, 24), steel, V(), g); const end = cut.front(top.x + 0.6, top.y - 6.4, 0.9).sub(top), c = new THREE.CatmullRomCurve3([V(0, -0.6, 0.1), end.clone().multiplyScalar(0.5).add(V(1.1, -0.6, 0.35)), end]); between(0, 1, 13).forEach((t, i) => { const k = add(new THREE.TorusGeometry(0.3, 0.085, 6, 12), steel, c.getPointAt(t), g); k.rotation.set(i % 2 ? 1.4 : 0.2, i % 2 ? 0.5 : -0.3, 0); }); const w = new THREE.Group(); w.position.copy(end).add(V(0, -1.2, 0.35)); w.rotation.z = -0.25; g.add(w); const barrel = add(new THREE.CylinderGeometry(1.15, 1.15, 1.5, 28), steel, V(), w); barrel.rotation.x = Math.PI / 2; add(new THREE.BoxGeometry(1.1, 2.6, 1.2), steel, V(0.62, 1.2, 0), w); add(new THREE.BoxGeometry(0.7, 0.32, 1.22), black, V(0.4, 0.86, 0.02), w); }

    // Shoulder straps, for keeping the leather from sliding off.
    for (const s of [-1, 1]) { const g = live(new THREE.Group()); this.root.add(g); this.boards[s > 0 ? 0 : 1] = g; const f = new THREE.Shape(); f.moveTo(6.2, -2.3); f.lineTo(6.2, 2.3); f.lineTo(-4.6, 1.9); f.lineTo(-6, 0); f.lineTo(-4.6, -1.9); for (const [k, m, y] of [[1.09, trim, 0], [1, wool, 0.12]] as const) { const b = add(new THREE.ExtrudeGeometry(f, { depth: 0.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 4 }), m, V(0, y, 0), g); b.rotation.x = -Math.PI / 2; b.scale.set(k * s, k, 1); } button(V(-4.4 * s, 0.4, 0), V(0, 1, 0), 0.72, g); }

    // Trousers with a stripe, and shoes that have been polished by order.
    const pants = (s: number) => { const d = new Dye(512, 512, new THREE.Color(colors.coat).multiplyScalar(0.3).getHex(), [0, 1], [0, 1]), u = s > 0 ? 0.75 : 0.25; d.fill([[u - 0.022, 0], [u + 0.022, 0], [u + 0.022, 1], [u - 0.022, 1]], colors.trim); for (const e of [-0.024, 0.024]) d.shade([[u + e, 0], [u + e, 1]], 4, 0.6); d.shade([[0, 0], [0, 1]], 3, 0.3); d.shade([[1 - u, 0], [1 - u, 1]], 60, 0.5); const m = d.onto(cloth(0, 'twill', 1, 0.55), true); m.sheenColor.set(0x4a5a78); m.normalMap!.repeat.set(11, 22); m.side = THREE.DoubleSide; return m; };
    const k = cut.limb, legCut = { upper: THIGH, lower: SHIN, long: 5.5, crease: 0.55, tile: [1, 1] as [number, number], r: (s: number) => (9.1 - 1.6 * ss(6, 40, s) - 0.5 * ss(40, 60, s) - 0.3 * ss(66, 92, s)) * k }; this.legs = [new Tube(pants(1), legCut), new Tube(pants(-1), legCut)]; for (const t of this.legs) this.root.add(live(t.mesh));
    for (const s of [-1, 1]) { const g = live(new THREE.Group()); this.root.add(g); this.shoes[s > 0 ? 0 : 1] = g; shoe(g, s, black, add); }

    // Sleeves.
    const arm = (s: number) => { const d = new Dye(1024, 1024, colors.coat, [0, 1], [0, 62]); d.shade([[0, 0], [1, 0]], 40, 0.35); d.seam([[s > 0 ? 0.36 : 0.64, 0], [s > 0 ? 0.36 : 0.64, 62]]); d.shade([[s > 0 ? 0.25 : 0.75, 0], [s > 0 ? 0.25 : 0.75, 26]], 120, 0.55); const m = d.onto(cloth(colors.coat, 'twill', 1, 0.55), true); m.normalMap!.repeat.set(10, 16); m.side = THREE.DoubleSide; return m; };
    const armCut = { upper: 30, lower: 28, long: -7, crease: 1, tile: [1, 1] as [number, number], r: (s: number) => (6.3 - 0.7 * ss(8, 30, s) - 1.5 * ss(34, 58, s)) * k }, sleeves: [Tube, Tube] = [new Tube(arm(1), armCut), new Tube(arm(-1), armCut)], kid = cloth(0xf1eee6, 'felt', 1, 0.45); kid.sheen = 0.3; kid.roughness = 0.75; kid.side = THREE.DoubleSide;
    this.arms = new Arms([new Glove(glove, true, kid), new Glove(glove, false, kid)], sleeves, cut.shoulder);
    for (const i of [0, 1] as const) {
      const c = live(this.arms.cuffs[i]); this.root.add(live(sleeves[i].mesh), live(this.arms.gloves[i].mesh), c);
      // Gauntlets with red bands: an arm has to be understood from the far end of the avenue.
      const r = (y: number) => 3.35 + 0.5 * ss(0, 2.5, y) + 2.9 * ss(1.5, 11.5, y) ** 1.15, wall = (y0: number, y1: number, grow: number, m: THREE.Material, n: number) => add(surface(56, n, (u, v, o) => { const a = u * TAU, y = mix(y0, y1, v), q = r(y) + grow + 0.1 * Math.sin(a * 3 + y) * ss(1, 6, y); o.set(Math.sin(a) * q, y, Math.cos(a) * q * 1.04); }, [7, (y1 - y0) / TILE]), m, undefined, c);
      wall(-1.4, 11.8, 0, kid, 20); wall(-1.4, 11.8, -0.22, kid, 8); for (const y of [4.6, 8.4]) wall(y, y + 1.7, 0.09, trim, 4); const lip = add(new THREE.TorusGeometry(r(11.8) - 0.1, 0.24, 8, 56), kid, V(0, 11.8, 0), c); lip.rotation.x = Math.PI / 2; lip.scale.y = 1.04; const s0 = add(new THREE.TorusGeometry(3.5, 0.14, 6, 40), kid, V(0, 0.6, 0), c); s0.rotation.x = Math.PI / 2;
    }
    const threads = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.27, 4, 1, true), new THREE.MeshStandardMaterial({ color: new THREE.Color(colors.coat).lerp(new THREE.Color(0xffffff), 0.35), roughness: 0.8 }), sew.length); sew.forEach((m, i) => threads.setMatrixAt(i, m)); threads.receiveShadow = true; threads.frustumCulled = false; this.root.add(threads);
    this.stance(0, 0, 0); this.rest(0, 0); this.rest(1, 0); weld(this.root);
  }
  private leather() { const m = cloth(LEATHER, 'felt', 1.5, 0.25); m.roughness = 0.42; m.sheen = 0; m.clearcoat = 0.35; m.clearcoatRoughness = 0.35; return m; }
  private rest(i: 0 | 1, up: number) { const s = i ? -1 : 1, S = this.shoulder, b = this.boards[i]!; b.position.set(s * (S.x - 5.1 + up * 0.1), S.y + (this.build.woman ? 7.1 : 7.9) + up * 0.55, -3.4); b.rotation.set(0, 0, s * (-0.42 + up * 0.09)); }

  /** Pins what he has won to his chest, in the order it was won. */
  wear(prizes: readonly string[]) {
    if (this.chest) { this.chest.removeFromParent(); this.chest.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); } const g = this.chest = new THREE.Group(); g.name = 'prizes';
    prizes.forEach((id, n) => { const left = n < 9, k = left ? n : n - 9, row = Math.floor(k / 3), x = (left ? 1 : -1) * (10.4 + (k % 3) * 2.7), y = (left ? 139 : 136.5) - row * 4.5, a = this.cut.angle(x, y), p = pinned(id, n); p.position.copy(this.cut.coat(a, y, y < 132.5 ? 1.4 : 0.8)); p.quaternion.setFromUnitVectors(V(0, 0, 1), this.cut.facing(a, y)); g.add(p); });
    weld(g); this.root.add(g); const on = this.root.children[0]!.layers.mask; g.traverse(o => { o.layers.mask = on; });
  }

  /** How far each leg is kicked, his own left first, and how deep he squats. 0 to 1. Returns how far he sank. */
  stance(left: number, right: number, squat: number) {
    const low = squat * 27, key = `${left.toFixed(3)},${right.toFixed(3)},${squat.toFixed(3)}`; this.root.position.y = -low; if (key === this.last) return low; this.last = key; const hips: THREE.Vector3[] = [], knees: THREE.Vector3[] = [];
    [left, right].forEach((kick, i) => {
      const s = i ? -1 : 1, hip = V(s * this.cut.hip, HIP, -1.6), ankle = V(s * (this.cut.hip + 1.2 + squat * 7), ANKLE + low, -2.2), out = V(s * Math.sin(kick * 0.62), -Math.cos(kick * 0.8), Math.sin(kick * 0.85)).normalize().multiplyScalar(THIGH + SHIN - 1.2).add(hip); ankle.lerp(out, ss(0, 0.6, kick));
      const d = ankle.clone().sub(hip), l = Math.min(THIGH + SHIN - 0.3, d.length()); d.normalize(); ankle.copy(hip).addScaledVector(d, l); const x = (THIGH * THIGH - SHIN * SHIN + l * l) / (2 * l), h = Math.sqrt(Math.max(0, THIGH * THIGH - x * x)), pole = V(s * (0.12 + squat * 0.85), 0, 1); pole.addScaledVector(d, -pole.dot(d)).normalize(); const knee = hip.clone().addScaledVector(d, x).addScaledVector(pole, h);
      this.legs[i]!.update(hip, knee, ankle, s); hips.push(hip); knees.push(knee); const g = this.shoes[i]!; g.position.copy(ankle); g.rotation.set(-kick * 0.75, s * (0.16 + squat * 0.5), s * kick * 0.35, 'YXZ');
    });
    // The jacket gives way to the thighs.
    const p = this.skirt.geometry.getAttribute('position') as THREE.BufferAttribute, v = V(), q = V(), seg = V(), kicks = left + right + squat > 0, R = (kicks ? 9.6 : 9.2) * this.cut.limb; for (let i = 0; i < p.count; i++) {
      v.fromArray(this.flat, i * 3); for (const j of [0, 1]) { const A = hips[j]!; seg.copy(knees[j]!).sub(A); const t = THREE.MathUtils.clamp(q.copy(v).sub(A).dot(seg) / seg.lengthSq(), 0, 1); q.copy(A).addScaledVector(seg, t).sub(v).negate(); const l = q.length(), need = R * ss(BELT + 1, 96, v.y); if (l < need && l > 0.01 && (q.z > -3 || !kicks)) v.addScaledVector(q, need / l - 1); } p.setXYZ(i, v.x, v.y, v.z);
    } p.needsUpdate = true; smooth(this.skirt.geometry, 201); return low;
  }

  /** Places a hand; see Arms. */
  arm(...[i, ...rest]: Parameters<Arms['place']>) { this.rest(i, this.arms.place(i, ...rest)); }
}

/** Normals that do not show where a tube was closed. */
function smooth(g: THREE.BufferGeometry, w: number) { g.computeVertexNormals(); const n = g.getAttribute('normal') as THREE.BufferAttribute, a = V(), b = V(); for (let p = 0; p < n.count; p += w) { const q = p + w - 1; a.fromBufferAttribute(n, p).add(b.fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, a.x, a.y, a.z); n.setXYZ(q, a.x, a.y, a.z); } n.needsUpdate = true; }

/** Ankle at the origin, eleven centimeters above the ground. */
function shoe(g: THREE.Group, s: number, m: THREE.Material, add: (g: THREE.BufferGeometry, m: THREE.Material, at?: THREE.Vector3, to?: THREE.Object3D) => THREE.Mesh) {
  // Half-widths and heights from the heel to the toe.
  const w = (t: number) => (3.5 + 1.35 * ss(0.3, 0.72, t)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (0.12 - t) / 0.12) ** 2)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.8) / 0.2) ** 2.4)), h = (t: number) => 3.6 + 5.6 * ss(0.62, 0.22, t) + 0.5 * Math.sin(ss(0.75, 1, t) * Math.PI), z = (t: number) => -7 + 27.5 * t, inner = (t: number) => s * -0.7 * Math.sin(ss(0.35, 1, t) * Math.PI);
  add(surface(28, 44, (u, v, o) => { const a = u * Math.PI, W = w(v), e = 0.62; o.set(inner(v) + Math.cos(a) * W, -9.2 + Math.sin(a) ** e * h(v) * Math.min(1, W / 2.6), z(v)); }), m, undefined, g);
  add(surface(28, 10, (u, v, o) => { const a = u * Math.PI, t = mix(0.6, 0.625, v), W = w(t); o.set(inner(t) + Math.cos(a) * (W + 0.1), -9.2 + Math.sin(a) ** 0.62 * (h(t) + 0.16), z(t)); }), m, undefined, g);
  const out = (grow: number, t0: number, t1: number, y: number, deep: number) => { const f = new THREE.Shape(), ts = between(t0, t1, 24); ts.forEach((t, i) => { const p = [inner(t) + w(t) + grow, z(t)] as const; if (i) f.lineTo(...p); else f.moveTo(...p); }); for (const t of ts.reverse()) f.lineTo(inner(t) - w(t) - grow, z(t)); const o = add(new THREE.ExtrudeGeometry(f, { depth: deep, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }), m, V(0, y, 0), g); o.rotation.x = Math.PI / 2; };
  out(0.35, 0.01, 0.99, -9.0, 0.7); out(0.2, 0.01, 0.27, -9.6, 1.3);
}
