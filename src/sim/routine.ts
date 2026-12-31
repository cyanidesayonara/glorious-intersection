// Compulsory Rest: a dance, by order. Cards arrive on a beat; each names a limb. Rules only, like the rest of sim/.
import type { Pose } from './shift';

export type Step = 'arms' | 'legL' | 'legR' | 'squat' | 'smile' | 'whistle';
export type Verdict = 'perfect' | 'good' | 'miss' | /** Did what nobody ordered. */ 'trap' | /** Rightly did nothing. */ 'left';
export interface Card { at: number; step: Step; arms: [Pose, Pose] | null; /** Not ordered by the leader, so it must not be done. */ trap: boolean; done: Verdict | null; doneAt: number }
export interface Limbs { arms: readonly { pose: Pose }[]; smile: number; pressed(step: Step): boolean }

/** Seconds a button may be early or late, and how close counts as perfect. */
export const WINDOW = 0.21, EXACT = 0.095;
/** An arm needs time to travel, so it is only asked where it is once the beat has come. */
const ARM_EARLY = 0.05, ARM_LATE = 0.34, ARM_EXACT = 0.1, SMILE = 0.4;
const LETTER: Record<string, Pose> = { o: 'out', u: 'up', d: 'down', s: 'salute' }, BUTTON: Record<string, Step> = { L: 'legL', R: 'legR', S: 'squat', G: 'smile', W: 'whistle' };
const RANDOM = ['oo', 'uu', 'ds', 'uo', 'ou', 'od', 'do', 'ud', 'du', 'os'];
const PRESSED: readonly Step[] = ['legL', 'legR', 'squat', 'whistle'];

export class Routine {
  beat = 0; bpm = 96; cards: Card[] = []; streak = 0; bestStreak = 0; misses = 0; perfects = 0; judged = 0; end = 0; private last = 'dd'; /** Seconds since each limb last moved, for the picture. */ readonly moved: Record<Step, number> = { arms: 9, legL: 9, legR: 9, squat: 9, smile: 9, whistle: 9 };
  constructor(private random: () => number, private judge: (v: Verdict | 'stray', card: Card | null, step: Step) => void) {}
  /**
   * Writes cards onto the lane. One word is one beat: a dot is a rest, two letters are the left and the right arm (o out, u up, d down, s salute),
   * `*` is any arms but the last ones, L R S G W are left leg, right leg, squat, grin and whistle, `+` joins, and `!` is an order nobody gave.
   */
  plan(text: string, bpm: number, lead = 8) {
    this.bpm = bpm; let at = Math.ceil(Math.max(this.beat, this.end - 8)) + lead; for (const word of text.trim().split(/\s+/)) {
      if (word !== '.') { const trap = word.startsWith('!'); for (const part of word.replace('!', '').split('+')) this.add(part, at, trap); } at++;
    } this.end = at;
  }
  private add(part: string, at: number, trap: boolean) {
    const step = BUTTON[part]; if (step) { this.cards.push({ at, step, arms: null, trap, done: null, doneAt: 0 }); return; }
    // Arms that are already there cannot refuse an order, so a trap always asks for others.
    let a = part; if (part === '*' || (trap && part === this.last)) { const o = RANDOM.filter(x => x !== this.last); a = o[Math.floor(this.random() * o.length)]!; } if (!trap) this.last = a;
    this.cards.push({ at, step: 'arms', arms: [LETTER[a[0]!]!, LETTER[a[1]!]!], trap, done: null, doneAt: 0 });
  }
  /** Seconds since a card was due. Negative while it is on its way. */
  late(c: Card) { return (this.beat - c.at) * 60 / this.bpm; }
  get over() { return this.beat > this.end; }
  /** The arms wanted next, once the card is near enough to move for. */
  get zones(): [Pose, Pose] | null { return this.cards.find(c => c.step === 'arms' && !c.trap && !c.done && c.at - this.beat < 2.2)?.arms ?? null; }
  private settle(c: Card, v: Verdict) {
    c.done = v; c.doneAt = this.beat; this.judged++; if (v === 'miss' || v === 'trap') { this.streak = 0; this.misses++; } else { this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak); if (v === 'perfect') this.perfects++; } this.judge(v, c, c.step);
  }
  update(dt: number, l: Limbs) {
    this.beat += dt * this.bpm / 60; for (const k in this.moved) this.moved[k as Step] += dt; if (l.smile > SMILE) this.moved.smile = 0;
    for (const step of PRESSED) if (l.pressed(step)) {
      this.moved[step] = 0; const near = this.cards.filter(c => c.step === step && !c.done && Math.abs(this.late(c)) < WINDOW).sort((a, b) => Number(a.trap) - Number(b.trap))[0];
      if (!near) { this.streak = 0; this.judge('stray', null, step); } else this.settle(near, near.trap ? 'trap' : Math.abs(this.late(near)) < EXACT ? 'perfect' : 'good');
    }
    for (const c of this.cards) {
      if (c.done) continue; const late = this.late(c), held = c.step === 'arms' || c.step === 'smile';
      if (held && late > -ARM_EARLY) { const right = c.arms ? l.arms.every((a, i) => a.pose === c.arms![i]) : l.smile > SMILE; if (right && (!c.trap || late < WINDOW)) { this.settle(c, c.trap ? 'trap' : late < ARM_EXACT ? 'perfect' : 'good'); continue; } }
      if (late > (held ? ARM_LATE : WINDOW)) this.settle(c, c.trap ? 'left' : 'miss');
    }
    this.cards = this.cards.filter(c => !c.done || this.beat - c.doneAt < 3);
  }
}
