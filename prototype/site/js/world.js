// The capital: an enormous intersection, almost nothing in it.
import * as THREE from 'three';
import { NAMES } from './names.js';

export const PINK = 0xf0627a, INK = 0x2b2a2d, SKY = 0xcfcdc8;
export const LANE = 3.2, STOP = 8.5, END = 84;
const FONT = '"Bowlby One", Impact, sans-serif';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
export const mats = {
  concrete: lam(0xaaa8a2), pale: lam(0xc2c0ba), dark: lam(0x6f6e6b), ink: lam(INK),
  pink: lam(PINK), white: lam(0xf4f2ec), glass: lam(0x55585c), statue: lam(0x96948e),
};

export function box(w, h, d, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = shadow;
  return m;
}

export function tex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function fitText(g, lines, w, h, color, pad = 0.1) {
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = (h * (1 - pad * 2)) / lines.length / 1.05;
  g.font = `${size}px ${FONT}`;
  const widest = Math.max(...lines.map(l => g.measureText(l).width));
  size *= Math.min(1, (w * (1 - pad * 2)) / widest);
  g.font = `${size}px ${FONT}`;
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.1));
}

export function sign(lines, w, h, bg = '#f0627a', fg = '#fff') {
  const t = tex(Math.round(w * 40), Math.round(h * 40), (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    fitText(g, lines, W, H, fg);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t }));
}

function drawMarshal(g, w, h) {
  g.fillStyle = '#f0627a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f58c9d';
  for (let i = 0; i < 16; i += 2) {
    g.beginPath(); g.moveTo(w / 2, h * 0.55);
    g.arc(w / 2, h * 0.55, w * 1.2, (i / 16) * 6.283, ((i + 1) / 16) * 6.283); g.fill();
  }
  const cx = w / 2, u = w / 100;
  g.fillStyle = '#4d4b4c'; g.beginPath(); g.ellipse(cx, h, 44 * u, 34 * u, 0, 0, 7); g.fill();
  g.fillStyle = '#ffc800';
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(cx + (6 + i * 5) * u, h - (20 - r * 7) * u, 2 * u, 0, 7); g.fill(); }
  g.fillStyle = '#e2c1a8'; g.beginPath(); g.ellipse(cx, h * 0.56, 23 * u, 27 * u, 0, 0, 7); g.fill();
  g.fillStyle = '#2b2a2d';
  g.beginPath(); g.ellipse(cx - 9 * u, h * 0.61, 11 * u, 5 * u, 0.25, 0, 7); g.ellipse(cx + 9 * u, h * 0.61, 11 * u, 5 * u, -0.25, 0, 7); g.fill();
  g.beginPath(); g.arc(cx - 8 * u, h * 0.51, 2 * u, 0, 7); g.arc(cx + 8 * u, h * 0.51, 2 * u, 0, 7); g.fill();
  g.fillRect(cx - 14 * u, h * 0.465, 11 * u, 2.4 * u); g.fillRect(cx + 3 * u, h * 0.465, 11 * u, 2.4 * u);
  g.fillStyle = '#4d4b4c'; g.beginPath(); g.ellipse(cx, h * 0.30, 40 * u, 13 * u, 0, 0, 7); g.fill();
  g.fillStyle = '#2b2a2d'; g.fillRect(cx - 24 * u, h * 0.34, 48 * u, 6 * u);
  g.fillStyle = '#ffc800'; g.beginPath(); g.arc(cx, h * 0.30, 5 * u, 0, 7); g.fill();
}

