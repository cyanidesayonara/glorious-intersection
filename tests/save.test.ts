import { describe, expect, it } from 'vitest';
import { DAYS } from '../src/data/days';
import { family, randomPerson } from '../src/data/people';
import { fresh, newFamily, repair } from '../src/app/save';

const good = { ...fresh(), person: randomPerson(() => 0.4), unlocked: 5, best: { first: 4, rush: 1 }, family: newFamily() };
describe('a saved game', () => {
  it('comes back as it was', () => { expect(repair(JSON.parse(JSON.stringify(good)))).toEqual(good); });
  it('from an older version gets whatever it lacks', () => { const { career, ...old } = good; void career; const s = repair({ ...old, settings: { sound: false } }); expect(s.settings.sound).toBe(false); expect(s.settings.motion).toBe('sitting'); expect(s.career.shifts).toBe(0); expect(s.unlocked).toBe(5); });
  it('from before women could apply keeps its person', () => { const { madam, build, bun, ...old } = good.person; void madam; void build; void bun; expect(repair({ ...good, person: old }).person).toEqual({ ...old, madam: 0, build: 0, bun: 0 }); });
  it('that is damaged never stops the game', () => {
    for (const x of [null, 7, 'x', [], {}, { v: 2 }, { v: 1 }, { v: 1, person: {} }, { v: 1, settings: null, family: null, best: null, career: null }]) expect(repair(x)).toEqual(fresh());
    const s = repair({ ...good, person: { ...good.person, tone: 99, hair: 'red' }, unlocked: 1e9, best: { first: 'x', rush: 3 }, family: [{ status: 'eaten' }] });
    expect(s.unlocked).toBe(DAYS.length - 1); expect(s.best).toEqual({ rush: 3 }); expect(s.family).toEqual(newFamily()); expect(family(s.person!)).toHaveLength(5); expect(s.person!.hair).toBe(0);
  });
});
