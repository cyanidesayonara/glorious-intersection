// Checks that what should be heard can be heard. node tools/listen.mjs
// It measures loudness on the way to the speakers. Whether it sounds good is for a person with ears.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/')('playwright'), url = process.env.URL_ ?? 'http://localhost:5199/';
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), p = await (await b.newContext({ viewport: { width: 240, height: 135 } })).newPage(); let bad = 0; const fail = m => { bad++; console.log('PROBLEM', m); };
p.on('pageerror', e => fail(e.message));
await p.addInitScript(() => {
  const join = AudioNode.prototype.connect, go = OscillatorNode.prototype.start; window.tones = 0; OscillatorNode.prototype.start = function (...a) { window.tones++; return go.apply(this, a); };
  AudioNode.prototype.connect = function (to, ...a) { if (to === this.context.destination && !window.ears) { const s = this.context.createChannelSplitter(2); window.ears = [0, 1].map(i => { const n = this.context.createAnalyser(); n.fftSize = 32768; join.call(s, n, i); return n; }); join.call(this, s); } return join.call(this, to, ...a); };
});
await p.goto(`${url}#debug`); await p.waitForFunction("window.ready && document.getElementById('load').classList.contains('gone')", null, { timeout: 90000 });
await p.evaluate("game.world.draw = () => {}; window.level = () => ears.map(n => { const d = new Float32Array(n.fftSize); n.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((x, y) => x + y * y, 0) / d.length); }); window.peak = () => Math.max(...ears.map(n => { const d = new Float32Array(n.fftSize); n.getFloatTimeDomainData(d); return d.reduce((x, y) => Math.max(x, Math.abs(y)), 0); })); 0");
const hear = async (what, code, want, wait = 1600) => {
  await p.evaluate(`${code}; window.tones = 0; 0`); await p.waitForTimeout(wait); const r = await p.evaluate('({ l: level(), peak: peak(), tones, tune: game.sound.music.track, s: ears[0].context.state })'), [l, q] = r.l;
  console.log(what.padEnd(30), `left ${l.toFixed(3)} right ${q.toFixed(3)} peak ${r.peak.toFixed(2)}`, `tones ${r.tones}`, r.tune ?? 'no tune'); if (!want({ ...r, left: l, right: q, both: l + q })) fail(`${what}: not what should be heard`); if (r.peak > 1) fail(`${what}: too loud, it distorts`);
};
const empty = 'game.shift.end(); game.shift.silence = null; game.shift.anthem = false; game.shift.traffic.clear(); game.shift.bees.forEach(b => { b.state = "gone"; })';
await hear('an empty junction', "game.play(1); game.shift.script = (function* () { yield () => false; })(); game.shift.wait = null; game.shift.traffic.clear(); game.shift.buzz = () => {}", r => !r.tune && r.both < 0.03);
await hear('a car waiting on the left', `${empty}; game.shift.spawn(3, 'car', 30)`, r => r.left > r.right * 1.3);
await hear('a car waiting on the right', `${empty}; game.shift.spawn(1, 'car', 30)`, r => r.right > r.left * 1.3);
await hear('the same car after a turn', 'game.shift.turn(2)', r => r.left > r.right * 1.3);
await hear('holding a pose', `game.shift.turn(2); ${empty}; game.shift.begin(['down', 'down']); game.shift.silence = 60`, r => r.tune === 'king' && r.tones > 8 && r.both > 0.04);
await hear('a bee in the air', "game.shift.bees[0].arrive()", r => r.tune === 'bee' && r.tones > 30 && r.both > 0.06, 1200);
await hear('the ship that is not there', `${empty}; game.sound.ship()`, r => !r.tune && r.both > 0.06, 1200);
await hear('the anthem', `${empty}; game.shift.begin(['out', 'salute']); game.shift.anthem = true`, r => r.tune === 'anthem' && r.tones > 8 && r.both > 0.06);
await hear('the exercises', `${empty}; game.shift.anthem = false; game.shift.exercise('L R L R L R . . L R L R', 120)`, r => r.tune === 'rest' && r.tones > 8 && r.both > 0.05);
await hear('a clap for a good streak', `${empty}; game.shift.routine = null; game.sound.clap(8)`, r => !r.tune || r.both > 0.01, 200);
await hear('the pause screen', "document.getElementById('pauseBtn').click()", r => !r.tune && r.both < 0.03, 2600);
await hear('orchestra sent home', `document.getElementById('music').click(); document.getElementById('resume').click(); ${empty}; game.shift.begin(['down', 'down']); game.shift.silence = 60`, r => !r.tune && r.tones === 0, 2600);
await b.close(); console.log(bad ? `${bad} problems` : 'EVERYTHING CAN BE HEARD'); process.exit(bad ? 1 : 0);
