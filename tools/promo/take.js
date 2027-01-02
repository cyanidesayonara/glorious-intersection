// The whole film as one take. Runs inside the page; the same for pictures and for sound.
(() => {
  const g = game, w = g.world, V3 = w.cams.main.position.constructor, FPS = 30; let seed = 7; Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  g.stop = true; Object.assign(g.save.settings, { sound: true, music: true }); g.save.person = { name: 'Obbo Plonk', face: 4, tone: 2, age: 1, iris: 0, hair: 1, shave: 1, madam: 0, build: 1, bun: 0, seed: 12345 }; w.person(g.save.person, []); g.play(0);
  const s = g.shift, hold = (...k) => { g.input.held = new Set(k); }; s.script = (function* () { yield () => false; })(); s.wait = null; s.beeTold = true; s.itchTold = true; s.heading = 2; s.traffic.cars.length = 0; w.yaw = Math.PI; w.poster = false; w.watching = 1;
  const look = y => { s.yawTo = y; s.watchT = 99; }, music = on => { g.sound.music.on = on; if (!on) g.sound.music.play(null); };
  look(0); s.anthem = true; g.sound.music.restart('anthem'); s.spawn(1, 'car', 15); s.spawn(3, 'car', 30); s.spawn(1, 'car', 34); s.spawn(3, 'car', 46);
  const CUES = [
    [0.25, () => hold('KeyA')], [1.45, () => hold()], [1.55, () => hold('ArrowRight')],
    [2.5, () => { s.yaw = 1.15; look(1.15); }], [2.95, () => look(0)], [3.65, () => g.sound.gong()],
    [4.7, () => { hold(); s.anthem = false; music(false); s.traffic.cars.length = 0; }], [5.0, () => hold('ArrowUp', 'ArrowLeft')], [6.9, () => hold()],
    [7.9, () => { s.bees[0].arrive(); s.bees[0].timer = 2.2; }],
    [14.0, () => { g.input.pressed.swat = true; }],
    [16.3, () => { s.dignity = 0.001; s.score(-1); }], [18.0, () => { g.sound.hush = () => {}; music(true); g.sound.music.restart('anthem'); g.sound.music.heat = 0.2; g.sound.music.level = 0.9; g.sound.music.play('anthem'); }],
  ];
  let n = 0, c = 0; const cam = w.cams.main.clone(), twin = w.cams.main.clone();
  window.step = () => { const t = n / FPS; while (c < CUES.length && CUES[c][0] <= t + 1e-6) CUES[c++][1](); s.itch.level = 0; if (t < 15) s.tired[0] = s.tired[1] = Math.min(0.25, s.tired[1]); for (const b of s.bees) if (b.state === 'dive') b.spot = 'nose'; if (s.bees[0].state === 'land') s.bees[0].timer = 9; if (t < 18.5) g.tick(1 / FPS); else { w.update(1 / FPS, 'play', s, null, false); g.sound.music.update(); } n++; return t; };
  const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  // from, until, [eye, look, fov] at the start and at the end. Wide and tall. 'h' means measured from his face.
  const SHOTS = {
    wide: [[0, 2.5, [-1.5, 1.5, 4.7], [0.1, 2.3, 0], 48, [-0.9, 1.6, 4.1], [0.05, 2.35, 0], 47], [2.5, 4.7, [3.4, 30, -46], [0.3, 39.2, -70], 17, [2.6, 31, -48], [0.2, 39.9, -70], 14], [4.7, 7.6, [0.5, 1.6, 4.4], [0, 2.5, 0], 46, [0.25, 2.2, 2.9], [0, 2.62, 0], 46],
      [7.6, 15, 'h', [-0.2, -0.05, 1.25], [0.0, 0.04, 0], 32, [-0.08, -0.03, 0.8], [0, 0.0, 0], 30], [15, 16.3, [2.6, 31, -48], [0.2, 39.9, -70], 14, [2.2, 32, -50], [0.1, 40.1, -70], 10], [16.3, 99, [0.9, 1.35, 5.0], [-1.0, 2.2, 0], 44, [0.4, 1.3, 4.2], [-0.85, 2.2, 0], 44]],
  };
  SHOTS.tall = SHOTS.wide.map(q => { q = structuredClone(q); const o = q[2] === 'h' ? 3 : 2; q[o + 2] += o === 3 ? 12 : 16; q[o + 5] += o === 3 ? 12 : 16; return q; }); SHOTS.tall.at(-1)[3] = [0, 2.5, 0]; SHOTS.tall.at(-1)[6] = [0, 2.5, 0];
  window.shoot = () => {
    const t = (n - 1) / FPS, W = innerWidth, H = innerHeight, list = W > H ? SHOTS.wide : SHOTS.tall, q = list.find(x => t < x[1] - 1e-6), face = q[2] === 'h', o = face ? 3 : 2, k = smooth((t - q[0]) / (Math.min(q[1], 20) - q[0])), h = w.who.face(), e = mix(q[o], q[o + 3], k), l = mix(q[o + 1], q[o + 4], k), f = q[o + 2] + (q[o + 5] - q[o + 2]) * k;
    cam.position.set(...e); const at = new V3(...l); if (face) { if (!window.anchor) window.anchor = h.clone(); cam.position.add(anchor); at.add(anchor); } cam.fov = f; cam.aspect = W / H; cam.lookAt(at); cam.updateProjectionMatrix(); twin.position.copy(cam.position); twin.quaternion.copy(cam.quaternion); twin.fov = f; twin.aspect = cam.aspect; twin.updateProjectionMatrix();
    w.who.head.distance('near'); for (const b of w.bees) b.distance(false); const r = { x: 0, y: 0, w: W, h: H }, near = face || q[0] === 4.7 || q[0] === 0; w.stage.render({ cam, rect: r }, near ? { cam: twin, rect: r, at: h, yaw: w.yaw, open: true } : null);
  };
})();
