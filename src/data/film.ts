// The film about you. Shown once, after the letter, to an audience of you.
import { NAMES } from './names';
import { dossier, type Person } from './people';

/** What the camera is pointed at. Where it stands is in view/film.ts. */
export type Take = 'city' | 'statue' | 'car' | 'cone' | 'number' | 'face' | 'dream' | 'post';
export interface Reel { take: Take; secs: number; text: string }
const small = (s: string) => s[0]!.toLowerCase() + s.slice(1);

export function reels(p: Person): Reel[] {
  const [before, dream] = dossier(p), first = p.name.trim().split(/\s+/)[0]!;
  return [
    { take: 'city', secs: 4, text: `This is ${NAMES.capital}, the capital of ${NAMES.country}. It is finished.` },
    { take: 'statue', secs: 4, text: `${NAMES.leader} watches over it. He does not blink. Blinking was looked into.` },
    { take: 'car', secs: 4, text: 'At this crossing nothing moves until somebody points at it.' },
    { take: 'cone', secs: 4, text: 'This is Conductor No. 6, who scratched their nose.' },
    { take: 'number', secs: 3, text: 'This is Conductor No. 7.' },
    { take: 'face', secs: 4.5, text: `${p.name}. Previous post: ${small(before[1])}.` },
    { take: 'dream', secs: 4.5, text: `What ${first} wants is ${small(dream[1])}.` },
    { take: 'post', secs: 4, text: `${first} will be standing.` },
  ];
}
