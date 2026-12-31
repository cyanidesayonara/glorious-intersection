// Who you are, who you love, and what the Ministry has on file about both.
import { NAMES } from './names';

export interface Person { name: string; face: number; tone: number; age: number; iris: number; hair: number; shave: number; /** 1 for a woman. */ madam: number; build: number; bun: number; seed: number }
export interface Option { label: string; value: number }
export const TONES: Option[] = [{ label: 'Flour', value: 0xdcb8a2 }, { label: 'Oat', value: 0xcaa68c }, { label: 'Biscuit', value: 0xb98d6b }, { label: 'Tea', value: 0xa3764f }, { label: 'Toast', value: 0x8a5c3a }, { label: 'Chestnut', value: 0x6b4226 }, { label: 'Cocoa', value: 0x5a3824 }, { label: 'Night', value: 0x4a2e20 }];
export const AGES: Option[] = [{ label: 'Fresh', value: 0.12 }, { label: 'Worn', value: 0.55 }, { label: 'Vintage', value: 1 }];
export const EYES: Option[] = [{ label: 'Rain', value: 0x5b7f8a }, { label: 'Tea', value: 0x6b3f18 }, { label: 'Coal', value: 0x2a1608 }, { label: 'Moss', value: 0x5a6b34 }, { label: 'Fog', value: 0x8b9298 }, { label: 'Amber', value: 0x9a6420 }];
export const HAIR: Option[] = [{ label: 'Ink', value: 0x14100e }, { label: 'Bark', value: 0x3a2416 }, { label: 'Rust', value: 0x7a3216 }, { label: 'Straw', value: 0xa8824a }, { label: 'Ash', value: 0x77726c }];
export const SHAVES: Option[] = [{ label: 'Shaved', value: 0 }, { label: 'Forgot', value: 0.65 }, { label: 'Gave up', value: 1 }];
/** Who the letters are addressed to. */
export const ADDRESS: Option[] = [{ label: 'Sir', value: 0 }, { label: 'Madam', value: 1 }];
/** The first is what everybody is assumed to be. Values are sizes in view/cut.ts. */
export const BUILDS: Option[] = [{ label: 'Regulation', value: 1 }, { label: 'Lamppost', value: 0 }, { label: 'Kiosk', value: 2 }];
export const BUNS: Option[] = [{ label: 'Tight', value: 0 }, { label: 'Severe', value: 1 }, { label: 'Load-bearing', value: 2 }];
export const FACES = 8;
const GIVEN = ['Obbo', 'Wend', 'Tilka', 'Morv', 'Pim', 'Yusk', 'Zella', 'Quill', 'Dov', 'Brisca', 'Hent', 'Lumi', 'Garn', 'Osk', 'Fenna', 'Mip'], FAMILY = ['Plonk', 'Grubb', 'Mumble', 'Drabb', 'Klump', 'Bleat', 'Spindle', 'Turnipson', 'Wobbe', 'Snood', 'Fidget', 'Crumb'];
const BEFORE = ['Lighthouse keeper, inland', 'Second violin in a one-violin orchestra', 'Taster of official soup', 'Understudy for a statue', 'Librarian (the book was withdrawn)', 'Professional queue member', 'Lift operator in a bungalow', 'Weather denier, Ministry of Weather'];
const DREAM = ['To sit down', 'To see a second kind of vegetable', 'To own a chair with a back', 'To be waved at', 'To find out what is behind the supermarket', 'A holiday, or a photograph of one'];
const SECRET = ['Once overtook a parade', 'Has an opinion', 'Winked at a portrait', 'Knows the words to a different song', 'Kept the receipt', 'Laughed in 2009. Reason unknown', 'Is slightly taller than declared'];
const DUTY = ['collects string', 'knits flags for smaller countries', 'is very good at waiting', 'remembers sugar', 'irons newspapers', 'has seen the sea, but does not talk about it', 'plays the spoons, with permission', 'grows a potato'];
export interface Relative { role: string; name: string; habit: string; hat: 'scarf' | 'flat' | 'bobble' | 'goat'; mix: number; age: number; grey: number; shave: number; hatColor: number; woman?: boolean }

