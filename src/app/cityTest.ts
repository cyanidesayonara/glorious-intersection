// City test bench, development only: city.html?view=play
import * as THREE from 'three';
import { Bee } from '../view/bee';
import { City } from '../view/city';
import { Conductor } from '../view/conductor';
import { FaceData } from '../view/faceData';
import { loadMaps } from '../view/head';
import { loadTiles } from '../view/materials';
import { PEOPLE, Stage, type Quality } from '../view/stage';
import { Statue } from '../view/statue';
import { buildVehicle } from '../view/vehicles';
import type { CarType } from '../sim/traffic';

const q = new URLSearchParams(location.search), r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); document.body.append(r.domElement); const stage = new Stage(r); stage.setQuality((q.get('q') as Quality) ?? 'medium'); const base = import.meta.env.BASE_URL + 'assets/';
const [face, other, maps, glove, tiles] = await Promise.all([FaceData.load(base + 'conductor.bin'), FaceData.load(base + 'conductor.bin'), loadMaps(base, 'conductor', r), fetch(base + 'hand.bin').then(x => x.arrayBuffer()), loadTiles(base, r)]);
const city = new City(tiles, stage.mirror), statue = new Statue(other, glove, tiles, new THREE.Vector3(0, 18, -70)); stage.scene.add(city.root); statue.place(stage.scene); statue.update(Number(q.get('yaw') ?? 0), true, Number(q.get('beam') ?? 1), 1, false);
const c = new Conductor(face, maps, { tone: 0xcaa68c, iris: 0x5b7f8a, hair: 0x1a1512, grey: 0.35, age: 1, stubble: 1 }, glove, { cap: { crown: 0x64748a, band: 0xc4405c }, body: { coat: 0x64748a, trim: 0xc4405c } }); c.root.position.y = 0.58; stage.scene.add(c.root); const bee = new Bee(); bee.root.scale.setScalar(0.015); stage.scene.add(bee.root); for (const o of [c.root, bee.root]) o.traverse(x => x.layers.enable(PEOPLE));
const s = [{ x: -1, y: 0 }, { x: -0.7, y: 0.75 }]; c.update(0.02, s, { stress: 0.4, fear: 0.6, sweat: 0.6, flail: 0, swat: 0, look: null, grudge: 0 }); c.root.updateMatrixWorld(true); const at = c.site('nose', new THREE.Vector3()); bee.root.position.copy(at); bee.root.rotation.set(0.72, 0.4, 0, 'YXZ'); bee.update(1.2, 0, 0); for (let i = 0; i < 20; i++) c.update(0.03, s, { stress: 0.4, fear: 0.7, sweat: 0.6, flail: 0, swat: 0, look: at, grudge: 0 });
(['car', 'limo', 'tank', 'marshal', 'car'] as CarType[]).forEach((t, i) => { const v = buildVehicle(t, t === 'marshal' ? { face: other, maps } : undefined); v.position.set(i < 1 ? -14 : -13.7 - (i - 1) * 8, 0, 3.25); v.rotation.y = -Math.PI / 2; if (i === 4) { v.position.set(3.25, 0, 15); v.rotation.y = 0; } if (i === 0) { v.position.set(14, 0, -3.25); v.rotation.y = Math.PI / 2; } stage.scene.add(v); }); city.update(0.01, 1);
const views: Record<string, [number[], number[], number]> = { play: [[0, 5.6, 10.5], [0, 3.6, -8], 58], title: [[-3.4, 1.0, 5.2], [-1.2, 7.4, -14], 62], statue: [[0, 14, -25], [0, 33, -70], 50], cars: [[-20, 1.6, 11], [-20, 0.9, 0], 55], marshal: [[-27.2, 1.9, 6.2], [-29.7, 1.25, 3.25], 34], market: [[6, 3, -8], [40, 6, -45], 55], gate: [[0, 3.4, -4], [-40, 9, 0.2], 55], high: [[46, 40, 60], [0, 4, -20], 50] };
stage.survey([c.root, bee.root]); const [p, t, fov] = views[q.get('view') ?? 'play']!, split = q.has('split'), W = innerWidth, H = innerHeight, cam = new THREE.PerspectiveCamera(fov, (split ? W * 0.64 : W) / H, 0.1, 1800); cam.position.fromArray(p); cam.lookAt(new THREE.Vector3().fromArray(t));
const head = c.face(), fc = new THREE.PerspectiveCamera(24, (W * 0.36) / H, 0.05, 50); fc.position.copy(head).add(new THREE.Vector3(0.1, -0.03, -1.0)); fc.lookAt(head.clone().add(new THREE.Vector3(0, 0.02, 0)));
const draw = () => stage.render({ cam, rect: { x: 0, y: 0, w: split ? W * 0.64 : W, h: H } }, split ? { cam: fc, rect: { x: W * 0.64, y: 0, w: W * 0.36, h: H }, at: head, yaw: 0 } : null); draw(); draw(); console.log('info', JSON.stringify(r.info.render)); (window as unknown as { ready: boolean }).ready = true;
