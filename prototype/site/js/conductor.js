// Traffic Conductor No. 7: two stick-driven arms, a large hat and a very expressive face.
import * as THREE from 'three';
import { box, mats, PINK, INK } from './world.js';

const UP = new THREE.Vector3(0, 1, 0);
const ARM = 0.46; // length of each half of an arm
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const lam = c => new THREE.MeshLambertMaterial({ color: c });

export class Conductor {
  constructor(scene) {
    const g = this.root = new THREE.Group();
    g.position.y = 0.75; g.scale.setScalar(1.32); scene.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.75, 28), mats.white); base.position.y = 0.375; base.castShadow = base.receiveShadow = true; scene.add(base);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.59, 0.26, 28), mats.pink); ring.position.y = 0.3; scene.add(ring);

    const jacket = mats.pink, skin = lam(0xcf9f7d);
    g.add(box(0.2, 0.85, 0.24, mats.ink, -0.14, 0.43, 0), box(0.2, 0.85, 0.24, mats.ink, 0.14, 0.43, 0));
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.86, 14), jacket); torso.scale.z = 0.72; torso.position.y = 1.22; torso.castShadow = true;
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.3, 14), jacket); skirt.scale.z = 0.75; skirt.position.y = 0.82;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.315, 0.09, 14), mats.white); belt.scale.z = 0.75; belt.position.y = 0.98;
    g.add(torso, skirt, belt);
    for (let i = 0; i < 4; i++) g.add(box(0.045, 0.045, 0.03, mats.white, 0, 1.1 + i * 0.13, -0.25, false));
    for (const s of [-1, 1]) g.add(box(0.2, 0.06, 0.26, mats.white, s * 0.32, 1.65, 0));

    const h = this.head = new THREE.Group(); h.position.y = 1.72; g.add(h);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.14, 10), skin); h.add(neck);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), skin); face.scale.set(1, 1.12, 0.95); face.position.y = 0.28; face.castShadow = true; h.add(face);
    this.nose = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), lam(0xc58a68)); this.nose.position.set(0, 0.26, -0.27); h.add(this.nose);
    for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skin); ear.position.set(s * 0.27, 0.27, 0); h.add(ear); }
    this.eyes = [-1, 1].map(s => {
      const e = new THREE.Group(); e.position.set(s * 0.1, 0.34, -0.215);
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 12), new THREE.MeshLambertMaterial({ color: 0xffffff }));
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 8), new THREE.MeshBasicMaterial({ color: INK }));
      p.position.z = -0.055; e.add(w, p); h.add(e); e.pupil = p; return e;
    });
    this.brows = [-1, 1].map(s => { const b = box(0.14, 0.03, 0.03, mats.ink, s * 0.1, 0.44, -0.255, false); h.add(b); return b; });
    this.mouth = box(0.13, 0.02, 0.03, lam(0x6b2f35), 0, 0.13, -0.245, false); h.add(this.mouth);
    this.sweat = [0, 1, 2, 3].map(i => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0xd8f1ff })); d.scale.y = 1.6; h.add(d); d.visible = false; return d; });

    const hat = this.hat = new THREE.Group(); hat.position.y = 0.46; h.add(hat);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.285, 0.13, 20), mats.ink); band.position.y = 0.05;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.3, 0.17, 24), jacket); crown.position.set(0, 0.2, 0); crown.rotation.x = 0.08; crown.castShadow = true;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.05, 24), jacket); top.position.set(0, 0.3, 0.008); top.rotation.x = 0.08;
    const peak = box(0.42, 0.025, 0.2, mats.ink, 0, 0.0, -0.33); peak.rotation.x = -0.28;
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12), mats.white); badge.rotation.x = Math.PI / 2; badge.position.set(0, 0.17, -0.42);
    hat.add(band, crown, top, peak, badge);

    const seg = (r1, r2, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, ARM, 10), m); c.castShadow = true; g.add(c); return c; };
    this.arms = [-1, 1].map(s => {
      const glove = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), mats.white); palm.scale.set(0.85, 1.35, 0.6); palm.position.y = 0.07; palm.castShadow = true;
      const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mats.white); thumb.position.set(-s * 0.09, 0.02, 0);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.1, 12), mats.white); cuff.position.y = -0.06;
      glove.add(palm, thumb, cuff); g.add(glove);
      return { s, shoulder: v(s * 0.37, 1.58, 0), hand: v(s * 0.45, 0.75, 0), vel: v(0, 0, 0), upper: seg(0.088, 0.1, jacket), fore: seg(0.075, 0.088, jacket), glove, salute: 0 };
    });

    // The late General Bubbles, in state.
    const bowl = this.bowl = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14, 0, 6.3, 0.6, 2.6), new THREE.MeshLambertMaterial({ color: 0xcfe6ee, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
    const fish = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshLambertMaterial({ color: 0xff8a3c })); fish.scale.set(1.5, 0.8, 0.6); fish.position.y = 0.08;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 6), fish.material); tail.rotation.z = -Math.PI / 2; tail.position.set(0.11, 0.08, 0);
    this.fish = fish; bowl.add(glass, fish, tail); bowl.visible = false; g.add(bowl);

    this.cone = new THREE.Group();
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.7, 20), lam(0xf28a3a)); c1.position.y = 0.9; c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.31, 0.35, 20), mats.white); c2.position.y = 0.95; c2.scale.setScalar(1.04);
    this.cone.add(c1, c2, box(1.2, 0.1, 1.2, lam(0xf28a3a), 0, 0.05, 0)); this.cone.position.y = 0.75; this.cone.visible = false; scene.add(this.cone);

    this.heading = 0; this.turnT = 1; this.fromYaw = 0; this.yaw = 0; this.flail = 0; this.swat = 0; this.fear = 0; this.t = 0;
  }

  turn(k) { this.fromYaw = this.yaw; this.heading = (this.heading + k + 4) % 4; this.toYaw = this.fromYaw - k * Math.PI / 2; const snap = Math.round(this.toYaw / (Math.PI / 2)) * Math.PI / 2; this.toYaw = snap; this.turnT = 0; }
  face(h) { this.heading = h; this.yaw = this.fromYaw = this.toYaw = -h * Math.PI / 2; this.turnT = 1; }

  site(name, out) {
    if (name === 'nose') return this.nose.localToWorld(out.set(0, 0.03, -0.085));
    if (name === 'hat') return this.hat.localToWorld(out.set(0.16, 0.04, -0.4));
    return this.arms[name === 'left' ? 0 : 1].glove.localToWorld(out.set(0, 0.12, -0.07));
  }

  // sticks: [{x,y,pose}], look: world point the eyes follow, or null
  update(dt, sticks, look, stress) {
    this.t += dt; const t = this.t;
    if (this.turnT < 1) { this.turnT = Math.min(1, this.turnT + dt * 6); const e = 1 - (1 - this.turnT) ** 3; this.yaw = this.fromYaw + (this.toYaw - this.fromYaw) * e; }
    this.root.rotation.y = this.yaw;
    this.flail = Math.max(0, this.flail - dt); this.swat = Math.max(0, this.swat - dt);
    const fl = this.flail > 0;
    this.root.position.y = 0.75 + (fl ? Math.abs(Math.sin(t * 19)) * 0.22 : 0);
    this.head.rotation.z = fl ? Math.sin(t * 27) * 0.3 : Math.sin(t * 41) * 0.012 * stress;

    this.arms.forEach((a, i) => {
      const st = sticks[i], mag = Math.hypot(st.x, st.y), L = ARM * 2 * 0.985;
      const k = THREE.MathUtils.smoothstep(mag, 0.22, 0.65);
      const target = v(a.s * 0.1, -0.99, -0.03);
      if (mag > 0.01) target.lerp(v(st.x / mag, st.y / mag, -0.12), k);
      target.normalize().multiplyScalar(L).add(a.shoulder);
      const wantSalute = st.pose === 'salute' ? 1 : 0;
      a.salute += (wantSalute - a.salute) * Math.min(1, dt * 14);
      target.lerp(v(a.s * 0.25, 2.15, -0.27), a.salute);
      if (fl) { const p = t * 21 + i * 1.9; target.set(a.s * (0.55 + 0.3 * Math.cos(p)), 0.75 * Math.sin(p) + 0.2, -0.3 * Math.cos(p * 0.7)).add(a.shoulder); }
      if (this.swat > 0 && i === 1) target.set(-0.02 + Math.sin(this.swat * 40) * 0.12, 1.98, -0.42);
      // Slight overshoot so a hard flick of the stick looks drilled.
      a.vel.addScaledVector(target.clone().sub(a.hand), 520 * dt).multiplyScalar(Math.exp(-25 * dt));
      a.hand.addScaledVector(a.vel, dt);
      const d = a.hand.clone().sub(a.shoulder); let len = d.length();
      if (len > L) { d.multiplyScalar(L / len); a.hand.copy(a.shoulder).add(d); len = L; }
      const dir = d.clone().normalize();
      const pole = v(a.s * (0.4 + a.salute), -0.35, 0.5 * (1 - a.salute)); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
      const elbow = a.shoulder.clone().addScaledVector(dir, len / 2).addScaledVector(pole, Math.sqrt(Math.max(0, ARM * ARM - len * len / 4)));
      const place = (m, p, q) => { const e = q.clone().sub(p); m.position.copy(p).addScaledVector(e, 0.5); m.quaternion.setFromUnitVectors(UP, e.normalize()); };
      place(a.upper, a.shoulder, elbow); place(a.fore, elbow, a.hand);
      a.glove.position.copy(a.hand); a.glove.quaternion.copy(a.fore.quaternion);
    });
    if (this.bowl.visible) { this.bowl.position.copy(this.arms[0].hand).add(v(-0.02, 0.27, 0)); this.fish.rotation.x = Math.PI + Math.sin(t * 2) * 0.15; }

    // Face
    const wide = fl ? 1.5 : 1 + this.fear * 0.3;
    this.eyes.forEach((e, i) => {
      const blink = !fl && (t + 0.0) % 3.7 < 0.11 && this.fear < 0.6 ? 0.12 : 1; e.scale.set(wide, wide * blink, wide);
      let px = 0, py = 0;
      if (look) { const p = this.head.worldToLocal(look.clone()).sub(e.position); const dz = Math.max(0.09, -p.z); px = THREE.MathUtils.clamp(p.x / dz * 0.05, -0.042, 0.042); py = THREE.MathUtils.clamp(p.y / dz * 0.05, -0.04, 0.04); }
      const pp = e.pupil.position; pp.x += (px - pp.x) * Math.min(1, dt * 16); pp.y += (py - pp.y) * Math.min(1, dt * 16);
      pp.z = -Math.sqrt(Math.max(0.0008, 0.06 ** 2 - pp.x ** 2 - pp.y ** 2));
    });
    const worry = Math.max(this.fear, stress);
    this.brows.forEach((b, i) => { b.position.y = 0.45 + worry * 0.05 + (fl ? 0.05 : 0); b.rotation.z = (i ? -1 : 1) * worry * 0.5; });
    const m = this.mouth;
    if (fl) { m.scale.set(1.1, 7 + Math.sin(t * 30) * 2, 1); m.rotation.z = 0; }
    else { m.scale.set(1 - worry * 0.35 + Math.sin(t * 23) * 0.12 * stress, 1 + worry * 1.2, 1); m.rotation.z = Math.sin(t * 17) * 0.16 * stress; }
    this.sweat.forEach((d, i) => { const on = stress > 0.15 + i * 0.18; d.visible = on; const p = (t * 0.22 + i * 0.37) % 1, s = i % 2 ? 1 : -1; d.position.set(s * (0.17 + i * 0.02 + p * 0.03), 0.44 - p * 0.3, -0.2 + p * 0.0); });
  }
}
