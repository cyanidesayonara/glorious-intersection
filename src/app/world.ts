// The city with people in it. Reads the simulation, moves the models, points the cameras, takes the photographs.
import { STAND } from '../view/beeLegs';
import * as THREE from 'three';
import { AGES, BUILDS, BUNS, EYES, HAIR, SHAVES, TONES, type Person } from '../data/people';
import type { Reel } from '../data/film';
import type { Places } from '../sim/bee';
import type { PhotoKind, Shift } from '../sim/shift';
import type { Desk } from '../sim/desk';
import { Traffic } from '../sim/traffic';
import { Bee } from '../view/bee';
import { Cameras, type Shot } from '../view/cameras';
import { City } from '../view/city';
import { Conductor, ISSUED } from '../view/conductor';
import { framing, PORTRAITS } from '../view/film';
import { FaceData } from '../view/faceData';
import { loadMaps, type HeadLook, type HeadMaps } from '../view/head';
import { loadTiles } from '../view/materials';
import { DESK, Office } from '../view/office';
import { candle, cone, fishBowl } from '../view/props';
import { Rival } from '../view/rival';
import { RIVAL_POS, Setpieces } from '../view/setpieces';
import { bytes } from '../view/fetching';
import { PEOPLE, Stage } from '../view/stage';
import { Statue } from '../view/statue';
import { TrafficView } from '../view/trafficView';
import { Rain } from '../view/weather';
import { Album, Cast } from './portrait';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), TOP = 0.58;
export const lookOf = (p: Person): HeadLook => ({ tone: TONES[p.tone]!.value, iris: EYES[p.iris]!.value, hair: HAIR[p.hair]!.value, grey: p.age === 2 ? 0.5 : p.age === 1 ? 0.12 : 0, age: AGES[p.age]!.value, stubble: SHAVES[p.shave]!.value, woman: !!p.madam, bun: BUNS[p.bun]!.value });
export interface Photo { kind: PhotoKind; sev: number; canvas: HTMLCanvasElement }

