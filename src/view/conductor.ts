// Conductor No. 7 as the rest of the game sees them: sticks in, posture and feelings out. Metres, facing -Z when heading is 0.
import * as THREE from 'three';
import { HEAD_Y } from './body';
import type { Build } from './cut';
import { reach } from './reach';
import { Uniform, type UniformColors } from './uniform';
import type { CapColors } from './cap';
import { STAND, type Ground } from './beeLegs';
import type { FaceData } from './faceData';
import { Head, type HeadLook, type HeadMaps } from './head';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp;
export interface Feelings { stress: number; fear: number; sweat: number; flail: number; swat: number; /** Seconds left of blowing the whistle. */ blown?: number; /** 0 to 1, after a sting. */ swollen?: number; look: THREE.Vector3 | null; grudge: number; /** 0 to 1: how wide he smiles, how much it hurts, and how much the nose itches. */ smile?: number; ache?: number; itch?: number; /** Kicks, his own left first, and the squat. */ legs?: readonly [number, number, number]; /** His left hand holds something other than the baton. */ empty?: boolean }

/** What everybody is issued: blue, so that cars see it, and white where it moves. */
export const ISSUED: { cap: CapColors; body: UniformColors } = { cap: { crown: 0xe6e2d8, band: 0xb93350, plain: true }, body: { coat: 0x33568a, trim: 0xb93350 } };

/** Centimetres to one bee unit: the bee is about four centimetres long, for reasons of state. */
export const BEE = 1.85;
/** The neck of the scan sits further back than that of the uniform. */
const FORWARD = 2.5, REAR = 0.5, STILL = [0, 0, 0] as const, FIST = [0.86, 0.9, 1], HOLDING = [0.62, 0.5, 1];

