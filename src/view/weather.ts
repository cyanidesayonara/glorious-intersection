// Lightweight 3D rain for The Official Drought: 900 slanted streaks updated on one flat Float32Array with zero per-frame allocations.
import * as THREE from 'three';

const COUNT = 900, BOX_XZ = 46, BOX_Y = 22, STREAK = 0.78, WIND_X = -1.6;

export class Rain {
  readonly mesh: THREE.LineSegments;
  private pos = new Float32Array(COUNT * 6);
  private vel = new Float32Array(COUNT);
  private geo = new THREE.BufferGeometry();
  private mat = new THREE.LineBasicMaterial({ color: 0xd9e4ec, transparent: true, opacity: 0, depthWrite: false });

  constructor() {
    let s = 7331;
    const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < COUNT; i++) {
      const x = (rand() - 0.5) * BOX_XZ, y = rand() * BOX_Y, z = (rand() - 0.5) * BOX_XZ - 6;
      this.vel[i] = 17 + rand() * 8;
      this.write(i, x, y, z);
    }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.mesh = new THREE.LineSegments(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  private write(i: number, x: number, y: number, z: number) {
    const o = i * 6;
    this.pos[o] = x; this.pos[o + 1] = y; this.pos[o + 2] = z;
    this.pos[o + 3] = x + WIND_X * 0.045; this.pos[o + 4] = y + STREAK; this.pos[o + 5] = z;
  }

  update(dt: number, amount: number) {
    this.mesh.visible = amount > 0.02;
    if (!this.mesh.visible) return;
    this.mat.opacity = Math.min(0.62, amount * 0.58);
    const p = this.pos, v = this.vel, half = BOX_XZ / 2;
    for (let i = 0; i < COUNT; i++) {
      const o = i * 6, speed = v[i]!;
      let x = p[o]! + WIND_X * dt, y = p[o + 1]! - speed * dt, z = p[o + 2]!;
      if (y < 0) { y += BOX_Y; x += (i % 7 - 3) * 0.7; }
      if (x < -half) x += BOX_XZ; else if (x > half) x -= BOX_XZ;
      p[o] = x; p[o + 1] = y; p[o + 2] = z;
      p[o + 3] = x + WIND_X * 0.045; p[o + 4] = y + STREAK; p[o + 5] = z;
    }
    (this.geo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }
}
