// The shift: script, rules, cameras, HUD and tomorrow's newspaper.
import * as THREE from 'three';
import { buildWorld, PINK } from './world.js';
import { Conductor } from './conductor.js';
import { Traffic } from './traffic.js';
import { Bee } from './bee.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { NAMES } from './names.js';

const $ = id => document.getElementById(id), clamp = THREE.MathUtils.clamp, DEG = 180 / Math.PI;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
await Promise.race([document.fonts.load('40px "Bowlby One"').catch(() => {}), new Promise(r => setTimeout(r, 1800))]);

const canvas = $('view');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch (e) { $('load').textContent = 'This browser could not start 3D graphics, so the capital cannot be shown.'; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setScissorTest(true);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.1, 400), faceCam = new THREE.PerspectiveCamera(34, 1, 0.05, 300), pressCam = new THREE.PerspectiveCamera(50, 1.5, 0.1, 300);
const { statue, people } = buildWorld(scene), who = new Conductor(scene), traffic = new Traffic(scene), bee = new Bee(scene), input = new Input(), sound = new Sound();

// ---------- State ----------
const S = { mode: 'title', script: null, wait: null, t: 0, paused: false };
function reset() {
  Object.assign(S, {
    dignity: 100, ceremony: false, fishArm: false, motorcade: false, silence: null, watch: true, watchT: 5, yaw: 0, yawTo: 0, fake: false, tired: [0, 0],
    hurry: 0, shake: 0, split: 0, pip: 0, still: 0, bestStill: 0, hintZones: null, lastDown: [0, 0], wasPose: ['down', 'down'], crispT: 0, dropT: 0, away: 0,
    stats: { through: 0, crashes: 0, stings: 0, honks: 0 }, photo: null, photoReq: null, camAng: 0, cone: false, anthem: false, heat: 0, quiet: 0, vipStop: 0,
  });
  sound.music.play(null); sound.music.restart('king'); sound.music.restart('bee'); traffic.clear(); bee.state = 'gone'; bee.mesh.visible = false; who.face(0); who.flail = who.swat = 0; who.bowl.visible = false; who.root.visible = true; who.cone.visible = false;
  people.forEach(p => { p.rotation.x = 0; p.fall = 0; }); $('clock').hidden = true; hint(''); say('');
}

// ---------- Words ----------
let sayT = 0;
function say(text, secs = 5) { $('speech').textContent = text; $('speaker').classList.toggle('on', !!text); sayT = secs; if (text) sound.babble(Math.round(text.length / 4)); }
const LABEL = { pad: { swat: 'A', turnL: 'LB', turnR: 'RB', whistle: 'RT' }, keys: { swat: 'Space', turnL: 'Q', turnR: 'E', whistle: 'F' }, touch: { swat: 'Swat', turnL: 'Turn ↶', turnR: 'Turn ↷', whistle: 'Whistle' } };
let hintRaw = '';
function hint(raw) { hintRaw = raw; const l = LABEL[input.device]; $('hint').textContent = raw.replace(/\{(\w+)\}/g, (_, k) => l[k]); $('hint').hidden = !raw; }
function pop(text, bad) { for (const o of [...$('pops').children]) if (o.textContent === text) o.remove(); const e = document.createElement('div'); e.className = 'pop' + (bad ? ' bad' : ''); e.textContent = text; e.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px'); $('pops').append(e); setTimeout(() => e.remove(), 1500); }
function dignity(n, text) { S.dignity = clamp(S.dignity + n, 0, 100); if (text) pop(text, n < 0); }

// ---------- Pose reading ----------
function pose(i, st) {
  const m = Math.hypot(st.x, st.y); if (m < 0.5) return 'down';
  const a = Math.atan2(st.y, st.x * (i ? 1 : -1)) * DEG;
  if (Math.abs(a) < 32) return 'out'; if (Math.abs(a - 90) <= 24) return 'up'; if (a > 114 && a < 166) return 'salute'; if (a < -58 && a > -122) return 'down'; return 'mid';
}
const wander = (t, i) => (Math.sin(t * 0.83 + i * 2) + Math.sin(t * 1.37 + i * 5) * 0.7 + Math.sin(t * 2.9 + i) * 0.3) / 1.7;

// ---------- Photographs ----------
// The paper always prints the worst thing that happened.
function snapshot(kind, sev, delay, at) { if (S.mode !== 'play') return; const best = Math.max(S.photo?.sev ?? -1, S.photoReq?.sev ?? -1); if (sev >= best) S.photoReq = { kind, sev, t: delay, at }; }
function takePhoto() {
  const r = S.photoReq; S.photoReq = null; const fwd = -who.yaw; // heading angle, clockwise
  const rel = (x, y, z) => new THREE.Vector3(x * Math.cos(fwd) - z * Math.sin(fwd), y, x * Math.sin(fwd) + z * Math.cos(fwd));
  if (r.at) { const p = new THREE.Vector3(r.at[0], 1.2, r.at[1]), d = p.clone().setY(0).normalize(); pressCam.fov = 58; pressCam.position.copy(p).addScaledVector(d, 6.5).add(new THREE.Vector3(-d.z * 3, 1.2, d.x * 3)); pressCam.lookAt(p.x * 0.4, 2.2, p.z * 0.4); }
  else { pressCam.fov = 48; pressCam.position.copy(rel(-1.7, 2.6, -4.2)); pressCam.lookAt(0, 2.75, 0); }
  const W = renderer.domElement.width / renderer.getPixelRatio(), H = renderer.domElement.height / renderer.getPixelRatio();
  let w = W, h = W / 1.5; if (h > H) { h = H; w = H * 1.5; }
  pressCam.updateProjectionMatrix(); statue.beam.visible = false; traffic.puffs.forEach((q, i) => { q.visible = i % 3 === 0 && r.kind === 'none'; });
  renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.render(scene, pressCam);
  const c = document.createElement('canvas'); c.width = 720; c.height = 480; const g = c.getContext('2d'), k = renderer.getPixelRatio();
  g.drawImage(renderer.domElement, 0, (H - h) * k, w * k, h * k, 0, 0, 720, 480);
  const im = g.getImageData(0, 0, 720, 480), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const x = (i / 4) % 720, y = (i / 2880) | 0, l = (d[i] * 0.35 + d[i + 1] * 0.5 + d[i + 2] * 0.15 - 128) * 1.35 + 138, dot = (Math.sin((x + y) * 1.05) * Math.sin((x - y) * 1.05)) * 26; const o = clamp(l + dot, 14, 238); d[i] = o; d[i + 1] = o * 0.985; d[i + 2] = o * 0.95; }
  g.putImageData(im, 0, 0); S.photo = { ...r, canvas: c }; traffic.puffs.forEach(q => { q.visible = true; });
}

