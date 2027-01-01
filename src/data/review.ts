// Page 9: the official review of a shift. What is counted comes from the shift; what is said about it is the Ministry's own opinion.
import type { Shift } from '../sim/shift';
import type { Grade } from './people';

const times = (n: number) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
/** What the inspector writes about each offense, by what it is called on the screen. The first ones are the worst. */
export const OFFENSES: Record<string, (n: number) => string> = {
  'That was the motorcade': () => 'An ordinary car met the motorcade. Both have been told that it did not happen.',
  'Citizen folded': n => `The pedestrian was folded ${times(n)}. He says that it has done wonders for his back.`,
  Collision: n => n === 1 ? 'Two cars arrived as one.' : `Cars met without permission ${times(n)}.`,
  'It was a minute of silence': () => 'There was a whistle in the minute of silence. It was the loudest part.',
  Stung: n => `The conductor was stung ${times(n)}. The bee had not filled in a form.`,
  'He saw that': n => `The conductor slapped a face ${times(n)} while the statue was looking. We take the side of the face.`,
  'Sneezed at the statue': n => `The conductor sneezed at the statue ${times(n)}. The statue would like a handkerchief, size 400.`,
  'The motorcade has stopped': () => 'The motorcade had to stop. This gave the General time to look around, which we try to avoid.',
  'Do not turn your back': () => 'The conductor turned around in the middle of a ceremony. There is nothing behind you. We have checked.',
  'It looks empty': () => 'For a moment the street looked empty. Only we are supposed to know that.',
  'Nobody smiles at a goldfish’s funeral': () => 'The conductor smiled at a funeral. The goldfish might have liked it, but nobody asked the goldfish.',
  'Nobody ordered that': () => 'The conductor did an exercise that nobody had ordered. That is how it starts.',
  'Hold the pose': n => `An arm wandered off ${times(n)}. It has been brought back and spoken to.`,
  'Wrong arms': n => `The arms did something else ${times(n)}. We are no longer sure whose side they are on.`,
  Missed: n => `The conductor missed the beat ${times(n)}. If you find it, please hand it in.`,
  'Your cheeks gave up': () => 'The smile ran out early. A new one has been ordered.',
  'Look happier': n => `The conductor forgot to be happy ${times(n)}. The first reminder is free.`,
  'Unordered whistle': () => 'There was a whistle that nobody had ordered. Nobody has come to collect it.',
  'Unordered leg': n => `A leg acted alone ${times(n)}. It will not say who sent it.`,
};
const OPENING: Record<Grade, readonly string[]> = {
  good: ['An excellent shift. We have seen lampposts that moved more.', 'The conductor stood exactly where a conductor should stand.', 'We were moved. The conductor was not.', 'Strong arms, straight back, empty eyes. This is what we pay for, or would.'],
  fair: ['The conductor was there for the whole shift.', 'We have seen better. We have also seen Number Six.', 'Not good and not bad. It was like the soup.'],
  poor: ['From far away it looked like directing traffic.', 'The conductor tried. We would like that to stop.', 'We have watched the recording twice, the second time with the lights on.'],
  cone: ['Halfway through the shift the conductor was replaced by a cone. There have been no complaints since.', 'The cone had no experience, and was better.'],
};
const SPOTLESS = ['We spent all day looking for a mistake and found none. We will look again tomorrow.', 'Nothing went wrong. We find that suspicious, but we cannot prove it.', 'Everything was done right. Please do not tell the conductor.', 'There was nothing to write down, so our inspector wrote down that.'];
const ADVICE: Record<Grade, readonly string[]> = {
  good: ['the conductor deserves a raise. Of the arms, not of the pay.', 'the same again, but with less movement.', 'do not change anything. That goes for everybody.'],
  fair: ['stand up straight. If you are already straight, stand up more.', 'practice in front of a mirror, and then in front of a general.', 'try to look as if you had been expecting that car.'],
  poor: ['have a good look at the lampposts. They know what they are doing.', 'think of your family. We do.', 'more arm where there was less, and less where there was more.'],
  cone: ['watch the cone, and learn.', 'the conductor may apply for a job as assistant to the cone.'],
};
export const STAMPS: Record<Grade | 'spotless', string> = { spotless: 'No complaints', good: 'Approved', fair: 'Tolerated', poor: 'Noted', cone: 'Replaced' };

