import { describe, expect, it } from 'vitest';
import { commendations, freshCareer, recordDesk, recordShift } from '../src/data/career';
import { DAYS } from '../src/data/days';

describe('career dossier and commendations', () => {
  it('tracks cumulative shift and desk statistics and unlocks commendations', () => {
    const c = freshCareer();
    const home = Array.from({ length: 5 }, () => ({ status: 'home' as const, where: '' }));
    expect(commendations(c, {}, home).every(m => !m.earned)).toBe(true);

    recordShift(c, { dignity: 100, cone: false, bestStill: 19.4, stats: { through: 8, crashes: 0, stings: 0, swats: 0, landed: true, hadCeremony: true } });
    recordDesk(c, { through: 7, stamped: 3, nothings: 6 });

    expect(c.shifts).toBe(1);
    expect(c.through).toBe(15);
    expect(c.bestStill).toBe(19);

    const best = Object.fromEntries(DAYS.map(d => [d.id, 4]));
    const earned = commendations(c, best, home);
    expect(earned.every(m => m.earned)).toBe(true);
  });
});
