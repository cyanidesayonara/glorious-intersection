// Progress, kept in the browser. If storage is blocked the game still plays; it just forgets, which is also policy.
import { freshCareer, type Career } from '../data/career';
import type { Member, Person } from '../data/people';
import type { Quality } from '../view/stage';
import type { MotionMode } from './motion';
export interface Save { v: 1; person: Person | null; unlocked: number; best: Record<string, number>; family: Member[]; cones: string[]; career: Career; settings: { sound: boolean; music: boolean; rumble: boolean; motion: MotionMode; quality: Quality | null } }
const KEY = 'glorious-intersection'; export const fresh = (): Save => ({ v: 1, person: null, unlocked: 0, best: {}, family: [], cones: [], career: freshCareer(), settings: { sound: true, music: true, rumble: true, motion: 'sitting', quality: null } });
export const newFamily = (): Member[] => Array.from({ length: 5 }, () => ({ status: 'home', where: '' }));
export function load(): Save { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null; if (s?.v === 1) return { ...fresh(), ...s, career: { ...freshCareer(), ...s.career }, settings: { ...fresh().settings, ...s.settings } }; } catch { /* blocked or damaged: start again */ } return fresh(); }
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* see above */ } }
