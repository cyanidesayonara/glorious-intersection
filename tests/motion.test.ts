import { describe, expect, it } from 'vitest';
import { Motion, pose, QUARTER, turned } from '../src/app/motion';

const DT = 1 / 60;
/** A pretend phone, held upright and sideways, and somebody holding it. */
function phone(mode: 'sitting' | 'standing' | 'off' = 'sitting') {
  const did: string[] = [], m = new Motion(a => did.push(a)); m.mode = mode; const p = { did, m, t: 0, yaw: 0, tilt: 70, held: false, accel: 0.5, rate: 8,
    step() { p.t += DT; m.run(true, p.held); m.point((p.yaw + 720) % 360, p.tilt, 0, p.t); m.move(p.accel, p.rate, p.t); },
    wait(s: number) { for (let i = 0; i < s / DT; i++) p.step(); }, turn(d: number, s: number) { const n = Math.round(s / DT); for (let i = 0; i < n; i++) { p.yaw += d / n; p.step(); } },
  }; p.wait(0.5); return p;
}

describe('turning the phone', () => {
  it('measures turning about the vertical, whatever the tilt', () => { for (const tilt of [0, 40, 89, 90, 91, 130]) for (const roll of [-60, 0, 45]) expect(turned(pose(350, tilt, roll), pose(20, tilt, roll))).toBeCloseTo(30, 5); });
  it('takes no notice of tilting', () => { const p = phone(); for (let i = 0; i < 120; i++) { p.tilt = 70 + 45 * Math.sin(i / 9); p.step(); } expect(p.did).toEqual([]); });
  it('turns him the way the player turns, once for each quarter', () => { for (const mode of ['sitting', 'standing'] as const) { const q = QUARTER[mode], p = phone(mode); p.turn(q, 0.6); p.wait(1); expect(p.did).toEqual(['turnL']); p.turn(-q, 0.6); p.wait(1); expect(p.did).toEqual(['turnL', 'turnR']); p.turn(-3 * q, 2); p.wait(1); expect(p.did.slice(2)).toEqual(['turnR', 'turnR', 'turnR']); } });
  it('goes all the way round, past north', () => { const p = phone('standing'); p.turn(720, 8); p.wait(1); expect(p.did.length).toBe(8); expect(new Set(p.did)).toEqual(new Set(['turnL'])); });
  it('does not flutter at the edge', () => { const p = phone(), edge = QUARTER.sitting * 0.6; p.turn(edge + 1, 0.4); for (let i = 0; i < 300; i++) { p.yaw = edge + 4 * Math.sin(i / 5); p.step(); } expect(p.did).toEqual(['turnL']); });
  it('lets a slow slump become straight ahead', () => { const p = phone(); p.turn(60, 120); expect(p.did).toEqual([]); });
  it('forgets turning during a ceremony', () => { const p = phone(); p.held = true; p.turn(80, 1); p.wait(1); p.held = false; p.wait(1); expect(p.did).toEqual([]); p.turn(-40, 0.5); p.wait(0.5); expect(p.did).toEqual(['turnR']); });
});
describe('flicking and shaking', () => {
  const flick = (p: ReturnType<typeof phone>) => { p.accel = 30; p.rate = 400; p.turn(35, 0.08); p.turn(-35, 0.08); p.accel = 0.5; p.rate = 8; };
  it('swats once for a flick, and does not turn', () => { const p = phone(); flick(p); p.wait(1); expect(p.did).toEqual(['swat']); flick(p); p.wait(1); expect(p.did).toEqual(['swat', 'swat']); });
  it('is still in steady hands and shakes in unsteady ones', () => { const p = phone(); expect(p.m.shake(p.t)).toBe(0); p.rate = 100; p.wait(0.5); expect(p.m.shake(p.t)).toBeGreaterThan(2); expect(p.m.shake(p.t + 1)).toBe(0); });
  it('does not mistake its own vibration for the player', () => { const p = phone(); p.m.buzz(p.t, 0.2); p.accel = 30; p.rate = 300; p.wait(0.25); expect(p.did).toEqual([]); expect(p.m.shake(p.t)).toBe(0); });
  it('can be switched off', () => { const p = phone('off'); flick(p); p.turn(90, 0.5); p.wait(1); expect(p.did).toEqual([]); expect(p.m.shake(p.t)).toBe(0); });
});
