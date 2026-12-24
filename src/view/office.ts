// The promotion: a warm booth above the junction, a desk, a photograph, a stampable form, the light button and the other button.
import * as THREE from 'three';
import { NAMES } from '../data/names';
import type { DeskForm } from '../sim/desk';
import { concrete, board, type Tiles } from './materials';

export const DESK = new THREE.Vector3(17.6, 8.2, 18.6); const YAW = 0.74; // the booth looks across the junction at the statue
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };

export class Office {
  readonly root = new THREE.Group(); readonly light = new THREE.Group(); readonly eye = new THREE.Vector3(); readonly look = new THREE.Vector3(); readonly button = new THREE.Group();
  private cap: THREE.Mesh; private idleCap: THREE.Mesh; private stampTool = new THREE.Group(); private formMesh: THREE.Mesh; private formCanvas = document.createElement('canvas'); private formTex: THREE.CanvasTexture; private formKey = '';
  private lenses: { m: THREE.MeshStandardMaterial; axis: number; go: boolean }[] = []; private photo = new THREE.CanvasTexture(document.createElement('canvas')); private frame: THREE.Mesh; private lamp = new THREE.PointLight(0xffc98a, 0, 6, 1.6);
  private press = 0; private idlePress = 0; private stampAnim = 0;

  constructor(tiles: Tiles) {
    const R = this.root, wood = new THREE.MeshPhysicalMaterial({ color: 0x5b3520, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3 }), steel = new THREE.MeshStandardMaterial({ color: 0x5b6360, metalness: 0.5, roughness: 0.5 }), cream = new THREE.MeshPhysicalMaterial({ color: 0xd8cfb8, roughness: 0.45, clearcoat: 0.6 }), brass = new THREE.MeshStandardMaterial({ color: 0xd7a23c, metalness: 1, roughness: 0.25 }), black = new THREE.MeshPhysicalMaterial({ color: 0x17161a, roughness: 0.3, clearcoat: 1 }), red = new THREE.MeshPhysicalMaterial({ color: 0xc01f38, roughness: 0.22, clearcoat: 1, emissive: 0x500510 }), blue = new THREE.MeshPhysicalMaterial({ color: 0x3b6e8c, roughness: 0.24, clearcoat: 1, emissive: 0x0a1c28 }), stone = concrete(tiles, 0xd8d0c2, 0.3);
    const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d), add = (o: THREE.Mesh) => { R.add(o); return o; };
    const plateOf = (label: string, x: number, z: number) => {
      const p = board(0.32, 0.07, (g, w, h) => { g.fillStyle = '#d7a23c'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2a2d'; g.textAlign = 'center'; g.font = `700 ${h * 0.58}px "Archivo Variable", Arial`; g.fillText(label, w / 2, h * 0.72); }, { px: 700 });
      p.position.set(x, -0.55, z); p.rotation.x = -1.1; R.add(p);
    };
    const domeGeo = new THREE.LatheGeometry(Array.from({ length: 20 }, (_, i) => { const a = (i / 19) * Math.PI / 2; return new THREE.Vector2(Math.cos(a) * 0.112, Math.sin(a) * 0.06); }), 64);

    // Seen from the chair: -Z is the window.
    add(mesh(box(3.4, 0.09, 1.25), wood, 0, -0.62, -0.95)); add(mesh(box(3.6, 0.16, 0.2), stone, 0, -0.52, -1.7)); for (const x of [-1.62, 1.62]) add(mesh(box(0.13, 3.2, 0.16), steel, x, 0.7, -1.7)); add(mesh(box(0.06, 2.4, 0.1), steel, 0.86, 0.6, -1.7)); add(mesh(box(3.5, 0.13, 0.16), steel, 0, 1.12, -1.7)); add(mesh(box(4.6, 0.7, 0.3), stone, 0, 1.5, -1.7)); for (const x of [-2.2, 2.2]) add(mesh(box(1.1, 3.6, 0.25), stone, x, 0.4, -1.65));

    // Primary button: THE LIGHT.
    const b = this.button; b.position.set(-0.04, -0.575, -0.78);
    this.cap = mesh(domeGeo, Object.assign(red, { side: THREE.DoubleSide }), 0, 0.075, 0);
    b.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.07, 64), cream, 0, 0.035, 0), mesh(new THREE.TorusGeometry(0.125, 0.014, 16, 64).rotateX(Math.PI / 2), brass, 0, 0.075, 0), this.cap);
    R.add(b); plateOf('THE LIGHT', -0.04, -0.52);

    // Second button: NOTHING. Identical build, wired to nothing at all.
    const b2 = new THREE.Group(); b2.position.set(-0.42, -0.575, -0.78); b2.scale.setScalar(0.84);
    this.idleCap = mesh(domeGeo, Object.assign(blue, { side: THREE.DoubleSide }), 0, 0.075, 0);
    b2.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.07, 48), cream, 0, 0.035, 0), mesh(new THREE.TorusGeometry(0.125, 0.014, 16, 48).rotateX(Math.PI / 2), brass, 0, 0.075, 0), this.idleCap);
    R.add(b2); plateOf('NOTHING', -0.42, -0.52);

    // Live stampable form on the right blotter, plus a wooden rubber stamp beside it.
    this.formCanvas.width = 480; this.formCanvas.height = 640;
    this.formTex = new THREE.CanvasTexture(this.formCanvas); this.formTex.colorSpace = THREE.SRGBColorSpace;
    this.formMesh = mesh(new THREE.PlaneGeometry(0.34, 0.45), new THREE.MeshStandardMaterial({ map: this.formTex, color: 0x9a948a, roughness: 1 }), 0.34, -0.571, -0.78);
    this.formMesh.rotation.set(-Math.PI / 2, 0, -0.07); this.formMesh.castShadow = false; R.add(this.formMesh);
    const st = this.stampTool;
    st.add(mesh(box(0.12, 0.025, 0.065), wood, 0, 0.02, 0), mesh(box(0.114, 0.012, 0.058), new THREE.MeshStandardMaterial({ color: 0x7d1d2f, roughness: 0.9 }), 0, 0.006, 0), mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.09, 20), wood, 0, 0.075, 0), mesh(new THREE.SphereGeometry(0.028, 20, 16), wood, 0, 0.13, 0), mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 20), brass, 0, 0.036, 0));
    st.position.set(0.6, -0.575, -0.84); st.rotation.y = 0.25; R.add(st);

    // The photograph, facing the chair, so somebody is always watching.
    this.photo.colorSpace = THREE.SRGBColorSpace; this.frame = mesh(new THREE.PlaneGeometry(0.62, 0.445), new THREE.MeshStandardMaterial({ map: this.photo, roughness: 0.4, emissive: 0xffffff, emissiveMap: this.photo, emissiveIntensity: 0.45 }), 0, 0, 0.012); const fr = new THREE.Group(); fr.add(mesh(box(0.7, 0.52, 0.02), wood, 0, 0, 0), this.frame); fr.position.set(-0.76, -0.31, -1.18); fr.rotation.set(-0.16, 0.42, 0, 'YXZ'); R.add(fr);
    const lamp = new THREE.Group(); lamp.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.03, 40), brass, 0, 0.015, 0), mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 16), brass, 0, 0.2, 0)); const shade = mesh(new THREE.CapsuleGeometry(0.075, 0.24, 10, 32).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x8e1d35, roughness: 0.15, clearcoat: 1, emissive: 0x3a0710 }), 0, 0.4, 0); shade.scale.set(1, 0.75, 1.1); lamp.add(shade); lamp.position.set(0.78, -0.575, -1.14); lamp.rotation.y = -0.35; R.add(lamp); this.lamp.position.set(0.5, -0.18, -0.75); R.add(this.lamp);
    const mug = new THREE.Group(); mug.add(mesh(new THREE.CylinderGeometry(0.052, 0.047, 0.12, 40, 1, true), Object.assign(cream.clone(), { side: THREE.DoubleSide }), 0, 0.06, 0), mesh(new THREE.CircleGeometry(0.05, 32).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x2a1408, roughness: 0.05 }), 0, 0.1, 0), mesh(new THREE.TorusGeometry(0.034, 0.009, 12, 32), cream, 0.064, 0.06, 0)); mug.position.set(0.68, -0.575, -0.62); R.add(mug);
    const phone = new THREE.Group(); phone.add(mesh(box(0.26, 0.07, 0.22), black, 0, 0.035, 0), mesh(new THREE.CapsuleGeometry(0.028, 0.2, 8, 20).rotateZ(Math.PI / 2), black, 0, 0.115, -0.03)); for (const x of [-0.13, 0.13]) phone.add(mesh(new THREE.SphereGeometry(0.045, 24, 16), black, x, 0.1, -0.03)); phone.position.set(-0.78, -0.575, -0.64); phone.rotation.y = 0.45; R.add(phone);
    R.position.copy(DESK); R.rotation.y = YAW; R.visible = false; R.updateMatrixWorld(true); this.eye.copy(R.localToWorld(new THREE.Vector3(0, 0.12, 0.42))); this.look.copy(R.localToWorld(new THREE.Vector3(0, -0.22, -1.6)));

    // The traffic light itself. The country has one.
    const L = this.light, dark = new THREE.MeshPhysicalMaterial({ color: 0x1c1d1c, roughness: 0.4, clearcoat: 0.5 }); L.add(mesh(new THREE.CylinderGeometry(0.11, 0.17, 4.2, 28), brass, 0, 2.6, 0), mesh(new THREE.SphereGeometry(0.2, 28, 20), brass, 0, 6.55, 0)); for (let k = 0; k < 4; k++) { const s = new THREE.Group(); s.rotation.y = k * Math.PI / 2; s.add(mesh(box(0.62, 1.55, 0.3), dark, 0, 5.45, 0.36)); for (const [y, go] of [[5.82, false], [5.1, true]] as const) { const m = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 }); this.lenses.push({ m, axis: k % 2, go }); const d = mesh(new THREE.CircleGeometry(0.23, 40), m, 0, y, 0.52); d.castShadow = false; const h = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.28, 36, 1, true, Math.PI / 2 + 0.15, Math.PI - 0.3).rotateX(Math.PI / 2), Object.assign(dark.clone(), { side: THREE.DoubleSide }), 0, y, 0.64); s.add(d, h); } L.add(s); } L.visible = false;
  }

  private drawForm(form: DeskForm) {
    const key = `${form.title}|${form.stamped}`; if (key === this.formKey) return; this.formKey = key;
    const g = this.formCanvas.getContext('2d')!, w = this.formCanvas.width, h = this.formCanvas.height;
    g.fillStyle = '#e2dcd0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#18171a'; g.lineWidth = 6; g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = '#18171a'; g.textAlign = 'left'; g.font = '700 24px "Archivo Variable", Arial'; g.fillText(`STATE OF ${NAMES.country.toUpperCase()}`, 36, 66);
    g.font = '700 30px "Archivo Variable", Arial'; g.fillText(form.title, 36, 114);
    g.fillStyle = '#3c3934'; for (let i = 0; i < 11; i++) g.fillRect(36, 150 + i * 28, w * (0.44 + ((i * 37) % 36) / 100), 8);
    if (form.stamped) {
      g.save(); g.translate(w * 0.52, h * 0.75); g.rotate(-0.2); g.strokeStyle = g.fillStyle = '#991228'; g.lineWidth = 10;
      g.strokeRect(-156, -40, 312, 80); g.font = '700 48px "Archivo Variable", Arial'; g.textAlign = 'center'; g.fillText('APPROVED', 0, 17); g.restore();
    }
    this.formTex.needsUpdate = true;
  }

  portrait(c: HTMLCanvasElement) { this.photo.image = c; this.photo.needsUpdate = true; }
  show(on: boolean) { this.root.visible = this.light.visible = on; this.lamp.intensity = on ? 2.6 : 0; }
  push() { this.press = 1; }
  pushNothing() { this.idlePress = 1; }
  stamp() { this.stampAnim = 1; }
  /** Where a bee would sit on the button. */
  perch(out: THREE.Vector3) { return this.button.localToWorld(out.set(0, 0.139, 0)); }
  update(dt: number, go: number | null, form: DeskForm | null = null) {
    this.press = Math.max(0, this.press - dt * 5); this.cap.position.y = 0.075 - Math.sin(this.press * Math.PI) * 0.032;
    this.idlePress = Math.max(0, this.idlePress - dt * 5); this.idleCap.position.y = 0.075 - Math.sin(this.idlePress * Math.PI) * 0.032;
    this.stampAnim = Math.max(0, this.stampAnim - dt * 3.2);
    const a = this.stampAnim, strike = Math.sin(Math.min(1, (1 - a) * 2.2) * Math.PI);
    this.stampTool.position.set(0.6 - strike * 0.24, -0.575 + (a > 0 ? Math.sin(a * Math.PI) * 0.09 * (1 - strike * 0.85) : 0), -0.84 + strike * 0.08);
    this.formMesh.visible = !!form;
    if (form) {
      this.drawForm(form);
      const slideIn = Math.min(1, form.age * 4), slideOut = form.stamped ? Math.max(0, (form.age - 0.9) * 1.8) : 0;
      this.formMesh.position.set(0.34 + slideOut * 0.55, -0.571, -0.78 - (1 - slideIn) * 0.22);
    }
    for (const l of this.lenses) { const on = l.go ? go === l.axis : go !== l.axis; l.m.emissive.setHex(l.go ? 0x38ff9a : 0xff2a30); l.m.emissiveIntensity = on ? 7 : 0.04; }
  }
}
