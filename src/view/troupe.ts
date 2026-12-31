// The nation at exercise: cardboard citizens with pins in their joints, copying the conductor row by row, each row a little later.
import * as THREE from 'three';
import { board } from './materials';

export interface Move { arms: readonly { x: number; y: number }[]; legL: number; legR: number; squat: number }
interface Kept extends Move { t: number }
const LOOKS = [['#7a6f63', '#c49a7c'], ['#5d6a72', '#8d5f45'], ['#8a5560', '#e0b99c'], ['#4d6a58', '#6b4226']] as const, ROWS = [[-4.4, -2.2, 2.2, 4.4], [-5.6, -3.3, -1.1, 1.1, 3.3, 5.6], [-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6]] as const, CARD = '#b98f5e', INK = '#2b2a2d';
/** Meters from the ground. */
const HIP = 0.82, SHOULDER = 1.36;

type Draw = (g: CanvasRenderingContext2D, u: number) => void;
/** Outlined in raw cardboard first, then printed. */
const part = (w: number, h: number, path: Draw, print: Draw) => board(w, h, (g, W, H) => { const u = H / (h * 100); g.clearRect(0, 0, W, H); g.translate(W / 2, 0); g.lineJoin = g.lineCap = 'round'; path(g, u); g.strokeStyle = CARD; g.lineWidth = 5 * u; g.stroke(); print(g, u); }, { px: 170, transparent: true, double: true, rough: 1 });

function pieces([coat, skin]: readonly [string, string]) {
  const pin = (g: CanvasRenderingContext2D, x: number, y: number, u: number) => { g.fillStyle = '#d7a23c'; g.beginPath(); g.arc(x * u, y * u, 2.4 * u, 0, 7); g.fill(); };
  const torso = part(0.66, 1.06, (g, u) => { g.beginPath(); g.ellipse(0, 18 * u, 11 * u, 14 * u, 0, 0, 7); g.moveTo(-20 * u, 38 * u); g.quadraticCurveTo(0, 30 * u, 20 * u, 38 * u); g.lineTo(23 * u, 100 * u); g.lineTo(-23 * u, 100 * u); g.closePath(); }, (g, u) => {
    g.fillStyle = coat; g.fill(); g.fillStyle = skin; g.beginPath(); g.ellipse(0, 19 * u, 10 * u, 12 * u, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(0, 10 * u, 12 * u, 7 * u, 0, Math.PI, 0); g.fill(); for (const k of [-1, 1]) { g.beginPath(); g.arc(k * 4 * u, 19 * u, 1.5 * u, 0, 7); g.fill(); pin(g, k * 16, 43, u); pin(g, k * 9, 94, u); } g.strokeStyle = INK; g.lineWidth = 1.5 * u; g.beginPath(); g.arc(0, 21 * u, 5 * u, 0.3, Math.PI - 0.3); g.stroke();
  }), limb = (w: number, l: number, f: string, end: string) => part(w, l, (g, u) => { const W = w * 100 * u * 0.27, L = l * 100 * u; g.beginPath(); g.roundRect(-W, 4 * u, W * 2, L - 8 * u, W); }, (g, u) => { g.fillStyle = f; g.fill(); g.fillStyle = end; const W = w * 100 * u * 0.27, L = l * 100 * u; g.beginPath(); g.roundRect(-W, L - 20 * u, W * 2, 16 * u, W * 0.9); g.fill(); pin(g, 0, 9, u); });
  return [torso, limb(0.2, 0.62, coat, skin), limb(0.24, 0.84, INK, '#5a3a24')] as const;
}

export class Troupe {
  readonly root = new THREE.Group(); private past: Kept[] = []; private t = 0; private people: { x: number; z: number; row: number; look: number; slot: number; tilt: number; fall: number; v: number }[] = []; private sets: THREE.InstancedMesh[][] = [];
  constructor() {
    const count = LOOKS.map(() => 0); ROWS.forEach((row, r) => row.forEach((x, i) => { const look = (i * 3 + r) % LOOKS.length; this.people.push({ x, z: -2.4 - r * 2, row: r, look, slot: count[look]!++, tilt: Math.sin(i * 7 + r) * 0.05, fall: 0, v: 0 }); }));
    LOOKS.forEach((l, k) => { const n = count[k]!; this.sets.push(pieces(l).map((m, j) => { const h = (m.geometry as THREE.PlaneGeometry).parameters.height, o = new THREE.InstancedMesh(m.geometry, m.material, n * (j ? 2 : 1)); m.geometry.translate(0, j ? -h / 2 + 0.09 : h / 2 - 0.12, 0); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; this.root.add(o); return o; })); });
    this.root.rotation.y = Math.PI; this.root.visible = false;
  }
  /** Somebody could not keep up. They are put back when the next exercise begins. */
  drop(i: number) { const p = this.people[i % this.people.length]!; if (!p.fall) p.fall = 1; }
  /** Everybody is stood up again. */
  stand() { for (const p of this.people) p.fall = p.v = 0; }
  reset() { this.past = []; this.stand(); }
  private M = new THREE.Matrix4(); private A = new THREE.Matrix4(); private E = new THREE.Euler(); private S = new THREE.Vector3(1, 1, 1); private Q = new THREE.Quaternion(); private P = new THREE.Vector3();
  private at(x: number, y: number, z: number, turn: number, flat = 1) { return this.A.compose(this.P.set(x, y, z), this.Q.setFromEuler(this.E.set(0, 0, turn)), this.S.set(1, flat, 1)); }
  update(dt: number, now: Move) {
    this.t += dt; this.past.push({ t: this.t, arms: now.arms.map(a => ({ x: a.x, y: a.y })), legL: now.legL, legR: now.legR, squat: now.squat }); while (this.past.length > 2 && this.past[1]!.t < this.t - 0.9) this.past.shift();
    for (const p of this.people) {
      const when = this.t - 0.16 - p.row * 0.15 - Math.abs(p.x) * 0.012, m = this.past.findLast(k => k.t <= when) ?? this.past[0]!; if (p.fall && p.fall < 1.5) { p.v += dt * 9; p.fall = Math.min(1.5, p.fall + p.v * dt); } const set = this.sets[p.look]!, down = m.squat * 0.3, base = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p.fall ? (p.fall - 1) * 3 : 0, 0, p.tilt * (1 + m.legL - m.legR))).setPosition(p.x, 0.03, p.z);
      const put = (o: THREE.InstancedMesh, i: number, a: THREE.Matrix4) => o.setMatrixAt(i, this.M.copy(base).multiply(a));
      put(set[0]!, p.slot, this.at(0, HIP - down, 0, 0));
      // They face the front, like the conductor, and are seen from there: his left stick is on the left of the picture.
      m.arms.forEach((s, i) => { const k = i ? 1 : -1, len = Math.hypot(s.x, s.y), a = len > 0.3 ? Math.atan2(s.x, -s.y) : k * 0.16; put(set[1]!, p.slot * 2 + i, this.at(k * 0.16, SHOULDER - down, 0.02, a)); });
      for (const i of [0, 1]) { const k = i ? 1 : -1, up = i ? m.legR : m.legL; put(set[2]!, p.slot * 2 + i, this.at(k * 0.09, HIP - down + 0.07, -0.02, k * (up * 1.15 + m.squat * 0.55), 1 - m.squat * 0.24)); }
    }
    for (const s of this.sets) for (const o of s) o.instanceMatrix.needsUpdate = true;
  }
}
