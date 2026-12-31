// The State Orchestra. Real tunes, long out of copyright, performed from the score by oscillators
// that have rehearsed once. Tempo is live: the more tired your arm, the faster they panic.
const R = null; // rest / let the last note ring

// Grieg, In the Hall of the Mountain King (1875). Eighth notes, semitones above B.
const kA = [0, 2, 3, 5, 7, 3, 7, R, 6, 2, 6, R, 5, 1, 5, R, 0, 2, 3, 5, 7, 3, 7, 12, 10, 7, 3, 7, 10, R, R, R];
const kB = [7, 9, 11, 12, 14, 11, 14, R, 15, 11, 15, R, 14, 11, 14, R, 7, 9, 11, 12, 14, 11, 14, R, 15, 11, 15, R, 14, R, R, R];
// Rimsky-Korsakov, Flight of the Bumblebee (1900). Sixteenth notes, semitones from E.
const bA = [0, -1, -2, -3, -4, 1, 0, -1, 0, -1, -2, -3, -4, -3, -2, -1];
const bB = [0, -1, -2, -3, -2, -3, -4, -5, -4, -3, -2, -1, 0, 1, 0, -1];
const bC = [0, -1, -2, -3, -2, -3, -4, -5, -4, -3, -2, -1, 0, 2, 3, 4];
// Offenbach, Galop infernal (1858). Eighth notes, semitones above D. Saint-Saens gave it to the tortoises; here it is given to everybody.
const cA = [0, R, R, R, 2, 5, 4, 2, 7, R, 7, R, 7, 9, 4, 5, 2, R, 2, R, 2, 5, 4, 2, 0, 12, 11, 9, 7, 5, 4, 2];
const up = (a, n) => a.map(x => (x === R ? R : x + n));

export const SCORES = {
  king: { base: 123.47, per: 2, notes: [...kA, ...kA, ...kB, ...kB, ...kA, ...kA], root: i => ((i >> 5) % 6 === 2 || (i >> 5) % 6 === 3 ? 7 : 0) },
  bee: { base: 659.26, per: 4, notes: [...bA, ...bA, ...bB, ...bC, ...up(bA, 5), ...up(bA, 5), ...up(bB, 5), ...up(bB, 5)], root: i => ((i >> 6) % 2 ? 5 : 0) },
  rest: { base: 293.66, per: 2, notes: [...cA, ...cA, ...up(cA, 5), ...cA], root: i => ((i >> 5) % 4 === 2 ? 5 : 0) + [0, 7, 7, 0][(i >> 3) % 4] },
  // The national anthem is original. Nobody else would claim it.
  anthem: { base: 392, per: 2, notes: [0, 0, 7, 7, 9, 7, 4, 0, 5, 5, 4, 2, 7, 2, 0, R], root: i => [0, 0, 5, 0, 5, 0, 7, 0][(i >> 1) % 8] },
};

export class Orchestra {
  constructor() { this.track = null; this.heat = 0; this.level = 1; this.pos = { king: 0, bee: 0, anthem: 0, rest: 0 }; this.led = null; this.beats = []; this.on = true; this.log = null; this.next = 0; }
  attach(ctx, out, noise) {
    this.ctx = ctx; this.noise = noise; this.gain = ctx.createGain(); this.gain.gain.value = 0.9;
    // A small hall with a hard floor.
    const d = ctx.createDelay(), f = ctx.createGain(), l = ctx.createBiquadFilter(); d.delayTime.value = 0.115; f.gain.value = 0.24; l.type = 'lowpass'; l.frequency.value = 2200;
    this.gain.connect(out); this.gain.connect(d); d.connect(l); l.connect(f); f.connect(out); f.connect(d);
  }
  play(name) { if (!this.on) name = null; if (name === this.track) return; this.track = name; this.next = 0; this.beats = []; }
  restart(name) { this.pos[name] = 0; }
  /** The routine keeps the time, and the orchestra follows it: `beat` beats have passed, at `bpm`. */
  follow(beat, bpm) { this.led = { beat, bpm }; }

  // Quarter notes per minute.
  tempo() { const h = this.heat; return { king: 92 + 118 * h ** 1.3, bee: 128 + 34 * h, anthem: 100, rest: this.led?.bpm ?? 100 }[this.track]; }

  // Called every frame; writes the next moment of music just ahead of time.
  update(ahead = 0.12) {
    const c = this.ctx; if (!c || !this.track || c.state === 'suspended') return;
    if (this.track === 'rest' && this.led) this.obey(SCORES.rest, c);
    if (this.next < c.currentTime) this.next = c.currentTime + 0.04;
    while (this.next < c.currentTime + ahead) { const s = SCORES[this.track], i = this.pos[this.track], step = 60 / this.tempo() / s.per; this.bar(s, i, this.next, step); this.pos[this.track] = (i + 1) % (s.notes.length * 2); if (this.track === 'rest') this.count++; this.next += step; }
  }
  /** Places the next note where the beat says it belongs, early by as long as the sound takes to come out. A note that is already late is left out. */
  obey(s, c) {
    const per = s.per, spb = 60 / this.led.bpm, lag = Math.min(0.09, (c.outputLatency || c.baseLatency || 0)), due = i => c.currentTime + (i / per - this.led.beat) * spb - lag; let i = this.count ?? 0;
    if (Math.abs(i / per - this.led.beat) > 2) i = Math.ceil(this.led.beat * per); while (due(i) < c.currentTime) i++; this.count = i; this.pos.rest = i % (s.notes.length * 2); this.next = due(i);
  }
  // 1 on the beat, fading: the controller throbs in time with the orchestra.
  pulse() { const c = this.ctx; if (!c || !this.track) return null; const n = c.currentTime; while (this.beats.length > 1 && this.beats[1] <= n) this.beats.shift(); return this.beats.length && this.beats[0] <= n ? Math.exp(-(n - this.beats[0]) / 0.09) : 0; }