// ---------- Things that happen ----------
const ev = {
  honk(c) { S.stats.honks++; sound.horn(c.id); input.bump(0.1, 0.35, 180); dignity(-1); chip((c.from - who.heading + 4) % 4); },
  through(c) { S.stats.through++; if (!c.vip) { dignity(2); sound.good(); } },
  screech() { sound.screech(); },
  crash(x, z, a, b) { S.stats.crashes++; const vip = a.vip || b.vip; dignity(vip ? -30 : -14, vip ? 'That was the motorcade' : 'Collision'); sound.crash(); input.bump(1, 1, 480); S.shake = 1; snapshot(vip ? 'vipcrash' : 'crash', vip ? 9 : 6, 0.22, [x, z]); const p = people[Math.floor(Math.random() * people.length)]; p.fall = 1; },
  land(spot) { input.bump(0, 0.6, 120); if (!S.beeTold) { S.beeTold = true; hint(S.ceremony ? 'Bee! Move slowly. Press {swat}, but only while the statue looks away' : 'Bee! Sudden moves make it sting. Press {swat} while the statue looks away'); } },
  sting() { S.stats.stings++; who.flail = 1.35; S.quiet = 1.5; dignity(-10, 'Stung'); sound.sting(); sound.music.play(null); sound.music.collapse(); input.bump(1, 1, 900); S.shake = 0.7; S.still = 0; snapshot('sting', 8, 0.33); },
};
function chip(rel) { const e = document.querySelector(`.chip[data-rel="${rel}"]`); if (!e) return; e.classList.remove('honk'); void e.offsetWidth; e.classList.add('honk'); }

