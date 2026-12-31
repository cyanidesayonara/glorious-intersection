// Turns the state of a shift into what the hands should feel for as long as it lasts.
import type { Shift } from '../sim/shift';
import type { Feel } from './rumble';
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** `beeAway` is how far the bee is from the face, in meters. */
export function feelOf(s: Shift, beeAway: number): Feel {
  const b = s.bee, landed = b.state === 'land', flying = b.state === 'orbit' || b.state === 'dive', [l, r] = s.tired as [number, number], up = (i: number) => s.arms[i]!.pose !== 'down', posing = s.ceremony && !s.routine;
  return {
    arm: posing ? Math.max(up(0) ? l : 0, up(1) ? r : 0) : 0, side: up(0) && up(1) ? 0 : up(1) ? 1 : -1, bee: flying ? clamp(0.36 - beeAway * 0.16, 0, 0.34) : 0, anger: b.anger, landed,
    itch: s.itch.level, cheeks: s.smile.tired, smiling: s.smile.on && s.mood === 'smile', dread: s.returning && (posing || s.mood === 'smile' || s.itch.level > 0) ? 1 : 0, heart: s.dignity < 35 ? 1 - s.dignity / 35 : 0,
    ground: s.traffic.cars.reduce((m, c) => Math.max(m, c.type === 'tank' ? clamp(1 - Math.abs(c.d) / 34, 0, 1) * 0.55 : c.type === 'float' || c.type === 'bus' ? clamp(1 - Math.abs(c.d) / 22, 0, 1) * 0.2 : 0), 0),
    wrong: posing && s.watch && !s.ok, beat: s.routine ? s.routine.beat % 1 : null, breath: s.breath.full,
  };
}