export function seeded(seed: number) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const deal = <T>(r: () => number, a: readonly T[]) => { const q = [...a]; return () => q.splice(Math.floor(r() * q.length), 1)[0]!; };
const pick = <T>(r: () => number, a: readonly T[]) => a[Math.floor(r() * a.length)]!;
export const randomName = (r: () => number = Math.random) => `${pick(r, GIVEN)} ${pick(r, FAMILY)}`;
export function randomPerson(r: () => number = Math.random): Person { const n = (a: readonly unknown[]) => Math.floor(r() * a.length); return { name: randomName(r), face: Math.floor(r() * FACES), tone: n(TONES), age: n(AGES), iris: n(EYES), hair: n(HAIR), shave: n(SHAVES), madam: n(ADDRESS), build: n(BUILDS), bun: n(BUNS), seed: Math.floor(r() * 1e9) }; }
export function dossier(p: Person) { const r = seeded(p.seed + 5); return [['Previous post', pick(r, BEFORE)], ['Ambition', pick(r, DREAM)], ['Known offence', pick(r, SECRET)]] as const; }
/** Four relatives and a goat. The faces are half yours. */
export function family(p: Person): Relative[] {
  const r = seeded(p.seed + 77), given = deal(r, GIVEN.filter(g => !p.name.startsWith(g))), habit = deal(r, DUTY), other = deal(r, Array.from({ length: FACES }, (_, i) => i).filter(i => i !== p.face)), last = p.name.trim().split(/\s+/).slice(1).join(' ') || p.name.trim();
  return [
    { role: 'Grandmother', name: `${given()} ${last}`, habit: habit(), hat: 'scarf', mix: other(), age: 1, grey: 1, shave: 0, hatColor: 0x9e3450, woman: true }, { role: 'Uncle', name: `${given()} ${last}`, habit: habit(), hat: 'flat', mix: other(), age: 1, grey: 0.6, shave: 1, hatColor: 0x5b5148 },
    { role: 'Sister', name: `${given()} ${last}`, habit: habit(), hat: 'scarf', mix: other(), age: 0.15, grey: 0, shave: 0, hatColor: 0x3f6470, woman: true }, { role: 'Cousin', name: `${given()} ${last}`, habit: habit(), hat: 'bobble', mix: other(), age: 0.3, grey: 0, shave: 0.6, hatColor: 0x9e3450 }, { role: 'Goat', name: 'Deputy', habit: 'is the only one with a pension', hat: 'goat', mix: 0, age: 0, grey: 0, shave: 0, hatColor: 0 },
  ];
}

export type Status = 'home' | 'review' | 'away';
export interface Member { status: Status; where: string }
export const PLACES = ['Turnip Camp 4, for the fresh air', 'the Ministry of Mulch, as a volunteer', 'a camp that is not a camp', 'the Institute of Standing Still', 'the countryside, which is growing'];
export type Grade = 'cone' | 'poor' | 'fair' | 'good';
export const grade = (dignity: number, cone: boolean): Grade => cone ? 'cone' : dignity < 40 ? 'poor' : dignity < 85 ? 'fair' : 'good';
export const MEDALS: Record<Grade, string> = { cone: 'No medal. A cone', poor: 'Order of the Cone, Third Class', fair: 'Order of the Cone, Second Class', good: 'Order of the Cone, First Class' };
export interface Verdict { heading: string; text: string; who: number; kind: 'taken' | 'review' | 'returned' | 'none' | 'last' }

