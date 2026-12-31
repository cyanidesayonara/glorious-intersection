// How the pretend players do the exercise routine: they read the cards, as people do, and are off the beat by `error` seconds.
import type { Card, Routine, Step } from '../src/sim/routine';
import type { Act, Pose } from '../src/sim/shift';
const PRESS: Partial<Record<Step, Act>> = { legL: 'turnL', legR: 'turnR', squat: 'swat', whistle: 'whistle' };

export function dancer(acts: Set<Act>, error: () => number) {
  const plan = new Map<Card, number>(); let arms: [Pose, Pose] = ['down', 'down'];
  return (r: Routine): { want: [Pose, Pose]; smile: number } => {
    let smile = 0; for (const c of r.cards) {
      if (c.trap || c.done) continue; let off = plan.get(c); if (off === undefined) plan.set(c, off = error()); const act = PRESS[c.step];
      if (act) { if (r.late(c) >= off && r.late(c) < 0.3 && !acts.has(act)) { acts.add(act); plan.set(c, 9); } } else if (c.step === 'smile') { if (r.late(c) > -0.5 + off) smile = 1; }
    }
    const next = r.cards.find(c => c.arms && !c.trap && !c.done); if (next && r.late(next) > -0.55 + (plan.get(next) ?? 0)) arms = next.arms!; return { want: arms, smile };
  };
}
