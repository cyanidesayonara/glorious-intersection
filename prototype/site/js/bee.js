// The only thing in the country that does what it wants.
import * as THREE from 'three';
const v = () => new THREE.Vector3();

export class Bee {
  constructor(scene) {
    const g = this.mesh = new THREE.Group(), yellow = new THREE.MeshLambertMaterial({ color: 0xffc800, emissive: 0x7a5c00 }), ink = new THREE.MeshLambertMaterial({ color: 0x2b2a2d });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), yellow); b.scale.z = 1.45; g.add(b);
    for (const z of [-0.02, 0.05]) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.069, 0.014, 6, 16), ink); s.position.z = z; g.add(s); }
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), ink); h.position.z = -0.115; g.add(h);
    const st = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.06, 6), ink); st.rotation.x = Math.PI / 2; st.position.z = 0.13; g.add(st);
    const wm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, side: THREE.DoubleSide });
    this.wings = [-1, 1].map(s => { const w = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12), wm); w.scale.set(1.3, 0.75, 1); w.position.set(s * 0.075, 0.075, 0.01); w.rotation.x = -Math.PI / 2; g.add(w); w.s = s; return w; });
    g.scale.setScalar(1.25); scene.add(g);
    this.state = 'gone'; this.anger = 0; this.timer = 0; this.t = 0; this.pos = g.position; this.last = v(); this.tmp = v(); g.visible = false;
  }
  arrive() { if (this.state !== 'gone') return; this.pos.set(7, 6, -7); this.set('orbit', 2.5 + Math.random() * 1.5); this.mesh.visible = true; }
  leave() { if (this.state !== 'gone') this.set('exit', 3); }
  set(s, t) { this.state = s; this.timer = t; if (s !== 'land') this.anger = 0; }
  get near() { return ['orbit', 'dive', 'land'].includes(this.state); }

  update(dt, who, ctx, ev) {
    if (this.state === 'gone') return;
    this.t += dt; this.timer -= dt; this.last.copy(this.pos); const t = this.t, head = who.head.getWorldPosition(this.tmp).clone(); head.y += 0.4;
    const fly = (target, k) => this.pos.lerp(target, 1 - Math.exp(-dt * k));
    if (this.state === 'orbit') {
      fly(head.clone().add(new THREE.Vector3(Math.sin(t * 2.1) * 1.15 + Math.sin(t * 5.3) * 0.25, 0.25 + Math.sin(t * 3.1) * 0.45, Math.cos(t * 1.7) * 1.1)), 4);
      if (this.timer <= 0) { this.spot = ctx.spots[Math.floor(Math.random() * ctx.spots.length)]; this.set('dive', 1.2); }
    } else if (this.state === 'dive') {
      const s = who.site(this.spot, v()); fly(s, 6); if (this.pos.distanceTo(s) < 0.09 || this.timer <= 0) { this.set('land', ctx.stay); ev.land?.(this.spot); }
    } else if (this.state === 'land') {
      who.site(this.spot, this.pos); this.pos.x += Math.sin(t * 1.3) * 0.025;
      // It tolerates slow corrections. It does not tolerate flicks.
      this.anger = Math.max(0, this.anger + (ctx.motion > 1.5 ? Math.min(6, ctx.motion - 1.5) * 1.1 : -0.3) * dt);
      if (this.anger >= 1) { this.set('flee', ctx.rest); ev.sting?.(this.spot); } else if (this.timer <= 0) this.set('orbit', 2 + Math.random() * 2);
    } else if (this.state === 'flee') {
      fly(new THREE.Vector3(Math.sin(t * 6) * 6, 7, -6 + Math.cos(t * 5) * 3), 2.2); if (this.timer <= 0) this.set('orbit', 2);
    } else if (this.state === 'exit') { fly(new THREE.Vector3(30, 16, -30), 1.1); if (this.timer <= 0) { this.state = 'gone'; this.mesh.visible = false; } }
    const d = this.pos.clone().sub(this.last);
    if (this.state === 'land') { this.mesh.rotation.set(0.35, who.yaw + Math.sin(t * 1.7) * 0.7, 0); } else if (d.lengthSq() > 1e-7) this.mesh.rotation.set(0, Math.atan2(-d.x, -d.z), Math.sin(t * 8) * 0.25);
    const buzz = this.state === 'land' ? 0.25 + this.anger : 1;
    this.wings.forEach(w => { w.rotation.y = w.s * Math.sin(t * 75) * 0.7 * Math.min(1, buzz); });
  }
  swat(rest) { if (!this.near) return false; this.set('flee', rest); return true; }
}