  bar(s, i, t, step) {
    const N = s.notes.length, n = s.notes[i % N], h = this.heat, second = i >= N; let long = 1; while (s.notes[(i + long) % N] === R && long < 4) long++;
    const onBeat = i % s.per === 0; if (onBeat) this.beats.push(t);
    const slip = 0.012 + h * 0.012, late = () => Math.random() * slip;
    if (n !== R) {
      const wrong = this.track !== 'anthem' && Math.random() < 0.012 + h * 0.02 ? (Math.random() < 0.5 ? -1 : 1) : 0, f = s.base * 2 ** ((n + wrong) / 12);
      this.log?.push({ track: this.track, i, n, f, t });
      if (this.track === 'king') {
        const dur = step * (long > 1 ? 1.5 : 0.72);
        this.note(f, t + late(), dur, 'reed', 0.2 + h * 0.06);                               // bassoon, tiptoeing
        if (h > 0.3 || second) this.note(f * 2, t + late(), dur * 0.8, 'pluck', 0.13 + h * 0.08); // violins
        if (h > 0.62) this.note(f * 2, t + late() + 0.01, dur, 'brass', 0.15 * h);                // brass, against advice
      } else if (this.track === 'bee') {
        this.note(f, t + late() * 0.5, step * 0.95, 'fiddle', onBeat ? 0.17 : 0.12);
        if (i % 2 === 0) this.note(f / 2, t + late(), step * 0.8, 'pluck', 0.06);
      } else if (this.track === 'rest') {
        this.note(f, t, step * (long > 1 ? 1.5 : 0.7), 'reed', 0.17); if ((i >> 5) % 4 > 0) this.note(f * 2, t + late(), step * 0.6, 'pluck', 0.12); if ((i >> 5) % 4 === 2) this.note(f, t + late(), step * 0.8, 'brass', 0.12);
      } else { this.note(f, t + late(), step * (long > 1 ? 1.6 : 0.88), 'brass', 0.22); this.note(f / 2, t + late() * 2, step * 0.85, 'reed', 0.12); }
    }
    const r = s.root(i % N), low = (this.track === 'bee' ? 110 * 2 ** (r / 12) : s.base * 2 ** ((r - 12) / 12)) / (this.track === 'king' ? 1 : this.track === 'anthem' ? 2 : 1);
    if (i % (s.per / 2 || 1) === 0) { const off = !onBeat; if (this.track !== 'bee' || onBeat) this.note(off ? low * 1.4983 : low, t + late() * (off ? 1 : 1.6), Math.min(0.22, step * 0.8), 'tuba', this.track === 'king' ? 0.26 + h * 0.1 : 0.24); }
    if (this.track === 'king' && h > 0.5 && !onBeat) this.hit(t, 6500, 0.05, 0.05 + h * 0.07);
    if (this.track === 'king' && h > 0.75 && i % 8 === 0) this.hit(t + 0.02, 4200, 0.5, 0.22);
    if (this.track === 'rest') this.hit(t, onBeat ? 170 : 5600, onBeat ? 0.09 : 0.04, onBeat ? 0.34 : 0.09);
    if (this.track === 'anthem') this.hit(t, onBeat ? 190 : 5200, 0.06, onBeat ? 0.3 : 0.07);
  }

  note(f, t, dur, voice, vol) {
    const c = this.ctx, g = c.createGain(), l = c.createBiquadFilter(), sour = 2 ** (((Math.random() - 0.5) * (22 + this.heat * 26)) / 1200); l.type = 'lowpass';
    const V = { reed: ['sawtooth', 'square', 3.2, 0.02], pluck: ['triangle', 'sawtooth', 4.5, 0.004], brass: ['sawtooth', 'sawtooth', 5, 0.03], fiddle: ['sawtooth', 'triangle', 4, 0.008], tuba: ['triangle', 'square', 3, 0.012] }[voice];
    l.frequency.setValueAtTime(Math.min(9000, f * V[2]), t); l.frequency.exponentialRampToValueAtTime(Math.min(7000, f * (voice === 'brass' ? 3.4 : 1.6)), t + dur);
    vol *= this.level; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + V[3]);
    if (voice === 'pluck' || voice === 'tuba') g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.05); else { g.gain.setValueAtTime(vol * 0.85, t + dur * 0.65); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.02); }
    l.connect(g); g.connect(this.gain);
    V.slice(0, 2).forEach((type, k) => { const o = c.createOscillator(), m = c.createGain(); o.type = type; o.frequency.value = f * sour * (k ? 1.006 : 1); m.gain.value = k ? 0.35 : 0.65; o.connect(m); m.connect(l); o.start(t); o.stop(t + dur + 0.08); });
  }
  hit(t, freq, dur, vol) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = freq > 1000 ? 'highpass' : 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol * this.level, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(this.gain); s.start(t, Math.random()); s.stop(t + dur); }
  // A bee sting, as heard by an orchestra that was not expecting one.
  collapse() { const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime + 0.02; [0, 1, 6, 11, 13].forEach((n, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(196 * 2 ** (n / 12), t); o.frequency.exponentialRampToValueAtTime(70 + i * 9, t + 1.1); g.gain.setValueAtTime(0.09, t); g.gain.linearRampToValueAtTime(0.0001, t + 1.1); o.connect(g); g.connect(this.gain); o.start(t); o.stop(t + 1.15); }); this.hit(t, 4200, 0.9, 0.4); }
}