// ---------- The script ----------
const sec = n => { let t = n; return dt => (t -= dt) <= 0; };
const until = (fn, max = 1e9) => { let t = max; return dt => (t -= dt) <= 0 || fn(); };
const cleared = () => traffic.cars.every(c => c.out || c.wreck || c.gone);
const intro = {
  *full() {
    say(`Good morning, ${NAMES.country}! It is six o’clock. There is no traffic. Well done.`, 6); yield sec(4.5);
    say('Correction. There is one car.', 5); traffic.spawn(3); yield sec(3);
    hint('Car on your left. Point your left arm at it'); S.hintZones = ['out', null]; yield until(cleared, 60); hint(''); S.hintZones = null;
    yield sec(1); say('Magnificent. Another car, from the right. It is a different car.', 5); traffic.spawn(1); yield sec(2.5);
    hint('Now the right arm. Drop it to stop the next car'); S.hintZones = [null, 'out']; yield until(cleared, 60); hint(''); S.hintZones = null;
    yield sec(1); say('A car is behind you. It has been there for some time.', 5); traffic.spawn(2, 'car', { d: 40 }); yield sec(2);
    hint('Turn with {turnL} or {turnR}, then point at it'); yield until(cleared, 60); hint(''); yield sec(1.2);
    say('Citizens, it is rush hour. We expect as many as eleven cars.', 6);
    for (const [from, gap] of [[0, 2.5], [1, 2.4], [3, 3.2], [2, 2.6]]) { traffic.spawn(from); yield sec(gap); }
    hint('Hold an arm straight up to freeze everybody'); bee.arrive(); yield sec(4); hint('');
    for (const [from, gap] of [[3, 2.6], [1, 3], [0, 2], [2, 2.6], [3, 2.6], [0, 2.4], [1, 2]]) { traffic.spawn(from); yield sec(gap); }
    yield until(cleared, 34); bee.leave(); hint(''); traffic.cars.forEach(c => { if (!c.out) c.gone = true; }); yield sec(1.5);
  },
  *silence() { yield sec(0.6); },
};
function* shift(kind) {
  yield* intro[kind](); yield* silence(); yield* motorcade();
  say('The shift is over. Your replacement will arrive when there is one.', 5); yield sec(3.5); finish();
}
function* silence() {
  say(`Sad news. ${NAMES.fish}, goldfish and close adviser to ${NAMES.short}, has passed away.`, 6); sound.gong(); yield sec(5);
  say('There will now be a minute of silence, performed by the State Orchestra. Face the statue and salute.', 7); S.hintZones = ['down', 'salute'];
  hint('Face the statue. Right arm: up and inward to salute. Left arm down'); yield until(() => who.heading === 0 && S.poses[1] === 'salute', 16);
  who.heading !== 0 && who.turn(who.heading === 3 ? 1 : -1); hint(''); sound.gong();
  S.ceremony = true; S.silence = 34; S.watchT = 5.5; S.watch = true; S.yawTo = 0; $('clock').hidden = false; S.beeTold = false;
  yield sec(2.5); hint('Your arm gets tired and drifts. Steer the dot back into the pink'); yield sec(5); hint('When the statue looks away, drop your arm and rest'); bee.arrive(); yield sec(6); hint('');
  yield until(() => S.silence < 14); people[2].fall = 1; sound.slap(); yield until(() => S.silence < 3);
  S.silence += 32; say('By popular demand, the minute has been extended. Please also hold the fish.', 6); sound.gong(); who.bowl.visible = true; S.fishArm = true; S.hintZones = ['out', 'salute'];
  hint('Left arm out to the side as well'); yield sec(5); hint(''); yield until(() => S.silence <= 0);
  $('clock').hidden = true; S.silence = null; sound.gong(); say('The silence was very good. It will be repeated tomorrow, louder.', 5); yield sec(1.2);
  who.bowl.visible = false; S.fishArm = false; S.ceremony = false; S.hintZones = null; S.dignity = Math.min(100, S.dignity + 10); yield sec(4);
}
function* motorcade() {
  say(`Attention! ${NAMES.leader} is coming. He must not stop. He does not know how.`, 6); S.motorcade = true; S.ceremony = true; S.watch = true; S.yawTo = 0; S.hintZones = ['out', 'salute'];
  hint('Keep saluting, and wave him through with your left arm'); sound.music.restart('anthem'); S.anthem = true; traffic.spawn(0);
  for (const type of ['limo', 'limo', 'tank', 'limo', 'marshal', 'limo']) { traffic.spawn(3, type); yield sec(1.6); if (type === 'tank') { hint(''); bee.arrive(); } }
  yield until(() => traffic.cars.filter(c => c.vip).every(c => c.out || c.wreck || c.gone), 45); S.anthem = false;
  S.motorcade = S.ceremony = false; S.hintZones = null; bee.leave(); say('He is gone. You may blink.', 4); yield sec(4.5);
}

