// Keeps it smooth: if frames run late for a while, draw fewer pixels; if there is time to spare, bring them back.
// Counts frames only, so that tests can feed it a pretend graphics card.

const FLOOR = 0.5, /** Frames between two changes. */ WAIT = 90, /** Frames after a change that say nothing yet. */ SETTLE = 15;
/** Frames before a size that was too much is tried again. */
const REMEMBER = 5400;
/** Slower than this is not late but stuck, and nobody waits for an average. Above the 33 of a phone that saves its battery. */
const STUCK = 40;

export class Pace {
  scale = 1;
  /** From -1, time to spare, to 1, always late. Bounded, or a smooth hour would hide a slow minute. */
  private late = 0; private n = 0; private sum = 0; private top = 1; private forget = 0; private rose = false; private full = 0; private useless = false; private pain = 0;
  reset() { Object.assign(this, new Pace()); }
  /** Begins at a scale that was measured, and does not try more for a while. */
  start(k: number) { this.reset(); this.scale = this.top = Math.min(1, Math.max(FLOOR, k)); this.forget = REMEMBER; }

  /** Takes the milliseconds of one frame. True when `scale` has changed. */
  frame(ms: number): boolean {
    this.late = Math.min(1, Math.max(-1, this.late + (ms > 21 ? 0.02 : ms < 17.4 ? -0.007 : 0))); if (this.forget > 0 && --this.forget === 0) this.top = 1;
    this.pain = ms > STUCK ? this.pain + ms : 0; if (this.pain > 500 && this.scale > FLOOR && !this.useless) { if (this.scale === 1) this.full = ms; const k = Math.max(0.6, Math.sqrt(22 / ms)); this.to(Math.max(FLOOR, this.scale * k)); this.top = this.scale; this.forget = REMEMBER; this.rose = false; return true; }
    if (++this.n > SETTLE) this.sum += ms; if (this.n < WAIT) return false; const mean = this.sum / (this.n - SETTLE), slow = this.late > 0.45, spare = this.late < -0.25;
    // A phone that saves its battery is held at thirty frames whatever is drawn. Then it may as well look good, until something else changes.
    if (this.useless) { if (mean < this.full * 1.25 && !spare) { this.again(); return false; } this.useless = false; }
    if (slow && this.scale > FLOOR) {
      if (this.scale === 1) this.full = mean; const from = this.scale; this.to(Math.max(FLOOR, from * 0.85)); if (this.rose) { this.top = this.scale; this.forget = REMEMBER; } this.rose = false; return true;
    }
    if (slow && mean > this.full * 0.92) { this.useless = true; this.to(1); this.rose = false; return true; }
    if (spare && this.scale < this.top) { this.to(Math.min(this.top, this.scale * 1.08)); this.rose = true; return true; }
    if (this.n > WAIT * 4) this.again(); return false;
  }
  private to(k: number) { this.scale = k; this.late = this.pain = 0; this.again(); }
  private again() { this.n = 0; this.sum = 0; }
}
