// Where the camera stands for the film about you. Meters. The conductor looks towards -z, at the statue.
import * as THREE from 'three';
import type { Take } from '../data/film';

type Row = [number, number, number];
/** Two places for the eye, two for what it looks at, and the lens. The camera creeps from the first to the second. */
const SHOTS: Record<Take, [Row, Row, Row, Row, number]> = {
  city: [[26, 30, 46], [20, 27, 40], [0, 4, -30], [0, 4, -30], 50],
  statue: [[9, 8, -30], [7, 10, -33], [0, 27.5, -70], [0, 29, -70], 42],
  car: [[-10.5, 0.9, -3.2], [-9.9, 0.95, -2.6], [-14, 0.9, 3.2], [-14, 0.95, 3.2], 46],
  cone: [[1.5, 1.0, -4.6], [1.1, 1.0, -3.6], [0, 0.95, 0], [0, 0.9, 0], 34],
  number: [[-0.7, 1.95, 2.9], [-0.5, 1.95, 2.2], [0, 1.85, 0], [0, 1.88, 0], 34],
  face: [[0.42, 2.18, -1.85], [0.28, 2.2, -1.6], [0, 2.2, 0], [0, 2.21, 0], 26],
  dream: [[-0.5, 2.2, -1.42], [-0.42, 2.21, -1.28], [0, 2.22, 0], [0, 2.23, 0], 26],
  post: [[-3.4, 0.7, -5.6], [-4.6, 0.8, -7.6], [0, 1.6, 0], [0, 1.9, 0], 44],
};
/** These are taken by the face camera, which brings its own lamp. */
export const PORTRAITS: readonly Take[] = ['face', 'dream'];
export interface Framing { eye: THREE.Vector3; look: THREE.Vector3; fov: number }
/** `k` runs from 0 to 1 over the shot. A tall screen steps back so that the width still fits. */
export function framing(take: Take, k: number, aspect: number): Framing {
  const [a, b, c, d, fov] = SHOTS[take], v = (r: Row) => new THREE.Vector3(...r), eye = v(a).lerp(v(b), k), look = v(c).lerp(v(d), k), half = Math.tan(fov * Math.PI / 360);
  return { eye, look, fov: aspect < 1.2 ? Math.min(88, Math.atan(half * Math.min(2, 1.2 / aspect)) * 360 / Math.PI) : fov };
}