// ---------- Statue ----------
function updateStatue(dt) {
  S.watchT -= dt;
  if (S.motorcade) { S.yawTo = 0; }
  else if (S.watchT <= 0) {
    if (S.fake) { S.yawTo = 0; S.fake = false; S.watchT = 3 + Math.random() * 2; }
    else if (S.yawTo === 0) { const side = Math.random() < 0.5 ? -1 : 1; S.fake = S.ceremony && Math.random() < 0.28; S.yawTo = side * (S.fake ? 0.3 : 1.25); S.watchT = S.fake ? 0.8 : S.ceremony ? 3.4 + Math.random() * 1.6 : 6 + Math.random() * 3; }
    else { S.yawTo = 0; S.watchT = S.ceremony ? 5 + Math.random() * 3.5 : 5 + Math.random() * 2; }
  }
  const diff = S.yawTo - S.yaw, rate = 1.5 * dt, moving = Math.abs(diff) > 0.01; S.yaw += clamp(diff, -rate, rate);
  statue.head.rotation.y = S.yaw + (moving ? Math.sin(S.t * 60) * 0.006 : 0); S.grind = moving && S.mode === 'play';
  S.watch = Math.abs(S.yaw) < 0.42; statue.eyeMat.color.setHex(S.watch ? PINK : 0x4a4847); statue.beam.visible = S.mode === 'play' && S.ceremony; statue.beam.material.opacity = S.watch ? 0.17 : 0.07;
}