function monument(scene) {
  const s = mats.statue, root = new THREE.Group();
  root.position.set(0, 9, -78);
  // Boots, coat, medals. All of it bigger than it needs to be.
  root.add(box(3, 6, 3.4, s, -2, 3, 0), box(3, 6, 3.4, s, 2, 3, 0));
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 5, 9, 10), s);
  coat.position.y = 9.4; coat.castShadow = true; root.add(coat);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 10), s);
  chest.scale.set(1.15, 0.8, 0.9); chest.position.set(0, 13, 0.3); root.add(chest);
  const gold = lam(0x7d7b75);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) root.add(box(0.65, 0.65, 0.4, gold, 0.6 + c * 0.85, 11 + r * 0.9, 3.75, false));
  // One arm points nobly at nothing.
  const arm = new THREE.Group(); arm.position.set(-3.8, 14, 0); arm.rotation.z = -0.32;
  arm.add(box(9, 2, 2, s, -4.5, 0, 0), box(2.2, 1.6, 1.4, s, -9.7, 0, 0), box(2.4, 0.6, 0.6, s, -11.6, 0.3, 0));
  root.add(arm, box(2, 8, 2.2, s, 4.7, 10.2, 0));
  const head = new THREE.Group(); head.position.set(0, 16.6, 0); root.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(2.7, 14, 12), s); skull.scale.set(1, 1.12, 0.95); skull.position.y = 1.6; head.add(skull);
  head.add(box(1.0, 1.4, 1.2, s, 0, 1.3, 2.7));
  const tache = lam(0x5c5a57);
  for (const k of [-1, 1]) { const t = box(2.3, 0.75, 0.8, tache, k * 1.1, 0.35, 2.7); t.rotation.z = k * -0.28; head.add(t); const b = box(1.7, 0.4, 0.6, tache, k * 1.05, 2.75, 2.3); b.rotation.z = k * 0.16; head.add(b); }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 3, 1.6, 18), s); cap.position.y = 4.9; head.add(cap);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.8, 1.1, 18), tache); band.position.y = 3.7; head.add(band);
  const peak = box(4.4, 0.3, 2, tache, 0, 3.25, 2.7); peak.rotation.x = 0.25; head.add(peak);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x4a4847 }), eyes = [];
  for (const k of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), eyeMat); e.position.set(k * 1.05, 2.05, 2.35); head.add(e); eyes.push(e); }
  scene.add(root);

  const beamGeo = new THREE.CylinderGeometry(0.4, 1.7, 80, 24, 1, true);
  beamGeo.translate(0, -40, 0); beamGeo.rotateX(-Math.PI / 2);
  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: PINK, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.position.set(0, 2.05, 2.4); beam.rotation.x = 0.31; head.add(beam);
  return { head, eyeMat, beam };
}

function gate(scene, angle, lines) {
  // Every road ends in one of these. Cars go in. The same cars come out.
  const g = new THREE.Group();
  g.rotation.y = angle;
  const c = mats.concrete;
  g.add(box(8, 9, 14, c, -10, 4.5, -78), box(8, 9, 14, c, 10, 4.5, -78), box(12, 3.4, 14, c, 0, 7.3, -78));
  g.add(box(12, 5.6, 0.4, mats.ink, 0, 2.8, -80, false));
  const s = sign(lines, 24, 2.6); s.position.set(0, 7.4, -70.9); g.add(s);
  scene.add(g);
  return g;
}

function slab(w, h, d, lit = -1) {
  // Apartments. One light is on.
  const cols = Math.round(w / 2.2), rows = Math.round(h / 2.4);
  const t = tex(cols * 16, rows * 16, (g, W, H) => {
    g.fillStyle = '#b5b3ad'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      g.fillStyle = r * cols + c === lit ? '#ffe9a8' : (r + c * 3) % 7 ? '#7f7e7b' : '#8c8b87';
      g.fillRect(c * 16 + 4, r * 16 + 4, 8, 8);
    }
    g.fillStyle = 'rgba(60,58,55,.10)';
    for (let i = 0; i < cols; i += 3) g.fillRect(i * 16, 0, 5, H);
  });
  const face = new THREE.MeshLambertMaterial({ map: t }), side = mats.concrete;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, face, face]);
  m.position.y = h / 2;
  return m;
}

function banner(w, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex(256, Math.round(256 * h / w), drawMarshal), side: THREE.DoubleSide }));
  return m;
}

