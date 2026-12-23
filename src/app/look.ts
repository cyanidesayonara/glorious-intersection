// Close-up test bench, development only: look.html?view=face&pose=calm
import * as THREE from 'three';
import { FaceData } from '../view/faceData';
import { Head, loadMaps } from '../view/head';
import { buildSky } from '../view/sky';

const q = new URLSearchParams(location.search), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.92; r.shadowMap.enabled = true; document.body.append(r.domElement);
const scene = new THREE.Scene(), { sun } = buildSky(r, scene), base = import.meta.env.BASE_URL + 'assets/'; scene.environmentIntensity = 0.75;
const [data, maps] = await Promise.all([FaceData.load(base + 'conductor.head'), loadMaps(base, 'conductor', r)]);
const head = new Head(data, maps, { tone: Number(q.get('tone') ?? 0xcaa68c), iris: Number(q.get('iris') ?? 0x5b7f8a), hair: 0x1a1512, grey: 0.35, age: 1 }, { crown: 0x64748a, band: 0xc4405c });
head.group.scale.setScalar(0.01); head.group.rotation.y = Number(q.get('turn') ?? 0); scene.add(head.group);
Object.assign(sun.shadow.camera, { left: -0.22, right: 0.22, top: 0.22, bottom: -0.22, near: 1, far: 120 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = 0.0008; sun.shadow.bias = -0.00002; sun.shadow.radius = 2.5;
const views: Record<string, [number[], number[], number]> = { face: [[0.10, 0.02, 0.62], [0, 0.028, 0.05], 26], eye: [[0.075, 0.045, 0.30], [0.03, 0.038, 0.09], 16], side: [[0.55, 0.03, 0.30], [0, 0.03, 0.02], 28], mouth: [[-0.05, 0.0, 0.34], [0, -0.022, 0.1], 18], back: [[-0.45, 0.12, -0.5], [0, 0.03, 0], 32] };
const [p, t, fov] = views[q.get('view') ?? 'face']!, cam = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, 0.02, 2000); cam.position.fromArray(p); cam.lookAt(new THREE.Vector3().fromArray(t));
const poses: Record<string, Record<string, number>> = { calm: { eyeSquint: 0.2, eyeBlink: 0.16, mouthPress: 0.25, mouthFrown: 0.3, browInnerUp_L: 0.25, browInnerUp_R: 0.25 }, fear: { eyeWide: 0.8, browInnerUp_L: 0.9, browInnerUp_R: 0.9, mouthStretch: 0.5, mouthFrown: 0.4, noseSneer: 0.2 }, strain: { eyeSquint: 0.9, browDown: 0.9, noseSneer: 0.7, mouthPress: 0.8, mouthStretch: 0.5, cheekSquint: 0.6 }, blink: { eyeBlink: 1 } };
const pose = poses[q.get('pose') ?? 'calm']!; head.pose(pose); const g = (q.get('gaze') ?? '0.1,0').split(',').map(Number); head.gaze(g[0]!, g[1]!); for (const s of head.skin) { s.u.uSweat.value = Number(q.get('sweat') ?? 0); s.u.uFlush.value = Number(q.get('flush') ?? 0); }
r.render(scene, cam); r.render(scene, cam); (window as unknown as { ready: boolean }).ready = true;