// ---------- One step ----------
const sticks = [{ x: 0, y: 0, pose: 'down' }, { x: 0, y: 0, pose: 'down' }];
S.poses = ['down', 'down'];
function step(dt) {
  S.t += dt; const playing = S.mode === 'play' && !S.cone;
  if (S.script && S.mode === 'play') { while (S.script && (!S.wait || S.wait(dt))) { const n = S.script.next(); if (n.done) { S.script = null; break; } S.wait = n.value; break; } }
  if (sayT > 0 && (sayT -= dt) <= 0) $('speaker').classList.remove('on');

  // Tiredness makes the arm drift; correcting it is the player's job.
  const easy = input.device === 'keys' ? 0.55 : 1, landed = bee.state === 'land';
  sticks.forEach((st, i) => {
    const r = input.sticks[i], m = Math.hypot(r.x, r.y), up = m > 0.4; let x = r.x, y = r.y;
    S.tired[i] = clamp(S.tired[i] + dt * (up ? (S.ceremony ? 1 / 11 : 1 / 45) : -1 / 1.8), 0, 1);
    if (up && playing) { const f = S.tired[i] ** 1.2, a = (f * (S.ceremony ? (i ? 46 : 26) : 14) * wander(S.t, i) * (landed ? 1.3 : 1) * easy + Math.sin(S.t * 47 + i) * f * 2.2) / DEG, c = Math.cos(a), s = Math.sin(a); x = r.x * c - r.y * s; y = r.x * s + r.y * c; }
    if (!playing) x = y = 0; if (who.flail > 0) { const p = S.t * 21 + i; x = Math.cos(p); y = Math.sin(p); }
    st.x = x; st.y = y; st.pose = pose(i, st);
    if (st.pose === 'down') S.lastDown[i] = S.t;
    if (st.pose !== S.wasPose[i]) { if (playing && ['out', 'up', 'salute'].includes(st.pose)) { if (S.t - S.lastDown[i] < 0.15 && who.flail <= 0 && S.t > S.crispT && !S.ceremony) { S.crispT = S.t + 2.5; dignity(1, 'Crisp'); } if (S.t - S.lastDown[i] < 0.4) { sound.snap(); input.bump(0, 0.35, 70); } } S.wasPose[i] = st.pose; }
  });
  S.poses = sticks.map(s => s.pose);

  if (playing) {
    if (who.flail <= 0) {
      for (const [act, k] of [['turnL', -1], ['turnR', 1]]) if (input.take(act)) { if (S.ceremony) { if (S.watch) { dignity(-2, 'Do not turn your back'); sound.tut(); } } else { who.turn(k); sound.heel(); input.bump(0.25, 0, 80); if (landed) bee.anger += 0.5; } }
      if (input.take('swat')) {
        who.swat = 0.34; S.still = 0; sound.slap(); input.bump(0.5, 0.3, 110); const hit = bee.swat(S.ceremony ? 5 + Math.random() * 3 : 9);
        if (S.watch) { dignity(-8, 'He saw that'); sound.tut(); snapshot('caught', 5, 0.08); } else if (hit) pop('Unseen');
      }
      if (input.take('whistle')) { sound.whistle(); input.bump(0, 0.8, 380); if (S.silence !== null) { dignity(-12, 'It was a minute of silence'); snapshot('whistle', 7, 0.1); } else { S.hurry = 2; traffic.cars.forEach(c => { c.wait = 0; }); } }
    }
    S.hurry -= dt;
    // Arms pointing out release the road on that side. A flailing conductor releases all of them.
    const open = [false, false, false, false], h = who.heading;
    if (sticks[0].pose === 'out') open[(h + 3) % 4] = true; if (sticks[1].pose === 'out') open[(h + 1) % 4] = true;
    if (S.silence !== null) open.fill(false); if (who.flail > 0 && S.silence === null) open.fill(true);
    const halt = who.flail <= 0 && (sticks[0].pose === 'up' || sticks[1].pose === 'up'); S.open = open; S.halt = halt;
    traffic.update(dt, open, halt, S.hurry, ev);

    if (S.ceremony) {
      const ok = sticks[1].pose === 'salute' && sticks[0].pose === (S.fishArm || S.motorcade ? 'out' : 'down') && who.swat <= 0 && who.flail <= 0; S.ok = ok;
      if (S.watch && !ok && who.flail <= 0) { S.dropT += dt; if (S.dropT > 0.35) { dignity(-(S.motorcade ? 4 : 6) * dt); if (S.t > S.away) { S.away = S.t + 1.8; pop('Hold the pose', true); sound.tut(); } if (S.dropT > 1) snapshot('drop', 3, 0.05); } } else S.dropT = 0;
      if (ok) { S.still += dt; dignity(0.8 * dt); S.bestStill = Math.max(S.bestStill, S.still); } else if (S.watch) S.still = 0;
      if (S.motorcade && traffic.cars.some(c => c.vip && c.stuck && c.d < 14)) { S.vipStop += dt; dignity(-9 * dt); if (S.vipStop > 0.5 && S.t > S.away) { S.away = S.t + 1.8; pop('The motorcade has stopped', true); } if (S.vipStop > 1) snapshot('vipstop', 4, 0.05); } else S.vipStop = 0;
    } else S.ok = true;
    if (S.silence !== null) { S.silence = Math.max(0, S.silence - dt); $('clock').firstElementChild.textContent = '0:' + String(Math.ceil(S.silence)).padStart(2, '0'); }
    bee.update(dt, who, { spots: S.ceremony ? ['nose', 'nose', 'right', 'hat'] : ['nose', 'left', 'right', 'hat'], stay: S.ceremony ? 9 : 6, rest: S.ceremony ? 7 : 10, motion: Math.max(...input.speed) }, ev);
    if (S.dignity <= 0) { S.cone = true; S.ceremony = false; S.script = null; S.anthem = false; hint(''); $('clock').hidden = true; if (!S.photoReq && !S.photo) takeLater('drop'); S.coneT = 1.0; }
  } else if (S.mode === 'play' && S.cone) {
    traffic.update(dt, [true, false, true, false], false, 0, {});
    if ((S.coneT -= dt) <= 0 && who.root.visible) { who.root.visible = false; who.cone.visible = true; bee.state = 'gone'; bee.mesh.visible = false; sound.slap(); traffic.puff(0, 2, 0, 1.4); traffic.puff(0.4, 1.4, 0.3, 1.2); say('The conductor has retired to the countryside. Voluntarily, and at once.', 5); S.script = (function* () { yield sec(4.8); finish(); })(); S.wait = null; }
  }
  updateStatue(dt);
  for (const p of people) if (p.fall && p.rotation.x > -1.5) p.rotation.x = Math.max(-1.5, p.rotation.x - dt * (0.4 + -p.rotation.x * 5));
  const stress = clamp((S.ceremony ? Math.max(S.tired[1], S.tired[0]) : 0) * 0.8 + (landed ? 0.35 + bee.anger * 0.5 : 0), 0, 1);
  who.fear += ((bee.near ? (landed ? 1 : 0.55) : 0) - who.fear) * Math.min(1, dt * 6);
  who.update(dt, sticks, bee.near ? bee.pos : S.ceremony ? null : null, S.mode === 'play' ? stress : 0);

  // Rumble: a heartbeat for the tired arm, a flutter for the bee, a low growl for turning stone.
  if (playing) {
    // Bee in the air: Bumblebee. Holding the pose: Mountain King, faster as the arm gives out. Bee on you in traffic: everyone holds their breath.
    const m = sound.music, flying = bee.state === 'orbit' || bee.state === 'dive'; S.quiet -= dt;
    S.heat += (Math.max(S.tired[1], S.tired[0] * 0.9) - S.heat) * Math.min(1, dt * 2.5); m.heat = flying && !S.anthem ? 0.5 : clamp(S.heat + (landed ? 0.2 : 0), 0, 1); m.level = S.anthem ? 0.9 : flying ? 0.85 : 0.55 + S.heat * 0.45;
    m.play(S.quiet > 0 ? null : S.anthem ? 'anthem' : flying ? 'bee' : S.ceremony ? 'king' : null); m.update();
    const p = m.track === 'king' ? m.pulse() : null, beat = p ?? Math.max(0, Math.sin(S.t * 7.5)) ** 6 + Math.max(0, Math.sin(S.t * 7.5 - 0.9)) ** 6 * 0.7, dist = bee.near ? bee.pos.distanceTo(who.head.getWorldPosition(new THREE.Vector3())) : 9;
    const strong = (S.ceremony ? Math.max(...S.tired) * 0.55 * beat : 0) + (S.grind ? 0.22 : 0) + (S.ceremony && S.watch && !S.ok ? 0.5 : 0);
    const weak = bee.near ? (landed ? 0.3 + bee.anger * 0.7 : clamp(0.42 - dist * 0.16, 0, 0.3)) * (0.65 + 0.35 * Math.sin(S.t * 40)) : 0;
    input.rumble(strong, weak); const rel = bee.pos.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -who.yaw);
    sound.bee(bee.state === 'gone' ? 0 : clamp(1.15 - dist * 0.32, 0.03, 1) * (landed ? 0.55 : 1), rel.x / 1.6, landed ? 170 + bee.anger * 160 : 225, S.t);
  } else { sound.music.play(null); sound.bee(0, 0, 200, S.t); }
  sound.grind(S.grind ? 0.5 : 0);
  S.shake = Math.max(0, S.shake - dt * 1.8);
}
function takeLater(kind) { S.photoReq = { kind, sev: 1, t: 0 }; }

