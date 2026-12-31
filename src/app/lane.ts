// The cards of the exercise routine, on their way to the frame. The little figure is a mirror: its left arm is your left stick.
import type { Card, Routine } from '../sim/routine';
import type { Pose } from '../sim/shift';
const AHEAD = 7, NS = 'http://www.w3.org/2000/svg';
const ARM: Record<Pose, string> = { out: 'L-15 0', up: 'L-7 -17', down: 'L-5 14', salute: 'L-12 -1L-5 -10', mid: 'L-10 10' };
const WORD = { perfect: 'Perfect', good: 'Good', miss: 'Missed', trap: 'Not ordered', left: 'Rightly ignored' } as const;

/** A person of few lines, doing what the card asks. */
function figure(c: Card) {
  const arm = (p: Pose, k: 1 | -1) => `<path d="M0 0${ARM[p]}" transform="translate(${k * 5} 21) scale(${k === -1 ? 1 : -1} 1)"/>`, [l, r] = c.arms ?? ['down', 'down'], low = c.step === 'squat' ? 9 : 0, on = c.step;
  const leg = (k: 1 | -1, up: boolean) => up ? `<path class="hot" d="M${k * 3} 38L${k * 22} 47"/>` : low ? `<path class="hot" d="M${k * 3} 38L${k * 13} 39L${k * 8} 53"/>` : `<path d="M${k * 3} 38L${k * 5} 62"/>`;
  return `<g transform="translate(30 ${2 + low})"><circle cy="9" r="7"/>${on === 'smile' ? '<path class="face" d="M-4 10Q0 15 4 10"/>' : on === 'whistle' ? '<path class="hot" d="M7 12h7M16 7l4 -3M17 12h5M16 17l4 3"/>' : ''}<path class="body" d="M0 18V38"/><g class="${c.arms ? 'hot' : ''}">${arm(l, -1)}${arm(r, 1)}</g>${leg(-1, on === 'legL')}${leg(1, on === 'legR')}</g>`;
}

export class Lane {
  private root = document.getElementById('lane')!; private belt = document.getElementById('belt')!; private verdict = document.getElementById('verdict')!; private count = document.getElementById('streak')!; private made = new Map<Card, HTMLElement>(); private last: Card | null = null;
  /** `label` gives the button for a step, on whatever is being held. */
  show(r: Routine | null, label: (step: Card['step']) => string) {
    this.root.hidden = !r; if (!r) { if (this.made.size) { this.made.clear(); this.belt.replaceChildren(); this.last = null; this.verdict.textContent = ''; } return; }
    for (const c of r.cards) {
      const x = c.at - r.beat; let e = this.made.get(c); if (x > AHEAD + 1 && !e) continue;
      if (!e) { e = document.createElement('div'); e.className = `card ${c.step}${c.trap ? ' nobody' : ''}`; const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 60 66'); svg.innerHTML = figure(c); e.append(svg, Object.assign(document.createElement('span'), { textContent: c.step === 'arms' ? '' : label(c.step) })); this.belt.append(e); this.made.set(c, e); }
      // Cards due on the same beat are stacked, and both are wanted.
      const with2 = r.cards.filter(o => o.at === c.at), n = with2.indexOf(c); e.style.setProperty('--x', String(c.done && c.done !== 'left' ? Math.max(0, x) : x)); e.style.setProperty('--n', String(n)); e.classList.toggle('pair', with2.length > 1); if (c.done) e.classList.add(c.done);
      if (c.done && (!this.last || c.doneAt >= this.last.doneAt) && this.last !== c) { this.last = c; this.verdict.textContent = WORD[c.done]; this.verdict.className = c.done; this.verdict.style.animation = 'none'; void this.verdict.offsetWidth; this.verdict.style.animation = ''; }
    }
    for (const [c, e] of this.made) if (!r.cards.includes(c) || (c.done && r.beat - c.doneAt > 1.2)) { e.remove(); if (!r.cards.includes(c)) this.made.delete(c); }
    this.root.style.setProperty('--beat', String(1 - (r.beat % 1))); const s = r.streak > 3 ? `${r.streak} in a row` : ''; if (this.count.textContent !== s) this.count.textContent = s;
  }
}