function supermarket() {
  const g = new THREE.Group();
  g.add(box(20, 0.5, 9, mats.pale, 0, 6.5, 0), box(20, 6.5, 0.5, mats.pale, 0, 3.25, -4.2), box(0.5, 6.5, 9, mats.pale, -9.8, 3.25, 0), box(0.5, 6.5, 9, mats.pale, 9.8, 3.25, 0));
  const inside = new THREE.MeshBasicMaterial({ color: 0xf3f0e4 }), shelf = new THREE.MeshBasicMaterial({ color: 0xd3cfc2 });
  g.add(box(19, 6, 0.1, inside, 0, 3.2, -3.8, false));
  for (let r = 0; r < 4; r++) g.add(box(18, 0.16, 1.4, shelf, 0, 0.9 + r * 1.35, -2.9, false));
  for (let c = 0; c < 5; c++) g.add(box(0.14, 5.4, 1.4, shelf, -9 + c * 4.5, 2.9, -2.9, false));
  // The turnip.
  const turnip = new THREE.Group();
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshBasicMaterial({ color: 0xc77aa8 }));
  const root = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 8), new THREE.MeshBasicMaterial({ color: 0xf1e6e9 })); root.rotation.x = Math.PI; root.position.y = -0.45;
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 6), new THREE.MeshBasicMaterial({ color: 0x5d9150 })); leaf.position.y = 0.6;
  turnip.add(bulb, root, leaf); turnip.position.set(2.2, 3.05, -2.3); g.add(turnip);
  const s = sign(['SUPERMARKET No. 1'], 20, 2.2); s.position.set(0, 7.9, 4.4); g.add(s);
  const s2 = sign(['NOW WITH TURNIP'], 8, 1, '#2b2a2d'); s2.position.set(-5.4, 5.9, 4.55); g.add(s2);
  return g;
}

function cutouts(scene) {
  // Pedestrians, as issued by the Ministry of Bustle.
  const list = [];
  const spots = [[-12.5, -15], [-15, -13], [13, -14], [16, -19], [-13, 14], [14, 15], [-19, -11.5], [19, 12]];
  spots.forEach(([x, z], i) => {
    const t = tex(128, 256, (g) => {
      const tone = ['#8d8b88', '#76757a', '#9b958c', '#83888a'][i % 4];
      g.fillStyle = '#e8e4da'; g.beginPath(); g.roundRect(18, 6, 92, 244, 40); g.fill();
      g.fillStyle = tone; g.beginPath(); g.roundRect(28, 84, 72, 100, 16); g.fill();
      g.fillStyle = '#4d4b4c'; g.fillRect(36, 176, 24, 70); g.fillRect(68, 176, 24, 70);
      g.fillStyle = '#d8b79c'; g.beginPath(); g.arc(64, 50, 28, 0, 7); g.fill();
      g.fillStyle = '#4d4b4c'; g.beginPath(); g.arc(64, 42, 29, Math.PI, 0); g.fill();
      g.beginPath(); g.arc(54, 52, 3, 0, 7); g.arc(74, 52, 3, 0, 7); g.fill();
      g.strokeStyle = '#4d4b4c'; g.lineWidth = 3; g.beginPath(); g.arc(64, 56, 13, 0.25, 2.9); g.stroke();
    });
    const g = new THREE.Group();
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.8), new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
    p.position.y = 1.4; p.castShadow = true;
    const prop = box(0.1, 1.6, 0.1, lam(0xa98a63), 0, 0.75, -0.4); prop.rotation.x = 0.5;
    g.add(p, prop); g.position.set(x, 0.15, z); g.rotation.y = Math.atan2(-x, -z) + Math.PI + (x > 0 ? 0.3 : -0.3);
    g.rotation.y = Math.atan2(-x, -z);
    scene.add(g); list.push(g);
  });
  return list;
}