const turned = new THREE.Matrix4(), round = (x: number) => -STAND - x * x * 0.7;
export class World implements Places {
  readonly cams = new Cameras(); readonly traffic: TrafficView; readonly setpieces = new Setpieces(); readonly weather = new Rain(); album!: Album; t = 0; sweat = 0; heat = 0; photo: Photo | null = null; private req: { kind: PhotoKind; sev: number; t: number; at?: [number, number] } | null = null;
  private yaw = 0; private fish = fishBowl(); private candles = [candle(), candle()]; private cone = cone(); private feel = 0; private fog = 0; private night = 0; private rain = 0; private face = -1; private faces = new Map<number, FaceData>(); seated = false; private watching = 0; private smile = 0; private missed = 0; private exercise = 0;
  private constructor(readonly stage: Stage, readonly city: City, readonly statue: Statue, readonly who: Conductor, readonly rival: Rival, readonly bees: Bee[], readonly office: Office, private cast: Cast, private maps: HeadMaps) {
    const s = stage.scene; s.add(city.root, this.setpieces.root, this.weather.mesh, who.root, rival.root, office.root, office.light, this.cone, this.fish, ...this.candles, ...bees.map(b => b.root)); statue.place(s); this.traffic = new TrafficView(s, { face: cast.make(0), maps }); for (const p of [this.fish, ...this.candles]) p.scale.setScalar(0.01); this.cone.scale.setScalar(0.014); this.cone.position.y = TOP; who.root.position.y = TOP; rival.root.position.copy(RIVAL_POS); for (const b of bees) { b.root.scale.setScalar(0.0185); b.root.visible = false; }
    for (const p of [this.fish, ...this.candles, this.cone]) p.visible = false; for (const o of [who.root, this.fish, ...this.candles, ...bees.map(b => b.root)]) o.traverse(x => x.layers.enable(PEOPLE));
  }
  static async create(canvas: HTMLCanvasElement, step: (k: number, t: string) => void) {
    const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }), stage = new Stage(r), base = `${import.meta.env.BASE_URL}assets/`, get = (n: string) => bytes(base + n), breathe = () => new Promise(f => setTimeout(f, 16)); let done = 0; const tick = <T>(p: Promise<T>) => p.then(v => { step(0.1 + 0.4 * (++done / 6), 'Pouring concrete'); return v; });
    const [data, bronze, maps, glove, tiles] = await Promise.all([tick(FaceData.load(base + 'conductor.bin')), tick(FaceData.load(base + 'conductor.bin')), tick(loadMaps(base, 'conductor', r, stage.quality === 'high')), tick(get('hand.bin')), tick(loadTiles(base, r)), tick(Promise.all(['400 20px "Bowlby One"', '700 20px "Archivo Variable"'].map(f => document.fonts.load(f))).catch(() => []))]);
    const cast = await Cast.load(base + 'faces.bin', data); step(0.55, 'Erecting the statue'); await breathe(); const statue = new Statue(bronze, glove, tiles, V(0, 18, -70)); statue.update(0, true, 0, 0, false); step(0.65, 'Hiding the prices'); await breathe(); const city = new City(tiles, stage.mirror); step(0.75, 'Ironing the uniform'); await breathe();
    const who = new Conductor(cast.make(0, 0, 0, false, 1), maps, { tone: TONES[1]!.value, iris: EYES[0]!.value, hair: HAIR[0]!.value, grey: 0.3, age: 1, stubble: 1 }, glove, ISSUED); const rival = new Rival(cast.make(3, 3, 0, false, 1), maps, glove); step(0.85, 'Requisitioning a bee'); await breathe(); const bees = [new Bee(), new Bee()], office = new Office(tiles);
    const w = new World(stage, city, statue, who, rival, bees, office, cast, maps); w.album = new Album(stage, cast, maps, [who.root, rival.root, statue.beam, city.root, statue.root, w.setpieces.root, w.weather.mesh]); w.traffic.warm(); step(0.93, 'Denying the fog'); await breathe(); w.light(); return w;
  }

  /** The light of the city, photographed by itself. A phone may take the graphics card away and give it back empty; then this has to be done again. */
  light() { this.stage.mood(0, 0, 0); this.stage.survey([this.who.root, ...this.bees.map(b => b.root)]); this.stage.mood(this.fog, this.night, this.rain); }

  /** Draws everything once behind the loading screen. Otherwise the graphics card prepares some thirty shaders the first time the face camera opens, which is when the bee arrives. */
  rehearse(shot: 'form' | 'office' = 'form') {
    // What holds a lamp stays as it is: the number of lamps is part of every shader.
    const was: [THREE.Object3D, boolean, boolean][] = [], lamp = (o: THREE.Object3D) => { let l = false; o.traverse(x => { l ||= !!(x as THREE.Light).isLight; }); return l; }; this.update(0, shot, null, null, true);
    // The Desk opens its face camera only for the bee, so it is opened here by hand.
    if (shot === 'office') this.cams.faceRect = { x: 0, y: 0, w: innerWidth / 16, h: innerHeight / 16 };
    const never = shot === 'office' ? [...this.setpieces.root.children, this.rival.root, this.weather.mesh] : [];
    this.stage.scene.traverse(o => was.push([o, o.visible, o.frustumCulled])); for (const [o, seen] of was) { o.frustumCulled = false; if (!seen && !lamp(o) && !never.includes(o)) o.visible = true; }
    // Shadows are drawn with the number of lamps from the picture before, and the face camera sees only one. So: once with it, twice without.
    this.stage.resize(innerWidth / 16, innerHeight / 16); this.draw(); this.cams.faceRect = null; this.draw(); this.draw(); this.stage.resize(); for (const [o, seen, culled] of was) { o.visible = seen; o.frustumCulled = culled; } this.reset();
  }

  // Places a bee can go. Metres.
  site(spot: 'nose' | 'left' | 'right' | 'hat', out: { x: number; y: number; z: number }) { const p = this.who.site(spot, this.tmp); out.x = p.x; out.y = p.y; out.z = p.z; return out; }
  head(out: { x: number; y: number; z: number }) { const p = this.who.face(this.tmp); out.x = p.x; out.y = p.y; out.z = p.z; return out; } private tmp = V();

  /** Same bones: only repaint. Other bones: a new head. `prizes` are worn on the chest. */
  person(p: Person, prizes: readonly string[] = []) {
    this.wear(prizes); const l = lookOf(p); const build = { woman: !!p.madam, size: BUILDS[p.build]!.value }; if (this.who.dress(build)) { this.worn = ''; this.wear(prizes); if (this.seated) this.sit(true); }
    const id = p.face + p.madam * 10, key = id + p.madam * p.bun * 100; if (key === this.face) { this.who.head.look(l); return; } let d = this.faces.get(id); if (!d) { d = this.cast.make(p.face, p.face, 0, !!p.madam, p.madam ? 0.9 : 1); this.faces.set(id, d); } this.face = key;
    this.who.setHead(d, this.maps, l); this.who.root.traverse(x => x.layers.enable(PEOPLE)); if (this.seated) this.sit(true);
  }
  private worn = ''; wear(prizes: readonly string[]) { const k = prizes.join(); if (k === this.worn) return; this.worn = k; this.who.body.wear(prizes); }
  reset() { this.photo = this.req = null; this.sweat = this.heat = this.feel = this.rain = this.smile = this.missed = 0; this.city.reset(); this.setpieces.set('none'); this.weather.update(0, 0); this.rival.root.visible = false; this.cone.visible = false; this.who.root.visible = true; this.cams.snap(); this.cams.split = this.cams.pip = 0; }
  /** Up at the desk the conductor is only visible to the face camera: the main camera is their eyes. */
  sit(on: boolean) { this.seated = on; this.office.show(on); const r = this.who.root; r.position.set(0, TOP, 0); r.rotation.y = 0; if (on) { r.position.copy(DESK).add(V(0, -1.62, 0)).add(V(Math.sin(0.74), 0, Math.cos(0.74)).multiplyScalar(0.55)); r.rotation.y = 0.74; } r.traverse(x => { if (on) x.layers.set(PEOPLE); else { x.layers.enable(0); x.layers.enable(PEOPLE); } }); }
  becomeCone() { this.who.root.visible = false; this.cone.visible = true; this.traffic.puff(0, 1.6, 0, 14, 0.9); this.photo = this.photo ?? null; }
  snapshot(kind: PhotoKind, sev: number, delay: number, at?: [number, number]) { if (sev >= Math.max(this.photo?.sev ?? -1, this.req?.sev ?? -1)) this.req = { kind, sev, t: delay, ...(at ? { at } : {}) }; }
  flush() { if (!this.photo && !this.req) this.req = { kind: 'none', sev: 0, t: 0 }; if (this.req) this.press(); return this.photo!; }

  private press() {
    const q = this.req!, c = document.createElement('canvas'); this.req = null; c.width = 1000; c.height = 640; const W = innerWidth, H = innerHeight, asp = 1000 / 640, rw = Math.min(W, H * asp), rh = rw / asp, cam = new THREE.PerspectiveCamera(q.at ? 40 : 30, asp, 0.1, 1500), up = V(0, 1, 0), turn = (v: THREE.Vector3) => v.applyAxisAngle(up, this.yaw), head = this.who.root.position.clone().add(V(0, 1.5, 0));
    if (q.at) { const at = V(q.at[0], 0.9, q.at[1]); cam.position.copy(turn(V(-2.4, 2.4, 5.2))); cam.position.lerp(at.clone().setY(2.4), -0.15); cam.lookAt(at.lerp(head, 0.25)); } else { cam.position.copy(head).add(turn(V(0.75, -0.15, -2.55))); cam.lookAt(head.clone().add(V(0, -0.04, 0))); }
    this.who.head.distance('near'); const beam = this.statue.beam.visible; this.statue.beam.visible = false; this.stage.render({ cam, rect: { x: 0, y: 0, w: rw, h: rh } }, null, 'press'); this.statue.beam.visible = beam; const s = this.stage.renderer.domElement, k = s.width / W, g = c.getContext('2d')!; g.drawImage(s, 0, 0, rw * k, rh * k, 0, 0, 1000, 640);
    // Newsprint: warm ink, visible dots.
    g.globalCompositeOperation = 'screen'; g.fillStyle = '#2b2a2d'; g.fillRect(0, 0, 1000, 640); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#efe9da'; g.fillRect(0, 0, 1000, 640); g.globalAlpha = 0.16; g.fillStyle = '#2b2a2d'; for (let y = 0; y < 640; y += 5) for (let x = (y / 5) % 2 ? 2.5 : 0; x < 1000; x += 5) g.fillRect(x, y, 2, 2); this.photo = { kind: q.kind, sev: q.sev, canvas: c };
  }

  /** The film about the conductor: what is being shown, and how far into it we are. */
  film: { reel: Reel; k: number } | null = null; private extras = new Traffic(() => 0.5);
  /** One car, waiting to be pointed at. It is still waiting at the end. */
  screen(on: boolean) { this.film = null; this.extras.clear(); if (on) { this.extras.spawn(3, 'car', 30); for (let i = 0; i < 240; i++) this.extras.update(1 / 60, [false, false, false, false], false, false, {}); } }
  private behind = false;
  update(dt: number, shot: Shot, s: Shift | null, desk: Desk | null, calm: boolean) {
    const drill = s?.routine ?? null; this.behind = shot === 'play' && !drill;
    this.t += dt; const t = this.t, ease = (k: number) => 1 - Math.exp(-dt * k), goal = s ? -s.heading * Math.PI / 2 : 0, d = Math.atan2(Math.sin(goal - this.yaw), Math.cos(goal - this.yaw)); this.yaw += d * ease(11); if (!this.seated) this.who.root.rotation.y = this.yaw;
    const fog = s?.fog ?? 0, night = s?.night ?? 0, rain = s?.rain ?? 0; this.fog += (fog - this.fog) * ease(0.9); this.night += (night - this.night) * ease(night ? 6 : 3); this.rain += (rain - this.rain) * ease(1.8); if (Math.abs(fog - this.fog) < 0.003) this.fog = fog; if (Math.abs(night - this.night) < 0.003) this.night = night; if (Math.abs(rain - this.rain) < 0.003) this.rain = rain; this.stage.mood(this.fog, this.night, this.rain); this.city.electricity(1 - this.night); this.traffic.night = Math.max(this.night, this.fog * 0.6, this.rain * 0.55); this.weather.update(dt, this.rain);
    const near = !!s?.beeNear, landed = s?.bee.state === 'land', arms = !s ? IDLE : drill ? [mirrored(s.arms[1]!), mirrored(s.arms[0]!)] : s.arms, tired = s ? Math.max(s.tired[1]!, s.tired[0]! * 0.9) : 0; if (s) this.heat += (tired - this.heat) * ease(2.5); else this.heat = 0;
    const deskBee = desk?.bee === 'on', wantSweat = clamp((s?.ceremony ? 0.25 + this.heat * 0.75 : near || deskBee ? 0.4 : 0) + this.rain * 0.45, 0, 1); this.sweat += (wantSweat - this.sweat) * ease(0.5); const fear = s?.cone ? 0 : landed || deskBee ? 0.85 : near ? 0.35 : 0; this.feel += (fear - this.feel) * ease(5);
    const f = this.film, take = f?.reel.take, shown = f ? framing(f.reel.take, calm ? 0.5 : f.k, innerWidth / innerHeight) : null; if (f) { this.cone.visible = take === 'cone'; this.who.root.visible = take !== 'cone'; }
    // Bees first: the eyes follow them.
    let look: THREE.Vector3 | null = take === 'face' ? shown!.eye.clone() : take === 'dream' ? V(3, 4.6, -7) : null; this.who.root.updateMatrixWorld(true);
    this.bees.forEach((v, i) => { const b = s?.bees[i], r = v.root; if (deskBee && !i) { r.visible = true; this.office.perch(r.position); r.scale.setScalar(0.034); r.rotation.set(0, 0.74 + 2.5 + Math.sin(t * 0.3) * 0.3, 0); v.update(t, 0, 0); return; } r.scale.setScalar(0.0185); r.visible = !!b && b.state !== 'gone'; if (!b || !r.visible) return; const p = b.state === 'land' ? this.who.site(b.spot, this.tmp) : this.tmp.set(b.pos.x, b.pos.y, b.pos.z); r.position.copy(p); if (b.state === 'land') { if (b.spot === 'nose') r.quaternion.setFromRotationMatrix(turned.extractRotation(this.who.perch(Math.sin(t * 0.6) * 0.16))); else if (b.spot !== 'hat') r.quaternion.setFromRotationMatrix(turned.extractRotation(this.who.wrist(b.spot))); else r.rotation.set(0.1, this.yaw + 1.1, 0, 'YXZ'); } else r.rotation.set(-0.25, Math.atan2(-b.vel.x, -b.vel.z), 0, 'YXZ'); v.update(t, b.state === 'land' ? 0 : 1, b.anger, b.state === 'land' && b.spot === 'nose' ? this.who.skinUnder(r) : b.state === 'land' && b.spot !== 'hat' ? round : undefined, b.spot === 'nose' && b.state === 'land'); if (b.near && !look) look = r.position.clone(); });
    // A limb that was moved a moment ago is still up. In the mirror his left is on the right.
    const lift = (x: number) => clamp(1.25 - Math.abs(x - 0.13) / 0.2, 0, 1), m = drill?.moved, now = m ? { legL: lift(m.legL), legR: lift(m.legR), squat: lift(m.squat) } : null, legs: [number, number, number] = now ? [now.legR, now.legL, now.squat] : [0, 0, 0]; if (now) this.setpieces.troupe.update(dt, { arms: s!.arms, ...now }); if (drill && drill.misses !== this.missed) { this.missed = drill.misses; if (this.missed) this.setpieces.troupe.drop(this.missed * 7); } if (drill && drill.end !== this.exercise) { this.exercise = drill.end; this.setpieces.troupe.stand(); }
    this.smile += ((take === 'dream' ? 0.62 * clamp(f!.k * 3 - 0.6, 0, 1) : s?.cone ? 0 : s?.smile.width ?? 0) - this.smile) * ease(take === 'dream' ? 3 : 14);
    const stress = clamp(this.heat * 1.05 + (s && s.dignity < 35 ? 0.25 : 0), 0, 1); this.who.update(dt, arms, { stress, fear: this.feel, sweat: this.sweat, flail: s?.flail ?? 0, swat: s?.swat ?? 0, look, grudge: 0, smile: this.smile, ache: s?.smile.tired ?? 0, itch: s?.itch.level ?? 0, legs }); this.who.root.updateMatrixWorld(true);
    const hand = (o: THREE.Object3D, k: 'left' | 'right', on: boolean) => { o.visible = on; if (on) { this.who.site(k, o.position); o.rotation.y = this.yaw; } }; const alive = !!s && !s.cone; hand(this.fish, 'left', alive && s!.prop === 'fish'); hand(this.candles[0]!, 'left', alive && s!.prop === 'cake'); hand(this.candles[1]!, 'right', alive && s!.prop === 'cake'); if (this.fish.visible) { this.fish.rotation.z = arms[0]!.y * 0.4; this.fish.position.y += 0.09; } for (const c of this.candles) { const f = c.getObjectByName('flame')!; f.scale.set(1 + Math.sin(t * 23) * 0.08, 2.1 + Math.sin(t * 17) * 0.25, 1); }
    if (this.fish.visible) this.fish.getObjectByName('fish')!.rotation.x = Math.sin(t * 1.3) * 0.12;
    const set = s?.setpiece ?? 'none'; this.setpieces.set(set); this.setpieces.update(t);
    this.rival.root.visible = set === 'exchange'; if (this.rival.root.visible) this.rival.update(dt, t, s?.demand ?? null);
    this.traffic.update(desk?.traffic.cars ?? s?.traffic.cars ?? (f ? this.extras.cars : []), dt); this.city.walkers(s?.walkers ?? [], t); this.city.update(dt, t); this.office.update(dt, desk ? desk.go : null, desk?.form ?? null);
    const yaw = s ? s.yaw : desk?.watched ? -0.33 : Math.sin(t * 0.16) * 0.7, watching = s ? s.watch : Math.abs(yaw) < 0.42; this.watching += ((watching ? 1 : 0) - this.watching) * ease(6); this.city.sign.update(this.watching, 1 - this.night); this.statue.update(yaw, watching, drill ? 0.06 : s && !s.cone ? (0.35 + 0.65 * (s.ceremony ? 1 : this.night)) * (1 + this.night * 1.2) : desk ? 0 : 0.4, t, !!s?.turning, set === 'maintenance');
    const film = this.stage.film; film.red.value += ((s?.ceremony && s.watch && !s.ok ? 1 : 0) - film.red.value) * ease(6); if (this.req && (this.req.t -= dt) <= 0) this.press();
    this.cams.update(dt, t, shot, { yaw: this.seated ? 0.74 : this.yaw, ceremony: !!s?.ceremony && !s.cone && !drill, dance: !!drill, face: !!s && !s.cone && (near || s.flail > 0 || s.mood === 'smile' || s.itch.level > 0.2 || !!drill), head: this.who.face(), still: calm, close: landed ? 1 : 0, eye: this.office.eye, look: this.office.look, film: shown });
    if (shown) { const c = this.cams.face, W = innerWidth, H = innerHeight; this.cams.faceRect = PORTRAITS.includes(take!) ? { x: 0, y: 0, w: W, h: H } : null; c.position.copy(shown.eye); c.fov = shown.fov; c.aspect = W / H; c.lookAt(shown.look); c.updateProjectionMatrix(); }
    if (deskBee) { const w = Math.min(330, innerWidth * 0.34); this.cams.faceRect = { x: innerWidth - w - 14, y: 80, w, h: w * 0.9 }; const c = this.cams.face, h = this.who.face(); c.position.copy(h).add(V(-Math.sin(0.6), -0.03, -Math.cos(0.6)).multiplyScalar(1.05)); c.fov = 25; c.aspect = 1 / 0.9; c.lookAt(h); c.updateProjectionMatrix(); } else if (shot === 'office') this.cams.faceRect = null;
  }
  draw() { const c = this.cams, f = c.faceRect; this.who.head.distance(this.seated ? 'none' : this.behind ? 'far' : 'near'); this.stage.render({ cam: c.main, rect: c.mainRect }, f ? { cam: c.face, rect: f, at: this.who.face(), yaw: this.seated ? 0.74 : this.yaw } : null); }
}
const mirrored = (a: { x: number; y: number }) => ({ x: -a.x, y: a.y });
const IDLE = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
