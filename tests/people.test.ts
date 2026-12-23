import { describe, expect, it } from 'vitest';
import { consequence, dossier, family, grade, randomPerson, seeded } from '../src/data/people';
import { newFamily } from '../src/app/save';

describe('family', () => {
  it('is the same family every time', () => { const p = randomPerson(seeded(4)); expect(family(p)).toEqual(family(p)); expect(dossier(p)).toEqual(dossier(p)); expect(new Set(family(p).map(r => r.name)).size).toBe(5); });
  it('works with a single name', () => { const p = { ...randomPerson(seeded(4)), name: 'Bo' }; for (const r of family(p)) expect(r.name).not.toMatch(/undefined|^\s|\s$/); });
  it('loses one person per cone and reports the last one', () => { const p = randomPerson(seeded(9)), rel = family(p), m = newFamily(), kinds = Array.from({ length: 5 }, () => consequence('cone', m, rel, seeded(1)).kind); expect(kinds).toEqual(['taken', 'taken', 'taken', 'taken', 'last']); expect(m.every(x => x.status === 'away')).toBe(true); expect(consequence('cone', m, rel).kind).toBe('none'); });
  it('warns first, then takes that same person, and good work brings them back', () => { const p = randomPerson(seeded(9)), rel = family(p), m = newFamily(), a = consequence('poor', m, rel), b = consequence('poor', m, rel), c = consequence('good', m, rel); expect([a.kind, b.kind, c.kind]).toEqual(['review', 'taken', 'returned']); expect(a.who).toBe(b.who); expect(m.every(x => x.status === 'home')).toBe(true); });
  it('grades', () => { expect([grade(0, true), grade(20, false), grade(60, false), grade(90, false)]).toEqual(['cone', 'poor', 'fair', 'good']); });
});
