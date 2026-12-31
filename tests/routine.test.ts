import { describe, expect, it } from 'vitest';
import { Routine, WINDOW, type Step, type Verdict } from '../src/sim/routine';
import type { Pose } from '../src/sim/shift';

/** Plays a lane with whatever `act` does at each moment. */
function drill(text: string, act: (r: Routine) => { arms?: [Pose, Pose]; smile?: number; press?: Step }, random = () => 0) {
  const seen: string[] = [], r = new Routine(random, (v, _, step) => { seen.push(`${step} ${v}`); }); r.plan(text, 120, 4);
  while (!r.over) { const a = act(r); let press = a.press ?? null; r.update(1 / 60, { arms: (a.arms ?? ['down', 'down']).map(pose => ({ pose: pose as Pose })), smile: a.smile ?? 0, pressed: s => { const hit = press === s; if (hit) press = null; return hit; } }); } return { r, seen };
}
/** Presses a button once, `off` seconds from its beat. */
const tap = (step: Step, off: number) => { let done = false; return (r: Routine) => { const c = r.cards.find(x => x.step === step); if (done || !c || r.late(c) < off) return {}; done = true; return { press: step }; }; };
const one = (text: string, act: Parameters<typeof drill>[1]) => drill(text, act).seen;

describe('the exercise routine', () => {
  it('judges a kick by how near it is to the beat', () => {
    const v = (off: number): Verdict | string => one('L . .', tap('legL', off)).join(', '); expect(v(0)).toBe('legL perfect'); expect(v(-0.15)).toBe('legL good'); expect(v(0.15)).toBe('legL good'); expect(v(-WINDOW - 0.05)).toBe('legL stray, legL miss'); expect(one('L . .', () => ({}))).toEqual(['legL miss']);
  });
  it('knows left from right', () => { expect(one('L . .', r => r.cards[0] && Math.abs(r.late(r.cards[0])) < 0.01 ? { press: 'legR' } : {})).toContain('legR stray'); });
  it('takes arms that are already there, and arms that come a little late', () => { expect(one('uo . .', () => ({ arms: ['up', 'out'] }))).toEqual(['arms perfect']); expect(one('uo . .', r => ({ arms: r.beat > 4.45 ? ['up', 'out'] : ['down', 'down'] }))).toEqual(['arms good']); expect(one('uo . .', () => ({ arms: ['out', 'up'] }))).toEqual(['arms miss']); });
  it('wants what nobody ordered left alone', () => { expect(one('!L . .', () => ({}))).toEqual(['legL left']); expect(one('!L . .', tap('legL', 0))).toEqual(['legL trap']); expect(one('!uu . .', () => ({ arms: ['up', 'up'] }))).toEqual(['arms trap']); });
  it('never orders by mistake what the arms are already doing', () => { for (let i = 0; i < 9; i++) { const r = new Routine(() => i / 9, () => {}); r.plan('uu . !uu . * . !*', 120); let held = r.cards[0]!.arms; for (const c of r.cards.slice(1)) { expect(c.arms, String(i)).not.toEqual(held); if (!c.trap) held = c.arms; } } });
  it('can ask for two things at once', () => { const { seen, r } = drill('G+oo . .', () => ({ arms: ['out', 'out'], smile: 1 })); expect(seen.sort()).toEqual(['arms perfect', 'smile perfect']); expect(r.bestStreak).toBe(2); });
  it('runs on without a gap when more is written behind it', () => { const r = new Routine(() => 0, () => {}); r.plan('L . . .', 120, 4); const end = r.end; r.plan('R . .', 120, 8); expect(r.cards[1]!.at).toBeGreaterThanOrEqual(end); });
});
