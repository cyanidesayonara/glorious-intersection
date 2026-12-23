// Cars come out of a gate, obey the arms (too literally), and go into a gate.
import * as THREE from 'three';
import { box, mats, sign, LANE, STOP, END, PINK, INK } from './world.js';

// Travel direction of a car arriving FROM north, east, south, west.
const MOVE = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const lam = c => new THREE.MeshLambertMaterial({ color: c });
const GREYS = [0x8f9294, 0xa39f97, 0x7c7f86, 0xb0aaa0].map(lam);
const wheelG = new THREE.CylinderGeometry(0.27, 0.27, 0.2, 14); wheelG.rotateZ(Math.PI / 2);
let count = 0;

function model(type) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.body = body;
  const wheels = (zs, w) => { for (const z of zs) for (const s of [-1, 1]) { const m = new THREE.Mesh(wheelG, mats.ink); m.position.set(s * w, 0.27, z); m.castShadow = true; g.add(m); } };
  if (type === 'limo') {
    body.add(box(1.6, 0.6, 5, mats.ink, 0, 0.62, 0), box(1.4, 0.5, 2.9, mats.glass, 0, 1.12, 0.2), box(1.44, 0.08, 3, mats.ink, 0, 1.4, 0.2));
    for (const s of [-1, 1]) body.add(box(0.04, 0.6, 0.04, mats.white, s * 0.7, 1.15, -2.2), box(0.03, 0.26, 0.42, mats.pink, s * 0.7, 1.35, -1.98));
    wheels([-1.7, 1.7], 0.75); g.len = 5;
  } else if (type === 'tank') {
    const m = lam(0x77786f); body.add(box(1.9, 0.6, 3.6, m, 0, 0.85, 0), box(1.2, 0.5, 1.5, m, 0, 1.4, 0.2)); const gun = box(0.2, 0.2, 2.4, m, 0, 1.45, -1.6); body.add(gun);
    // It is a cork gun.
    body.add(box(0.3, 0.3, 0.25, lam(0xc79a62), 0, 1.45, -2.85)); for (const s of [-1, 1]) g.add(box(0.5, 0.6, 3.9, mats.ink, s * 0.85, 0.3, 0)); g.len = 4;
  } else {
    const grumm = type === 'marshal', m = grumm ? mats.pink : GREYS[count % 4];
    body.add(box(1.5, 0.55, 2.7, m, 0, 0.6, 0));
    if (grumm) {
      const coat = lam(0x5b595a), skin = lam(0xe2c1a8);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), coat); b.position.set(0, 1.1, 0.25);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), skin); h.position.set(0, 1.78, 0.2);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.36, 0.24, 18), coat); c.position.set(0, 2.16, 0.2);
      body.add(b, h, c, box(0.44, 0.1, 0.1, mats.ink, 0, 1.68, -0.13), box(0.5, 0.04, 0.3, mats.ink, 0, 2.02, -0.16));
      const L = sign(['L'], 0.6, 0.6, '#ffffff', '#f0627a'); L.position.set(0, 0.68, 1.37); body.add(L); const L2 = L.clone(); L2.position.z = -1.37; L2.rotation.y = Math.PI; body.add(L2);
    } else {
      body.add(box(1.3, 0.5, 1.4, mats.glass, 0, 1.1, 0.12), box(1.34, 0.08, 1.5, m, 0, 1.38, 0.12));
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), lam(0xd8b79c)); head.position.set(-0.3, 1.1, -0.45); body.add(head);
    }
    const plate = sign([['GR 001', 'GR 002', 'GR 003'][count % 3]], 0.66, 0.2, '#f4f2ec', '#2b2a2d'); plate.position.set(0, 0.45, 1.36); if (!grumm) body.add(plate);
    for (const s of [-1, 1]) body.add(box(0.24, 0.16, 0.04, mats.white, s * 0.5, 0.66, -1.36, false));
    wheels([-0.85, 0.85], 0.7); g.len = 2.75;
  }
  return g;
}

