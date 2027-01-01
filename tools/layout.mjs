// Fills the screen with everything a shift can show at once, at many sizes, and reports what covers what. node tools/layout.mjs [touch|keys]
import { createRequire } from 'node:module';
const { chromium } = createRequire('/')('playwright'), url = process.env.URL_ ?? 'http://localhost:5199/', kinds = process.argv[2] ? [process.argv[2]] : ['keys', 'touch'];
const SIZES = { touch: [[915, 412], [740, 360], [412, 915], [360, 640], [1180, 820]], keys: [[1920, 1080], [1280, 720], [1024, 768], [800, 600], [600, 900]] };
const SAY = 'Under the Cultural Exchange Treaty, we welcome Conductor No. 1 of Sciatica. Do not look at his posture.', BEE = 'Bee! Move slowly. Press {swat}, but only while the statue looks away', TURN = 'You can only point to the sides. Turn with {turnL} or {turnR} until the car is beside you, then point at it';
const scene = (day, hint, more) => `{ game.save.unlocked = 16; game.play(${day}); const s = game.shift; s.script = (function* () { yield () => false; })(); s.wait = null; ${more}; s.say('${SAY}', 99); s.hint('${hint}'); for (let i = 0; i < 60; i++) game.tick(0.04); } 0`, cars = "for (const k of [1, 2, 3]) s.spawn(k, 'car', 30)";
const SCENES = { traffic: scene(1, TURN, cars), press: scene(3, BEE, `${cars}; s.busy = 50; s.bees[0].state = 'orbit'; s.bees[0].timer = 99`), ceremony: scene(2, BEE, "s.begin(['out', 'salute']); s.silence = 50") };
// In a ceremony the face fills its half on purpose, with controls and the clock on top of it.
const MEANT = /\+face$/, SMALL = 900;
const measure = () => {
  const list = [], q = s => document.querySelector(s), add = (n, e) => { if (!e.offsetWidth) return; const r = e.getBoundingClientRect(); list.push([n, r.left, r.top, r.right, r.bottom]); }, bad = [];
  add('dignity', q('#top')); if (q('#speaker').classList.contains('on')) add('speech', q('#speaker')); add('clock', q('#clock')); add('hint', q('#hint')); add('pause', q('#pauseBtn')); for (const c of document.querySelectorAll('.chip')) add(`cars ${c.dataset.rel}`, c); for (const c of document.querySelectorAll('.stick')) add(c.className, c); for (const c of document.querySelectorAll('#acts button')) add(c.dataset.act, c); add(q('#monitor').classList.contains('full') ? 'face' : 'small face', q('#monitor'));
  for (const [i, [n, a, b, c, d]] of list.entries()) { if (a < -1 || b < -1 || c > innerWidth + 1 || d > innerHeight + 1) bad.push([`${n} leaves the screen`, 1e9]); for (const [m, x, y, z, t] of list.slice(i + 1)) { const w = Math.min(c, z) - Math.max(a, x), h = Math.min(d, t) - Math.max(b, y); if (w > 0 && h > 0) bad.push([`${n}+${m}`, Math.round(w * h)]); } } return bad;
};
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
for (const kind of kinds) {
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 }, hasTouch: kind === 'touch', isMobile: kind === 'touch' })).newPage(); p.on('pageerror', e => { bad++; console.log(e.message); }); await p.goto(`${url}#debug`); await p.waitForFunction("window.ready && document.getElementById('load').classList.contains('gone')", null, { timeout: 90000 }); await p.evaluate('game.stop = true; game.world.draw = () => {}; 0');
  for (const [width, height] of SIZES[kind]) { await p.setViewportSize({ width, height }); await p.waitForTimeout(100); for (const [n, code] of Object.entries(SCENES)) { await p.evaluate(code); await p.waitForTimeout(350); for (const [what, area] of await p.evaluate(measure)) if (area > SMALL && !MEANT.test(what)) { bad++; console.log(`${kind} ${width}x${height} ${n}: ${what}, ${area} square pixels`); } } }
}
await b.close(); console.log(bad ? `${bad} problems` : 'NOTHING IN THE WAY'); process.exit(bad ? 1 : 0);
