// The Marshal, eleven times life size, in bronze the budget could not cover. Its head turns.
import * as THREE from 'three';
import { Body, HEAD_Y } from './body';
import { buildCap } from './cap';
import { surface } from './cloth';
import type { FaceData } from './faceData';
import { concrete, type Tiles } from './materials';
import { weld } from './weld';

export class Statue {
  readonly root = new THREE.Group(); readonly head = new THREE.Group(); readonly eyes: THREE.MeshBasicMaterial; readonly beam: THREE.Mesh; private light: THREE.SpotLight; readonly eyeY: number;
  constructor(face: FaceData, glove: ArrayBuffer, tiles: Tiles, at: THREE.Vector3, readonly scale = 0.125) {
    const bronze = concrete(tiles, 0x6b4a2c, 0.35, { metalness: 0.85, roughness: 0.42, patina: true, env: 1.35 }); bronze.side = THREE.DoubleSide;
    const body = new Body(glove, { coat: 0x777777, trim: 0x777777 }, false), v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    // One arm shows the way. The other keeps hold of the coat, as if somebody might want it.
    body.arm(0, v(17, 104, 17), v(1, -0.2, -0.6), v(-0.7, -0.55, 0.4), v(0.2, 0.3, 1), 0.85); body.arm(1, v(-52, 172, 40), v(-0.4, -1, -0.3), v(-0.62, 0.36, 0.62), v(0, 1, -0.2), 0.05, 0.1, 1); this.root.add(body.root);
    const g = new THREE.Group(), lm = face.head.landmarks, eyes = (lm[36]![1] + lm[45]![1]) / 2; face.pose({ browDown: 1, noseSneer: 0.3, mouthFrown: 0.9, eyeSquint: 0.3, mouthPress: 0.5 }); g.position.set(0, HEAD_Y - 156 - eyes, -4.3);
    const add = (geo: THREE.BufferGeometry, m: THREE.Material = bronze, to: THREE.Object3D = g) => { const o = new THREE.Mesh(geo, m); to.add(o); return o; };
    add(face.part('face')); add(face.part('back')); this.eyes = new THREE.MeshBasicMaterial({ color: 0xff3a66 }); this.eyes.toneMapped = false;
    for (const e of [face.head.eyeL, face.head.eyeR]) { const b = add(new THREE.SphereGeometry(face.head.eyeRadius * 0.99, 32, 24)); b.position.fromArray(e); const p = add(new THREE.SphereGeometry(face.head.eyeRadius * 1.02, 32, 16, 0, Math.PI * 2, 0, 0.36), this.eyes); p.rotation.x = Math.PI / 2; p.position.fromArray(e); }
    // The moustache is a national monument in its own right.
    const lip = lm[33]!, top = lm[51]!; for (const s of [-1, 1]) add(surface(60, 40, (u, w, o) => { const a = w * Math.PI * 2, x = 0.05 + u * 7.4, drop = 0.3 + 1.5 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62) - 3.1 * Math.max(0, u - 0.66) ** 1.25 * 3, r = (0.35 + 1.05 * Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI) ** 0.8) * (1 - u ** 7) + 0.03, groove = 1 + 0.10 * Math.sin(a * 11 + u * 9); o.set(s * x, (lip[1] + top[1]) / 2 + 0.35 - drop + Math.sin(a) * r * 1.0 * groove, (lip[2] + top[2]) / 2 + 0.75 - 2.3 * u * u + Math.cos(a) * r * 0.85 * groove); }));
    for (const s of [-1, 1]) add(surface(40, 24, (u, w, o) => { const p = lm[(s > 0 ? [22, 23, 24, 25, 26] : [21, 20, 19, 18, 17])[Math.min(4, Math.round(u * 4))]!]!, i = u * 4, k = Math.min(3, Math.floor(i)), q = (n: number) => lm[(s > 0 ? [22, 23, 24, 25, 26] : [21, 20, 19, 18, 17])[n]!]!, t = i - k, A = q(k), B = q(k + 1), a = w * Math.PI * 2, r = 0.62 * Math.sin(Math.min(1, u * 0.9 + 0.1) * Math.PI) ** 0.5 * (1 + 0.12 * Math.sin(a * 7 + u * 20)); void p; o.set(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + 0.1 - 0.5 * (1 - u) + Math.sin(a) * r * 0.9, A[2] + (B[2] - A[2]) * t + 0.15 + Math.cos(a) * r * 0.7); }));
    g.add(buildCap(face, { crown: 0x777777, band: 0x777777 })); this.head.position.set(0, 156, -4.5); this.head.add(g); this.head.scale.setScalar(1.12); this.root.add(this.head);
    this.root.traverse(o => { if (o instanceof THREE.Mesh) { if (o.material !== this.eyes) o.material = bronze; o.castShadow = o.receiveShadow = true; } }); weld(body.root, true); weld(this.head); this.root.scale.setScalar(scale); this.root.position.copy(at); this.eyeY = at.y + HEAD_Y * scale * 1.02;
    // Being looked at: a faint cone of light, and an actual spotlight on whoever is in it.
    const h = 1, cone = new THREE.CylinderGeometry(0.02, 1, h, 48, 1, true); cone.translate(0, -h / 2, 0); cone.rotateX(-Math.PI / 2);
    this.beam = new THREE.Mesh(cone, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } }, vertexShader: 'varying float z; varying vec3 n,v; void main(){ z=position.z; vec4 m=modelViewMatrix*vec4(position,1.); v=normalize(-m.xyz); n=normalize(normalMatrix*vec3(position.xy,.0)); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying float z; varying vec3 n,v; uniform float uA; void main(){ float e=pow(abs(dot(normalize(n),normalize(v))),2.); gl_FragColor=vec4(vec3(1.,.22,.38)*uA*e*(1.-z*.75),1.); }' })); this.beam.frustumCulled = false;
    this.light = new THREE.SpotLight(0xff5a7c, 0, 0, 0.045, 0.7, 0);
  }
  place(scene: THREE.Scene) { scene.add(this.root, this.beam, this.light, this.light.target); }
  /** yaw 0 looks straight at the intersection. */
  update(yaw: number, watching: boolean, beam: number, t: number, moving: boolean) {
    this.head.rotation.y = yaw + (moving ? Math.sin(t * 60) * 0.004 : 0); this.head.rotation.x = 0.17; const eye = new THREE.Vector3(0, this.eyeY, this.root.position.z + 1.8), dist = Math.hypot(eye.y - 1.6, eye.z), dir = new THREE.Vector3(0, 1.6, 0).sub(eye).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw), to = eye.clone().addScaledVector(dir, dist);
    this.beam.position.copy(eye); this.beam.lookAt(to); this.beam.scale.set(2.3, 2.3, dist); (this.beam.material as THREE.ShaderMaterial).uniforms.uA!.value = beam * (watching ? 0.2 : 0.07); this.beam.visible = beam > 0.01; if (watching) this.eyes.color.setRGB(4.5, 0.35, 0.95); else this.eyes.color.setRGB(0.05, 0.03, 0.03); this.light.position.copy(eye); this.light.target.position.copy(to); this.light.intensity = watching ? 2.6 * beam : 0;
  }
}
