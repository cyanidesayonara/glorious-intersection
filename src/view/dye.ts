// What is printed on the cloth: seams, stitches, pockets, and the dark where one layer lies on another. Drawn once per uniform.
import * as THREE from 'three';
import { rng } from './cloth';

type G = CanvasRenderingContext2D; type P = readonly [number, number];
const css = (c: THREE.ColorRepresentation, k = 1) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
export class Dye {
  readonly g: G; private c = document.createElement('canvas');
  /** `x` and `y` are the edges of what the picture covers, in the pattern's own units. */
  constructor(w: number, h: number, private color: number, private x: P, private y: P) {
    this.c.width = w; this.c.height = h; this.g = this.c.getContext('2d')!; const g = this.g; g.fillStyle = css(color); g.fillRect(0, 0, w, h); g.lineJoin = g.lineCap = 'round';
    // Wool is never one color.
    const r = rng(12), n = Math.round(w * h / 900); for (let i = 0; i < n; i++) { const a = 5 + r() * 26; g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.007)' : 'rgba(0,0,0,.012)'; g.beginPath(); g.ellipse(r() * w, r() * h, a, a * (0.3 + r() * 0.5), r() * 3, 0, 7); g.fill(); }
  }
  px(p: P): P { return [(p[0] - this.x[0]) / (this.x[1] - this.x[0]) * this.c.width, (1 - (p[1] - this.y[0]) / (this.y[1] - this.y[0])) * this.c.height]; }
  private path(pts: readonly P[], closed = false) { const g = this.g; g.beginPath(); for (const p of pts) g.lineTo(...this.px(p)); if (closed) g.closePath(); }
  /** A shadow with soft edges along a line, `w` pixels to each side. */
  shade(pts: readonly P[], w: number, dark: number, closed = false) { const g = this.g; for (let i = 6; i > 0; i--) { this.path(pts, closed); g.lineWidth = w * 2 * (i / 6) ** 1.4; g.strokeStyle = `rgba(4,8,18,${dark / 6})`; g.stroke(); } }
  /** Two layers sewn together: a dark groove, a lit edge, and a row of stitches beside it. */
  seam(pts: readonly P[], stitch = 0, closed = false) {
    const g = this.g; this.shade(pts, 5, 0.35, closed); this.path(pts, closed); g.lineWidth = 1.6; g.strokeStyle = css(this.color, 0.22); g.stroke(); g.save(); g.translate(1.6, 1.6); this.path(pts, closed); g.lineWidth = 1.2; g.strokeStyle = css(this.color, 1.5); g.globalAlpha = 0.5; g.stroke(); g.restore();
    if (stitch) { g.save(); g.translate(stitch, stitch * 0.6); this.path(pts, closed); g.setLineDash([4, 3.2]); g.lineCap = 'butt'; g.lineWidth = 1.3; g.strokeStyle = css(this.color, 2.1); g.globalAlpha = 0.75; g.stroke(); g.restore(); }
  }
  fill(pts: readonly P[], color: THREE.ColorRepresentation, alpha = 1) { const g = this.g; g.save(); g.globalAlpha = alpha; this.path(pts, true); g.fillStyle = css(color); g.fill(); g.restore(); }
  text(t: string, at: P, size: number, color: string) { const [x, y] = this.px(at), g = this.g; g.font = `400 ${size}px "Bowlby One", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y); }
  /** The dye on a material that already has a weave. */
  onto(m: THREE.MeshPhysicalMaterial, wrap = false) { const t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (wrap) t.wrapS = THREE.RepeatWrapping; m.map = t; m.color.set(0xffffff); return m; }
}
