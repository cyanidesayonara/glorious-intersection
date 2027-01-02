// What a traffic conductor wears: a jacket, a tie, white leather and white gauntlets, all of it meant to be seen from a car.
// No medals. Those are for people who do not direct traffic. See cut.ts for the measurements and body.ts for the General.
// Centimeters, feet at y = 0, facing +Z like the head model.
import { baton } from './baton';
import * as THREE from 'three';
import { brass, cloth, patent, surface } from './cloth';
import { COLLAR, Cut, HEM, NECK, REGULAR, type Build } from './cut';
import { Dye } from './dye';
import { Arms, Glove, ss, Tube, V } from './limbs';
import { pinned } from './prizes';
import { Skirt } from './skirt';
import { Board } from './board';
import { live, weld } from './weld';

export interface UniformColors { coat: number; trim: number }
const TAU = Math.PI * 2, TILE = 4, BELT = 103, THIGH = 42, SHIN = 41, HIP = 93, ANKLE = 11, LEATHER = 0xe9e4d6;
type P = readonly [number, number];
const between = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * (i / n)), mix = THREE.MathUtils.lerp;

const TMP = V();
export class Uniform {
  readonly root = new THREE.Group(); readonly arms: Arms; readonly baton: THREE.Group; readonly shoulder: Cut['shoulder']; private boards: Board[] = []; private legs: [Tube, Tube]; private shoes: THREE.Group[] = []; private skirt: Skirt; private bob = live(new THREE.Group()); private cord!: THREE.Mesh; private slack!: Float32Array; private hung = V(); private tip = V(); private bitten = new THREE.Quaternion(); private held = 0; private swing = { x: 0, z: 0, vx: 0, vz: 0 }; private last = ''; private chest: THREE.Group | null = null; private cut: Cut;
  constructor(glove: ArrayBuffer, colors: UniformColors, readonly build: Build = REGULAR) {
    const cut = this.cut = new Cut(build), over = build.woman ? -1 : 1; this.shoulder = cut.shoulder;
    const wool = cloth(colors.coat, 'twill', 1, 0.55), trim = cloth(colors.trim, 'felt', 1, 0.5), linen = cloth(0xe6e3da, 'twill', 2, 0.25), silk = cloth(colors.trim, 'twill', 1.6, 0.3), hide = this.leather(), steel = new THREE.MeshStandardMaterial({ color: 0xc6cbd2, metalness: 1, roughness: 0.36 }), black = patent(), br = brass(); silk.roughness = 0.5; silk.color.multiplyScalar(0.72);
    for (const m of [wool, trim, linen, silk, hide]) m.side = THREE.DoubleSide;
    const add = (g: THREE.BufferGeometry, m: THREE.Material, at?: THREE.Vector3, to: THREE.Object3D = this.root) => { const o = new THREE.Mesh(g, m); if (at) o.position.copy(at); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
    /** A piece of cloth with a thickness: its rim is folded down to whatever it lies on. */
    const panel = (nu: number, nv: number, size: P, thick: number, m: THREE.Material, f: (u: number, v: number, lift: number, o: THREE.Vector3) => void) => add(surface(nu + 2, nv + 2, (u, v, o) => { const i = u * (nu + 2) - 1, j = v * (nv + 2) - 1, rim = i < -0.01 || j < -0.01 || i > nu + 0.01 || j > nv + 0.01; f(Math.min(1, Math.max(0, i / nu)), Math.min(1, Math.max(0, j / nv)), rim ? -0.12 : thick, o); }, [size[0] / TILE, size[1] / TILE], true), m);
    const sew: THREE.Matrix4[] = [], stitch = (pts: THREE.Vector3[]) => { const c = new THREE.CatmullRomCurve3(pts), n = Math.floor(c.getLength() / 0.42), q = new THREE.Quaternion(); for (let i = 0; i < n; i++) sew.push(new THREE.Matrix4().compose(c.getPointAt((i + 0.5) / n), q.setFromUnitVectors(V(0, 1, 0), c.getTangentAt((i + 0.5) / n)), V(1, 1, 1))); };
    const button = (at: THREE.Vector3, n: THREE.Vector3, r: number, to: THREE.Object3D = this.root) => { const g = new THREE.Group(); g.position.copy(at); g.quaternion.setFromUnitVectors(V(0, 1, 0), n); to.add(g); add(new THREE.SphereGeometry(r, 24, 10, 0, TAU, 0, Math.PI / 2), br, V(), g).scale.y = 0.42; const e = add(new THREE.TorusGeometry(r * 0.94, r * 0.13, 8, 28), br, V(0, 0.05, 0), g); e.rotation.x = Math.PI / 2; const k = add(new THREE.ConeGeometry(r * 0.32, r * 0.7, 12), br, V(0, r * 0.4, 0), g); k.rotation.x = -Math.PI / 2; k.scale.z = 0.35; };

    // The jacket, dyed first. The V in front shows the shirt, so everything that lies on the edge casts its shadow here.
    const OPEN = 122, dye = new Dye(2048, 1536, colors.coat, [-Math.PI, Math.PI], [HEM, NECK]), col = (x: number, y0: number, y1: number, back = false) => between(y0, y1, 30).map(y => [cut.angle(x, y, back), y] as P), ring = (y: number) => between(-Math.PI, Math.PI, 40).map(a => [a, y] as P);
    dye.shade(ring(BELT - 2.6), 34, 0.6); dye.shade(ring(BELT + 2.4), 30, 0.5); dye.shade(ring(HEM), 26, 0.3); dye.seam(ring(HEM + 1.6)); dye.seam(col(-1.9 * over, BELT, OPEN), 5); dye.shade(col(-3.2 * over, BELT, OPEN), 22, 0.25);
    for (const s of [-1, 1]) {
      const arm = between(0, 1, 24).map(t => { const y = 131 + 20 * t; return [s * (Math.PI / 2 - Math.sin(t * Math.PI) * 0.12), y] as P; }); dye.shade(arm, 60, 0.75); dye.seam(between(HEM, 132, 30).map(y => [s * (0.86 + 0.1 * ss(118, 132, y)), y] as P)); dye.seam(between(HEM, 138, 30).map(y => [s * (Math.PI - 0.62 - 0.3 * ss(118, 138, y)), y] as P), 4); dye.shade(between(118, 134, 12).map(y => [s * Math.PI / 2, y] as P), 70, 0.4);
    }
    dye.seam([[-Math.PI + 0.004, 99], [-Math.PI + 0.004, NECK]]); dye.seam([[Math.PI - 0.004, 99], [Math.PI - 0.004, NECK]]); dye.shade([[Math.PI, HEM], [Math.PI, 98]], 14, 0.9); dye.shade([[-Math.PI, HEM], [-Math.PI, 98]], 14, 0.9); const yoke = between(-1, 1, 30).map(t => t * 1.05); for (const s of [-1, 1]) dye.seam(yoke.filter(t => t * s >= 0).map(t => [s * (Math.PI - Math.abs(t)), 139 - Math.abs(t) * 2.2] as P), 4);
    const jacket = dye.onto(cloth(colors.coat, 'twill', 1, 0.55), true); jacket.normalMap!.repeat.set(26, 20); jacket.side = THREE.DoubleSide;
    const shell = (y0: number, y1: number, nv: number) => { const g = surface(200, nv, (u, v, o) => { cut.coat((u - 0.5) * TAU, mix(y0, y1, v), 0, o); }), uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setY(i, (mix(y0, y1, uv.getY(i)) - HEM) / (NECK - HEM)); return g; };
    add(shell(BELT - 1.5, NECK, 92), jacket); this.skirt = new Skirt(cut, BELT, HEM); 
    // Below the belt it is open in front. It starts at the edge of the half that lies on top, goes round behind, and ends under it. The last rows are the hem, turned in.
    { const NU = 200, lap = 0.15, round = (u: number) => mix(-lap, TAU + lap, u), g = surface(NU, 32, (u, v, o) => { const r = round(u), row = v * 32, y = row < 2 ? HEM + (2 - row) * 0.9 : mix(HEM, BELT, (row - 2) / 30), grow = 0.34 * ss(0.7, 0, r) - 0.3 * ss(TAU - 0.7, TAU, r) - (row < 1.5 ? 0.5 : 0); cut.coat(over * r, y, grow, o); }, [1, 1], true), uv = g.getAttribute('uv'), p = g.getAttribute('position');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + over * round(uv.getX(i)) / TAU, (p.getY(i) - HEM) / (NECK - HEM)); this.skirt.add(live(add(g, jacket)), i => (i % (NU + 1) < NU / 2 ? over : -over)); }
    // The seat of the trousers, for when the jacket swings away.
    const navy = cloth(new THREE.Color(colors.coat).multiplyScalar(0.3), 'twill', 1, 0.55); navy.sheenColor.set(0x4a5a78);
    add(surface(56, 22, (u, v, o) => { const y = mix(81, BELT, v), q = y < HIP ? Math.sqrt(Math.max(0, 1 - ((HIP - y) / (HIP - 81)) ** 2)) : 1; cut.coat(u * TAU, Math.max(y, HIP), -1.9, o, true); o.x *= q; o.z = -1.6 + (o.z + 1.6) * q; o.y = y; }, [22, 5], true), navy);

    // Shirt, tie, and a jacket folded open over both. What lies on the shirt asks it where it is.
    const shirt = (x: number, y: number, lift: number, o = V()) => cut.front(x, y, 0.12 + 0.22 * ss(147, 150, y) + lift, o), above = (o: THREE.Vector3, lift: number) => { if (o.z > -3 && o.y < 155) o.z = Math.max(o.z, shirt(o.x, o.y, lift, TMP).z); return o; };
    const wide = (y: number) => 0.4 + 5.4 * ss(OPEN - 4, 152, y) + (y > 145 ? (y - 145) * 0.1 : 0), LAPEL = 145.5, edge = (v: number) => wide(mix(OPEN, LAPEL, v)) + 6.1 * v ** 0.72;
    add(surface(28, 24, (u, v, o) => { const y = mix(OPEN + 1.8, 155.05, v); shirt((u * 2 - 1) * (wide(y) + 0.9), y, 0, o); }, [3, 7]), linen);
    panel(10, 26, [4, 24], 0.42, silk, (u, v, lift, o) => { const y = mix(OPEN + 0.8, 152, v), w = Math.min(wide(y) + 0.5, mix(3.1, 1.7, v)); cut.front((u * 2 - 1) * w, y, 0.16 + lift * (1 - 0.35 * (u * 2 - 1) ** 2) + 0.12 * Math.sin(v * 9), o); });
    const knot = V(0, 153, shirt(0, 152.6, 0.7).z); { const k = add(surface(28, 10, (u, v, o) => { const a = u * TAU, w = mix(1.25, 2.05, ss(0, 1, v)) * Math.sin(Math.min(1, v * 6 + 0.3) * 1.57) * Math.cos(Math.max(0, v - 0.75) * 6.28); o.set(Math.sin(a) * w, (v - 0.5) * 4.2, Math.cos(a) * w * 0.62 + v * -0.7); }, [2, 1]), silk, knot); k.rotation.x = -0.14; }
    const NX = COLLAR.x * cut.neck, NZ = COLLAR.z * cut.neck, crest: [THREE.Vector3[], THREE.Vector3[]] = [[], []];
    for (const s of [-1, 1]) {
      const top = s * over > 0 ? 0.16 : 0;
      panel(12, 26, [6, 19], 0.34, wool, (u, v, lift, o) => { const y = mix(OPEN, LAPEL, v), x0 = wide(y) - 0.25, x = mix(x0, edge(v), u); cut.front(s * x, y + u * v * 1.2, 0.22 + top + lift + 0.8 * (1 - u) ** 3 * Math.sin(Math.min(1, v * 2 + 0.55) * 1.57), o); });
      stitch(between(0.12, 0.98, 14).map(v => cut.front(s * (edge(v) - 0.5), mix(OPEN, LAPEL, v) + v * 1.1, 0.62 + top)));
      // The collar meets the lapel in a notch and goes round behind the neck.
      const fall = (a: number, v: number, lift: number, o: THREE.Vector3) => { const f = ss(1.7, 0.5, a), y = mix(155.6, 148.2, f), T = V(Math.sin(a) * (NX + 1.35), y + 0.4, COLLAR.at + Math.cos(a) * (NZ + 1.35)), low = cut.coat(mix(a, cut.angle(9.4, 145.8), f), mix(153.0, 145.8, f), 0.34, V(), true); T.lerp(low, v); T.x += Math.sin(a) * Math.sin(v * Math.PI) * 0.7; T.z += Math.cos(a) * Math.sin(v * Math.PI) * 0.7; T.y += Math.sin(v * Math.PI) * 0.5; o.copy(T).add(V(Math.sin(a) * lift, lift * 0.5, Math.cos(a) * lift)); o.x *= s; };
      panel(36, 8, [24, 5], 0.3, wool, (u, v, lift, o) => fall(mix(0.62, Math.PI + (s > 0 ? 0.05 : 0.02), u), v, lift + (s > 0 ? 0.1 * ss(0.8, 1, u) : 0), o)); /* The halves overlap at the back, or the shirt shows between them. */ stitch(between(0.02, 1, 24).map(u => { const o = V(); fall(mix(0.62, Math.PI, u), 0.9, 0.36, o); return o; }));
      crest[s > 0 ? 0 : 1] = between(Math.PI, 0.84, 16).map(a => { const o = V(); fall(a, 0.03, 0.42, o); return o; });
      const patch = V(); panel(8, 4, [4, 3], 0.12, trim, (u, v, lift, o) => fall(mix(0.7, 1.12, u), mix(0.2, 0.86, v), 0.36 + lift, o)); fall(0.91, 0.55, 0.62, patch); { const c = new THREE.Group(); c.position.copy(patch); c.quaternion.setFromUnitVectors(V(0, 0, 1), V(s * 0.45, 0.55, 0.75).normalize()); this.root.add(c); add(new THREE.ConeGeometry(0.5, 1.35, 20), br, V(0, 0.1, 0), c).scale.z = 0.5; add(new THREE.BoxGeometry(1.35, 0.2, 0.4), br, V(0, -0.6, 0), c); }
      // Shirt collar.
      const pt = (a: number, v: number, lift: number, o: THREE.Vector3) => { const f = Math.exp(-(((a - 0.42) / 0.34) ** 2)), y = 157.3 - 2 * ss(-0.4, 1, Math.cos(a)), r = 0.3 + v * 0.8 + lift; o.set(s * Math.sin(a) * (NX + r), y - v * (3.2 + 2.6 * f), COLLAR.at + Math.cos(a) * (NZ + r) + v * f * 0.8); if (v > 0) above(o, 0.12 + 0.3 * v + lift); };
      panel(40, 6, [22, 4], 0.22, linen, (u, v, lift, o) => pt(mix(0.09 + v * 0.13, Math.PI, u), v, lift, o));
    }
    add(surface(60, 4, (u, v, o) => { const a = u * TAU; o.set(Math.sin(a) * (COLLAR.x * cut.neck + 0.15), mix(152.6 + 1.8 * ss(0.3, -0.6, Math.cos(a)), 157 - 2 * ss(-0.4, 1, Math.cos(a)), v), COLLAR.at + Math.cos(a) * (COLLAR.z * cut.neck + 0.15)); }, [22, 4]), linen);
    for (const y of [117.6, 110.2]) button(cut.front(0, y, 0.35), cut.facing(0, y), 1.02);

    // Pockets that nothing may be kept in.
    for (const s of [-1, 1]) {
      const X = 9.6, W = 5.1, tilt = (x: number) => (x - X) * 0.03; panel(12, 12, [10, 12], 0.3, wool, (u, v, lift, o) => { const x = mix(X - W, X + W, u), pleat = Math.exp(-(((u - 0.5) / 0.09) ** 2)) * 0.28; cut.front(s * x, mix(113, 126.2, v) + tilt(x) + 0.9 * Math.abs(u - 0.5) ** 3 * 8 * (1 - v), 0.12 + lift + pleat, o); });
      const flap = (x: number) => 124.6 - 2.3 * (1 - Math.abs(x - X) / W); panel(14, 5, [10, 4], 0.34, wool, (u, v, lift, o) => { const x = mix(X - W - 0.25, X + W + 0.25, u), u2 = Math.min(1, Math.abs(x - X) / W); cut.front(s * x, mix(124.6 - 2.3 * (1 - u2), 127.8, v) + tilt(x), 0.42 + lift, o); });
      stitch(between(X - W + 0.2, X + W - 0.2, 16).map(x => cut.front(s * x, flap(x) + 0.55 + tilt(x), 0.8))); button(cut.front(s * X, 123.8, 0.8), cut.facing(cut.angle(s * X, 123.8), 123.8), 0.72);
      const low = (u: number, v: number, lift: number, o: THREE.Vector3) => cut.coat(s * mix(0.62, 1.22, u), mix(90.6 - Math.sin(u * Math.PI) * 0.9, 95.4, v), 0.2 + lift, o); this.skirt.add(live(panel(14, 5, [11, 5], 0.34, wool, low)), () => s);
    }

    // White leather: a belt, and a strap that holds nothing up.
    panel(150, 3, [100, 5], 0.42, hide, (u, v, lift, o) => cut.coat((u - 0.5) * TAU, BELT + (v - 0.5) * 4.6, 0.5 + lift, o, true)); for (const y of [-1.8, 1.8]) stitch(between(-Math.PI, Math.PI, 90).map(a => cut.coat(a, BELT + y, 0.98, V(), true)));
    { const g = new THREE.Group(), n = cut.facing(0, BELT); g.position.copy(cut.coat(0, BELT, 1.3, V(), true)); g.quaternion.setFromUnitVectors(V(0, 0, 1), n); this.root.add(g); const f = new THREE.Shape(), H = 2.95, W = 3.4; f.moveTo(-W, -H); f.lineTo(W, -H); f.lineTo(W, H); f.lineTo(-W, H); const hole = new THREE.Path(); hole.moveTo(-W + 0.8, -H + 0.8); hole.lineTo(-W + 0.8, H - 0.8); hole.lineTo(W - 0.8, H - 0.8); hole.lineTo(W - 0.8, -H + 0.8); f.holes.push(hole); add(new THREE.ExtrudeGeometry(f, { depth: 0.25, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 3 }), br, V(), g); const pin = add(new THREE.CapsuleGeometry(0.24, 5, 6, 12), br, V(0.4, 0, 0.42), g); pin.rotation.z = Math.PI / 2; }
    // From the left hip over the right shoulder and down the back, so that it reads as well from behind. It is pulled tight: straight from end to end,
    // and as far off the jacket as the thickest thing under it. Both ends are wrapped around the belt.
    const X0 = cut.coat(1.02, BELT, 0, V(), true).x, X1 = this.shoulder.x - 3.5; let Y1 = 140; while (cut.coat(Math.PI / 2, Y1, 0, V(), true).x > X1) Y1 += 0.05;
    const mid = (t: number) => { const front = t < 0.5, k = 1 - Math.abs(t * 2 - 1), y = mix(BELT - 2.8, Y1, k), a = cut.angle(mix(X0, -X1, k), y); return cut.coat(front ? a : -Math.PI - a, y, 0, V(), true); };
    const line = new THREE.CatmullRomCurve3(between(0, 1, 120).map(mid)), L = line.getLength(), at = V(), T = V(), N = V(), B = V(), Q = V(); line.arcLengthDivisions = 600;
    const frame = (u: number) => { line.getPointAt(u, at); line.getTangentAt(u, T); N.copy(cut.facing(cut.around(at), at.y)); N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N).normalize(); };
    /** How much lies on the smooth jacket at a place: folds, belt, pocket, tie, lapel. */
    const lies = (p: THREE.Vector3) => {
      const a = cut.around(p), x = Math.abs(p.x), y = p.y; let h = cut.folds(a, y); if (Math.abs(y - BELT) < 2.7) h = Math.max(h, 0.95); if (Math.cos(a) < 0.1) return h;
      if (y > OPEN && y < LAPEL + 1.4) { const v = Math.min(1, (y - OPEN) / (LAPEL - OPEN)), x0 = wide(y) - 0.4, x1 = edge(v) + 0.4; if (x > x0 && x < x1) h += 0.74 + 0.8 * (1 - (x - x0) / (x1 - x0)) ** 3; else if (x <= x0) h += 0.75; } if (y > 145 && x < 12.4) h += 1.15; if (Math.abs(x - 9.6) < 5.5 && y > 112.8 && y < 128) h += y > 122 ? 0.85 : 0.72; return h;
    };
    const NC = 240, raw = between(0, 1, NC).map(u => { frame(u); let h = 0; for (const w of [-2, -1, 0, 1, 2]) { Q.copy(at).addScaledVector(B, w); const s0 = cut.coat(cut.around(Q), Q.y, 0, V(), true).sub(Q).dot(N); h = Math.max(h, s0 + lies(Q)); } return h; });
    const near = (n: number, i: number) => Math.min(NC, Math.max(0, i + n)), high = raw.map((_, i) => { let m = 0; for (let k = -7; k <= 7; k++) m = Math.max(m, raw[near(k, i)]!); return m; }), clear = high.map((_, i) => { let s = 0; for (let k = -7; k <= 7; k++) s += high[near(k, i)]!; return s / 15 + 0.08; });
    const bulk = (u: number) => { const f = u * NC, i = Math.min(NC - 1, Math.floor(f)); return mix(clear[i]!, clear[i + 1]!, f - i); }, band = (u: number, w: number, lift: number, o: THREE.Vector3) => { frame(u); return o.copy(at).addScaledVector(B, w).addScaledVector(N, bulk(u) + lift); };
    panel(160, 4, [L, 4], 0.36, hide, (u, v, lift, o) => band(u, (v - 0.5) * 3.8, lift < 0 ? -0.35 : lift - 0.1 * (v * 2 - 1) ** 4, o)); for (const w of [-1.5, 1.5]) stitch(between(0.004, 0.996, 110).map(u => band(u, w, 0.38, V())));
    for (const u of [0.07, 0.93]) { const p = band(u, 0, 0.34, V()); button(p, N.clone(), 0.62); } const spine = between(0.55, 0.95, 200).reduce((b, u) => Math.abs(line.getPointAt(u, Q).x) < Math.abs(line.getPointAt(b, Q).x) ? u : b, 0.7);
    // The number everybody knows him by, on a reflector, because most people see him from behind.
    { const g = new THREE.Group(), p = band(spine, 0, 0.42, V()); g.position.copy(p); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(N.clone(), V(), V(0, 1, 0))); this.root.add(g); const d = new Dye(256, 256, LEATHER, [-1, 1], [-1, 1]); d.text('7', [0, -0.06], 170, `#${new THREE.Color(colors.trim).getHexString()}`); const face = add(new THREE.CircleGeometry(3.7, 48), d.onto(this.leather()), V(0, 0, 0.32), g); face.receiveShadow = true; const rim = add(new THREE.TorusGeometry(3.75, 0.34, 10, 56), trim, V(0, 0, 0.12), g); rim.scale.z = 0.9; const plate = add(new THREE.CylinderGeometry(3.7, 3.7, 0.3, 48), hide, V(0, 0, 0.14), g); plate.rotation.x = Math.PI / 2; }
    // The whistle hangs around the neck on a cord, over the tie, where it can be found without looking.
    { const cordage = cloth(0x1b2233, 'twill', 1, 0.8), KNOT = 142, end = cut.front(0, KNOT, 1.35), half = (i: 0 | 1) => [...crest[i], ...[[3.1, 146.4, 1.05], [1.4, 143.7, 1.2]].map(([x, y, g]) => cut.front((i ? -1 : 1) * x!, y!, g!)), end.clone()], round = new THREE.CatmullRomCurve3([...half(0).reverse(), ...half(1).slice(1)]);
      // One loop, all the way round: up one side, behind the neck in the fold of the collar, and down the other.
      const ease = (P: THREE.Vector3[]) => P.map((p, i) => { if (p.y > 149.5) return p; const o = V(); let n = 0; for (let k = -4; k <= 4; k++) { const q = P[i + k]; if (q && P[i - k]) { o.add(q); n++; } } return n ? o.divideScalar(n) : p; });
      this.cord = live(add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ease(round.getSpacedPoints(110).map(p => above(p, 0.36)))), 220, 0.21, 8), cordage)); this.cord.frustumCulled = false; this.slack = Float32Array.from(this.cord.geometry.getAttribute('position').array);
      const g = this.bob; g.position.copy(end); this.hung.copy(end); this.root.add(g); const lean = -Math.atan2(cut.front(0, 135, 1.5).z - end.z, 7), hang = new THREE.Group(); hang.rotation.x = lean; g.add(hang);
      add(new THREE.SphereGeometry(0.42, 16, 12), cordage, V(), g).scale.y = 1.3; add(new THREE.CylinderGeometry(0.2, 0.2, 1.7, 10), cordage, V(0, -0.9, 0), hang); const loop = add(new THREE.TorusGeometry(0.42, 0.09, 8, 20), steel, V(0, -2, 0), hang); loop.rotation.y = 0.5;
      // It hangs from the round end, so that the end for the mouth is the first thing a hand finds.
      const w = new THREE.Group(); w.position.set(0, -3.9, 0.35); w.rotation.set(0, -0.35, Math.PI - 0.1); const lug = add(new THREE.TorusGeometry(0.36, 0.12, 8, 20), steel, V(0, -1.42, 0), w); lug.rotation.y = Math.PI / 2; hang.add(w); hang.updateMatrix(); w.updateMatrix(); const inBob = hang.matrix.clone().multiply(w.matrix); this.tip = V(0.66, 2.3, 0).applyMatrix4(inBob); this.bitten = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0.985, 0.17), V(0, 0.17, -0.985), V(-1, 0, 0))).multiply(new THREE.Quaternion().setFromRotationMatrix(inBob).invert()); const barrel = add(new THREE.CylinderGeometry(1.2, 1.2, 1.5, 32), steel, V(), w); barrel.rotation.x = Math.PI / 2; for (const z of [-0.75, 0.75]) add(new THREE.TorusGeometry(1.12, 0.1, 8, 32), steel, V(0, 0, z), w); add(new THREE.TorusGeometry(0.62, 0.07, 8, 28), steel, V(0, 0, 0.77), w); add(new THREE.BoxGeometry(1.05, 2.9, 1.25), steel, V(0.66, 1.35, 0), w); add(new THREE.BoxGeometry(0.75, 0.34, 1.27), black, V(0.42, 1.05, 0), w); }

    // Shoulder boards, shaped to the shoulder under them, for keeping the leather from sliding off. They turn about their inner end when the arm goes up.
    for (const s of [-1, 1]) {
      const g = live(new THREE.Group()), S = this.shoulder, r = 6.3 * cut.limb, x0 = Math.max(S.x - 7.4, cut.coat(Math.PI / 2, 153, 0, V(), true).x - 0.7), x1 = S.x + 1.6, zc = -3.1, n = 30, strap = s < 0 ? Math.max(...between(0.46, 0.54, 12).map(bulk)) + 0.6 : 0; this.root.add(g);
      const hs = between(x0, x1, n).map(x => { let h = 0; for (const z of [-1.6, 0, 1.6]) { const q = r * r - (x - S.x) ** 2 - (zc + z - S.z) ** 2; h = Math.max(h, cut.roof(x, zc + z) + strap * ss(4.4, 2.3, Math.abs(x - X1)), q > 0 ? S.y + Math.sqrt(q) : 0); } return h; }), flat = hs.map((_, i) => { let a = 0, w = 0; for (let k = -4; k <= 4; k++) { const j = i + k; if (j < 0 || j > n) continue; a += hs[j]!; w++; } return Math.max(a / w, hs[i]! - 0.45) + 0.05; }), top = (u: number) => { const f = u * n, i = Math.min(n - 1, Math.floor(f)); return mix(flat[i]!, flat[i + 1]!, f - i); };
      const pivot = V(s * x0, top(0), zc); g.position.copy(pivot); const board = this.boards[s > 0 ? 0 : 1] = new Board(g, s, x1 - x0, top, k => { const x = mix(x0, x1, k); return Math.max(...[-1.6, 0, 1.6].map(z => cut.roof(x, zc + z))) + Math.max(0, strap - 0.5) * ss(4.4, 2.3, Math.abs(x - X1)); }, r); const lay = (grow: number, up: number, m: THREE.Material) => { const b = panel(24, 6, [9, 4], 0.24, m, (u, v, lift, o) => { const t = v * 2 - 1, half = (1.05 + 1.2 * ss(0, 0.16, u) + 0.25 * u) + grow, x = mix(x0 - grow, x1 + grow, u); o.set(s * x, top(Math.min(1, Math.max(0, (x - x0) / (x1 - x0)))) + up + (lift < 0 ? -0.35 : lift) - 0.5 * t * t, zc + t * half); }); b.geometry.translate(-pivot.x, -pivot.y, -pivot.z); g.add(live(b)); board.add(b); };
      lay(0.24, 0, trim); lay(0, 0.2, wool); button(V(s * 1.5, top(1.5 / (x1 - x0)) - pivot.y + 0.42, 0), V(0, 1, 0), 0.62, g);
    }

    // Trousers with a stripe, and shoes that have been polished by order.
    const pants = (s: number) => { const d = new Dye(512, 512, new THREE.Color(colors.coat).multiplyScalar(0.3).getHex(), [0, 1], [0, 1]), u = s > 0 ? 0.75 : 0.25; d.fill([[u - 0.022, 0], [u + 0.022, 0], [u + 0.022, 1], [u - 0.022, 1]], colors.trim); for (const e of [-0.024, 0.024]) d.shade([[u + e, 0], [u + e, 1]], 4, 0.6); d.shade([[0, 0], [0, 1]], 3, 0.3); d.shade([[1 - u, 0], [1 - u, 1]], 60, 0.5); const m = d.onto(cloth(0, 'twill', 1, 0.55), true); m.sheenColor.set(0x4a5a78); m.normalMap!.repeat.set(11, 22); m.side = THREE.DoubleSide; return m; };
    const k = cut.limb, legCut = { press: 0.75, upper: THIGH, lower: SHIN, long: 5.5, crease: 0.55, tile: [1, 1] as [number, number], r: (s: number) => (9.1 - 1.5 * ss(18, 5, s) - 1.6 * ss(6, 40, s) - 0.5 * ss(40, 60, s) - 0.3 * ss(66, 92, s)) * k }; this.legs = [new Tube(pants(1), legCut), new Tube(pants(-1), legCut)]; for (const t of this.legs) this.root.add(live(t.mesh));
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
    this.baton = baton(colors.trim); this.arms.gloves[0].mesh.add(this.baton);
    this.stance(0, 0, 0); weld(this.root);
  }
  private leather() { const m = cloth(LEATHER, 'felt', 1.5, 0.25); m.roughness = 0.42; m.sheen = 0; m.clearcoat = 0.35; m.clearcoatRoughness = 0.35; return m; }


  /** Pins what he has won to his chest, in the order it was won. */
  wear(prizes: readonly string[]) {
    if (this.chest) { this.chest.removeFromParent(); this.chest.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); } const g = this.chest = new THREE.Group(); g.name = 'prizes';
    prizes.forEach((id, n) => { const left = n < 9, k = left ? n : n - 9, row = Math.floor(k / 3), x = (left ? 1 : -1) * (10.9 + (k % 3) * (this.build.woman ? 2.2 : 2.6)), y = (left ? 139.6 : 137.4) - row * 4.3, a = this.cut.angle(x, y), p = pinned(id, n); p.position.copy(this.cut.coat(a, y, 0.9)); p.quaternion.setFromUnitVectors(V(0, 0, 1), this.cut.facing(a, y)); g.add(p); });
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
    this.skirt.drape(hips.map((hip, i) => ({ hip, knee: knees[i]!, r: 9.1 * this.cut.limb }))); return low;
  }

  /** What hangs on the cord swings. The pushes are how fast the body moves sideways and up, in centimeters a second. */
  sway(dt: number, side: number, up: number) {
    const s = this.swing, h = Math.min(dt, 0.04); s.vz += (-side * 0.5 - s.z * 70 - s.vz * 3.2) * h; s.vx += (-Math.abs(up) * 0.35 - s.x * 70 - s.vx * 3.2) * h; s.x += s.vx * h; s.z += s.vz * h;
    if (s.x > 0) { s.x = 0; s.vx *= -0.35; } s.x = Math.max(-0.7, s.x); s.z = THREE.MathUtils.clamp(s.z, -0.6, 0.6); this.bob.rotation.set(s.x, 0, s.z);
  }

  /** Brings the whistle to the lips, `k` of the way, and the cord with it: the lower it hangs, the further it has to come. */
  hold(k: number, lips: THREE.Vector3) {
    if (!k && !this.held) return; this.held = k; const b = this.bob; b.quaternion.slerp(this.bitten, k); b.position.copy(this.hung).lerp(TMP.copy(this.tip).applyQuaternion(this.bitten).negate().add(lips), k); b.position.z += Math.sin(k * Math.PI) * 4;
    const d = b.position.clone().sub(this.hung), p = this.cord.geometry.getAttribute('position') as THREE.BufferAttribute, q = this.slack; for (let i = 0; i < p.count; i++) { const y = q[i * 3 + 1]!, w = Math.min(1, Math.max(0, (153.5 - y) / (153.5 - this.hung.y))), sag = Math.sin(w * Math.PI) * k; p.setXYZ(i, q[i * 3]! + d.x * w, y + d.y * w - sag * 2.5, q[i * 3 + 2]! + d.z * w + sag * 3); } p.needsUpdate = true;
  }

  /** How far the front of the jacket is at a height. */
  readonly front = (y: number) => this.cut.coat(0, y, 0, V(), true).z;
  get side() { return this.cut.side; }
  /** Places a hand; see Arms. */
  arm(...[i, ...rest]: Parameters<Arms['place']>) { const up = this.arms.place(i, ...rest); this.boards[i]!.drape(...this.arms.upper[i], up); }
}