export class Conductor {
  readonly root = new THREE.Group(); private figure = new THREE.Group(); private neck = new THREE.Group(); head: Head; body: Uniform; private t = 0; private blink = 2; private gaze = V(); private jolt = V(); private last: Record<string, number> = {};
  constructor(data: FaceData, maps: HeadMaps, look: HeadLook, private glove: ArrayBuffer, private colors: { cap: CapColors; body: UniformColors }, build?: Build) {
    this.root.scale.setScalar(0.01); this.root.add(this.figure); this.figure.rotation.y = Math.PI; this.body = new Uniform(glove, colors.body, build); this.figure.add(this.body.root, this.neck); this.neck.position.set(0, 156, -4.5);
    this.head = new Head(data, maps, look, colors.cap); this.seat();
  }
  private seat() { const e = this.head.data.head.landmarks, eyes = (e[36]![1] + e[45]![1]) / 2; this.head.group.position.set(0, HEAD_Y - 156 - eyes, -4.3 + FORWARD); this.neck.add(this.head.group); }
  setHead(data: FaceData, maps: HeadMaps, look: HeadLook) { const old = this.head.group; this.neck.remove(old); old.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); for (const q of [m.material].flat()) q.dispose(); } }); this.head = new Head(data, maps, look, this.colors.cap); this.seat(); }

  /** Measures and dresses somebody else. */
  dress(build: Build) { const old = this.body, worn = old.root.children[0]!.layers.mask; if (JSON.stringify(old.build) === JSON.stringify(build)) return false; this.figure.remove(old.root); old.root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); for (const q of [m.material].flat()) { (q as THREE.MeshStandardMaterial).map?.dispose(); q.dispose(); } } }); this.body = new Uniform(this.glove, this.colors.body, build); this.body.root.traverse(o => { o.layers.mask = worn; }); this.figure.add(this.body.root); return true; }

  /** World position of somewhere a bee might like. */
  site(name: 'nose' | 'left' | 'right' | 'hat', out: THREE.Vector3) {
    if (name === 'nose') return out.setFromMatrixPosition(this.perch()); if (name === 'hat') return this.head.group.localToWorld(out.set(3, (this.head.data.head.landmarks[19]![1]) + 5.6, 13.2));
    return out.setFromMatrixPosition(this.wrist(name));
  }
  private nose: { data: FaceData; ridge: number[]; tris: number[] } | null = null; private seatOf = new THREE.Matrix4(); private hit = new THREE.Vector3();
  private bridge() {
    const d = this.head.data; if (this.nose?.data === d) return this.nose; const at = (i: number) => d.nearest(...d.head.landmarks[i]!), ridge = [at(27), at(28), at(29), at(30)], g = d.groups.get('face')!, c = V().fromArray(d.base, ridge[2]! * 3), p = V(), tris: number[] = [];
    for (let i = g.start; i < g.start + g.count; i += 3) if (p.fromArray(d.base, d.index[i]! * 3).distanceTo(c) < 3.8) tris.push(d.index[i]!, d.index[i + 1]!, d.index[i + 2]!); return (this.nose = { data: d, ridge, tris });
  }
  /** Where a bee stands on the nose, in the world: its feet on the ridge, its back to the eyes. */
  perch(turn = 0) {
    const { data, ridge } = this.bridge(), P = ridge.map(v => V().fromArray(data.position, v * 3)), f = P[3]!.clone().sub(P[0]!).normalize(), up = V(0, 0.25, 1); up.addScaledVector(f, -up.dot(f)).normalize(); const at = P[2]!.clone().lerp(P[3]!, 0.8).addScaledVector(up, STAND * BEE * 1.16); f.applyAxisAngle(up, turn);
    // Reared up on straight front legs, so that it can look whoever is watching in the lens.
    const back = f.clone().negate(), side = up.clone().cross(back); for (const q of [up, back]) q.applyAxisAngle(side, REAR); return this.seatOf.makeBasis(side, up, back).setPosition(at).premultiply(this.head.group.matrixWorld);
  }
  /** Where a bee stands on a glove: on top, or on the outside when the arm hangs down. */
  wrist(name: 'left' | 'right') {
    const i = name === 'left' ? 0 : 1, f = V(0, -1, 0).applyQuaternion(this.body.arms.gloves[i]!.mesh.quaternion).normalize(), up = V(i ? -0.35 : 0.35, 1, 0); up.addScaledVector(f, -up.dot(f)).normalize();
    const back = f.clone().negate(), side = up.clone().cross(back); return this.seatOf.makeBasis(side, up, back).setPosition(V().copy(this.body.arms.hand[i]!).addScaledVector(up, STAND * BEE + 1.7)).premultiply(this.body.root.matrixWorld);
  }
  /** Finds the skin under a point beside the bee, by looking straight down from it. */
  skinUnder(bee: THREE.Object3D): Ground {
    bee.updateMatrixWorld(true); const { data, tris } = this.bridge(), p = data.position, M = bee.matrixWorld.clone().invert().multiply(this.head.group.matrixWorld); let flat: Float32Array | null = null;
    return (x, z) => {
      if (!flat) { flat = new Float32Array(tris.length * 3); for (let i = 0; i < tris.length; i++) this.hit.fromArray(p, tris[i]! * 3).applyMatrix4(M).toArray(flat, i * 3); }
      let best = -9; for (let i = 0; i < flat.length; i += 9) {
        const ax = flat[i]! - x, az = flat[i + 2]! - z, bx = flat[i + 3]! - x, bz = flat[i + 5]! - z, cx = flat[i + 6]! - x, cz = flat[i + 8]! - z, u = bx * cz - cx * bz, v = cx * az - ax * cz, w = ax * bz - bx * az; if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue; const k = u + v + w; if (!k) continue;
        const y = (u * flat[i + 1]! + v * flat[i + 4]! + w * flat[i + 7]!) / k; if (y > best && y < 0.6) best = y;
      } return best;
    };
  }
  face(out = V()) { return this.head.group.localToWorld(out.set(0, 1.2, 4)); }

  /** Where the whistle goes, in the space of the uniform. */
  private lips(low: number) { const l = this.head.data.head.landmarks, a = l[62]!, b = l[66]!; return V((a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2, (a[2]! + b[2]!) / 2 + 0.5).add(this.head.group.position).applyEuler(this.neck.rotation).add(this.neck.position).add(V(0, low, 0)); }
  private moved = { x: 0, y: 0 }; private swing = 0; /** How hard his own hand has just hit him, 1 and fading. */ private smack = 0; private since = 9; private blow = 0; private helper = -1; private lift = [0, 0];
  update(dt: number, sticks: readonly { x: number; y: number }[], f: Feelings) {
    this.t += dt; const t = this.t, S = V(), shake = f.stress * f.stress;
    const legs = f.legs ?? STILL, wide = Math.max(legs[2], legs[0] * 0.8, legs[1] * 0.8);
    const low = this.body.stance(...legs), lean = legs[0] - legs[1]; this.neck.position.y = 156 - low; this.figure.position.x = lean * 3.5; this.figure.rotation.z = -lean * 0.07; const moved = this.moved, sum = sticks.reduce((n, q) => n + q.y, 0) * 2; if (dt > 0) { this.body.sway(dt, (lean * 3.5 - moved.x) / dt, (low + sum - moved.y) / dt); moved.x = lean * 3.5; moved.y = low + sum; }
    // Head: never quite still.
    this.jolt.set(Math.sin(t * 0.9) * 0.02 + Math.sin(t * 27) * 0.006 * f.stress, Math.sin(t * 0.63) * 0.03, Math.sin(t * 0.5) * 0.015); if (f.flail > 0) this.jolt.set(Math.sin(t * 22) * 0.2, Math.sin(t * 17) * 0.35, Math.sin(t * 19) * 0.2); const since = f.swat > 0 ? 0.34 - f.swat : 9; this.smack = since < 0.34 && since > 0.06 && this.since <= 0.06 ? 1 : this.smack * Math.exp(-dt * 4); this.since = since; const ouch = this.smack * this.smack; // Just before a sneeze the head tips back, and waits.
    const ah = Math.max(0, (f.itch ?? 0) - 0.72) / 0.28; this.neck.rotation.set(this.jolt.x - 0.03 - ah * 0.22 - ouch * 0.3, this.jolt.y - ouch * 0.14, this.jolt.z + ouch * 0.1);
    // Hands. What they do on top of their orders begins and ends on the way, never in a jump.
    const toward = (k: number, on: boolean, quick: number, slow: number) => { const n = k + ((on ? 1 : 0) - k) * (1 - Math.exp(-dt * (on ? quick : slow))); return n < 0.002 ? 0 : n; }, free = (i: number) => Math.hypot(sticks[i]!.x, sticks[i]!.y) <= 0.3, blowing = (f.blown ?? 0) > 0 && f.flail <= 0;
    // Out to the side, straight onto the nose with the baton, and it stays there for a moment to think about it.
    const land = since > 1 ? 1 : THREE.MathUtils.smoothstep(since, 0.015, 0.08); this.swing = toward(this.swing, f.swat > 0, 42, 13); const armed = this.body.baton.visible = !f.empty;
    // The whistle is brought up by a hand with nothing to do. If both are busy, it is caught between the teeth.
    if (blowing && !this.blow) this.helper = free(1) ? 1 : free(0) && !armed && !this.swing ? 0 : -1; this.blow = toward(this.blow, blowing, 34, 13); const lips = this.lips(low);
    for (const i of [0, 1] as const) {
      const { target, pole, fingers, back, up } = reach(sticks, i, this.body, wide), tr = shake * 0.8 + f.flail; target.add(S.set(Math.sin(t * 31 + i) * tr, Math.sin(t * 37 + i * 2) * tr, 0)); /* A hand on duty is flat, and one at rest hangs loose. */ const duty = up ? 1 : THREE.MathUtils.smoothstep(Math.hypot(sticks[i]!.x, sticks[i]!.y), 0.25, 0.8), held = armed && !i, grip = (held ? [...FIST] : [0.42 - 0.39 * duty, 0.3 - 0.2 * duty, 0.4 + 0.6 * duty]) as [number, number, number]; /* Thumb up, so that the baton points out and up where everybody can see it. */ if (held) back.lerp(V(0, 0.1, -1), duty);
      const instead = (k: number, a: THREE.Vector3, p: THREE.Vector3, d: THREE.Vector3, b: THREE.Vector3, g: readonly number[]) => { if (!k) return; target.lerp(a, k); target.z += Math.sin(k * Math.PI) * 5; pole.lerp(p, k); fingers.lerp(d, k); back.lerp(b, k); g.forEach((x, n) => { grip[n] = THREE.MathUtils.lerp(grip[n]!, x, k); }); }, s = i ? -1 : 1;
      this.lift[i] = toward(this.lift[i]!, blowing && this.helper === i && free(i), 34, 13); instead(this.lift[i]!, lips.clone().add(V(s * 6.5, -8, 7)), V(s, -0.75, -0.1), V(-s * 0.62, 0.78, -0.12), V(s * 0.5, 0.35, 0.8), HOLDING);
      if (!i) instead(this.swing, V(33 - land * 7, HEAD_Y - 1 - land * 7.5, 26 - land * 5), V(1, -0.6, 0), V(-0.86, 0.5 - land * 0.86, 0), V(0, 0.05, 1), FIST); this.body.arm(i, target, pole, fingers, back, ...grip);
    }
    this.body.hold(this.blow, lips);
    // Eyes: follow the bee, or flick about while pretending not to.
    const g = this.gaze, want = V(); if (f.look) { const p = this.head.group.worldToLocal(f.look.clone()), e = this.head.data.head.landmarks, d = p.sub(V(0, (e[27]![1]) - 0.4, e[27]![2] - 2)); want.set(clamp(Math.atan2(d.x, Math.max(1, d.z)), -0.5, 0.5), clamp(Math.atan2(d.y, Math.hypot(d.x, Math.max(1, d.z))), -0.17, 0.27), clamp(Math.atan2(3.2, Math.hypot(d.x, d.y, d.z)) - 0.1, 0, 0.4)); } else { const k = Math.floor(t * 0.7 + Math.sin(t * 0.3)); want.set(Math.sin(k * 12.9) * 0.16 * (0.4 + f.stress), Math.sin(k * 7.7) * 0.06, 0); }
    g.lerp(want, 1 - Math.exp(-dt * 22)); this.head.gaze(g.x, g.y, g.z);
    this.blink -= dt; if (this.blink < -0.16) this.blink = f.fear > 0.6 ? 2.5 + Math.random() * 3 : 1.2 + Math.random() * 3.6; const b = this.blink < 0 ? Math.sin((-this.blink / 0.16) * Math.PI) : 0, fl = f.flail > 0 ? 1 : 0, tw = f.stress * Math.max(0, Math.sin(t * 41)) * (Math.sin(t * 1.3) > 0.55 ? 1 : 0);
    const st = f.stress, fr = f.fear, e = 1 - Math.exp(-dt * 12), w: Record<string, number> = {
      eyeBlink: Math.max(b, 0.12 * (1 - fr) - fl, Math.min(1, ouch * 2.2)), eyeWide: fr * 0.75 + fl * 0.6, eyeSquint: 0.15 + st * 0.7 * (1 - fr), browInnerUp_L: 0.2 + fr * 0.8 + fl * 0.5, browInnerUp_R: 0.15 + fr * 0.8 + fl * 0.5, browOuterUp: fr * 0.4, browDown: (0.08 + st * 0.85) * (1 - fr * 0.8) + f.grudge, noseSneer: st * 0.55 + tw * 0.25,
      cheekSquint: st * 0.5, mouthFrown: 0.25 + st * 0.2 + fr * 0.25, mouthPress: 0.25 + st * 0.6 * (1 - fl), mouthStretch: st * 0.4 + fr * 0.45, mouthRollLower: st * 0.2, jawOpen: fl * (0.55 + 0.35 * Math.sin(t * 23)), mouthLeft: tw * 0.3 + Math.max(0, Math.sin(t * 0.7) - 0.8) * 1.2, cheekPuff: st > 0.75 && !fl ? 0.35 * Math.max(0, Math.sin(t * 2.6)) : 0, mouthUpperUp: fl * 0.4, mouthLowerDown: fl * 0.6,
    };
    w.eyeSquint! += ouch * 0.8; w.noseSneer! += ouch * 0.9; w.mouthLeft! += ouch * 0.7; w.cheekSquint! += ouch * 0.7; w.browDown! += ouch * 0.8; w.mouthStretch! += ouch * 0.4;
    // A smile by order: all mouth, no eyes. The more it hurts, the more it trembles.
    const sm = f.smile ?? 0, ache = f.ache ?? 0, tr = sm * ache * ache * Math.sin(t * 33) * 0.16; w.mouthSmile = sm * (0.95 - ache * 0.25) + tr; w.mouthDimple = sm * 0.45; w.cheekSquint! += sm * 0.45; w.mouthFrown! *= 1 - sm; w.mouthPress! *= 1 - sm; w.mouthUpperUp! += sm * 0.35; w.mouthLowerDown! += sm * 0.18; w.jawOpen! += sm * 0.05; w.browInnerUp_L! += sm * ache * 0.5; w.browInnerUp_R! += sm * ache * 0.5;
    // An itch pulls the nose about, first now and then, and then all the time.
    const it = f.itch ?? 0, tick = it * Math.max(0, Math.sin(t * (5 + it * 9))) * (Math.sin(t * 1.7) > 0.5 - it * 1.4 ? 1 : 0); w.noseSneer! += tick * 0.9 + ah * 0.6; w.mouthUpperUp! += tick * 0.35; if (tick) w.mouthLeft = tick * 0.5; w.eyeSquint! += it * 0.35; w.eyeBlink = Math.max(w.eyeBlink!, ah * 0.8); w.jawOpen! += ah * 0.35;
    // Blowing a whistle is done with the cheeks, and takes the face by surprise.
    const bl = this.blow; if (bl) { w.cheekPuff = Math.max(w.cheekPuff!, bl * 0.95); w.mouthPucker = bl * 0.55; w.mouthSmile *= 1 - bl; w.mouthStretch! *= 1 - bl; w.mouthFrown! *= 1 - bl; w.jawOpen! *= 1 - bl * 0.7; w.browInnerUp_L! += bl * 0.5; w.browInnerUp_R! += bl * 0.5; w.eyeWide! += bl * 0.35; } else w.mouthPucker = 0;
    w.noseSwell = f.swollen ?? 0; this.head.skin[0]!.u.uSting.value = f.swollen ?? 0;
    for (const k in w) if (k !== 'eyeBlink') w[k] = (this.last[k] ??= w[k]!) + (w[k]! - this.last[k]!) * e; this.last = w; this.head.pose(w);
    const breathe = Math.sin(t * (1.6 + st * 2)) * (0.004 + st * 0.005); this.body.root.scale.set(1 + breathe * 0.5, 1, 1 + breathe);
    for (const s of this.head.skin) { s.u.uSweat.value = f.sweat; s.u.uFlush.value = clamp(st * 0.9 + fl, 0, 1); s.u.uTime.value = t; }
  }
}