// ---------- Cameras ----------
const camPos = new THREE.Vector3(0, 2.2, 10), camLook = new THREE.Vector3(0, 9, -30); let rect = null;
function draw(dt) {
  const W = innerWidth, H = innerHeight, tall = W / H < 0.95;
  if (S.photoReq && (S.photoReq.t -= dt) <= 0) takePhoto();
  const goalSplit = S.mode === 'play' && S.ceremony && !S.cone ? 1 : 0, goalPip = S.mode === 'play' && (bee.near || who.flail > 0) && !S.cone ? 1 : 0, e = 1 - Math.exp(-dt * 5);
  S.split += (goalSplit - S.split) * e; S.pip += (goalPip - S.pip) * e; if (S.split < 0.004) S.split = 0; if (S.pip < 0.01) S.pip = 0;
  // The face camera grows from a small monitor to a third of the screen.
  const pw = tall ? W * 0.38 : Math.min(250, W * 0.24), ph = pw * 0.86, px = W - pw - 14, py = tall ? 118 : 74;
  const full = tall ? [0, 0, W, H * 0.33] : [W * 0.66, 0, W * 0.34, H], k = S.split, a = [px, py, pw, ph];
  rect = a.map((n, i) => n + (full[i] - n) * k); const showFace = Math.max(S.pip, k) > 0.05;
  const main = tall ? [0, full[3] * k, W, H - full[3] * k] : [0, 0, W - full[2] * k, H];
  let da = -who.yaw - S.camAng; da = Math.atan2(Math.sin(da), Math.cos(da)); S.camAng += da * (1 - Math.exp(-dt * 7));
  const c = Math.cos(S.camAng), s = Math.sin(S.camAng), rot = (x, y, z) => new THREE.Vector3(x * c - z * s, y, x * s + z * c);
  let p, l, fov;
  if (S.mode === 'title') { const o = calm ? 0 : Math.sin(S.t * 0.12) * 1.3; p = new THREE.Vector3((tall ? 0 : -2.7) + o, 1.5, 7.6); l = new THREE.Vector3(tall ? 0 : -2.4, tall ? 6.6 : 5, -8); fov = tall ? 74 : 56; }
  else { const n = rot(0, tall ? 6.6 : 5.2, tall ? 12 : 9.4), m = rot(0, tall ? 2.4 : 3.1, -4), q = rot(0, 3.3, tall ? 8 : 6.6), r = rot(0, tall ? 1.2 : 5, -12); p = n.lerp(q, k); l = m.lerp(r, k); fov = tall ? 70 : 61 - k * 4; }
  const f = 1 - Math.exp(-dt * (S.mode === 'title' ? 3 : 9)); camPos.lerp(p, S.snap ? 1 : f); camLook.lerp(l, S.snap ? 1 : f); S.snap = false;
  cam.position.copy(camPos); if (S.shake && !calm) cam.position.add(new THREE.Vector3(Math.sin(S.t * 91), Math.sin(S.t * 77), 0).multiplyScalar(S.shake * 0.16));
  cam.fov = fov; cam.aspect = main[2] / main[3]; cam.updateProjectionMatrix(); cam.lookAt(camLook);
  const blit = (r, camera) => { renderer.setViewport(r[0], H - r[1] - r[3], r[2], r[3]); renderer.setScissor(r[0], H - r[1] - r[3], r[2], r[3]); renderer.render(scene, camera); };
  const beam = statue.beam.visible; statue.beam.visible = beam; blit(main, cam);
  const fr = $('monitor'); fr.hidden = !showFace;
  if (showFace) {
    const head = who.root.localToWorld(new THREE.Vector3(0, 2.06, 0)), y = who.yaw, fwd = new THREE.Vector3(-Math.sin(y), 0, -Math.cos(y)), portrait = rect[2] / rect[3] < 0.8;
    faceCam.position.copy(head).addScaledVector(fwd, portrait ? 3.1 : 2.5).add(new THREE.Vector3(0, -0.12, 0)); faceCam.lookAt(head.x, head.y + (portrait ? 0.02 : 0.08), head.z); faceCam.aspect = rect[2] / rect[3]; faceCam.updateProjectionMatrix();
    statue.beam.visible = false; blit(rect, faceCam); statue.beam.visible = beam;
    Object.assign(fr.style, { left: rect[0] + 'px', top: rect[1] + 'px', width: rect[2] + 'px', height: rect[3] + 'px', opacity: Math.min(1, Math.max(S.pip, k) * 2) }); fr.classList.toggle('full', k > 0.5);
  }
}

