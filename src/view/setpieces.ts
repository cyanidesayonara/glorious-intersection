// Intersection set pieces: statue head maintenance scaffolding/crane and Endless Rush Hour festival dressing.
import * as THREE from 'three';
import type { Setpiece } from '../sim/shift';
import { board } from './materials';
import { cone } from './props';
import { live, weld } from './weld';

/** World position of the crane hook where the Marshal's detached bronze head hangs on Maintenance Day. */
export const CRANE_HEAD = new THREE.Vector3(14.5, 27.0, -56);
const CRANE_TOP = new THREE.Vector3(14.5, 47.5, -56);

export class Setpieces {
  readonly root = new THREE.Group();
  private maint = new THREE.Group();
  private fest = new THREE.Group();
  private cable: THREE.Mesh;
  private mode: Setpiece = 'none';

  constructor() {
    const steel = new THREE.MeshStandardMaterial({ color: 0x5c6266, metalness: 0.7, roughness: 0.45 });
    const yellow = new THREE.MeshStandardMaterial({ color: 0xe2a820, roughness: 0.45, metalness: 0.2 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x9b7448, roughness: 0.85 });
    const crimson = new THREE.MeshStandardMaterial({ color: 0xb22a44, roughness: 0.75, side: THREE.DoubleSide });
    const gold = new THREE.MeshStandardMaterial({ color: 0xe6b83c, roughness: 0.55, side: THREE.DoubleSide });
    const cream = new THREE.MeshStandardMaterial({ color: 0xf1eee6, roughness: 0.75, side: THREE.DoubleSide });
    const white = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.5 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xe8541c, roughness: 0.5 });
    const add = (to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, ry = 0) => {
      const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; to.add(o); return o;
    };

    // --- Maintenance Day: scaffolding around the headless statue, a traffic cone on its neck, and a crane holding the head. ---
    const M = this.maint;
    for (const sx of [-5.2, 5.2]) for (const sz of [-65.5, -74.5]) add(M, new THREE.CylinderGeometry(0.18, 0.18, 22, 10), steel, sx, 28.5, sz);
    for (const y of [23.5, 29.5, 35.5]) {
      add(M, new THREE.BoxGeometry(11.2, 0.28, 1.8), wood, 0, y, -65.8);
      add(M, new THREE.BoxGeometry(11.2, 0.22, 0.22), steel, 0, y + 1.1, -65.2);
      for (const sx of [-5.2, 5.2]) add(M, new THREE.BoxGeometry(0.22, 0.22, 9.2), steel, sx, y, -70);
    }
    const neckCone = cone(); neckCone.scale.setScalar(0.042); neckCone.position.set(0, 36.8, -70.4); M.add(neckCone);
    const fit = (g: CanvasRenderingContext2D, text: string, family: string, start: number, maxW: number) => {
      let s = start; g.font = `${family.replace('{s}', String(s))}`;
      while (g.measureText(text).width > maxW && s > 8) { s -= 1; g.font = `${family.replace('{s}', String(s))}`; }
    };
    const mSign = board(17.5, 3.8, (g, w, h) => {
      g.fillStyle = '#b22a44'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffc800'; g.lineWidth = h * 0.06; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
      g.fillStyle = '#f1eee6'; g.textAlign = 'center';
      fit(g, 'HEAD OUT FOR POLISHING', '400 {s}px "Bowlby One", Impact, sans-serif', h * 0.3, w * 0.88);
      g.fillText('HEAD OUT FOR POLISHING', w / 2, h * 0.46);
      fit(g, 'PLEASE ACT WATCHED ANYWAY', '700 {s}px "Archivo Variable", Arial', h * 0.2, w * 0.88);
      g.fillText('PLEASE ACT WATCHED ANYWAY', w / 2, h * 0.78);
    }, { px: 48 });
    mSign.position.set(0, 26.8, -64.9); M.add(mSign);

    // Crane tower, jib, counterweight and live hoist cable suspending the bronze head.
    for (const dx of [-1.2, 1.2]) for (const dz of [-1.2, 1.2]) add(M, new THREE.CylinderGeometry(0.22, 0.24, 48, 8), yellow, 24.5 + dx, 24, -64 + dz);
    for (let y = 6; y <= 46; y += 6) add(M, new THREE.BoxGeometry(2.6, 0.28, 2.6), yellow, 24.5, y, -64);
    const jibDir = new THREE.Vector3(CRANE_TOP.x - 24.5, 0, CRANE_TOP.z - (-64));
    const jibLen = jibDir.length() + 10, jibYaw = Math.atan2(jibDir.x, jibDir.z);
    const jib = new THREE.Group(); jib.position.set(24.5, 48, -64); jib.rotation.y = jibYaw;
    add(jib, new THREE.BoxGeometry(1.6, 1.6, jibLen), yellow, 0, 0, jibDir.length() / 2 - 4);
    add(jib, new THREE.BoxGeometry(2.6, 2.2, 3.8), steel, 0, -0.4, -7.5);
    M.add(jib);
    const cableLen = CRANE_TOP.y - CRANE_HEAD.y;
    this.cable = live(add(M, new THREE.CylinderGeometry(0.14, 0.14, cableLen, 8), steel, CRANE_TOP.x, CRANE_HEAD.y + cableLen / 2, CRANE_TOP.z));
    weld(M); M.visible = false; this.root.add(M);

    // --- Endless Rush Hour: bunting garlands, roadworks barriers, cones, grandstand and festival arch banner. ---
    const F = this.fest;
    // Draped directly over the north arch slogan so it stays clear of the arch opening and HUD.
    const fSign = board(27.6, 3.2, (g, w, h) => {
      g.fillStyle = '#ffc800'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b22a44'; g.lineWidth = h * 0.08; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
      g.fillStyle = '#2b2a2d'; g.textAlign = 'center';
      fit(g, 'ENDLESS RUSH HOUR (14 CARS)', '400 {s}px "Bowlby One", Impact, sans-serif', h * 0.5, w * 0.88);
      g.fillText('ENDLESS RUSH HOUR (14 CARS)', w / 2, h * 0.68);
    }, { px: 44 });
    fSign.position.set(0, 15.45, -61.1); F.add(fSign);

    // Overhead bunting garlands strung between streetlamp poles around the four avenues.
    const flagGeo = new THREE.ConeGeometry(0.32, 0.72, 3); flagGeo.rotateX(Math.PI);
    const mats = [crimson, gold, cream];
    const spans: [number, number, number, number][] = [
      [-14.6, -17.5, 14.6, -17.5], [-14.6, -36.5, 14.6, -36.5],
      [-17.5, -14.6, -17.5, 14.6], [17.5, -14.6, 17.5, 14.6], [-14.6, 17.5, 14.6, 17.5],
    ];
    for (const [x0, z0, x1, z1] of spans) {
      const pts = Array.from({ length: 17 }, (_, i) => { const t = i / 16; return new THREE.Vector3(x0 + (x1 - x0) * t, 9.3 - Math.sin(t * Math.PI) * 1.1, z0 + (z1 - z0) * t); });
      add(F, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.035, 6), steel);
      for (let i = 1; i < 16; i++) {
        const p = pts[i]!, fl = add(F, flagGeo, mats[i % 3]!, p.x, p.y - 0.36, p.z, Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2);
        fl.castShadow = false;
      }
    }

    // Roadworks barriers and official cones along the four corners.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const c = cone(); c.scale.setScalar(0.011); c.position.set(sx * (14.4 + i * 2.2), 0.22, sz * 14.2); F.add(c);
      }
      const bar = new THREE.Group(); bar.position.set(sx * 14.3, 0.22, sz * 15.8); bar.rotation.y = (sx * sz > 0 ? -1 : 1) * Math.PI / 4;
      add(bar, new THREE.BoxGeometry(2.6, 0.32, 0.12), orange, 0, 0.85, 0);
      add(bar, new THREE.BoxGeometry(0.6, 0.34, 0.14), white, -0.65, 0.85, 0);
      add(bar, new THREE.BoxGeometry(0.6, 0.34, 0.14), white, 0.65, 0.85, 0);
      for (const lx of [-1.05, 1.05]) add(bar, new THREE.BoxGeometry(0.1, 1.05, 0.55), steel, lx, 0.52, 0);
      F.add(bar);
    }

    // Wooden spectator grandstand on the northwest corner.
    const stand = new THREE.Group(); stand.position.set(-20.5, 0.22, -21.5); stand.rotation.y = Math.PI / 4;
    for (let t = 0; t < 3; t++) {
      add(stand, new THREE.BoxGeometry(8.5, 0.65, 1.2), wood, 0, 0.35 + t * 0.65, -t * 1.15);
      for (let j = -3; j <= 3; j += 2) {
        add(stand, new THREE.BoxGeometry(0.6, 1.15, 0.12), mats[(j + t + 9) % 3]!, j * 1.05, 1.15 + t * 0.65, -t * 1.15);
        add(stand, new THREE.SphereGeometry(0.22, 10, 8), cream, j * 1.05, 1.9 + t * 0.65, -t * 1.15);
      }
    }
    add(stand, new THREE.BoxGeometry(8.6, 0.7, 0.1), crimson, 0, 0.9, 0.65);
    F.add(stand);

    weld(F); F.visible = false; this.root.add(F);
  }

  set(mode: Setpiece) {
    if (mode === this.mode) return; this.mode = mode;
    this.maint.visible = mode === 'maintenance';
    this.fest.visible = mode === 'festival';
  }

  update(t: number) {
    if (this.mode === 'maintenance') this.cable.position.x = CRANE_TOP.x + Math.sin(t * 1.1) * 0.35;
  }
}
