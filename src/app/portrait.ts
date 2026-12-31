// The family photograph, and its corrections.
import * as THREE from 'three';
import { HAIR, TONES, EYES, type Member, type Person, type Relative } from '../data/people';
import type { FaceData } from '../view/faceData';
import { Head, type HeadMaps } from '../view/head';
import { bytes } from '../view/fetching';
import { finer } from '../view/madam';
import { PEOPLE, type Stage } from '../view/stage';

export class Cast {
  constructor(private base: FaceData, private raw: Int16Array, private n: number, private scale: number) {}
  static async load(url: string, base: FaceData) { const b = await bytes(url), v = new DataView(b); return new Cast(base, new Int16Array(b, 12), v.getUint32(4, true), v.getFloat32(8, true)); }
  /** A face, or half of one and half of another. */
  make(a: number, b = a, k = 0, woman = false, neck = 0): FaceData { const L = this.n * 3, o = new Float32Array(L), A = a * L, B = b * L; for (let i = 0; i < L; i++) o[i] = (this.raw[A + i]! * (1 - k) + this.raw[B + i]! * k) * this.scale; return this.base.variant(o, woman ? finer : undefined, neck); }
}
const OVALS = [[345, 212, 1], [855, 212, 1], [235, 610, 0.95], [600, 610, 0.95], [965, 610, 0.95]] as const, RX = 142, RY = 158;

