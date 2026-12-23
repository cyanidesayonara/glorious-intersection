// Conductor No. 7 as the rest of the game sees them: sticks in, posture and feelings out. Metres, facing -Z when heading is 0.
import * as THREE from 'three';
import { Body, HEAD_Y, SHOULDER, UPPER, FORE, type UniformColors } from './body';
import type { CapColors } from './cap';
import type { FaceData } from './faceData';
import { Head, type HeadLook, type HeadMaps } from './head';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, REACH = UPPER + FORE - 1;
export interface Feelings { stress: number; fear: number; sweat: number; flail: number; swat: number; look: THREE.Vector3 | null; grudge: number }

export class Conductor {
  readonly root = new THREE.Group(); private figure = new THREE.Group(); private neck = new THREE.Group(); head: Head; readonly body: Body; private t = 0; private blink = 2; private gaze = V(); private jolt = V(); private last: Record<string, number> = {};
  constructor(data: FaceData, maps: HeadMaps, look: HeadLook, glove: ArrayBuffer, private colors: { cap: CapColors; body: UniformColors }) {
    this.root.scale.setScalar(0.01); this.root.add(this.figure); this.figure.rotation.y = Math.PI; this.body = new Body(glove, colors.body); this.figure.add(this.body.root, this.neck); this.neck.position.set(0, 156, -4.5);
    this.head = new Head(data, maps, look, colors.cap); this.seat();
  }
  private seat() { const e = this.head.data.head.landmarks, eyes = (e[36]![1] + e[45]![1]) / 2; this.head.group.position.set(0, HEAD_Y - 156 - eyes, -4.3); this.neck.add(this.head.group); }
  setHead(data: FaceData, maps: HeadMaps, look: HeadLook) { this.neck.remove(this.head.group); this.head = new Head(data, maps, look, this.colors.cap); this.seat(); }

  /** World position of somewhere a bee might like. */
  site(name: 'nose' | 'left' | 'right' | 'hat', out: THREE.Vector3) {
    if (name === 'nose') return this.head.group.localToWorld(out.fromArray(this.head.data.position, this.nose() * 3).add(V(0.15, 1.15, 0.35))); if (name === 'hat') return this.head.group.localToWorld(out.set(3, (this.head.data.head.landmarks[19]![1]) + 5.6, 13.2));
    return this.body.root.localToWorld(out.copy(this.body.hand[name === 'left' ? 0 : 1]!).add(V(0, 1.2, 0)));
  }
  private noseAt = -1; private noseFor: FaceData | null = null; private nose() { const d = this.head.data; if (this.noseFor !== d) { this.noseFor = d; const n = d.head.landmarks[29]!; this.noseAt = d.nearest(n[0], n[1], n[2]); } return this.noseAt; }
  face(out = V()) { return this.head.group.localToWorld(out.set(0, 1.2, 4)); }

