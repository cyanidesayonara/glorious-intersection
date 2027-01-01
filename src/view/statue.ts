// The Marshal, eleven times life size, in bronze the budget could not cover. Its head turns.
import * as THREE from 'three';
import { Grand, HEAD_Y } from './body';
import { buildCap } from './cap';
import type { FaceData } from './faceData';
import { concrete, type Tiles } from './materials';
import { marshalHair } from './marshal';
import { CRANE_HEAD } from './setpieces';
import { coarsen, weld } from './weld';

function halo() {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = 64; const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, '#fff'); f.addColorStop(0.16, '#fff'); f.addColorStop(0.3, '#777'); f.addColorStop(0.6, '#222'); f.addColorStop(1, '#000'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

export class Statue {
  readonly root = new THREE.Group(); readonly head = new THREE.Group(); readonly eyes: THREE.MeshBasicMaterial; readonly beam: THREE.Mesh; private glow = new THREE.SpriteMaterial({ map: halo(), color: 0xff2a50, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false }); private light: THREE.SpotLight; readonly eyeY: number; private eyePos = new THREE.Vector3();
  constructor(face: FaceData, glove: ArrayBuffer, tiles: Tiles, at: THREE.Vector3, readonly scale = 0.125) {
    const bronze = concrete(tiles, 0x6b4a2c, 0.35, { metalness: 0.85, roughness: 0.42, patina: true, env: 1.35 }); bronze.side = THREE.DoubleSide;
    const body = new Grand(glove, { coat: 0x777777, trim: 0x777777 }), v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    // One hand tells everybody to stop, with a bent arm and the palm forward: stretched out, it would be the salute of a real country. The other keeps hold of the coat, as if somebody might want it.
    body.arm(0, v(17, 104, 17), v(1, -0.2, -0.6), v(-0.7, -0.55, 0.4), v(0.2, 0.3, 1), 0.85); body.arm(1, v(-46, 168, 17), v(-0.75, -1, 0), v(-0.08, 1, 0.06), v(0, 0.06, -1), 0.03, 0.1, 0.8); this.root.add(body.root);
    const g = new THREE.Group(), lm = face.head.landmarks, eyes = (lm[36]![1] + lm[45]![1]) / 2; face.pose({ browDown: 1, noseSneer: 0.3, mouthFrown: 0.9, eyeSquint: 0.3, mouthPress: 0.5 }); g.position.set(0, HEAD_Y - 156 - eyes, -4.3);
    const add = (geo: THREE.BufferGeometry, m: THREE.Material = bronze, to: THREE.Object3D = g) => { const o = new THREE.Mesh(geo, m); to.add(o); return o; };
    add(face.part('face')); add(face.part('back')); this.eyes = new THREE.MeshBasicMaterial({ color: 0xff3a66 }); this.eyes.toneMapped = false;
    for (const e of [face.head.eyeL, face.head.eyeR]) { const b = add(new THREE.SphereGeometry(face.head.eyeRadius * 0.99, 32, 24)); b.position.fromArray(e); const p = add(new THREE.SphereGeometry(face.head.eyeRadius * 1.02, 32, 16, 0, Math.PI * 2, 0, 0.36), this.eyes); p.rotation.x = Math.PI / 2; p.position.fromArray(e); }
    // The moustache is a national monument in its own right.
    g.add(marshalHair(face, bronze));
    g.add(buildCap(face, { crown: 0x777777, band: 0x777777 })); this.head.position.set(0, 156, -4.5); this.head.add(g); this.head.scale.setScalar(1.12); this.root.add(this.head);
    this.root.traverse(o => { if (o instanceof THREE.Mesh) { if (o.material !== this.eyes) o.material = bronze; o.castShadow = o.receiveShadow = true; } }); weld(body.root, true); weld(this.head);
    // Nobody ever stands closer than sixty metres, where a pixel covers seven centimetres of him. This is five.
    this.root.traverse(o => { if (o instanceof THREE.Mesh && !(o instanceof THREE.SkinnedMesh) && o.material === bronze) coarsen(o, 0.05 / scale); });
    // The eyes are two pixels wide from the podium. The glow is what the player really sees, by day and through fog.
    for (const e of [face.head.eyeL, face.head.eyeR]) { const s = new THREE.Sprite(this.glow); s.position.fromArray(e).add(g.position); s.position.z += 7; s.scale.setScalar(13); this.head.add(s); } this.root.scale.setScalar(scale); this.root.position.copy(at); this.eyeY = at.y + HEAD_Y * scale * 1.02;
    // Being looked at: a faint cone of light, and an actual spotlight on whoever is in it.
    const h = 1, cone = new THREE.CylinderGeometry(0.02, 1, h, 48, 1, true); cone.translate(0, -h / 2, 0); cone.rotateX(-Math.PI / 2);
    this.beam = new THREE.Mesh(cone, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } }, vertexShader: 'varying float z; varying vec3 n,v; void main(){ z=position.z; vec4 m=modelViewMatrix*vec4(position,1.); v=normalize(-m.xyz); n=normalize(normalMatrix*vec3(position.xy,.0)); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying float z; varying vec3 n,v; uniform float uA; void main(){ float e=pow(abs(dot(normalize(n),normalize(v))),2.); gl_FragColor=vec4(vec3(1.,.22,.38)*uA*e*(1.-z*.75),1.); }' })); this.beam.frustumCulled = false;
    this.light = new THREE.SpotLight(0xff5a7c, 0, 0, 0.045, 0.7, 0);
  }
  place(scene: THREE.Scene) { scene.add(this.root, this.beam, this.light, this.light.target); }
  /** yaw 0 looks straight at the intersection. In maintenance mode the head hangs from the crane beside the arch. */
  update(yaw: number, watching: boolean, beam: number, t: number, moving: boolean, maintenance = false) {
    if (maintenance) {
      const sway = Math.sin(t * 1.1) * 0.35;
      this.head.position.set((CRANE_HEAD.x + sway - this.root.position.x) / this.scale, (CRANE_HEAD.y - 1.5 - this.root.position.y) / this.scale, (CRANE_HEAD.z - this.root.position.z) / this.scale);
      this.head.rotation.set(0.24, yaw - 0.25 + (moving ? Math.sin(t * 60) * 0.004 : 0), Math.sin(t * 1.1) * 0.04);
      this.eyePos.set(CRANE_HEAD.x + sway, CRANE_HEAD.y, CRANE_HEAD.z + 1.6);
    } else {
      this.head.position.set(0, 156, -4.5);
      this.head.rotation.set(0.17, yaw + (moving ? Math.sin(t * 60) * 0.004 : 0), 0);
      this.eyePos.set(0, this.eyeY, this.root.position.z + 1.8);
    }
    const eye = this.eyePos, dist = eye.distanceTo(new THREE.Vector3(0, 1.6, 0)), dir = new THREE.Vector3(0, 1.6, 0).sub(eye).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw), to = eye.clone().addScaledVector(dir, dist);
    this.beam.position.copy(eye); this.beam.lookAt(to); this.beam.scale.set(2.3, 2.3, dist); (this.beam.material as THREE.ShaderMaterial).uniforms.uA!.value = beam * (watching ? 0.2 : 0.07); this.beam.visible = beam > 0.01; if (watching) this.eyes.color.setRGB(4.5, 0.35, 0.95); else this.eyes.color.setRGB(0.05, 0.03, 0.03); this.glow.opacity = watching ? 0.9 + Math.sin(t * 2.4) * 0.1 : 0; this.light.position.copy(eye); this.light.target.position.copy(to); this.light.intensity = watching ? 2.6 * beam : 0;
  }
}
