// Films the promo: the real game, stepped by hand, one picture at a time. Nothing it makes belongs in git.
//   node tools/promo/film.mjs pic 1920x1080 <dir>/wide/f 0 600 1    about 25 minutes; the tall one (1080x1920, <dir>/tall/f) can run beside it
//   node tools/promo/film.mjs snd <dir>/s.raw 20.2                  the same take again, for its sound, then:
//   ffmpeg -f s16le -ar 48000 -ac 2 -i <dir>/s.raw <dir>/s.wav
//   node tools/promo/captions.mjs <dir>; python3 tools/promo/cut.py <dir>
// SET is the page to film. Film a built copy (its address ends in #debug), or an edit in the middle will reload the page.
// take.js is the script: what happens when, and where the camera stands.
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync } from 'node:fs'; const { chromium } = createRequire('/')('playwright'), [mode, ...a] = process.argv.slice(2), snd = mode === 'snd', [W, H] = snd ? [320, 180] : a[0].split('x').map(Number);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => console.log('ERR', e.message));
if (snd) await p.addInitScript(secs => { const O = window.OfflineAudioContext; window.AudioContext = class extends O { constructor() { super(2, secs * 48000, 48000); window.tape = this; } get state() { return 'running'; } resume() { return Promise.resolve(); } go() { return super.resume(); } }; }, Number(a[1]));
await p.goto(process.env.SET ?? 'http://localhost:5199/'); await p.waitForFunction("window.ready && document.getElementById('load').classList.contains('gone')", null, { timeout: 90000 }); await p.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas#view)),#hud,main>*:not(canvas),.panel,section{visibility:hidden!important}' }); await p.waitForTimeout(300);
if (snd) {
  await p.evaluate('game.stop=true; game.world.draw=()=>{}; game.sound.start(); 0'); await p.evaluate(readFileSync(new URL('take.js', import.meta.url), 'utf8'));
  const d = await p.evaluate(async secs => { for (let i = 0; i < secs * 30 - 1; i++) tape.suspend(i / 30).then(() => { step(); tape.go(); }); const r = await tape.startRendering(), L = r.getChannelData(0), R = r.getChannelData(1), o = new Int16Array(L.length * 2); let m = 0; for (let i = 0; i < L.length; i++) { m = Math.max(m, Math.abs(L[i]), Math.abs(R[i])); o[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } const u = new Uint8Array(o.buffer); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return { m, t: btoa(t) }; }, Number(a[1]));
  writeFileSync(a[0], Buffer.from(d.t, 'base64')); console.log('peak', d.m);
} else {
  await p.evaluate("game.stop=true;game.world.stage.adapt=false;game.world.stage.setQuality('high');0"); await p.evaluate(readFileSync(new URL('take.js', import.meta.url), 'utf8')); const [from, to, every] = a.slice(2).map(Number); let T = Date.now();
  for (let i = 0; i < to; i++) { await p.evaluate('step(); 0'); if (i < from || (i - from) % every) continue; await p.evaluate('shoot(); 0'); await p.screenshot({ path: `${a[1]}${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 94 }); }
  console.log('done', ((Date.now() - T) / 1000).toFixed(0), 's');
}
await b.close();