/** Ankle at the origin, eleven centimeters above the ground. */
function shoe(g: THREE.Group, s: number, m: THREE.Material, add: (g: THREE.BufferGeometry, m: THREE.Material, at?: THREE.Vector3, to?: THREE.Object3D) => THREE.Mesh) {
  // Half-widths and heights from the heel to the toe.
  const w = (t: number) => (3.5 + 1.35 * ss(0.3, 0.72, t)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (0.12 - t) / 0.12) ** 2)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.8) / 0.2) ** 2.4)), h = (t: number) => 3.6 + 5.6 * ss(0.62, 0.22, t) + 0.5 * Math.sin(ss(0.75, 1, t) * Math.PI), z = (t: number) => -7 + 27.5 * t, inner = (t: number) => s * -0.7 * Math.sin(ss(0.35, 1, t) * Math.PI);
  add(surface(28, 44, (u, v, o) => { const a = u * Math.PI, W = w(v), e = 0.62; o.set(inner(v) + Math.cos(a) * W, -9.2 + Math.sin(a) ** e * h(v) * Math.min(1, W / 2.6), z(v)); }), m, undefined, g);
  add(surface(28, 10, (u, v, o) => { const a = u * Math.PI, t = mix(0.6, 0.625, v), W = w(t); o.set(inner(t) + Math.cos(a) * (W + 0.1), -9.2 + Math.sin(a) ** 0.62 * (h(t) + 0.16), z(t)); }), m, undefined, g);
  const out = (grow: number, t0: number, t1: number, y: number, deep: number) => { const f = new THREE.Shape(), ts = between(t0, t1, 24); ts.forEach((t, i) => { const p = [inner(t) + w(t) + grow, z(t)] as const; if (i) f.lineTo(...p); else f.moveTo(...p); }); for (const t of ts.reverse()) f.lineTo(inner(t) - w(t) - grow, z(t)); const o = add(new THREE.ExtrudeGeometry(f, { depth: deep, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }), m, V(0, y, 0), g); o.rotation.x = Math.PI / 2; };
  out(0.35, 0.01, 0.99, -9.0, 0.7); out(0.2, 0.01, 0.27, -9.6, 1.3);
}
