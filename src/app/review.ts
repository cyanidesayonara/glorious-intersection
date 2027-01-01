// Page 9, built: the numbers, four subjects out of five cones, what the inspector thinks, and the stamp.
import type { Shift } from '../sim/shift';
import type { Grade } from '../data/people';
import { figures, HORNS, marks, report, STAMPS } from '../data/review';
import { $, percent } from './hud';

const make = (tag: string, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };

export function review(s: Shift, g: Grade, day: number, medal: string, record: number, met: boolean) {
  const seen = { stats: s.stats, bestStill: s.bestStill, t: s.t, cone: s.cone, dignity: s.dignity, routine: s.danced }, r = report(seen, g, day);
  $('score').textContent = percent(s.dignity); $('stamped').textContent = STAMPS[!s.cone && !s.stats.marks && s.stats.honks < HORNS ? 'spotless' : g]; $('medal').textContent = medal; $('said').textContent = r.text; $('advice').textContent = r.advice;
  let k = 0; $('marks').replaceChildren(...marks(seen).map(([name, n]) => { const row = make('div'), cones = make('dd'); cones.setAttribute('aria-label', `${n} of 5 cones`); for (let i = 0; i < 5; i++) { const c = make('i', '', i < n ? 'on' : ''); if (i < n) c.style.setProperty('--i', String(k++)); cones.append(c); } row.append(make('dt', name), cones); return row; }));
  $('stats').replaceChildren(...figures(seen, record, met).map(([a, b]) => { const row = make('div'); row.append(make('dt', a), make('dd', b)); return row; }));
}
