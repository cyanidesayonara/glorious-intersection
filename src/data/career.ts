// Career dossier statistics and dry Ministry commendations. Pure data; zero DOM or rendering imports.
import { DAYS } from './days';
import type { Member } from './people';

export interface Career {
  shifts: number;
  through: number;
  crashes: number;
  stings: number;
  bestStill: number;
  cones: number;
  stamped: number;
  nothings: number;
  perfectCeremony: boolean;
  beeFriend: boolean;
  promoted: boolean;
  /** Everybody was home when the Desk was reached. What happens to them later does not undo it. */
  unanimous: boolean;
}

export interface Commendation { id: string; title: string; detail: string; earned: boolean }

export const freshCareer = (): Career => ({
  shifts: 0, through: 0, crashes: 0, stings: 0, bestStill: 0, cones: 0, stamped: 0, nothings: 0,
  perfectCeremony: false, beeFriend: false, promoted: false, unanimous: false,
});

export function recordShift(c: Career, s: { dignity: number; cone: boolean; bestStill: number; stats: { through: number; crashes: number; stings: number; swats: number; landed: boolean; hadCeremony: boolean } }) {
  c.shifts++;
  c.through += s.stats.through;
  c.crashes += s.stats.crashes;
  c.stings += s.stats.stings;
  c.bestStill = Math.max(c.bestStill, Math.round(s.bestStill));
  if (s.cone) c.cones++;
  if (!s.cone && s.stats.hadCeremony && Math.round(s.dignity) >= 100) c.perfectCeremony = true;
  if (!s.cone && s.stats.landed && s.stats.stings === 0 && s.stats.swats === 0) c.beeFriend = true;
}

const complete = (family: readonly Member[]) => family.length === 5 && family.every(m => m.status === 'home');

export function recordDesk(c: Career, d: { through: number; stamped: number; nothings: number }, family: readonly Member[]) {
  c.promoted = true;
  c.unanimous ||= complete(family);
  c.through += d.through;
  c.stamped += d.stamped;
  c.nothings += d.nothings;
}

export function commendations(c: Career, best: Record<string, number>, family: readonly Member[], prizes: readonly string[] = []): Commendation[] {
  const allFirst = DAYS.every(d => (best[d.id] ?? 0) >= 4);
  return [
    { id: 'statue', title: 'Still as a Statue', detail: 'Finish any ceremony shift with 100% dignity.', earned: c.perfectCeremony },
    { id: 'apiary', title: 'Friend of the Apiary', detail: 'Let a bee land and leave without swatting or being stung.', earned: c.beeFriend },
    { id: 'family', title: 'Unanimous Household', detail: 'Reach The Desk with all five relatives still at home.', earned: c.unanimous || (c.promoted && complete(family)) },
    { id: 'stamp', title: 'Bureaucrat of Distinction', detail: 'Approve 3 or more forms at The Desk.', earned: c.stamped >= 3 },
    { id: 'nothing', title: 'Inspector of Nothing', detail: 'Press the Nothing button 6 times in the line of duty.', earned: c.nothings >= 6 },
    { id: 'flawless', title: 'Order of Total Stillness', detail: `Earn First Class on all ${DAYS.length} shifts.`, earned: allFirst },
    { id: 'drawer', title: 'Owner of a Full Drawer', detail: `Win all ${DAYS.length} prizes, by working every shift without a mark.`, earned: DAYS.every(d => prizes.includes(d.id)) },
  ];
}