/** So many horns are a complaint. */
export const HORNS = 3;
type Seen = Pick<Shift, 'stats' | 'bestStill' | 't' | 'cone' | 'dignity'> & { routine?: Shift['routine'] };
const pick = <T>(a: readonly T[], day: number) => a[day % a.length]!;

/** The worst two things are mentioned. The rest is kept on file. */
export function report(s: Seen, g: Grade, day: number): { text: string; advice: string } {
  const bad = Object.keys(OFFENSES).filter(k => s.stats.faults[k]).slice(0, 2).map(k => OFFENSES[k]!(s.stats.faults[k]!));
  if (bad.length < 2 && s.stats.honks >= HORNS) bad.push(`Drivers used the horn ${s.stats.honks} times. They should be glad to be going anywhere.`);
  return { text: [pick(OPENING[g], day), ...(bad.length ? bad : s.cone ? [] : [pick(SPOTLESS, day)])].join(' '), advice: `Our advice: ${pick(ADVICE[g], day)}` };
}

const UNDER: Record<string, readonly string[]> = {
  Posture: ['Hold the pose', 'Do not turn your back', 'Wrong arms', 'Missed', 'Stung'], Traffic: ['Collision', 'That was the motorcade', 'The motorcade has stopped', 'Citizen folded', 'It looks empty'],
  Face: ['Look happier', 'Your cheeks gave up', 'Nobody smiles at a goldfish’s funeral', 'Sneezed at the statue', 'He saw that'], Obedience: ['Nobody ordered that', 'Unordered leg', 'Unordered whistle', 'It was a minute of silence', 'Do not turn your back', 'He saw that'],
};
/** Four subjects, each out of five cones. Whoever was replaced by one has to share. */
export const marks = (s: Seen): [subject: string, cones: number][] => Object.entries(UNDER).map(([name, list]) => { const n = list.reduce((a, k) => a + (s.stats.faults[k] ?? 0), 0) + (name === 'Traffic' ? Math.floor(s.stats.honks / HORNS) : 0); return [name, Math.max(s.cone ? 0 : 1, Math.min(s.cone ? 1 : 5, 5 - n))]; });

const clock = (t: number) => { const n = Math.round(t); return n < 60 ? `${n} s` : `${Math.floor(n / 60)} min ${n % 60} s`; };
/** The numbers. What did not come up is left out, except for the last one, which never changes. `met` says whether the player knows about bees. */
export function figures(s: Seen, record: number, met: boolean): [string, string][] {
  const q = s.stats, r = s.routine, row = (name: string, n: number, always = false): [string, string][] => n || always ? [[name, String(n)]] : [];
  return [
    ['Time on your feet', clock(s.t)], ['Watched by the statue', clock(q.watched)], ['Arms in the air', clock(q.raised)],
    ...(s.bestStill > 3 ? [['Longest pose', `${clock(s.bestStill)}${s.bestStill > record + 0.5 && record > 0 ? ', a record' : ''}`] as [string, string]] : []),
    ...(r ? [['Exercises done right', `${r.judged - r.misses} of ${r.judged}`], ['Most in a row', String(r.bestStreak)]] as [string, string][] : row('Cars sent through', q.through, true)),
    ...(r ? [] : [...row('Collisions', q.crashes, true), ...row('Horns blown at you', q.honks, true)]), ...row('Pedestrians delivered', q.delivered), ...row('Times turned', q.turns), ...row('Whistles', q.whistles),
    ...row('Stings', q.stings, met && !r), ...row('Sneezes', q.sneezes), ...row('Scratched in secret', q.scratched), ['Distance covered', '0 m'],
  ];
}
