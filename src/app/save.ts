// Progress, kept in the browser. If storage is blocked the game still plays; it just forgets, which is also policy.
import { freshCareer, type Career } from '../data/career';
import { DAYS } from '../data/days';
import { ADDRESS, AGES, BUILDS, BUNS, EYES, FACES, HAIR, SHAVES, TONES, type Member, type Person } from '../data/people';
import type { Quality } from '../view/stage';
import type { MotionMode } from './motion';
export interface Save { v: 1; person: Person | null; unlocked: number; best: Record<string, number>; family: Member[]; /** Shifts worked without a mark. Each has its prize. */ prizes: string[]; career: Career; settings: { sound: boolean; music: boolean; rumble: boolean; motion: MotionMode; quality: Quality | null } }
const KEY = 'glorious-intersection'; export const fresh = (): Save => ({ v: 1, person: null, unlocked: 0, best: {}, family: [], prizes: [], career: freshCareer(), settings: { sound: true, music: true, rumble: true, motion: 'sitting', quality: null } });
export const newFamily = (): Member[] => Array.from({ length: 5 }, () => ({ status: 'home', where: '' }));
const count = (x: unknown, most: number) => Number.isInteger(x) && (x as number) >= 0 ? Math.min(x as number, most) : 0;
/** Whatever is in the browser may be old, half written or edited by hand. A bad part is replaced, so that nobody is locked out of the game by it. */
export function repair(x: unknown): Save {
  const s = (x && typeof x === 'object' ? x : {}) as Partial<Save>, base = fresh(); if (s.v !== 1) return base; const p = s.person, known = !!p && typeof p.name === 'string' && Number.isFinite(p.seed);
  const person = known ? { ...p, face: count(p.face, FACES - 1), tone: count(p.tone, TONES.length - 1), age: count(p.age, AGES.length - 1), iris: count(p.iris, EYES.length - 1), hair: count(p.hair, HAIR.length - 1), shave: count(p.shave, SHAVES.length - 1), madam: count(p.madam, ADDRESS.length - 1), build: count(p.build, BUILDS.length - 1), bun: count(p.bun, BUNS.length - 1) } : null;
  const whole = Array.isArray(s.family) && s.family.length === 5 && s.family.every(m => ['home', 'review', 'away'].includes(m?.status));
  return { ...base, person, unlocked: person ? count(s.unlocked, DAYS.length - 1) : 0, best: Object.fromEntries(Object.entries(s.best ?? {}).filter(([, n]) => count(n, 4) === n)), family: whole ? s.family! : person ? newFamily() : [], prizes: Array.isArray(s.prizes) ? DAYS.map(d => d.id).filter(id => s.prizes!.includes(id)) : [], career: { ...freshCareer(), ...s.career }, settings: { ...base.settings, ...s.settings } };
}
export function load(): Save { try { return repair(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { /* blocked or damaged: start again */ } return fresh(); }
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* see above */ } }