// ---------- HUD ----------
const ANG = { out: [180, 0], salute: [42, 138], up: [90, 90] };
function arc(a, w) { const p = d => `${50 + 38 * Math.cos(d / DEG)} ${50 - 38 * Math.sin(d / DEG)}`; return `M${p(a - w)}A38 38 0 0 0 ${p(a + w)}`; }
function hud() {
  document.body.classList.toggle('split', S.split > 0.5); $('bar').style.width = S.dignity + '%'; $('bar').classList.toggle('low', S.dignity < 35); $('pct').textContent = Math.round(S.dignity);
  const g = $('gaze'); g.classList.toggle('watching', S.watch); const gt = S.watch ? 'The statue is watching' : 'The statue is looking away'; if (g.lastElementChild.textContent !== gt) g.lastElementChild.textContent = gt;
  [0, 1].forEach(i => {
    const e = $(i ? 'stR' : 'stL'), z = S.hintZones?.[i], st = sticks[i], [zone, dot] = [e.querySelector('path'), e.querySelector('.dot')];
    zone.setAttribute('d', z && ANG[z] ? arc(ANG[z][i], z === 'out' ? 31 : 25) : ''); e.querySelector('.rest').style.display = z === 'down' ? '' : 'none';
    dot.setAttribute('cx', 50 + st.x * 38); dot.setAttribute('cy', 50 - st.y * 38); const good = !z || st.pose === z; dot.classList.toggle('off', !good); const l = e.nextElementSibling, name = { down: 'At rest', out: 'Go', up: 'Stop', salute: 'Salute', mid: 'Unclear' }[st.pose]; if (l.textContent !== name) l.textContent = name;
  });
  for (const el of document.querySelectorAll('.chip')) {
    const rel = +el.dataset.rel, from = (who.heading + rel) % 4, cars = traffic.cars.filter(c => c.from === from && !c.out && !c.wreck && c.d < 60), wait = Math.max(0, ...cars.map(c => c.wait));
    el.hidden = S.mode !== 'play' || S.split > 0.5 || !cars.length || rel === 0; el.firstElementChild.textContent = cars.length === 1 ? '1 car' : cars.length + ' cars'; el.classList.toggle('angry', wait > 5);
  }
}

// ---------- Newspaper ----------
const STORIES = {
  vipcrash: ['Motorcade greets citizen at speed', `${NAMES.leader} was in the area and is in excellent shape. The shape is new.`],
  sting: ['Conductor performs spontaneous dance of loyalty', 'Witnesses, both of them, wept. A bee has been thanked for its service.'],
  whistle: ['Minute of silence found to contain whistle', 'The silence has been returned and a new one ordered.'],
  crash: ['Two citizens meet by chance', 'Their cars are now closer than ever. The road was not involved.'],
  caught: ['Conductor waves at statue. Statue remembers', 'The gesture has been sent away for interpretation.'],
  vipstop: [`${NAMES.short[0].toUpperCase() + NAMES.short.slice(1)} pauses to admire road`, 'He had planned to stop there, beginning now.'],
  drop: ['Arm takes unauthorised holiday', 'The other arm has provided a full statement.'],
  none: ['Nothing happens, perfectly', 'Experts agree it is the best nothing in the region.'],
};
function finish() {
  S.mode = 'paper'; S.anthem = false; sound.music.play(null); hint(''); say(''); $('clock').hidden = true;
  if (S.photoReq) takePhoto(); if (!S.photo) { S.photoReq = { kind: 'none', sev: 0, t: 0 }; takePhoto(); }
  const [h, sub] = STORIES[S.photo.kind]; $('head').textContent = S.cone ? 'Traffic cone promoted' : h; $('sub').textContent = S.cone ? `It replaces Conductor No. 7, who has retired voluntarily. In other news: ${h.toLowerCase()}.` : sub;
  $('photo').replaceChildren(S.photo.canvas); S.photo.canvas.setAttribute('role', 'img'); S.photo.canvas.setAttribute('aria-label', 'Press photograph of the shift');
  const s = S.stats, d = Math.round(S.dignity), rows = [['Dignity remaining', d + '%'], ['Cars directed', s.through], ['Collisions', s.crashes], ['Bee stings', s.stings], ['Longest pose held', Math.round(S.bestStill) + ' s']];
  $('stats').replaceChildren(...rows.map(([a, b]) => { const r = document.createElement('div'), x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; r.append(x, y); return r; }));
  $('paper').hidden = false; document.body.dataset.mode = 'paper'; input.clear(); S.paperT = S.t; $('again').focus({ preventScroll: true });
}
function begin(kind) { sound.start(); reset(); S.mode = 'play'; S.script = shift(kind); S.wait = null; S.beeTold = false; document.body.dataset.mode = 'play'; $('paper').hidden = true; $('title').hidden = true; input.clear(); document.activeElement?.blur?.(); }
function pause(on) { if (S.mode !== 'play') return; S.paused = on; $('pause').hidden = !on; if (on) { sound.music.play(null); sound.bee(0, 0, 200, 0); sound.grind(0); $('resume').focus(); } else document.activeElement?.blur?.(); }

