// Finds what would stop the picture in the middle of a shift: shaders and pictures that are only made once play has begun, and fetching a picture back.
// node tools/stall.mjs <first shift> <last shift>. Shift 0 also applies for the post first, as a woman, and skips the film. Needs the dev server. Software drawing hides how long these things take, so they are counted and not timed.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/')('playwright'), [first = 0, last = first] = process.argv.slice(2).map(Number);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 256, height: 144 } }); let bad = 0; const say = m => { bad++; console.log(m); };
p.on('pageerror', e => say(e.stack ?? e.message)); if (process.env.TIME) p.on('console', m => console.log(m.text()));
await p.addInitScript(() => { const P = WebGL2RenderingContext.prototype, n = window.made = { shaders: 0, pictures: 0, fetched: 0 }, count = (f, k) => { const o = P[f]; P[f] = function (...a) { n[k]++; return o.apply(this, a); }; }; count('linkProgram', 'shaders'); count('renderbufferStorageMultisample', 'pictures'); count('renderbufferStorage', 'pictures'); count('readPixels', 'fetched'); const D = CanvasRenderingContext2D.prototype, draw = D.drawImage; D.drawImage = function (s, ...a) { if (s === document.getElementById('view')) n.fetched++; return draw.call(this, s, ...a); }; window.take = () => { const r = n.shaders + n.pictures + n.fetched ? `${n.shaders} shaders, ${n.pictures} pictures, ${n.fetched} fetched` : ''; n.shaders = n.pictures = n.fetched = 0; return r; }; });
await p.goto(process.env.URL_ ?? 'http://localhost:5199/'); await p.waitForFunction('window.ready', null, { timeout: 100000 }); await p.evaluate("game.stop=true; game.world.stage.setQuality('medium'); game.world.draw(); take(); 0");
const look = async when => { const r = await p.evaluate('game.world.draw(); take()'); if (r) say(`${when}: ${r}`); };
if (first === 0) {
  await p.evaluate("document.getElementById('start').click()"); await p.waitForTimeout(300); await p.evaluate('game.tick(.04)'); await look('the form');
  await p.evaluate("document.querySelectorAll('#rows>div')[0].querySelectorAll('button')[1].click()"); await p.waitForTimeout(300); await p.evaluate('game.tick(.04)'); await look('a woman on the form');
  await p.evaluate("document.getElementById('apply').requestSubmit()"); await p.waitForTimeout(2500); await p.evaluate("document.getElementById('letterok').click(); document.getElementById('filmskip').click(); take()");
} else await p.evaluate("game.save.person={name:'Obbo Plonk',face:3,tone:1,age:2,iris:0,hair:1,shave:1,madam:0,build:2,bun:0,seed:1}; game.world.person(game.save.person, []); game.world.rehearse(); take(); 0");
for (let d = first; d <= last; d++) {
  for (const w of await p.evaluate(d => {
    const out = [], from = performance.now(), ids = ['first', 'rush', 'silence', 'press', 'crossing', 'fog', 'gym', 'motorcade', 'blackout', 'maintenance', 'endless', 'roundabout', 'drought', 'exchange', 'parade', 'birthday'], w = game.world; w.wear(ids.slice(0, d)); game.save.unlocked = 16; game.play(d); const s = game.shift; s.score = () => {}; const seen = new Set(); let drawn = -9; s.beeTold = true;
    for (let t = 0; t < 130 && !s.over; t += 0.1) {
      game.tick(0.05); game.tick(0.05); const now = `${s.bee.state} ${!!w.cams.faceRect} ${s.prop} ${s.setpiece} ${s.mood} ${s.night} ${s.fog} ${!!s.routine}`; if (seen.has(now) && t - drawn < 8) continue; seen.add(now); drawn = t; w.draw();
      const r = take(); if (r) out.push(`shift ${d}, ${t.toFixed(1)} s (${now}): ${r}`);
    }
    if (s.over) take(); // the newspaper has been printed, behind a screen
    // A computer that cannot keep up gets less to draw, and nothing to make.
    for (let i = 0; i < 40; i++) w.stage.pace(120); w.draw(); const r = take(); if (r) out.push(`shift ${d}, slowing down: ${r}`); if (w.stage.speed.scale > 0.7) out.push(`shift ${d}: did not slow down`); w.stage.speed.reset(); w.stage.use(); w.snapshot('sting', 99, 0); game.tick(0.01); w.draw(); const q = take(); if (q) out.push(`shift ${d}, the photograph: ${q}`); console.log(`shift ${d}: ${seen.size} states, ${Math.round((performance.now() - from) / 1000)} s`); return out;
  }, d)) say(w);
}
await b.close(); console.log(bad ? `${bad} problems` : `shifts ${first} to ${last}: nothing is made while playing`); process.exit(bad ? 1 : 0);
