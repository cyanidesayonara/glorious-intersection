// Intersection set pieces: statue head maintenance scaffolding/crane and Endless Rush Hour festival dressing.
import * as THREE from 'three';
import { NAMES } from '../data/names';
import type { Setpiece } from '../sim/shift';
import { HALF } from './city';
import { board } from './materials';
import { cone } from './props';
import { Troupe } from './troupe';
import { live, weld } from './weld';

/** World position of the crane hook where the Marshal's detached bronze head hangs on Maintenance Day. */
export const CRANE_HEAD = new THREE.Vector3(14.5, 27.0, -56);
/** World position of the Exchange Visitor's podium top, clear of all four traffic lanes and crosswalks. */
export const RIVAL_POS = new THREE.Vector3(6.2, 0.58, -8.6);
const CRANE_TOP = new THREE.Vector3(14.5, 47.5, -56);

export class Setpieces {
  readonly root = new THREE.Group();
  private maint = new THREE.Group();
  private fest = new THREE.Group();
  private exch = new THREE.Group();
  private par = new THREE.Group();
  private round = new THREE.Group();
  private dry = new THREE.Group();
  readonly troupe = new Troupe();
  private cable: THREE.Mesh;
  private flames: THREE.Mesh[] = [];
  private mode: Setpiece = 'none';