$('start').onclick = () => begin('full'); $('skip').onclick = () => begin('silence'); $('again').onclick = () => begin('full'); $('again2').onclick = () => begin('silence');
$('resume').onclick = () => pause(false); $('quit').onclick = () => { pause(false); reset(); S.mode = 'title'; $('title').hidden = false; document.body.dataset.mode = 'title'; };
$('pauseBtn').onclick = () => pause(true);
$('mute').onclick = e => { sound.mute(!sound.muted); e.target.textContent = sound.muted ? 'Sound: off' : 'Sound: on'; };
$('music').onclick = e => { sound.music.on = !sound.music.on; e.target.textContent = sound.music.on ? 'Orchestra: on' : 'Orchestra: sent home'; };
$('rumble').onclick = e => { input.rumbleOn = !input.rumbleOn; e.target.textContent = input.rumbleOn ? 'Rumble: on' : 'Rumble: off'; if (input.rumbleOn) input.bump(0.8, 0.5, 250); };
input.bindTouch([$('zoneL'), $('zoneR')], [...document.querySelectorAll('#acts button')]);
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => sound.start(), { passive: true });

function device() {
  document.body.dataset.device = input.device; hint(hintRaw); const s = $('padstate');
  s.textContent = input.pad ? (input.canRumble ? 'Controller connected, rumble available.' : 'Controller connected. This browser gives no rumble; Chrome or Edge does.') : input.blocked ? 'This viewer blocks controllers. Open the standalone file in Chrome or Edge to use one.' : input.device === 'touch' ? 'Best with a controller. On a phone, turn it sideways.' : 'Press any button on your controller to connect it.';
}
input.onDevice = device; let lastPad = null, padT = 0;

function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(innerWidth, innerHeight, false); }
addEventListener('resize', resize); resize();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

$('mast').textContent = NAMES.paper; reset(); S.snap = true; device(); $('load').hidden = true; $('title').hidden = false; document.body.dataset.mode = 'title';
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const real = Math.min(0.05, (now - last) / 1000); last = now; tick(real);
}
function tick(dt) {
  input.update(dt || 0.016);
  if (input.pad !== lastPad && (padT -= dt) <= 0) { if (!!input.pad !== !!lastPad) device(); lastPad = input.pad; padT = 0.5; }
  if (S.mode === 'title' && (input.take('start') || (input.device === 'pad' && input.take('swat')))) begin('full');
  else if (S.mode === 'title' && input.device === 'pad' && input.take('whistle')) begin('silence');
  else if (S.mode === 'paper' && S.t - S.paperT > 1 && input.device === 'pad' && input.take('swat')) begin('full');
  else if (S.mode === 'paper' && S.t - S.paperT > 1 && input.device === 'pad' && input.take('whistle')) begin('silence');
  else if (S.mode === 'play' && input.take('start')) pause(!S.paused);
  else if (S.paused && input.device === 'pad' && input.take('swat')) pause(false);
  if (!S.paused) step(dt); draw(dt); hud();
  if (S.mode !== 'play' && S.t % 2 < dt) input.clear();
}
requestAnimationFrame(frame);
if (location.hash === '#debug') window.game = { S, who, traffic, bee, input, sound, begin, tick, finish, step, sticks };