export class Traffic {
  constructor(scene) { this.scene = scene; this.cars = []; this.puffs = []; this.puffG = new THREE.SphereGeometry(0.5, 8, 6); }
  clear() { [...this.cars.map(c => c.mesh), ...this.puffs].forEach(m => this.scene.remove(m)); this.cars = []; this.puffs = []; }
  spawn(from, type = 'car', opts = {}) {
    const mesh = model(type); this.scene.add(mesh); count++;
    let d = opts.d ?? END; const same = this.cars.filter(c => c.from === from && !c.wreck && !c.out); for (const c of same) d = Math.max(d, c.d + (c.len + mesh.len) / 2 + 1.2);
    const car = { from, type, mesh, len: mesh.len, wid: 1.6, d, v: 11, wait: 0, honk: 0, id: count, vip: type !== 'car', committed: false, t: 0 };
    this.cars.push(car); this.place(car); return car;
  }
  place(c) {
    const [mx, mz] = MOVE[c.from], wob = c.type === 'marshal' ? Math.sin(c.t * 4.2) * 0.7 : 0, off = LANE + wob;
    c.x = -mx * c.d - mz * off; c.z = -mz * c.d + mx * off;
    c.mesh.position.set(c.x, 0.02, c.z);
    c.mesh.rotation.y = Math.atan2(-mx, -mz) + (c.type === 'marshal' ? -Math.cos(c.t * 4.2) * 0.22 : 0);
  }
  puff(x, y, z, s = 1) { const m = new THREE.Mesh(this.puffG, new THREE.MeshLambertMaterial({ color: 0xe5e2dc, transparent: true, opacity: 0.85 })); m.position.set(x, y, z); m.life = 1; m.s = s; m.vel = [(Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 3]; this.scene.add(m); this.puffs.push(m); }

  // open: [n,e,s,w] booleans; halt: everything brakes, even mid-junction
  update(dt, open, halt, hurry, ev) {
    for (const c of this.cars) {
      c.t += dt;
      if (c.wreck) {
        c.wreck += dt; const m = c.mesh; c.vy -= 18 * dt; m.position.x += c.vx * dt; m.position.z += c.vz * dt; m.position.y += c.vy * dt;
        if (m.position.y < 0.02) { m.position.y = 0.02; c.vy = c.vy < -3 ? -c.vy * 0.35 : 0; c.vx *= 0.6; c.vz *= 0.6; c.spin *= 0.5; }
        m.rotation.y += c.spin * dt; m.rotation.z += c.spin * 0.5 * dt * (c.vy ? 1 : 0);
        if (c.wreck > 2.6) { const s = Math.max(0, 1 - (c.wreck - 2.6) * 2.5); m.scale.setScalar(s); if (!s) c.gone = true; }
        continue;
      }
      const front = c.d - c.len / 2, vmax = c.vip ? 7.5 : hurry > 0 ? 19 : 13;
      if (!c.committed && front < STOP + 0.1) c.committed = true;
      let limit = Infinity;
      if (!c.committed) {
        const room = front - STOP, brake = (c.v * c.v) / 44;
        if (!open[c.from] || halt) { if (room >= brake - 0.15) limit = room - 0.25; else c.committed = true; }
      }
      for (const o of this.cars) if (o !== c && o.from === c.from && !o.wreck && o.d < c.d) limit = Math.min(limit, c.d - o.d - (c.len + o.len) / 2 - 0.8);
      let want = Math.min(vmax, limit === Infinity ? vmax : Math.sqrt(Math.max(0, 2 * 13 * limit)));
      if (halt && c.committed && c.d > -STOP) want = 0;
      const old = c.v; c.v += THREE.MathUtils.clamp(want - c.v, -30 * dt, 10 * dt); if (old > 8 && c.v < old - 0.3 && !c.sq && c.committed && halt) { c.sq = true; ev.screech?.(); }
      c.d -= c.v * dt; this.place(c);
      c.mesh.body.rotation.x = THREE.MathUtils.clamp((old - c.v) / Math.max(dt, 0.004) * 0.004, -0.05, 0.09) * -1;
      c.mesh.body.position.y = Math.sin(c.t * 34) * 0.012;
      const stuck = c.v < 0.6 && c.d > -STOP; c.stuck = stuck;
      if (stuck) { c.wait += dt; c.honk -= dt; if (c.wait > 6.5 && c.honk <= 0 && !c.vip) { c.honk = 2.2 + Math.random() * 1.6; ev.honk?.(c); } } else if (c.v > 3) c.wait = Math.max(0, c.wait - dt * 3);
      if (!c.out && c.d < -STOP) { c.out = true; ev.through?.(c); }
      if (c.d < -END) c.gone = true;
    }
    const live = this.cars.filter(c => !c.wreck && Math.abs(c.d) < 12);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j]; if (a.from % 2 === b.from % 2) continue;
      const ax = a.from % 2 ? a.len : a.wid, az = a.from % 2 ? a.wid : a.len, bx = b.from % 2 ? b.len : b.wid, bz = b.from % 2 ? b.wid : b.len;
      if (Math.abs(a.x - b.x) < (ax + bx) / 2 - 0.1 && Math.abs(a.z - b.z) < (az + bz) / 2 - 0.1) {
        for (const [c, o] of [[a, b], [b, a]]) { const [mx, mz] = MOVE[c.from], [ox, oz] = MOVE[o.from]; c.vx = mx * c.v * 0.3 + ox * o.v * 0.6; c.vz = mz * c.v * 0.3 + oz * o.v * 0.6; }
        for (const c of [a, b]) { c.wreck = 0.01; c.vy = 6 + Math.random() * 3; c.spin = (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 4); }
        const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; for (let k = 0; k < 9; k++) this.puff(x, 0.8, z, 0.8 + Math.random()); ev.crash?.(x, z, a, b);
      }
    }
    for (const p of this.puffs) { p.life -= dt * 0.9; p.position.x += p.vel[0] * dt; p.position.y += p.vel[1] * dt; p.position.z += p.vel[2] * dt; p.scale.setScalar(p.s * (2 - p.life)); p.material.opacity = Math.max(0, p.life * 0.85); }
    this.puffs = this.puffs.filter(p => p.life > 0 || (this.scene.remove(p), false));
    this.cars = this.cars.filter(c => !c.gone || (this.scene.remove(c.mesh), false));
  }
}