  update(dt: number, sticks: readonly { x: number; y: number }[], f: Feelings) {
    this.t += dt; const t = this.t, S = V(), shake = f.stress * f.stress;
    sticks.forEach((st, i) => {
      const s = i ? -1 : 1, m = clamp(Math.hypot(st.x, st.y), 0, 1), up = m > 0.3; // the player sees the conductor from behind, so stick right is the subject's -X
      let x = -st.x, y = st.y; if (!up) { x = s * 0.17; y = -0.985; } const l = Math.hypot(x, y); x /= l; y /= l; const inward = clamp(-x * s, 0, 1), high = clamp(y, 0, 1);
      const salute = Math.min(1, inward * 1.6) * Math.min(1, high * 1.5), sh = V(s * SHOULDER.x, SHOULDER.y, SHOULDER.z), tr = shake * 0.8 + f.flail; S.set(Math.sin(t * 31 + i) * tr, Math.sin(t * 37 + i * 2) * tr, 0);
      const target = sh.clone().add(V(x * REACH, y * REACH, up ? 5 : 3)), brow = V(s * 19.5, HEAD_Y - 3.2, 9.5); target.lerp(brow, salute).add(S);
      const fingers = V(x, y, up ? 0.08 : 0.05).lerp(V(-s * 0.68, 0.66, 0.16), salute), back = V(-y * s * s * 0 + 0, 1, 0).multiplyScalar(Math.abs(x)).add(V(s, 0, 0).multiplyScalar(high * (1 - salute))).add(V(s * 0.9, 0, 0.3).multiplyScalar(up ? 0 : 1)); if (salute > 0) back.lerp(V(s * 0.45, 0.45, 0.72), salute);
      const pole = V(s * 0.25, -0.55, -0.8).lerp(V(s, -0.35, -0.25), salute); this.body.arm(i as 0 | 1, target, pole, fingers, back, up ? 0.03 : 0.42, up ? 0.1 : 0.3, up ? 1 : 0.4);
    });
    if (f.swat > 0) { const k = Math.sin((f.swat / 0.34) * Math.PI); this.body.arm(1, V(-8 + k * 22, HEAD_Y - 2, 22 - k * 4), V(-1, -0.4, 0), V(0.4, 0.8, 0.1), V(-0.2, 0.1, 1), 0.05); }
    // Head: never quite still.
    this.jolt.set(Math.sin(t * 0.9) * 0.02 + Math.sin(t * 27) * 0.006 * f.stress, Math.sin(t * 0.63) * 0.03, Math.sin(t * 0.5) * 0.015); if (f.flail > 0) this.jolt.set(Math.sin(t * 22) * 0.2, Math.sin(t * 17) * 0.35, Math.sin(t * 19) * 0.2); this.neck.rotation.set(this.jolt.x - 0.03, this.jolt.y, this.jolt.z);
    // Eyes: follow the bee, or flick about while pretending not to.
    const g = this.gaze, want = V(); if (f.look) { const p = this.head.group.worldToLocal(f.look.clone()), e = this.head.data.head.landmarks, d = p.sub(V(0, (e[27]![1]) - 0.4, e[27]![2] - 2)); want.set(clamp(Math.atan2(d.x, Math.max(1, d.z)), -0.6, 0.6), clamp(Math.atan2(d.y, Math.hypot(d.x, Math.max(1, d.z))), -0.55, 0.45), 0); } else { const k = Math.floor(t * 0.7 + Math.sin(t * 0.3)); want.set(Math.sin(k * 12.9) * 0.16 * (0.4 + f.stress), Math.sin(k * 7.7) * 0.06, 0); }
    g.lerp(want, 1 - Math.exp(-dt * 22)); this.head.gaze(g.x, g.y);
    this.blink -= dt; if (this.blink < -0.16) this.blink = f.fear > 0.6 ? 2.5 + Math.random() * 3 : 1.2 + Math.random() * 3.6; const b = this.blink < 0 ? Math.sin((-this.blink / 0.16) * Math.PI) : 0, fl = f.flail > 0 ? 1 : 0, tw = f.stress * Math.max(0, Math.sin(t * 41)) * (Math.sin(t * 1.3) > 0.55 ? 1 : 0);
    const st = f.stress, fr = f.fear, e = 1 - Math.exp(-dt * 12), w: Record<string, number> = {
      eyeBlink: Math.max(b, 0.12 * (1 - fr) - fl), eyeWide: fr * 0.75 + fl * 0.6, eyeSquint: 0.15 + st * 0.7 * (1 - fr), browInnerUp_L: 0.2 + fr * 0.8 + fl * 0.5, browInnerUp_R: 0.15 + fr * 0.8 + fl * 0.5, browOuterUp: fr * 0.4, browDown: (0.08 + st * 0.85) * (1 - fr * 0.8) + f.grudge, noseSneer: st * 0.55 + tw * 0.25,
      cheekSquint: st * 0.5, mouthFrown: 0.25 + st * 0.2 + fr * 0.25, mouthPress: 0.25 + st * 0.6 * (1 - fl), mouthStretch: st * 0.4 + fr * 0.45, mouthRollLower: st * 0.2, jawOpen: fl * (0.55 + 0.35 * Math.sin(t * 23)), mouthLeft: tw * 0.3 + Math.max(0, Math.sin(t * 0.7) - 0.8) * 1.2, cheekPuff: st > 0.75 && !fl ? 0.35 * Math.max(0, Math.sin(t * 2.6)) : 0, mouthUpperUp: fl * 0.4, mouthLowerDown: fl * 0.6,
    };
    for (const k in w) if (k !== 'eyeBlink') w[k] = (this.last[k] ??= w[k]!) + (w[k]! - this.last[k]!) * e; this.last = w; this.head.pose(w);
    const breathe = Math.sin(t * (1.6 + st * 2)) * (0.004 + st * 0.005); this.body.root.scale.set(1 + breathe * 0.5, 1, 1 + breathe);
    for (const s of this.head.skin) { s.u.uSweat.value = f.sweat; s.u.uFlush.value = clamp(st * 0.9 + fl, 0, 1); s.u.uTime.value = t; }
  }
}