export function buildWorld(scene) {
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 45, 250);
  scene.add(new THREE.HemisphereLight(0xf5f2ec, 0x8b8985, 2.0));
  const sun = new THREE.DirectionalLight(0xfff4e2, 1.9);
  sun.position.set(-16, 24, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 70 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const paving = tex(256, 256, (g) => {
    g.fillStyle = '#b4b2ac'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i * 7 + j * 5) % 3 ? '#b7b5af' : '#aeaca6'; g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
  });
  paving.wrapS = paving.wrapT = THREE.RepeatWrapping; paving.repeat.set(34, 34);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshLambertMaterial({ map: paving }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground);

  const asphalt = lam(0x7d7c7a), paint = lam(0xe9e7e0);
  const flat = (w, d, m, x, z, y) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); };
  flat(16, 170, asphalt, 0, 0, 0.01); flat(170, 16, asphalt, 0, 0, 0.012);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2, dx = Math.sin(a), dz = -Math.cos(a);
    for (let k = 0; k < 13; k++) for (const off of [-5.4, 5.4]) {
      const d = 13 + k * 5, x = dx * d - dz * off, z = dz * d + dx * off;
      flat(i % 2 ? 2.4 : 0.2, i % 2 ? 0.2 : 2.4, paint, x, z, 0.02);
    }
    const mid = 44; flat(i % 2 ? 66 : 0.24, i % 2 ? 0.24 : 66, paint, dx * mid, dz * mid, 0.02);
    // Stop line on the approaching (right-hand) side.
    const ox = dz * 4, oz = -dx * 4; // left of outward direction = right of inbound traffic
    flat(i % 2 ? 0.45 : 7.4, i % 2 ? 7.4 : 0.45, paint, dx * (STOP - 0.4) + ox, dz * (STOP - 0.4) + oz, 0.02);
    for (let b = 0; b < 7; b++) { const o = -6.6 + b * 2.2, d = 10.6; flat(i % 2 ? 2 : 1.1, i % 2 ? 1.1 : 2, paint, dx * d - dz * o, dz * d + dx * o, 0.018); }
  }

  const statue = monument(scene);
  gate(scene, 0, [NAMES.leader.toUpperCase() + ': YES']);
  gate(scene, -Math.PI / 2, ['EVERYTHING IS FINE']);
  gate(scene, Math.PI, ['THERE IS NO QUEUE']);
  gate(scene, Math.PI / 2, ['SMILING: TUESDAYS']);

  const put = (m, x, z, ry = 0) => { m.position.x = x; m.position.z = z; m.rotation.y = ry; scene.add(m); return m; };
  put(supermarket(), -25, -27, 0.42);
  put(slab(44, 24, 9, 37), 42, -42, -0.35); put(slab(40, 30, 9), -64, -58, 0.5);
  put(slab(46, 26, 9, 80), 58, 40, 2.4); put(slab(44, 22, 9), -46, 44, -2.4); put(slab(30, 34, 9), 84, -18, -1.2); put(slab(34, 30, 9), -86, 24, 1.8);
  const b1 = banner(10, 15); b1.position.set(37.6, 13, -36.5); b1.rotation.y = -0.35; scene.add(b1);
  const b2 = banner(11, 16); b2.position.set(-42.5, 12, 39.4); b2.rotation.y = -2.4 + Math.PI; scene.add(b2);

  // The hotel. Opening soon since before anyone was born.
  const hotel = new THREE.Mesh(new THREE.ConeGeometry(30, 78, 3), lam(0xa19f9a)); hotel.position.set(128, 39, -34); hotel.rotation.y = 0.5; scene.add(hotel);
  scene.add(box(1.4, 30, 1.4, mats.dark, 128, 84, -34, false), box(26, 1.2, 1.2, mats.dark, 136, 97, -34, false));
  // The power station. It powers the loudspeakers.
  for (const [x, z] of [[-130, -26], [-138, -8]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(7, 11, 44, 20, 1, true), lam(0xa9a7a1, { side: THREE.DoubleSide })); c.position.set(x, 22, z); scene.add(c); }

  // Loudspeakers on poles.
  for (const [x, z] of [[-10.5, -10.5], [10.5, -10.5], [10.5, 10.5], [-10.5, 10.5]]) {
    scene.add(box(0.22, 6, 0.22, mats.dark, x, 3, z));
    for (const k of [0, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 12, 1, true), lam(0x8d8b86, { side: THREE.DoubleSide })); h.position.set(x, 5.6 - k * 0.9, z); h.rotation.set(Math.PI / 2 * -Math.sign(z), 0, Math.PI / 4 * (x * z > 0 ? 1 : -1) * (k ? 1 : -1), 'XYZ'); scene.add(h); }
  }
  return { statue, people: cutouts(scene) };
}
