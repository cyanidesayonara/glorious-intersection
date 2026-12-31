// Conductor No. 1 of Sciatica: visiting under the Cultural Exchange Treaty, holding impossibly crisp poses without a single tremor.
import * as THREE from 'three';
import type { Pose } from '../sim/shift';
import { HEAD_Y } from './body';
import { FORE, UPPER } from './limbs';
import { Uniform } from './uniform';
import { buildCap } from './cap';
import { Eye } from './eyes';
import type { FaceData } from './faceData';
import type { HeadMaps } from './head';
import { SkinMaterial } from './skin';
import { coarsen, weld } from './weld';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), REACH = UPPER + FORE - 1;
const POSE_AIM: Record<Pose, [number, number]> = { down: [0, 0], out: [1, 0], up: [0, 1], salute: [-0.77, 0.64], mid: [0.6, 0.6] };

export class Rival {
  readonly root = new THREE.Group();
  private body: Uniform;
  private cur = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  private yaw = 0;

  constructor(face: FaceData, maps: HeadMaps, glove: ArrayBuffer) {
    const fig = new THREE.Group();
    this.root.scale.setScalar(0.01);
    this.root.add(fig);
    // Built in centimetres facing +Z like Body, then turned toward -Z so heading 0 faces the statue.
    fig.rotation.y = Math.PI;
    this.body = new Uniform(glove, { coat: 0x265c44, trim: 0xe6b83c }, { woman: false, size: 1 });
    fig.add(this.body.root);

    // Lightweight sculpted head with a calm, faintly smug half-smile and no strands so it costs almost nothing.
    face.pose({ mouthSmile: 0.42, browOuterUp: 0.28, eyeSquint: 0.14 });
    const lm = face.head.landmarks, eyesY = (lm[36]![1] + lm[45]![1]) / 2;
    const head = new THREE.Group();
    head.position.set(0, HEAD_Y - eyesY, -6.3);
    const tone = new THREE.Color(0xdcb498);
    for (const [part, map] of [['face', maps.face], ['back', maps.back]] as const) {
      const sm = new SkinMaterial(map); sm.look({ tone, age: 0.2, stubble: 0 });
      const m = new THREE.Mesh(face.part(part), sm); m.castShadow = m.receiveShadow = true; head.add(m);
    }
    for (const [pos, sign, aim] of [[face.head.eyeL, 1, face.head.aimL], [face.head.eyeR, -1, face.head.aimR]] as const) {
      const e = new Eye(pos, face.head.eyeRadius * 0.992, sign); e.u.uIris.value.set(0x3a6a58); e.look(aim[0], aim[1]); head.add(e.pivot);
    }
    // He is never closer than fourteen metres, so his cap needs no threads.
    const cap = weld(buildCap(face, { crown: 0xe9e6dd, band: 0xe6b83c, plain: true })); cap.traverse(o => { if (o instanceof THREE.Mesh) coarsen(o, 0.4); });
    head.add(cap); fig.add(head);
    this.root.visible = false;
  }

  /** Moves with effortless, robotic precision: either holding the exact ceremony demand or crisply waving traffic. */
  update(dt: number, t: number, demand: [Pose, Pose] | null) {
    const want: [Pose, Pose] = demand ?? (Math.sin(t * 0.9) > 0.15 ? ['out', 'down'] : Math.sin(t * 0.9) < -0.15 ? ['down', 'out'] : ['down', 'down']);
    const wantYaw = demand ? 0 : Math.sin(t * 0.45) * 0.45;
    this.yaw += (wantYaw - this.yaw) * (1 - Math.exp(-dt * 8));
    this.root.rotation.y = this.yaw;

    want.forEach((p, i) => {
      const [ax, ay] = POSE_AIM[p], tx = i ? ax : -ax, st = this.cur[i]!, k = 1 - Math.exp(-dt * 18);
      st.x += (tx - st.x) * k; st.y += (ay - st.y) * k;
      const s = i ? -1 : 1, m = Math.min(1, Math.hypot(st.x, st.y)), up = m > 0.3;
      let x = -st.x, y = st.y; if (!up) { x = s * 0.17; y = -0.985; }
      const l = Math.hypot(x, y); x /= l; y /= l;
      const inward = Math.max(0, Math.min(1, -x * s)), high = Math.max(0, Math.min(1, y));
      const salute = Math.min(1, inward * 1.6) * Math.min(1, high * 1.5);
      const S0 = this.body.shoulder, sh = V(s * S0.x, S0.y, S0.z);
      const target = sh.clone().add(V(x * REACH, y * REACH, up ? 5 : 3)).lerp(V(s * (S0.x + 2), HEAD_Y - 3.2, 11), salute);
      const fingers = V(x, y, up ? 0.08 : 0.05).lerp(V(-s * 0.68, 0.66, 0.16), salute);
      const back = V(0, 1, 0).multiplyScalar(Math.abs(x)).add(V(s, 0, 0).multiplyScalar(high * (1 - salute))).add(V(s * 0.9, 0, 0.3).multiplyScalar(up ? 0 : 1));
      if (salute > 0) back.lerp(V(s * 0.45, 0.45, 0.72), salute);
      const pole = V(s * 0.25, -0.55, -0.8).lerp(V(s, -0.35, -0.25), salute);
      this.body.arm(i as 0 | 1, target, pole, fingers, back, up ? 0.02 : 0.38, up ? 0.08 : 0.28, up ? 1 : 0.4);
    });
  }
}
