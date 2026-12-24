// The sign on the arch tells you whether he is looking. Its slats turn over with his attention, like an old departure board.
import * as THREE from 'three';

const W = 27, H = 3, SLATS = 4, PX = 64;
/** What it says while he looks, then what it says while he does not. The second one is meant kindly. */
const FACES = [['HE IS LOOKING AT YOU', '#b22a44', '#fff6e6'], ['HE IS THINKING OF YOU', '#d8cfbf', '#6b4a22']] as const;

export class GazeSign {
  readonly root = new THREE.Group(); private slats: THREE.Object3D[] = []; private paint: THREE.MeshStandardMaterial;
  constructor() {
    const c = document.createElement('canvas'), g = c.getContext('2d')!, h = H * PX; c.width = W * PX; c.height = h * 2;
    FACES.forEach(([text, ground, ink], i) => {
      g.fillStyle = ground; g.fillRect(0, i * h, c.width, h); g.fillStyle = ink; g.textAlign = 'center'; let s = h * 0.78;
      do g.font = `400 ${s}px "Bowlby One", Impact, sans-serif`; while (g.measureText(text).width > c.width * 0.92 && --s > 8);
      g.fillText(text, c.width / 2, (i + 0.5) * h + s * 0.37);
    });
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    this.paint = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.8 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, H + 0.2, 0.06), new THREE.MeshStandardMaterial({ color: 0x1d1c1f, roughness: 0.9 })); back.position.z = -0.42; back.receiveShadow = true; this.root.add(back);
    const slat = H / SLATS; for (let i = 0; i < SLATS; i++) {
      // One face is painted on each side. The far side is stored upside down, so that it comes up the right way.
      const side = (k: number) => { const p = new THREE.PlaneGeometry(W, slat - 0.02), uv = p.getAttribute('uv'); for (let n = 0; n < uv.count; n++) uv.setY(n, 1 - (k + (i + 1 - uv.getY(n)) / SLATS) / 2); p.translate(0, 0, 0.02); if (k) p.rotateX(Math.PI); return p; };
      const o = new THREE.Group(); o.position.y = H / 2 - slat * (i + 0.5);
      for (const k of [0, 1]) { const m = new THREE.Mesh(side(k), this.paint); m.receiveShadow = true; o.add(m); } this.slats.push(o); this.root.add(o);
    }
  }
  /** `on` runs from 0, not looking, to 1, looking. `power` is 0 in a power cut. */
  update(on: number, power: number) {
    this.slats.forEach((s, i) => { s.rotation.x = Math.PI * (1 - THREE.MathUtils.smoothstep(on * 1.45 - i * 0.15, 0, 1)); });
    this.paint.emissiveIntensity = 0.3 * on * power;
  }
}