/** What a day's work does to the people at home. Changes `members`. */
export function consequence(g: Grade, members: Member[], rel: readonly Relative[], random: () => number = Math.random): Verdict {
  const at = (s: Status) => members.map((m, i) => m.status === s ? i : -1).filter(i => i >= 0), take = (i: number): Verdict => { const where = PLACES[i % PLACES.length]!; members[i] = { status: 'away', where }; const r = rel[i]!; return { kind: at('away').length === members.length ? 'last' : 'taken', who: i, heading: 'Happy news', text: r.hat === 'goat' ? `Your goat ${r.name} has been promoted to ${where}. Your goat asked for this in writing.` : `Your ${r.role.toLowerCase()} ${r.name} has been selected for ${where}. No action is needed. The photograph has been corrected.` }; };
  const home = at('home'), review = at('review'), away = at('away');
  if (g === 'cone') { const pool = review.length ? review : home; if (pool.length) return take(pool[Math.floor(random() * pool.length)]!); }
  if (g === 'poor') { if (review.length) return take(review[0]!); if (home.length) { const i = home[Math.floor(random() * home.length)]!, r = rel[i]!; members[i] = { status: 'review', where: '' }; return { kind: 'review', who: i, heading: 'A friendly reminder', text: `We have begun to think about your ${r.role.toLowerCase()} ${r.name}, who ${r.habit}. It would be a shame if we thought any harder.` }; } }
  if (g === 'good') { if (away.length) { const i = away[0]!, r = rel[i]!; members[i] = { status: 'home', where: '' }; return { kind: 'returned', who: i, heading: 'Correction', text: `Your ${r.role.toLowerCase()} ${r.name} was never away. ${r.hat === 'goat' ? 'The goat' : r.name.split(' ')[0]} now has strong feelings about turnips. Do not ask.` }; } if (review.length) { const i = review[0]!, r = rel[i]!; members[i] = { status: 'home', where: '' }; return { kind: 'returned', who: i, heading: 'Good news', text: `We have stopped thinking about your ${r.role.toLowerCase()} ${r.name}. For now we are thinking about somebody else’s.` }; } }
  return { kind: 'none', who: -1, heading: 'No news', text: g === 'good' ? `${NAMES.leader} was seen to nod. It may have been the wind.` : 'Your family has not been mentioned today. This is the best kind of day.' };
}

const REACTIONS: Record<string, Record<'good' | 'fair' | 'bad', readonly string[]>> = {
  Grandmother: {
    good: ['I have ironed a celebratory newspaper.', 'The teapot is proud of your elbows.', 'Not a single relative was mentioned. Lovely.'],
    fair: ['Adequate. I have kept my coat near the door, just in case.', 'The kettle sighed, which is a good sign.'],
    bad: ['I have packed two turnips and a sensible scarf.', 'Do not worry. I always preferred the countryside.', 'We have begun pretending the sofa is a field.'],
  },
  Uncle: {
    good: ['First class. I shall nod once, indoors.', 'The Ministry drove past and did not slow down.', 'Your posture has bought us another Tuesday.'],
    fair: ['Neither commended nor selected. The sweet spot.', 'I have oiled my waiting chair.'],
    bad: ['A man with a clipboard admired my hedge.', 'I have written a letter saying I was always fond of mulch.', 'If they ask, I barely know your arm.'],
  },
  Sister: {
    good: ['I waved from the window, within the permitted arc.', 'Even the neighbours looked briefly un-suspicious.', 'You stood very well. We are keeping the curtains open.'],
    fair: ['The street was quiet. We are counting that as applause.', 'I have knitted a smaller flag, just to be safe.'],
    bad: ['Someone asked if we own a spade.', 'I am practising looking like a houseplant.', 'Do not look up. The portrait is listening.'],
  },
  Cousin: {
    good: ['I told the grocer we are related. He looked terrified.', 'Both arms, all day. I could never.', 'I have started practising my salute in the hallway.'],
    fair: ['I saw a car go by. Was that one of yours?', 'I clapped twice, very quietly, into a cushion.'],
    bad: ['Is Turnip Camp nice this time of year?', 'I have hidden my good shoes under the floorboards.', 'I stood very still all afternoon in solidarity.'],
  },
  Goat: {
    good: ['Ate the commendation. Looked satisfied.', 'Bleated in a patriotic key.', 'Refused to eat the portrait, out of respect.'],
    fair: ['Chewed a bootlace and awaited further guidance.', 'Stared at the wall with quiet civic dignity.'],
    bad: ['Has already filled in a volunteer form for mulch.', 'Ate the warning letter before anyone could sign it.', 'Stood behind the potted plant, blending in.'],
  },
};

/** One dry line from each relative still at home after a shift. */
export function reactions(g: Grade, members: readonly Member[], rel: readonly Relative[], day: number): { who: string; line: string }[] {
  const mood = g === 'good' ? 'good' : g === 'fair' ? 'fair' : 'bad';
  const out = rel.flatMap((r, i) => {
    if (members[i]?.status === 'away') return [];
    const pool = REACTIONS[r.role]?.[mood]; if (!pool?.length) return [];
    return [{ who: r.role === 'Goat' ? `${r.name} (goat)` : `${r.role} (${r.name.split(' ')[0]})`, line: pool[(day + i) % pool.length]! }];
  });
  return out.length ? out : [{ who: 'The potted plant', line: 'Offers no comment.' }];
}
