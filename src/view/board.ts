// A shoulder board that lies on the shoulder whatever the arm under it does. It is buttoned at the collar and drapes from there.
import * as THREE from 'three';

const STEPS = 16, SIDES = [-1.9, 0, 1.9], TMP = new THREE.Vector3();
interface Part { mesh: THREE.Mesh; at: Float32Array; facing: Float32Array; /** Along the board, above it, and how it was tilted there when it was cut. */ along: Float32Array; above: Float32Array; tilt: Float32Array }

export class Board {
  private parts: Part[] = []; private xs = new Float32Array(STEPS + 1); private ys = new Float32Array(STEPS + 1); private turn = new Float32Array(STEPS + 1); private was = ''; private home: THREE.Vector3; private step: number; private coat: number[];
  /** `top` is the height of the board from its inner end (0) to its tip (1) as it was cut, `coat` the height of the cloth under it. Both in the units of the root. */
  constructor(readonly group: THREE.Group, private side: number, private long: number, private top: (k: number) => number, coat: (k: number) => number, private radius: number) {
    this.home = group.position.clone(); let arc = 0; for (let i = 0; i < 40; i++) arc += Math.hypot(long / 40, top((i + 1) / 40) - top(i / 40)); this.step = arc / STEPS; this.coat = Array.from({ length: 33 }, (_, i) => coat(i / 32));
  }
  add(mesh: THREE.Mesh) {
    const g = mesh.geometry, at = Float32Array.from(g.getAttribute('position').array), facing = Float32Array.from(g.getAttribute('normal').array), n = at.length / 3, part: Part = { mesh, at, facing, along: new Float32Array(n), above: new Float32Array(n), tilt: new Float32Array(n) };
    for (let i = 0; i < n; i++) { const k = this.side * at[i * 3]! / this.long, c = Math.min(1, Math.max(0, k)), a = Math.max(0, c - 0.03), b = Math.min(1, c + 0.03); part.along[i] = k * STEPS; part.above[i] = at[i * 3 + 1]! - (this.top(c) - this.top(0)); part.tilt[i] = Math.atan2(this.top(b) - this.top(a), (b - a) * this.long); }
    mesh.frustumCulled = false; this.parts.push(part);
  }
  /** Lays it over the coat and the upper arm, which goes from `A` to `E`. `up` is how far the shoulder itself has risen. */
  drape(A: THREE.Vector3, E: THREE.Vector3, up: number) {
    const key = `${A.x.toFixed(2)} ${A.y.toFixed(2)} ${A.z.toFixed(2)} ${E.x.toFixed(2)} ${E.y.toFixed(2)} ${E.z.toFixed(2)}`; if (key === this.was) return; this.was = key;
    const s = this.side, o = this.group.position.copy(this.home); o.x -= s * up * 0.12; o.y += up * 0.12; const ax = E.x - A.x, ay = E.y - A.y, az = E.z - A.z, len = ax * ax + ay * ay + az * az, r = this.radius + 0.05 + 0.25 * Math.min(1, Math.max(0, up / 2)), base = s * this.home.x;
    const buried = (x: number, y: number) => {
      const X = s * x + o.x, Y = y + o.y, k = (s * X - base) / this.long * 32, i = Math.min(31, Math.max(0, Math.floor(k))); if (k < 32.5 && Y < this.coat[i]! + (this.coat[i + 1]! - this.coat[i]!) * Math.min(1, Math.max(0, k - i)) + 0.05) return true; if (len < 1) return false;
      return SIDES.some(z => { const Z = z + o.z, t = Math.min(1, Math.max(0, ((X - A.x) * ax + (Y - A.y) * ay + (Z - A.z) * az) / len)); return TMP.set(X - A.x - ax * t, Y - A.y - ay * t, Z - A.z - az * t).lengthSq() < r * r; });
    };
    // Leather has a limit to how sharply it bends down. Up it goes wherever it is pushed.
    let x = 0, y = 0, last = Math.atan2(this.top(0.06) - this.top(0), 0.06 * this.long); const { xs, ys, turn } = this; xs[0] = ys[0] = 0;
    for (let i = 1; i <= STEPS; i++) { let a = last - 0.36; while (a < 1.7 && buried(x + Math.cos(a) * this.step, y + Math.sin(a) * this.step)) a += 0.05; turn[i - 1] = last = a; x += Math.cos(a) * this.step; y += Math.sin(a) * this.step; }
    for (let n = 0; n < 2; n++) for (let i = 1, q = turn[0]!; i < STEPS - 1; i++) { const a = turn[i]!; turn[i] = (q + 2 * a + turn[i + 1]!) / 4; q = a; }
    for (let i = 1; i <= STEPS; i++) { xs[i] = xs[i - 1]! + Math.cos(turn[i - 1]!) * this.step; ys[i] = ys[i - 1]! + Math.sin(turn[i - 1]!) * this.step; }
    // Evening out the folds may have pressed it into the sleeve again.
    let lift = 0; for (let i = 2; i <= STEPS; i++) while (lift < 1.5 && buried(xs[i]!, ys[i]! + lift * i / STEPS)) lift += 0.1; for (let i = 1; i <= STEPS; i++) ys[i]! += lift * i / STEPS; turn[STEPS] = turn[STEPS - 1]!;
    for (const p of this.parts) {
      const pos = p.mesh.geometry.getAttribute('position') as THREE.BufferAttribute, nor = p.mesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const l = p.along[i]!, j = Math.min(STEPS - 1, Math.max(0, Math.floor(l))), f = l - j, g = Math.min(1, Math.max(0, f)), m = Math.min(STEPS, Math.max(0, l - 0.5)), q = Math.min(STEPS - 1, Math.floor(m)), a = turn[q]! + (turn[q + 1]! - turn[q]!) * (m - q), h = p.above[i]!, d = a - p.tilt[i]!, c = Math.cos(d), w = Math.sin(d), nx = s * p.facing[i * 3]!, ny = p.facing[i * 3 + 1]!;
        const px = xs[j]! + (xs[j + 1]! - xs[j]!) * g + (f - g) * this.step * Math.cos(a) - Math.sin(a) * h, py = ys[j]! + (ys[j + 1]! - ys[j]!) * g + (f - g) * this.step * Math.sin(a) + Math.cos(a) * h; pos.setXYZ(i, s * px, py, p.at[i * 3 + 2]!); nor.setXYZ(i, s * (nx * c - ny * w), nx * w + ny * c, p.facing[i * 3 + 2]!);
      }
      pos.needsUpdate = nor.needsUpdate = true;
    }
  }
}
