// Everything is synthesised. The state could not afford recordings.
import { Orchestra } from './music.js';

export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.music = new Orchestra(); }
  start() {
    if (this.ctx) { this.ctx.resume?.().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); c.resume?.().catch(() => {});
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.7;
    const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
    const b = this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.out); s.start(); return g; };
    this.wind = loop('bandpass', 380, 0.8); this.wind.gain.value = 0.05;
    // One engine for each road, so that a car in the fog can be found by ear.
    this.motors = [0, 1, 2, 3].map(i => {
      const g = c.createGain(), l = c.createBiquadFilter(), p = c.createStereoPanner?.() || c.createGain(), o = c.createOscillator(), h = c.createBufferSource(), hg = c.createGain(); g.gain.value = 0; l.type = 'lowpass'; l.frequency.value = 700;
      o.type = 'sawtooth'; o.frequency.value = 48 + i * 3; h.buffer = b; h.loop = true; hg.gain.value = 0.5; o.connect(l); h.connect(hg); hg.connect(l); l.connect(g); g.connect(p); p.connect(this.out); o.start(); h.start(0, i * 0.4); return { g, l, p, o, base: 48 + i * 3 };
    });
    const o = this.beeO = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 210;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.9;
    this.beeG = c.createGain(); this.beeG.gain.value = 0; this.beeP = c.createStereoPanner?.() || c.createGain();
    this.music.attach(c, this.out, b);
    o.connect(f); f.connect(this.beeG); this.beeG.connect(this.beeP); this.beeP.connect(this.out); o.start();
  }
  mute(m) { this.muted = m; if (this.ctx) this.out.gain.value = m ? 0 : 0.7; }
  tone(f, dur, type = 'square', vol = 0.1, to = f, when = 0, pan = 0) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur);
    const p = pan && c.createStereoPanner?.(); if (p) { p.pan.value = pan; g.connect(p); p.connect(this.out); } else g.connect(this.out);
    o.connect(g); o.start(t); o.stop(t + dur + 0.02);
  }
  hiss(dur, f, vol, type = 'bandpass', when = 0) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + when, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; fl.type = type; fl.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + dur);
  }
  bee(vol, pan, pitch, t) { if (!this.ctx) return; const n = this.ctx.currentTime; this.beeG.gain.setTargetAtTime(vol * 0.32, n, 0.05); this.beeO.frequency.setTargetAtTime(pitch + Math.sin(t * 9) * 12, n, 0.04); this.beeP.pan?.setTargetAtTime(Math.max(-1, Math.min(1, pan)), n, 0.05); }
  /** The engine on one road: how loud and how fast from 0 to 1, how far to the right from -1 to 1. One that is behind sounds muffled. */
  engine(i, vol, speed = 0, pan = 0, behind = false) { if (!this.ctx) return; const n = this.ctx.currentTime, m = this.motors[i]; m.g.gain.setTargetAtTime(vol * 0.16, n, 0.08); m.o.frequency.setTargetAtTime(m.base * (1 + speed * 0.9), n, 0.1); m.l.frequency.setTargetAtTime((behind ? 260 : 520) * (1 + speed), n, 0.1); m.p.pan?.setTargetAtTime(Math.max(-1, Math.min(1, pan)), n, 0.08); }
  /** Everything that goes on until it is told to stop. */
  hush() { this.music.play(null); this.bee(0, 0, 200, 0); for (let i = 0; i < 4; i++) this.engine(i, 0); }
  /** Nobody wants to hear the wind from another tab. */
  sleep(on) { const c = this.ctx; if (c) (on ? c.suspend() : c.resume())?.catch?.(() => {}); }
  /** `side` counts clockwise from the front, as the conductor stands. */
  horn(seed = 0, side = 0) { const f = [392, 330, 440, 294][seed % 4], pan = [0, 0.85, 0, -0.85][side], far = side === 2 ? 0.6 : 1; this.tone(f, 0.32, 'square', 0.05 * far, f, 0, pan); this.tone(f * 1.26, 0.32, 'square', 0.045 * far, f * 1.26, 0, pan); }
  whistle() { for (let i = 0; i < 9; i++) this.tone(2350 + (i % 2) * 170, 0.05, 'sine', 0.16, 2300 + (i % 2) * 170, i * 0.045); }
  /** What is left when there is no breath. */
  puff() { this.hiss(0.16, 2100, 0.16); this.tone(1500, 0.05, 'sine', 0.03, 900); }
  achoo() { this.hiss(0.34, 700, 0.1, 'bandpass'); this.tone(300, 0.3, 'triangle', 0.08, 520); this.hiss(0.32, 1700, 0.9, 'bandpass', 0.34); this.tone(460, 0.22, 'sawtooth', 0.2, 120, 0.34); }
  /** A boot on the beat, and the whole nation clapping, which is a small sound. */
  step() { this.hiss(0.05, 900, 0.35, 'lowpass'); this.tone(150, 0.06, 'triangle', 0.16, 70); }
  clap(streak = 0) { this.step(); this.hiss(0.05, 2400, 0.4, 'highpass'); this.tone(784 * 2 ** (Math.min(12, streak % 13) / 12), 0.07, 'triangle', 0.07); }
  /** Six strings and one bent pin: the prize for a perfect shift. */
  pin() { this.tone(2100, 0.05, 'triangle', 0.09, 2000); this.tone(2600, 0.09, 'triangle', 0.05, 2500, 0.13); this.tone(2350, 0.05, 'triangle', 0.03, 2300, 0.24); }
  snap() { this.hiss(0.09, 1500, 0.22); this.tone(190, 0.05, 'triangle', 0.14, 90); }
  heel() { this.tone(120, 0.05, 'square', 0.1, 60); this.tone(150, 0.05, 'square', 0.12, 70, 0.1); }
  crash() { this.hiss(0.7, 900, 0.8, 'lowpass'); this.tone(90, 0.4, 'sawtooth', 0.25, 30); for (let i = 0; i < 6; i++) this.tone(700 + Math.random() * 1600, 0.12, 'triangle', 0.07, 400, 0.08 + i * 0.09); }
  screech() { this.tone(1300, 0.28, 'sawtooth', 0.03, 1000); }
  sting() { this.tone(520, 0.75, 'sawtooth', 0.14, 1250); this.tone(530, 0.75, 'square', 0.05, 1260); }
  slap() { this.hiss(0.08, 2600, 0.7, 'highpass'); this.tone(240, 0.06, 'triangle', 0.2, 100); }
  /** A baton on a nose. The nose is hollow. */
  bonk() { this.hiss(0.05, 2600, 0.45, 'highpass'); this.tone(620, 0.09, 'triangle', 0.3, 440); this.tone(1240, 0.05, 'sine', 0.12, 900); this.tone(210, 0.07, 'triangle', 0.2, 90); }
  tut() { this.tone(147, 0.22, 'sawtooth', 0.14, 140); this.tone(139, 0.4, 'sawtooth', 0.14, 104, 0.2); }
  good() { this.tone(660, 0.07, 'triangle', 0.1); this.tone(990, 0.12, 'triangle', 0.1, 990, 0.07); }
  beat() { this.tone(196, 0.12, 'triangle', 0.22, 150); this.hiss(0.05, 3000, 0.1, 'highpass', 0.3); }
  click() { this.hiss(0.03, 2400, 0.4, 'highpass'); this.tone(160, 0.07, 'square', 0.12, 80); }
  powerdown() { this.tone(420, 1.6, 'sawtooth', 0.12, 28); this.tone(210, 1.9, 'triangle', 0.2, 24); }
  stamp() { this.hiss(0.12, 500, 0.8, 'lowpass'); this.tone(95, 0.14, 'triangle', 0.35, 50); }
  gong() { this.tone(98, 2.6, 'sine', 0.3, 94); this.tone(233, 1.8, 'sine', 0.09, 229); this.tone(371, 1.2, 'sine', 0.05, 366); }
  /** Officially, there is no sea. */
  ship() { for (const [f, v] of [[74, 0.2], [111, 0.09], [149, 0.05]]) this.tone(f, 2.4, 'triangle', v, f * 0.985, 0, 0.3); }
  // A loudspeaker voice: the tone is clear, the words are not.
  babble(n) {
    const c = this.ctx; if (!c) return; let w = 0.12; this.tone(880, 0.09, 'square', 0.03); this.tone(660, 0.12, 'square', 0.03, 660, 0.09);
    for (let i = 0; i < Math.min(26, n); i++) {
      const t = c.currentTime + 0.25 + w, dur = 0.07 + Math.random() * 0.11, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), d = c.createDelay(), dg = c.createGain();
      o.type = 'sawtooth'; const p = 118 + Math.random() * 46 + (i === n - 1 ? 60 : 0); o.frequency.setValueAtTime(p, t); o.frequency.linearRampToValueAtTime(p * (0.85 + Math.random() * 0.3), t + dur);
      f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(500 + Math.random() * 900, t); f.frequency.linearRampToValueAtTime(500 + Math.random() * 1100, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.34, t + 0.02); g.gain.linearRampToValueAtTime(0, t + dur);
      d.delayTime.value = 0.21; dg.gain.value = 0.3; o.connect(f); f.connect(g); g.connect(this.out); g.connect(d); d.connect(dg); dg.connect(this.out); o.start(t); o.stop(t + dur);
      w += dur + 0.02 + (Math.random() < 0.18 ? 0.13 : 0);
    }
  }
}
