// Where to stand. One camera for the road, one for the face, and how the screen is shared between them.
import * as THREE from 'three';
import type { Framing } from './film';
import type { Rect } from './stage';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), ease = (dt: number, k: number) => 1 - Math.exp(-dt * k), mix = (a: number, b: number, t: number) => a + (b - a) * t;
export type Shot = 'title' | 'play' | 'form' | 'office' | 'film';

export class Cameras {
  readonly main = new THREE.PerspectiveCamera(58, 1, 0.1, 1800); readonly face = new THREE.PerspectiveCamera(26, 1, 0.05, 60); split = 0; pip = 0; shake = 0; private angle = 0; private pos = V(0, 3, 12); private look = V(0, 8, -20); private cut = true; private danced = false; /** Seconds left of showing the whole figure on the form. */ whole = 0; private back = 0; mainRect: Rect = { x: 0, y: 0, w: 1, h: 1 }; faceRect: Rect | null = null; faceSway = V(0, 0, 0);
  snap() { this.cut = true; }
  update(dt: number, t: number, shot: Shot, s: { yaw: number; ceremony: boolean; face: boolean; head: THREE.Vector3; still: boolean; close: number; /** The exercise routine: seen from the front, like a mirror. */ dance?: boolean; eye?: THREE.Vector3; look?: THREE.Vector3; film?: Framing | null }) {
    this.face.clearViewOffset(); if (this.danced !== !!s.dance) { this.danced = !!s.dance; this.cut = true; } const W = innerWidth, H = innerHeight, tall = W / H < 0.95, short = H < 480, k5 = this.cut ? 1 : ease(dt, 5); this.split += ((shot === 'play' && s.ceremony ? 1 : 0) - this.split) * k5; this.pip += ((shot === 'play' && s.face ? 1 : 0) - this.pip) * k5; if (this.split < 0.004) this.split = 0; if (this.pip < 0.01) this.pip = 0; const k = this.split;
    if (shot === 'form') { this.faceRect = { x: 0, y: 0, w: W, h: H }; this.mainRect = { x: 0, y: 0, w: W, h: H }; }
    else {
      const pw = tall ? W * 0.4 : Math.min(300, W * 0.26, H * 0.45), full = tall ? [0, 0, W, H * 0.4] : [W * 0.6, 0, W * 0.4, H], a = [W - pw - 14, tall ? 222 : 80, pw, pw * 0.9]; const r = a.map((n, i) => mix(n, full[i]!, k));
      this.faceRect = Math.max(this.pip, k) > 0.05 ? { x: r[0]!, y: r[1]!, w: r[2]!, h: r[3]! } : null; this.mainRect = tall ? { x: 0, y: full[3]! * k, w: W, h: H - full[3]! * k } : { x: 0, y: 0, w: W - full[2]! * k, h: H };
    }
    let da = s.yaw - this.angle; da = Math.atan2(Math.sin(da), Math.cos(da)); this.angle += this.cut ? da : da * ease(dt, 7); const up = V(0, 1, 0), rot = (v: THREE.Vector3) => v.applyAxisAngle(up, this.angle), narrow = this.mainRect.w / this.mainRect.h; let p: THREE.Vector3, l: THREE.Vector3, fov: number;
    if (shot === 'office') { p = s.eye!.clone(); l = s.look!.clone().add(V(Math.sin(t * 0.3) * 0.02, 0, 0)); fov = tall ? 84 : 70; }
    else if (s.film) { p = s.film.eye; l = s.film.look; fov = s.film.fov; this.cut = true; }
    else if (s.dance) { p = V(Math.sin(t * 0.21) * (s.still ? 0 : 0.25), 2.05, tall ? -7.6 : -5.1); l = V(0, tall ? 0.6 : short ? 0.6 : 0.82, 1); fov = tall ? 60 : 48; }
    // The poster: a face, a salute, and who it is for. The words go where nobody is standing.
    else if (shot !== 'play') { const o = s.still ? 0 : Math.sin(t * 0.23) * 0.03, h = s.head; p = h.clone().add(tall ? V(-0.22 + o, -0.42, 2.3) : V(-0.44 + o, -0.2, 1.75)); l = p.clone().add(tall ? V(0.03, 0.13, -1) : V(-0.17, 0.2, -1)); fov = tall ? 62 : 50; }
    else { const a = rot(V(0, tall ? 5.6 : 3.9, tall ? 10.5 : 7.7)), b = rot(V(0, tall ? 3.4 : 3.75, -5)), c = rot(V(narrow < 1.2 ? 0.9 : 1.1, 3.65, tall ? 9.2 : 9.4)), d = rot(V(0, tall ? 4.6 : short ? 4.4 : 6.4, -22)); p = a.lerp(c, k); l = b.lerp(d, k); fov = mix(tall ? 72 : 62, tall ? 66 : 58, k); }
    const f = this.cut ? 1 : ease(dt, shot === 'play' ? 9 : 3); this.pos.lerp(p, f); this.look.lerp(l, f); this.cut = false; const m = this.main; m.position.copy(this.pos); this.shake = Math.max(0, this.shake - dt * 1.8); if (this.shake && !s.still) m.position.add(V(Math.sin(t * 91), Math.sin(t * 77), 0).multiplyScalar(this.shake * 0.12)); m.fov = fov; m.aspect = this.mainRect.w / this.mainRect.h; m.lookAt(this.look); m.updateProjectionMatrix();
    if (shot === 'title') { this.faceRect = { x: 0, y: 0, w: W, h: H }; const c = this.face; c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.fov = m.fov; c.aspect = m.aspect; c.updateProjectionMatrix(); }
    else if (this.faceRect) {
      const q = this.faceRect, asp = q.w / q.h, c = this.face, /* How much of the picture the form leaves free: the left of it, or the top. */ open = shot === 'form' ? tall ? 0.38 : 0.48 : 1, fwd = V(0, 0, -1).applyAxisAngle(up, s.yaw), side = V(-1, 0, 0).applyAxisAngle(up, s.yaw), sway = s.still ? 0 : 1; this.whole = Math.max(0, this.whole - dt); this.back += ((this.whole > 0 ? 1 : 0) - this.back) * (1 - Math.exp(-dt * 7)); const form = shot === 'form' ? this.back : 0, dist = (shot === 'form' ? mix(1.28, 4.5, form) : mix(1.12, 1.0 - s.close * 0.26, k)) * (shot !== 'form' ? (asp < 0.8 ? 1.16 : 1) : tall ? 1 : Math.max(1, 0.72 / (asp * open)));
      c.position.copy(s.head).addScaledVector(fwd, dist).addScaledVector(side, (0.12 + Math.sin(t * 0.37) * 0.05 * sway) * (shot === 'form' ? 1 + this.faceSway.x : 1)).add(V(0, -0.015 + Math.sin(t * 0.29) * 0.012 * sway, 0)); c.fov = shot === 'form' && tall ? 2 * Math.atan(Math.tan(12.5 * Math.PI / 180) / open) * 180 / Math.PI : 25; c.aspect = asp; c.lookAt(s.head.x, s.head.y + (shot === 'form' ? mix(0.02, -0.74, form) : 0.012), s.head.z);
      if (shot === 'form') c.setViewOffset(W, H, tall ? 0 : W * (1 - open) / 2, tall ? H * (1 - open) / 2 : 0, W, H); c.updateProjectionMatrix();
    }
  }
}
