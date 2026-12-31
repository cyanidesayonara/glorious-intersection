// Close-up test bench, development only: look.html?view=face&pose=calm
import * as THREE from 'three';
import { Cast } from './portrait';
import { DAYS } from '../data/days';
import { Bee } from '../view/bee';
import { FaceData } from '../view/faceData';
import { Head, loadMaps } from '../view/head';
import { buildSky } from '../view/sky';

const q = new URLSearchParams(location.search), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.92; r.shadowMap.enabled = true; document.body.append(r.domElement);
const scene = new THREE.Scene(), { sun } = buildSky(r, scene), base = import.meta.env.BASE_URL + 'assets/'; scene.environmentIntensity = 0.75;
const [plain, maps] = await Promise.all([FaceData.load(base + 'conductor.bin'), loadMaps(base, 'conductor', r)]), woman = q.has('woman'), data = q.has('no') || woman || q.has('body') ? (await Cast.load(base + 'faces.bin', plain)).make(Number(q.get('no') ?? 0), Number(q.get('no') ?? 0), 0, woman, q.has('body') ? (woman ? 0.9 : 1) : 0) : plain, person = { woman, bun: Number(q.get('bun') ?? 1) };
const head = new Head(data, maps, { tone: Number(q.get('tone') ?? 0xcaa68c), iris: Number(q.get('iris') ?? 0x5b7f8a), hair: 0x1a1512, grey: 0.35, age: Number(q.get('age') ?? 1), stubble: 1, ...person }, { crown: 0x64748a, band: 0xc4405c });
head.group.scale.setScalar(0.01); head.group.rotation.y = Number(q.get('turn') ?? 0); scene.add(head.group);
Object.assign(sun.shadow.camera, { left: -0.22, right: 0.22, top: 0.22, bottom: -0.22, near: 1, far: 120 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = 0.0008; sun.shadow.bias = -0.00002; sun.shadow.radius = 2.5;
const bee = new Bee(); if (q.has('bee')) { const n = data.head.landmarks[30]!; bee.root.position.set(n[0]! + 0.1, n[1]! + 1.15, n[2]! + 0.15); bee.root.rotation.set(0.72, Math.PI - 0.5, 0.1, 'YXZ'); head.group.add(bee.root); bee.update(1.2, q.get('bee') === 'fly' ? 1 : 0, 0); }
const views: Record<string, [number[], number[], number]> = { face: [[0.10, 0.02, 0.62], [0, 0.028, 0.05], 26], eye: [[0.075, 0.045, 0.30], [0.03, 0.038, 0.09], 16], side: [[0.55, 0.03, 0.30], [0, 0.03, 0.02], 28], mouth: [[-0.05, 0.0, 0.34], [0, -0.022, 0.1], 18], bee: [[0.05, 0.075, 0.27], [0.002, 0.012, 0.135], 15], beeface: [[-0.05, 0.055, 0.21], [0.002, 0.012, 0.135], 15], back: [[-0.45, 0.12, -0.5], [0, 0.03, 0], 32] };
if (q.has('body')) {
  const { Conductor, ISSUED } = await import('../view/conductor'); scene.remove(head.group); const c = new Conductor(data, maps, { tone: Number(q.get('tone') ?? 0xcaa68c), iris: 0x5b7f8a, hair: 0x1a1512, grey: 0.35, age: Number(q.get('age') ?? 1), stubble: Number(q.get('stubble') ?? 1), ...person }, await (await fetch(base + 'hand.bin')).arrayBuffer(), ISSUED, { woman: q.has('woman'), size: Number(q.get('size') ?? 1) }); if (q.has('prizes')) c.body.wear(DAYS.slice(0, Number(q.get('prizes'))).map(d => d.id));
  c.root.rotation.y = Math.PI + Number(q.get('turn') ?? 0); scene.add(c.root); const [a, b2] = (q.get('body') || '0,0,0,0').split(',').map(Number).reduce<{ x: number; y: number }[]>((o, n, i) => { if (i % 2) o[o.length - 1]!.y = n; else o.push({ x: n, y: 0 }); return o; }, []);
  for (let i = 0; i < 30; i++) c.update(0.03, [a!, b2!], { stress: Number(q.get('stress') ?? 0.2), fear: Number(q.get('fear') ?? 0), sweat: 0.4, flail: 0, swat: 0, look: null, grudge: 0, legs: (q.get('legs') ?? '0,0,0').split(',').map(Number) as unknown as [number, number, number] });
  Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 2.4, bottom: -0.4 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = 0.003;
  views.full = [[0, 1.25, 3.6], [0, 1.02, 0], 38]; views.back = [[0.6, 1.5, -2.2], [0, 1.25, 0], 38]; views.chest = [[0.12, 1.5, 0.95], [0.03, 1.33, 0], 32]; views.low = [[0.5, 0.75, 1.9], [0, 0.5, 0], 38]; views.bust = [[0.15, 1.62, 1.35], [0, 1.60, 0], 34]; views.collar = [[-0.22, 1.72, 0.62], [-0.05, 1.47, 0], 30]; views.under = [[0.1, 1.5, 0.75], [0, 1.58, 0], 24]; views.rim = [[0.1, 1.72, 0.6], [0, 1.565, 0], 20]; views.cap = [[0.3, 1.75, -0.8], [0, 1.8, 0], 28]; views.nape = [[0.35, 1.78, -0.75], [0, 1.52, 0], 28]; views.hem = [[-0.35, 0.95, 1.05], [0, 0.66, 0], 36]; views.hand = [[-0.3, 1.8, 0.75], [-0.12, 1.75, 0], 30];
}
const [p, t, fov] = views[q.get('view') ?? 'face']!, cam = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, 0.02, 2000); cam.position.fromArray(p); cam.lookAt(new THREE.Vector3().fromArray(t));
const poses: Record<string, Record<string, number>> = { calm: { eyeSquint: 0.2, eyeBlink: 0.16, mouthPress: 0.25, mouthFrown: 0.3, browInnerUp_L: 0.25, browInnerUp_R: 0.25 }, fear: { eyeWide: 0.8, browInnerUp_L: 0.9, browInnerUp_R: 0.9, mouthStretch: 0.5, mouthFrown: 0.4, noseSneer: 0.2 }, strain: { eyeSquint: 0.9, browDown: 0.9, noseSneer: 0.7, mouthPress: 0.8, mouthStretch: 0.5, cheekSquint: 0.6 }, blink: { eyeBlink: 1 } };
const pose = poses[q.get('pose') ?? 'calm']!; head.pose(pose); const g = (q.get('gaze') ?? '0.1,0').split(',').map(Number); head.gaze(g[0]!, g[1]!); for (const s of head.skin) { s.u.uSweat.value = Number(q.get('sweat') ?? 0); s.u.uFlush.value = Number(q.get('flush') ?? 0); }
r.render(scene, cam); r.render(scene, cam); (window as unknown as { ready: boolean }).ready = true;