export class Album {
  private prints: HTMLCanvasElement[] = []; private key = '';
  constructor(private stage: Stage, private cast: Cast, private maps: HeadMaps, private hide: THREE.Object3D[]) {}
  /** Photographs everybody once. The screen is covered while this runs. */
  async shoot(p: Person, rel: readonly Relative[], progress: (i: number) => void) {
    const key = JSON.stringify(p); if (key === this.key) return; this.key = key; this.prints = [];
    for (const [i, r] of rel.entries()) { progress(i); await new Promise(f => setTimeout(f, 20)); this.prints.push(r.hat === 'goat' ? goat() : this.sit(p, r)); }
  }
  private sit(p: Person, r: Relative) {
    const data = this.cast.make(p.face, r.mix, 0.55, r.woman), head = new Head(data, this.maps, { tone: TONES[p.tone]!.value, iris: EYES[(p.iris + (r.role === 'Uncle' ? 1 : 0)) % EYES.length]!.value, hair: HAIR[p.hair]!.value, grey: r.grey, age: r.age, stubble: r.shave, woman: r.woman, hat: r.hat as 'scarf' | 'flat' | 'bobble', hatColor: r.hatColor }, { crown: 0, band: 0 });
    const g = new THREE.Group(); g.add(head.group); g.scale.setScalar(0.01); g.rotation.y = Math.PI; g.position.set(0, 60, 0); const coat = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, 1.5), new THREE.MeshStandardMaterial({ color: r.role === 'Cousin' ? 0x4b5a4a : r.role === 'Uncle' ? 0x3d3a38 : 0x6d4a52, roughness: 0.95 })); coat.scale.set(21, 15, 13); coat.position.set(0, data.head.landmarks[8]![1] - 20.5, -1); head.group.add(coat); g.traverse(o => { o.layers.enable(PEOPLE); if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; });
    const mood: Record<string, Record<string, number>> = { Grandmother: { mouthPress: 0.7, browDown: 0.5, eyeSquint: 0.6 }, Uncle: { mouthFrown: 0.8, browInnerUp_L: 0.9, browInnerUp_R: 0.4, mouthLeft: 0.4 }, Sister: { mouthSmile: 0.35, eyeWide: 0.2 }, Cousin: { eyeWide: 0.9, browOuterUp: 0.8, mouthPucker: 0.3 } }; head.pose(mood[r.role] ?? {}); head.gaze(0, 0);
    for (const o of this.hide) o.visible = false; this.stage.scene.add(g); g.updateMatrixWorld(true); const cam = new THREE.PerspectiveCamera(24, innerWidth / innerHeight, 0.05, 40), at = new THREE.Vector3(0, 60, 0), H = innerHeight, side = Math.min(innerWidth, H); cam.aspect = 1; cam.position.set(0.1, 60.01, -1.02); cam.lookAt(0, 59.995, 0); cam.updateProjectionMatrix(); const rect = { x: 0, y: 0, w: side, h: side }; this.stage.render({ cam, rect }, { cam, rect, at, yaw: 0 }, 'press');
    const c = document.createElement('canvas'); c.width = c.height = 420; const s = this.stage.renderer.domElement, k = s.width / innerWidth; c.getContext('2d')!.drawImage(s, 0, 0, side * k, side * k, 0, 0, 420, 420); this.stage.scene.remove(g); g.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); for (const o of this.hide) o.visible = true; return c;
  }
  draw(canvas: HTMLCanvasElement, rel: readonly Relative[], members: readonly Member[], fresh = -1) {
    const g = canvas.getContext('2d')!, W = canvas.width, H = canvas.height; g.fillStyle = '#5a3a24'; g.fillRect(0, 0, W, H); g.fillStyle = '#7a5232'; g.fillRect(10, 10, W - 20, H - 20); g.fillStyle = '#d9caa8'; g.fillRect(34, 34, W - 68, H - 68); g.textAlign = 'center';
    rel.forEach((r, i) => {
      const [x, y, k] = OVALS[i]!, m = members[i]!, rx = RX * k, ry = RY * k; g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = '#b59b72'; g.fill(); g.clip();
      if (m.status !== 'away') { const q = this.prints[i]; if (q) { g.drawImage(q, x - rx, y - ry, rx * 2, ry * 2); g.globalCompositeOperation = 'color'; g.fillStyle = '#a07a48'; g.globalAlpha = 0.55; g.fillRect(x - rx, y - ry, rx * 2, ry * 2); } } else airbrush(g, x, y, k, i); g.restore();
      g.lineWidth = 12; g.strokeStyle = i === fresh ? '#b22a44' : '#7a5a30'; g.beginPath(); g.ellipse(x, y, rx + 5, ry + 5, 0, 0, 7); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#d7a23c'; g.stroke();
      const name = m.status === 'away' ? 'Nobody' : r.name, sub = m.status === 'away' ? 'has always been a plant' : m.status === 'review' ? `${r.role}, being thought about` : `${r.role}, ${r.habit}`; g.font = '700 25px "Archivo Variable", Arial, sans-serif'; const w = Math.max(g.measureText(name).width, 150) + 26, ly = y + ry + 4; g.fillStyle = m.status === 'review' ? '#b22a44' : '#2b2a2d'; g.fillRect(x - w / 2, ly - 20, w, 36); g.fillStyle = '#fff'; g.fillText(name, x, ly + 8); g.fillStyle = '#4a3a26'; g.font = '600 19px "Archivo Variable", Arial, sans-serif'; const words = sub.split(' '), rows = ['']; for (const q of words) { if (g.measureText(`${rows[rows.length - 1]} ${q}`).width > 310) rows.push(q); else rows[rows.length - 1] = `${rows[rows.length - 1]} ${q}`.trim(); } if (k === 1 || rows.length) rows.slice(0, 2).forEach((q, j) => g.fillText(q, x, ly + 38 + j * 22));
    });
  }
}
/** A confident removal: smeared background, a plant, and one thing they missed. */
function airbrush(g: CanvasRenderingContext2D, x: number, y: number, k: number, i: number) {
  for (let n = 0; n < 60; n++) { const a = n * 2.4, d = (n / 60) * 150 * k; g.fillStyle = `rgba(${176 + (n % 5) * 8},${152 + (n % 5) * 7},${112 + (n % 5) * 6},.5)`; g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, 60 * k, 34 * k, a, 0, 7); g.fill(); }
  g.save(); g.translate(x, y + 60 * k); g.scale(k, k); g.fillStyle = '#8a4a2c'; g.beginPath(); g.moveTo(-46, 30); g.lineTo(46, 30); g.lineTo(34, 112); g.lineTo(-34, 112); g.fill(); g.fillStyle = '#a05a36'; g.fillRect(-52, 16, 104, 20); g.fillStyle = '#4c5e34'; for (let n = -4; n <= 4; n++) { g.save(); g.translate(0, 18); g.rotate(n * 0.3); g.beginPath(); g.ellipse(0, -78 + Math.abs(n) * 5, 13, 74, 0, 0, 7); g.fillStyle = n % 2 ? '#4c5e34' : '#62763f'; g.fill(); g.restore(); } g.restore();
  g.fillStyle = '#c99c78'; g.save(); g.translate(x + (i % 2 ? -1 : 1) * 104 * k, y + 104 * k); g.scale(k, k); g.beginPath(); g.ellipse(0, 0, 17, 13, 0.3, 0, 7); g.fill(); for (let n = 0; n < 4; n++) { g.beginPath(); g.ellipse(-14 + n * 9, -14, 4, 13, -0.2 + n * 0.12, 0, 7); g.fill(); } g.restore();
}
/** Deputy. No model of a goat was available, so Deputy sat for a painter. */
function goat() {
  const c = document.createElement('canvas'); c.width = c.height = 420; const g = c.getContext('2d')!, bg = g.createRadialGradient(210, 170, 20, 210, 210, 300); bg.addColorStop(0, '#b8a88c'); bg.addColorStop(1, '#6d6048'); g.fillStyle = bg; g.fillRect(0, 0, 420, 420); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, el = (x: number, y: number, a: number, b: number, t: number, f: string) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fill(); }, fur = (x: number, y: number, a: number, b: number, n: number, l: number, tones: string[]) => { for (let i = 0; i < n; i++) { const q = r() * 6.3, d = Math.sqrt(r()), px = x + Math.cos(q) * a * d, py = y + Math.sin(q) * b * d; g.strokeStyle = tones[Math.floor(r() * tones.length)]!; g.lineWidth = 1 + r() * 1.6; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + (px - x) * 0.05, py + l * 0.5, px + (r() - 0.5) * 9 + (px - x) * 0.08, py + l * (0.6 + r() * 0.7)); g.stroke(); } }, W = ['#e9e2d2', '#cfc5b0', '#f6f1e6', '#b3a78e', '#ddd3bf'];
  for (const k of [-1, 1]) { g.save(); g.translate(210 + k * 34, 108); g.scale(k, 1); g.fillStyle = '#4a3f33'; g.beginPath(); g.moveTo(-14, 10); g.bezierCurveTo(-6, -60, 26, -100, 78, -92); g.bezierCurveTo(44, -78, 20, -44, 18, 12); g.fill(); g.strokeStyle = '#7d6d58'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-10 + i * 6, -8 - i * 12); g.lineTo(16 + i * 6, -4 - i * 13); g.stroke(); } g.restore(); }
  el(210, 420, 150, 110, 0, '#cfc5b0'); fur(210, 390, 160, 90, 1500, 34, W); for (const k of [-1, 1]) { g.save(); g.translate(210 + k * 78, 158); g.rotate(k * 0.45); el(k * 30, 0, 52, 19, 0, '#cbbfa8'); el(k * 32, 3, 38, 10, 0, '#c99a8a'); g.restore(); fur(210 + k * 100, 172, 44, 14, 160, 12, W); }
  g.fillStyle = '#e4dccb'; g.beginPath(); g.moveTo(140, 130); g.bezierCurveTo(150, 80, 270, 80, 280, 130); g.bezierCurveTo(286, 200, 262, 250, 252, 290); g.bezierCurveTo(244, 326, 176, 326, 168, 290); g.bezierCurveTo(158, 250, 134, 200, 140, 130); g.fill(); fur(210, 170, 66, 90, 2300, 16, W); fur(210, 108, 40, 20, 420, 42, ['#efe8da', '#d5cab5', '#bfb39b']); el(210, 288, 44, 32, 0, '#d8c7b4'); el(210, 276, 30, 16, 0, '#8d6f64'); for (const k of [-1, 1]) { el(210 + k * 15, 274, 5, 8, k * 0.6, '#2f2420'); el(210 + k * 47, 176, 19, 15, 0, '#3a2c20'); el(210 + k * 47, 176, 16, 12, 0, '#c98f2a'); el(210 + k * 47, 176, 11, 4, 0, '#15100c'); el(210 + k * 47 - 5, 170, 3.4, 2.6, 0, '#fff'); g.strokeStyle = '#3a2c20'; g.lineWidth = 5; g.beginPath(); g.moveTo(210 + k * 26, 162); g.quadraticCurveTo(210 + k * 48, 150, 210 + k * 70, 166); g.stroke(); } g.strokeStyle = '#5d463c'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(180, 302); g.quadraticCurveTo(212, 311, 240, 297); g.stroke(); fur(210, 326, 24, 12, 420, 62, W);
  g.fillStyle = '#b22a44'; g.fillRect(150, 372, 120, 20); el(210, 400, 17, 17, 0, '#d7a23c'); el(210, 400, 9, 9, 0, '#f0cf7a'); return c;
}
