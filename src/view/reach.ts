// Where an arm goes when a stick asks for it. Pure, so that a test can try every position of both sticks: no arm may pass through a body.
// Centimeters, facing +Z.
import * as THREE from 'three';
import { FORE, ss, UPPER, V } from './limbs';

const HEAD_Y = 169.5, REACH = UPPER + FORE - 1, clamp = THREE.MathUtils.clamp, mix = THREE.MathUtils.lerp;
export interface Stick { x: number; y: number }
export interface Frame { shoulder: { x: number; y: number; z: number }; /** How far the front of the jacket is at a height, and its sides at the hem. */ front: (y: number) => number; side: number }
export interface Reach { target: THREE.Vector3; pole: THREE.Vector3; fingers: THREE.Vector3; back: THREE.Vector3; up: boolean }

/** The player sees the conductor from behind, so stick right is the subject's -X. */
const aim = (st: Stick, i: number) => { const s = i ? -1 : 1, up = Math.hypot(st.x, st.y) > 0.3; let x = -st.x, y = st.y; if (!up) { x = s * 0.17; y = -0.985; } const l = Math.hypot(x, y); return { s, up, x: x / l, y: y / l, inward: clamp(-x * s / l, 0, 1), high: clamp(y / l, 0, 1) }; };
const salutes = (a: ReturnType<typeof aim>) => Math.min(1, a.inward * 1.6) * Math.min(1, a.high * 1.5);
const crosses = (a: ReturnType<typeof aim>) => ss(0.02, 0.4, a.inward);

/** `i` is 0 for the subject's left. `wide` is how far the legs are apart, 0 to 1: a hanging arm makes room for the jacket. */
export function reach(sticks: readonly Stick[], i: 0 | 1, f: Frame, wide = 0): Reach {
  const a = aim(sticks[i]!, i), { s, up, x, y, high } = a, S = f.shoulder, salute = salutes(a), cross = crosses(a) * (1 - salute), both = crosses(a) * crosses(aim(sticks[1 - i]!, 1 - i));
  const target = V(s * S.x + x * REACH, S.y + y * REACH, S.z + (up ? 5 : 3)); if (y < 0) { const hip = f.side + 5 + wide * 15; target.x += s * Math.max(0, hip - Math.max(0, s * target.x)) * ss(-0.55, -0.97, y); }
  // An arm that is asked to point across the body goes in front of it: first forward, then across. If both are, neither gets past the middle, and the left one stays above the right one.
  const h = S.y - 8 + Math.min(0, y) * REACH * 0.68 + Math.max(0, y) * REACH * 0.4 + both * (i ? -4 : 5), ahead = Math.max(25, f.front(clamp(h, 90, 145)) + 15) + both * (i ? 0 : 5), first = ss(0, 0.2, a.inward), then = ss(0.12, 0.5, a.inward);
  target.z = mix(target.z, ahead, first); target.y = mix(target.y, h, then); target.x = mix(target.x, mix(s * S.x + x * 26, s * 15, both), then); target.lerp(V(s * (S.x + 2), HEAD_Y - 3.2, 11), salute);
  const fingers = V(x, y, up ? 0.08 : 0.05).lerp(V(x, y * 0.6, 0.12), cross).lerp(V(-s * 0.68, 0.66, 0.16), salute);
  const back = V(0, 1, 0).multiplyScalar(Math.abs(x)).add(V(s, 0, 0).multiplyScalar(high * (1 - salute))).add(V(s * 0.9, 0, 0.3).multiplyScalar(up ? 0 : 1)); back.lerp(V(0, 0.45, 0.9), cross); if (salute > 0) back.lerp(V(s * 0.45, 0.45, 0.72), salute);
  const pole = V(s * 0.25, -0.55, -0.8).lerp(V(s, -0.25, 0.35), cross).lerp(V(s, -0.35, -0.25), salute);
  return { target, pole, fingers, back, up };
}