  constructor() {
    const steel = new THREE.MeshStandardMaterial({ color: 0x5c6266, metalness: 0.7, roughness: 0.45 });
    const yellow = new THREE.MeshStandardMaterial({ color: 0xe2a820, roughness: 0.45, metalness: 0.2 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x9b7448, roughness: 0.85 });
    const crimson = new THREE.MeshStandardMaterial({ color: 0xb22a44, roughness: 0.75, side: THREE.DoubleSide });
    const carpetMat = new THREE.MeshStandardMaterial({ color: 0x9c1c34, roughness: 0.92 });
    const emerald = new THREE.MeshStandardMaterial({ color: 0x265c44, roughness: 0.65, side: THREE.DoubleSide });
    const shrub = new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.85 });
    const rotaryBlue = new THREE.MeshStandardMaterial({ color: 0x1e5688, roughness: 0.55 });
    const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x4b7488, roughness: 0.08, metalness: 0.15, clearcoat: 1 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xe6b83c, roughness: 0.35, metalness: 0.85, side: THREE.DoubleSide });
    const marble = new THREE.MeshStandardMaterial({ color: 0xeae5db, roughness: 0.35 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xf1eee6, roughness: 0.75, side: THREE.DoubleSide });
    const white = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.5 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xe8541c, roughness: 0.5 });
    const flameMat = new THREE.MeshStandardMaterial({ color: 0xffd060, emissive: 0xff8818, emissiveIntensity: 3.5, roughness: 0.3 });
    const add = (to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, ry = 0) => {
      const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; to.add(o); return o;
    };
    const fit = (g: CanvasRenderingContext2D, text: string, family: string, start: number, maxW: number) => {
      let s = start; g.font = `${family.replace('{s}', String(s))}`;
      while (g.measureText(text).width > maxW && s > 8) { s -= 1; g.font = `${family.replace('{s}', String(s))}`; }
    };
    const mats = [crimson, gold, cream];
    const grandstand = (to: THREE.Object3D, x: number, z: number, ry: number) => {
      const stand = new THREE.Group(); stand.position.set(x, 0.22, z); stand.rotation.y = ry;
      for (let t = 0; t < 3; t++) {
        add(stand, new THREE.BoxGeometry(8.5, 0.65, 1.2), wood, 0, 0.35 + t * 0.65, -t * 1.15);
        for (let j = -3; j <= 3; j += 2) {
          add(stand, new THREE.BoxGeometry(0.6, 1.15, 0.12), mats[(j + t + 9) % 3]!, j * 1.05, 1.15 + t * 0.65, -t * 1.15);
          add(stand, new THREE.SphereGeometry(0.22, 10, 8), cream, j * 1.05, 1.9 + t * 0.65, -t * 1.15);
        }
      }
      add(stand, new THREE.BoxGeometry(8.6, 0.7, 0.1), crimson, 0, 0.9, 0.65);
      to.add(stand);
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
    const mSign = board(17.5, 3.8, (g, w, h) => {
      g.fillStyle = '#b22a44'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffc800'; g.lineWidth = h * 0.06; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
      g.fillStyle = '#f1eee6'; g.textAlign = 'center';
      fit(g, 'HEAD OUT FOR POLISHING', '400 {s}px "Bowlby One", Impact, sans-serif', h * 0.3, w * 0.88);
      g.fillText('HEAD OUT FOR POLISHING', w / 2, h * 0.46);
      fit(g, 'PLEASE ACT WATCHED ANYWAY', '700 {s}px "Archivo Variable", Arial', h * 0.2, w * 0.88);
      g.fillText('PLEASE ACT WATCHED ANYWAY', w / 2, h * 0.78);
    }, { px: 48 });
    mSign.position.set(0, 26.8, -64.9); M.add(mSign);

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
    const fSign = board(27.6, 3.2, (g, w, h) => {
      g.fillStyle = '#ffc800'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b22a44'; g.lineWidth = h * 0.08; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
      g.fillStyle = '#2b2a2d'; g.textAlign = 'center';
      fit(g, 'ENDLESS RUSH HOUR (14 CARS)', '400 {s}px "Bowlby One", Impact, sans-serif', h * 0.5, w * 0.88);
      g.fillText('ENDLESS RUSH HOUR (14 CARS)', w / 2, h * 0.68);
    }, { px: 44 });
    fSign.position.set(0, 15.45, -61.1); F.add(fSign);

    const flagGeo = new THREE.ConeGeometry(0.32, 0.72, 3); flagGeo.rotateX(Math.PI);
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
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      for (let i = 0; i < 3; i++) { const c = cone(); c.scale.setScalar(0.011); c.position.set(sx * (14.4 + i * 2.2), 0.22, sz * 14.2); F.add(c); }
      const bar = new THREE.Group(); bar.position.set(sx * 14.3, 0.22, sz * 15.8); bar.rotation.y = (sx * sz > 0 ? -1 : 1) * Math.PI / 4;
      add(bar, new THREE.BoxGeometry(2.6, 0.32, 0.12), orange, 0, 0.85, 0);
      add(bar, new THREE.BoxGeometry(0.6, 0.34, 0.14), white, -0.65, 0.85, 0);
      add(bar, new THREE.BoxGeometry(0.6, 0.34, 0.14), white, 0.65, 0.85, 0);
      for (const lx of [-1.05, 1.05]) add(bar, new THREE.BoxGeometry(0.1, 1.05, 0.55), steel, lx, 0.52, 0);
      F.add(bar);
    }
    grandstand(F, -20.5, -21.5, Math.PI / 4);
    weld(F); F.visible = false; this.root.add(F);

    // --- Exchange Program: gleaming marble-and-brass visiting podium for Sciatica No. 1 and emerald welcome banners. ---
    const E = this.exch;
    const rx = RIVAL_POS.x, rz = RIVAL_POS.z;
    for (const [rad, h, y] of [[1.45, 0.18, 0.09], [1.15, 0.2, 0.28], [0.9, 0.2, 0.48]] as const) {
      add(E, new THREE.CylinderGeometry(rad, rad + 0.04, h, 36), marble, rx, y, rz);
      const ring = new THREE.TorusGeometry(rad, 0.035, 8, 48); ring.rotateX(Math.PI / 2);
      add(E, ring, gold, rx, y + h / 2, rz);
    }
    const ePlacard = board(2.4, 0.72, (g, w, h) => {
      g.fillStyle = '#265c44'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e6b83c'; g.lineWidth = h * 0.1; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
      g.fillStyle = '#f1eee6'; g.textAlign = 'center';
      fit(g, `${NAMES.neighbor.toUpperCase()} No. 1`, '400 {s}px "Bowlby One", Impact, sans-serif', h * 0.42, w * 0.86);
      g.fillText(`${NAMES.neighbor.toUpperCase()} No. 1`, w / 2, h * 0.48);
      fit(g, 'EXCHANGE VISITOR', '700 {s}px "Archivo Variable", Arial', h * 0.26, w * 0.86);
      g.fillText('EXCHANGE VISITOR', w / 2, h * 0.82);
    }, { px: 180 });
    ePlacard.position.set(rx, 0.36, rz + 1.48); E.add(ePlacard);
    const eArch = board(27.6, 3.2, (g, w, h) => {
      g.fillStyle = '#265c44'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e6b83c'; g.lineWidth = h * 0.08; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
      g.fillStyle = '#f1eee6'; g.textAlign = 'center';
      const msg = `WELCOME ${NAMES.neighbor.toUpperCase()} — PLEASE DO NOT STAY`;
      fit(g, msg, '400 {s}px "Bowlby One", Impact, sans-serif', h * 0.46, w * 0.88);
      g.fillText(msg, w / 2, h * 0.68);
    }, { px: 44 });
    eArch.position.set(0, 15.45, -61.1); E.add(eArch);
    for (const sx of [-1, 1]) for (const sz of [-18, -32]) {
      add(E, new THREE.CylinderGeometry(0.06, 0.08, 6.2, 10), gold, sx * 13.8, 3.3, sz);
      add(E, new THREE.BoxGeometry(0.08, 2.2, 1.3), emerald, sx * 13.8, 5.2, sz + 0.65);
    }
    weld(E); E.visible = false; this.root.add(E);

    // --- Grand Parade: crimson state carpets, corner brass obelisk braziers, dual grandstands, and parade arch banner. ---
    const P = this.par;
    const pSign = board(27.6, 3.2, (g, w, h) => {
      g.fillStyle = '#b22a44'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e6b83c'; g.lineWidth = h * 0.08; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
      g.fillStyle = '#f1eee6'; g.textAlign = 'center';
      fit(g, 'GRAND PARADE OF STILLNESS', '400 {s}px "Bowlby One", Impact, sans-serif', h * 0.5, w * 0.88);
      g.fillText('GRAND PARADE OF STILLNESS', w / 2, h * 0.68);
    }, { px: 44 });
    pSign.position.set(0, 15.45, -61.1); P.add(pSign);
    for (const z of [-3.35, 3.35]) {
      const strip = add(P, new THREE.BoxGeometry(120, 0.03, 2.25), carpetMat, 0, 0.015, z); strip.castShadow = false;
      for (const dz of [-1.05, 1.05]) { const trim = add(P, new THREE.BoxGeometry(120, 0.034, 0.14), gold, 0, 0.017, z + dz); trim.castShadow = false; }
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const ox = sx * 14.4, oz = sz * 14.4;
      add(P, new THREE.BoxGeometry(1.6, 0.7, 1.6), marble, ox, 0.57, oz);
      add(P, new THREE.CylinderGeometry(0.45, 0.65, 3.6, 4), marble, ox, 2.7, oz, Math.PI / 4);
      add(P, new THREE.CylinderGeometry(0.7, 0.45, 0.55, 16), gold, ox, 4.75, oz);
      const fl = live(add(P, new THREE.ConeGeometry(0.38, 1.05, 10), flameMat, ox, 5.45, oz));
      fl.castShadow = false; this.flames.push(fl);
      for (let i = 0; i < 4; i++) {
        const px = sx * (16.5 + i * 4.5);
        add(P, new THREE.CylinderGeometry(0.05, 0.06, 1.05, 10), gold, px, 0.74, sz * 13.4);
        add(P, new THREE.SphereGeometry(0.11, 10, 8), gold, px, 1.3, sz * 13.4);
      }
    }
    grandstand(P, -20.5, -21.5, Math.PI / 4);
    grandstand(P, 20.5, -21.5, -Math.PI / 4);
    weld(P); P.visible = false; this.root.add(P);

    // --- Roundabout of Progress: painted rotary ring, corner boxwood planters, blue rotary signs and arch banner. ---
    const R = this.round;
    const rArch = board(27.6, 3.2, (g, w, h) => {
      g.fillStyle = '#1e5688'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f1eee6'; g.lineWidth = h * 0.08; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
      g.fillStyle = '#f1eee6'; g.textAlign = 'center';
      fit(g, 'ROUNDABOUT OF PROGRESS — KEEP GOING ROUND', '400 {s}px "Bowlby One", Impact, sans-serif', h * 0.44, w * 0.9);
      g.fillText('ROUNDABOUT OF PROGRESS — KEEP GOING ROUND', w / 2, h * 0.68);
    }, { px: 44 });
    rArch.position.set(0, 15.45, -61.1); R.add(rArch);
    const ringGeo = new THREE.RingGeometry(5.6, 6.25, 48); ringGeo.rotateX(-Math.PI / 2);
    add(R, ringGeo, white, 0, 0.018, 0).castShadow = false;
    const arrowGeo = new THREE.ConeGeometry(0.45, 1.1, 3); arrowGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      add(R, arrowGeo, yellow, Math.cos(a) * 5.92, 0.025, Math.sin(a) * 5.92, -a).castShadow = false;
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = sx * 14.8, pz = sz * 14.8;
      add(R, new THREE.CylinderGeometry(1.1, 1.25, 0.8, 12), marble, px, 0.62, pz);
      add(R, new THREE.DodecahedronGeometry(0.85, 1), shrub, px, 1.38, pz);
      add(R, new THREE.CylinderGeometry(0.06, 0.06, 2.8, 10), steel, sx * 14.2, 1.6, sz * 17.2);
      const disc = add(R, new THREE.CylinderGeometry(0.68, 0.68, 0.08, 24), rotaryBlue, sx * 14.2, 2.85, sz * 17.2);
      disc.rotation.x = Math.PI / 2;
      const inner = add(R, new THREE.TorusGeometry(0.38, 0.065, 8, 24), white, sx * 14.2, 2.85, sz * 17.2 + (sz < 0 ? 0.05 : -0.05));
      inner.castShadow = false;
    }
    weld(R); R.visible = false; this.root.add(R);

    // --- Official Drought: sunny yellow cartoon-sun arch banner and overflowing rationing rain barrels in pouring rain. ---
    const D = this.dry;
    const dArch = board(27.6, 3.2, (g, w, h) => {
      g.fillStyle = '#ffc800'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b22a44'; g.lineWidth = h * 0.08; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
      for (const cx of [w * 0.09, w * 0.91]) {
        g.fillStyle = '#e8541c'; g.beginPath(); g.arc(cx, h * 0.5, h * 0.24, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#e8541c'; g.lineWidth = h * 0.04;
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * h * 0.3, h * 0.5 + Math.sin(a) * h * 0.3); g.lineTo(cx + Math.cos(a) * h * 0.38, h * 0.5 + Math.sin(a) * h * 0.38); g.stroke(); }
      }
      g.fillStyle = '#2b2a2d'; g.textAlign = 'center';
      fit(g, 'OFFICIAL DROUGHT — DAY 412', '400 {s}px "Bowlby One", Impact, sans-serif', h * 0.5, w * 0.72);
      g.fillText('OFFICIAL DROUGHT — DAY 412', w / 2, h * 0.68);
    }, { px: 44 });
    dArch.position.set(0, 15.45, -61.1); D.add(dArch);
    const notices = [['DO NOT COLLECT', 'SKY WATER'], ['SUNSHINE', 'QUOTA MET']];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const bx = sx * 14.5, bz = sz * 15.2;
      add(D, new THREE.CylinderGeometry(0.55, 0.52, 1.25, 18), steel, bx, 0.85, bz);
      add(D, new THREE.CylinderGeometry(0.5, 0.5, 0.04, 18), waterMat, bx, 1.46, bz);
      const label = notices[(sx > 0 ? 1 : 0) ^ (sz > 0 ? 1 : 0)]!;
      const ns = board(3.4, 1.7, (g, w, h) => {
        g.fillStyle = '#ffc800'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b2a2d'; g.lineWidth = h * 0.08; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
        g.fillStyle = '#2b2a2d'; g.textAlign = 'center';
        label.forEach((line, i) => { fit(g, line, '800 {s}px "Archivo Variable", Arial', h * 0.34, w * 0.86); g.fillText(line, w / 2, h * (0.44 + i * 0.36)); });
      }, { px: 120, double: true });
      // Fastened to the road side of the lamp post (17.5 out, see city.ts). Behind it, the post hides the words.
      ns.position.set(sx * (HALF + 1.6), 3.1, sz * 17.2); if (sz > 0) ns.rotation.y = Math.PI; D.add(ns);
    }
    weld(D); D.visible = false; this.root.add(D, this.troupe.root);
  }

  set(mode: Setpiece) {
    if (mode === this.mode) return; this.mode = mode;
    this.maint.visible = mode === 'maintenance';
    this.fest.visible = mode === 'festival';
    this.exch.visible = mode === 'exchange';
    this.par.visible = mode === 'parade';
    this.round.visible = mode === 'roundabout';
    this.dry.visible = mode === 'drought'; this.troupe.root.visible = mode === 'rest'; if (mode === 'rest') this.troupe.reset();
  }

  update(t: number) {
    if (this.mode === 'maintenance') this.cable.position.x = CRANE_TOP.x + Math.sin(t * 1.1) * 0.35;
    if (this.mode === 'parade') this.flames.forEach((f, i) => f.scale.set(1 + Math.sin(t * 17 + i) * 0.1, 1 + Math.sin(t * 23 + i * 2) * 0.22, 1 + Math.cos(t * 19 + i) * 0.1));
  }
}
