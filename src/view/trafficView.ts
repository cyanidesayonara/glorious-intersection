// Draws whatever the traffic simulation says is on the road.
import * as THREE from 'three';
import { LANE, type Car } from '../sim/traffic';
import { patchBeam } from './beam';
import type { MarshalAssets } from './marshal';
import { buildVehicle, type Vehicle } from './vehicles';

export class TrafficView {
  private live = new Map<number, Vehicle>(); private spare = new Map<string, Vehicle[]>(); private puffs: { m: THREE.Mesh; v: THREE.Vector3; life: number; s: number }[] = []; private puffG = new THREE.IcosahedronGeometry(0.5, 2); private puffM = new THREE.MeshStandardMaterial({ color: 0xe5e2dc, transparent: true, opacity: 0.8, roughness: 1 });
  constructor(private scene: THREE.Scene, private marshal?: MarshalAssets) {}
  private pool = patchBeam();
  /** How strongly headlamps light the road. */
  set night(n: number) { this.pool.uniforms.uA!.value = 0.05 + n * 0.95; }
  private make(t: Car['type']) { const v = buildVehicle(t, t === 'marshal' ? this.marshal : undefined), p = new THREE.Mesh(this.poolG, this.pool); p.position.set(0, 0.03, -1.4); p.renderOrder = 2; v.add(p); return v; }
  private poolG = new THREE.PlaneGeometry(9, 20).rotateX(-Math.PI / 2).translate(0, 0, -10);
  update(cars: readonly Car[], dt: number) {
    const seen = new Set<number>();
    for (const c of cars) {
      seen.add(c.id); let v = this.live.get(c.id); if (!v) { v = this.spare.get(c.type)?.pop() ?? this.make(c.type); this.live.set(c.id, v); v.visible = true; v.scale.setScalar(1); this.scene.add(v); }
      v.position.set(c.x, c.y, c.z); v.rotation.set(0, c.yaw, c.roll, 'YXZ'); v.body.rotation.x = -c.pitch; v.body.position.y = Math.sin(c.t * 34) * 0.006; for (const w of v.wheels) w.rotation.x -= c.v * dt / 0.33; if (c.wreck > 2.6) v.scale.setScalar(Math.max(0.001, 1 - (c.wreck - 2.6) * 2)); if (v.driver) v.driver.rotation.z = Math.sin(c.t * 4.2) * 0.12;
    }
    for (const [id, v] of this.live) if (!seen.has(id)) { this.live.delete(id); v.visible = false; const k = v.name.split(' ')[0]!; if (!this.spare.has(k)) this.spare.set(k, []); this.spare.get(k)!.push(v); }
    for (const p of this.puffs) { p.life -= dt * 0.8; p.m.position.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - dt * 1.2); p.m.scale.setScalar(p.s * (2.2 - p.life * 1.2)); (p.m.material as THREE.MeshStandardMaterial).opacity = Math.max(0, p.life * 0.8); if (p.life <= 0) { this.scene.remove(p.m); (p.m.material as THREE.Material).dispose(); } } this.puffs = this.puffs.filter(p => p.life > 0);
  }
  puff(x: number, y: number, z: number, n = 10, s = 1) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(this.puffG, this.puffM.clone()); m.position.set(x, y, z); this.scene.add(m); this.puffs.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 5, 1 + Math.random() * 3, (Math.random() - 0.5) * 5), life: 1, s: s * (0.6 + Math.random()) }); } }
  /** Builds one of each in advance so the first tank does not cause a pause, nor the first puff of dust. */
  warm() { const dust = new THREE.Mesh(this.puffG, this.puffM); dust.visible = false; dust.position.set(LANE, 0, -300); this.scene.add(dust); for (const [t, n] of [['car', 5], ['limo', 4], ['tank', 4], ['marshal', 1], ['float', 1], ['bus', 2]] as const) this.spare.set(t, Array.from({ length: n }, () => { const v = this.make(t); v.visible = false; v.position.set(LANE, 0, -300); this.scene.add(v); return v; })); }
  get tint() { return this.puffM.color; }
}
