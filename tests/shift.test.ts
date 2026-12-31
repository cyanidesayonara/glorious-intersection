import { describe, expect, it } from 'vitest';
import { DAYS, level } from '../src/data/days';
import type { Places, Vec } from '../src/sim/bee';
import { readPose, Shift, type Act, type Hands, type PhotoKind, type Pose, type Reporter } from '../src/sim/shift';
import { Traffic } from '../src/sim/traffic';
import { dancer } from './dance';

function rng(seed: number) { let a = seed; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
const places: Places = { site: (_, o) => Object.assign(o, { x: 0, y: 2.2, z: -0.2 }), head: o => Object.assign(o, { x: 0, y: 2.2, z: 0 }) as Vec };
function reporter() { const log = { said: [] as string[], photos: [] as PhotoKind[] }; const n = () => {}; const out: Reporter = { say: t => log.said.push(t), hint: n, pop: n, sound: n, bump: n, photo: k => log.photos.push(k), honk: n, tip: n, crash: n, restart: n, folded: n }; return { log, out }; }
const AIM: Record<Pose, [number, number]> = { out: [1, 0], up: [0, 1], salute: [-0.77, 0.64], down: [0, 0], mid: [0.7, 0.7] };

/** Plays a day like a careful person: corrects drift late, faces cars, swats when unseen. */
function play(day: number, seed: number, skill: 'good' | 'clumsy' | 'idle', listen: (r: Reporter) => Reporter = r => r, meet: (s: Shift) => void = () => {}) {
  const { log, out } = reporter(), s = new Shift(DAYS[day]!.script, places, listen(out), rng(seed), level(day)), slow = skill === 'clumsy', luck = rng(seed + 9), sticks = [{ x: 0, y: 0 }, { x: 0, y: 0 }], speed = [0, 0], acts = new Set<Act>(), dt = 1 / 60; let think = 0, aim = [0, 0];
  const hands: Hands & { smile: number } = { sticks, speed, drift: 1, take: a => acts.delete(a), smile: 0 }, dance = dancer(acts, () => slow ? (luck() - 0.5) * 0.5 : 0); let want: [Pose, Pose] = ['down', 'down']; meet(s);
  while (!s.over && !s.cone && s.t < 400) {
    if (skill !== 'idle') {
      hands.smile = s.mood === 'smile' && (s.watch || s.returning) ? 1 : 0; if (s.routine) { const d = dance(s.routine); want = d.want; hands.smile = d.smile; } else if ((think -= dt) <= 0) {
        think = slow ? 0.45 + luck() * 0.9 : 0.25; aim = slow ? [(luck() - 0.5) * 0.95, (luck() - 0.5) * 0.95] : [0, 0]; const slip = slow && luck() < 0.07; const z = s.demand ?? (s.hintZones?.every(p => p) ? s.hintZones as [Pose, Pose] : null);
        if (z) { want = [...z]; if (s.heading && !s.demand) acts.add('turnR'); }
        else { const inside = s.traffic.cars.filter(c => !c.wreck && c.committed && c.d > -14), ax = inside[0] ? inside[0].from % 2 : -1, q = s.traffic.cars.filter(c => !c.committed && !c.wreck && c.d < 60).sort((a, b) => b.wait - a.wait || a.d - b.d).find(c => (ax < 0 || c.from % 2 === ax || slow && luck() < 0.12) && !s.walkers.some(w => !w.fallen && w.side % 2 === c.from % 2 && !(slow && luck() < 0.1))); want = ['down', 'down']; if (q) { const rel = (q.from - s.heading + 4) % 4; if (rel === 3) want[0] = 'out'; else if (rel === 1) want[1] = 'out'; else if (!inside.length) acts.add('turnR'); } }
        if (slip) want.reverse();
        if ((s.bee.state === 'land' || s.itch.level > 0.15) && (!s.watch || slow && luck() < 0.06)) acts.add('swat');
      }
      want.forEach((p, i) => { const [x0, y0] = AIM[p], ca = Math.cos(aim[i]!), sa = Math.sin(aim[i]!), x = x0 * ca - y0 * sa, y = x0 * sa + y0 * ca, tx = i ? x : -x, st = sticks[i]!, a = s.arms[i]!, m = Math.hypot(a.x, a.y) > 0.4 && p !== 'down', ex = m ? tx - a.x : tx - st.x, ey = m ? y - a.y : y - st.y, k = Math.min(1, dt * (s.gym ? 9 : slow ? 4 : 5)); const nx = st.x + ex * k, ny = st.y + ey * k, l = Math.max(1, Math.hypot(nx, ny)); speed[i]! += (Math.hypot(nx / l - st.x, ny / l - st.y) / dt - speed[i]!) * 0.2; st.x = nx / l; st.y = ny / l; });
    }
    s.step(dt, hands); expect(Number.isFinite(s.dignity)).toBe(true);
  }
  return { s, log };
}

describe('reading arms', () => {
  it('mirrors left and right', () => { expect(readPose(0, -1, 0)).toBe('out'); expect(readPose(1, 1, 0)).toBe('out'); expect(readPose(1, -0.77, 0.64)).toBe('salute'); expect(readPose(0, 0.77, 0.64)).toBe('salute'); expect(readPose(0, 0, 1)).toBe('up'); expect(readPose(0, 0.1, 0.1)).toBe('down'); });
});
describe('traffic', () => {
  it('stops at the line until told, then leaves', () => { const t = new Traffic(rng(1)), c = t.spawn(3); for (let i = 0; i < 900; i++) t.update(1 / 60, [false, false, false, false], false, false, {}); expect(c.stuck).toBe(true); expect(c.d - c.len / 2).toBeGreaterThan(12); for (let i = 0; i < 900; i++) t.update(1 / 60, [false, false, false, true], false, false, {}); expect(t.cars.length).toBe(0); });
  it('crashes when crossed', () => { const t = new Traffic(rng(2)); t.spawn(3, 'car', 40); t.spawn(0, 'car', 33.5); let n = 0; for (let i = 0; i < 400; i++) t.update(1 / 60, [true, true, true, true], false, false, { crash: () => { n++; } }); expect(n).toBe(1); });
});
describe('dignity', () => {
  it('cannot be won back in the moment it runs out', () => {
    const { out } = reporter(), s = new Shift(function* (x) { x.begin(['down', 'down']); x.silence = 60; yield x.sec(60); }, places, out, rng(5), 0.2); let blow = false; const hands: Hands = { sticks: [{ x: 0, y: 0 }, { x: 0, y: 0 }], speed: [0, 0], drift: 1, take: a => a === 'whistle' && blow };
    for (let i = 0; i < 60; i++) s.step(1 / 60, hands); s.dignity = 5; blow = true; s.step(1 / 60, hands); expect(s.dignity).toBe(0); expect(s.cone).toBe(true);
  });
});
describe('being looked at', () => {
  it('is always announced a moment before', () => {
    const { out } = reporter(), s = new Shift(function* (x) { yield x.sec(120); }, places, out, rng(5), 1), hands: Hands = { sticks: [{ x: 0, y: 0 }, { x: 0, y: 0 }], speed: [0, 0], drift: 1, take: () => false }; let warned = 0, looks = 0;
    for (let i = 0; i < 60 * 100; i++) { const away = !s.watch; s.step(1 / 60, hands); if (s.watch && away) { looks++; expect(warned).toBeGreaterThan(0.4); } warned = s.returning ? warned + 1 / 60 : 0; } expect(looks).toBeGreaterThan(4);
  });
});
describe('what is said', () => {
  const still: Hands = { sticks: [{ x: 0, y: 0 }, { x: 0, y: 0 }], speed: [0, 0], drift: 1, take: () => false };
  it('stays until it has been read, however fast the player obeys', () => {
    for (const [i, d] of DAYS.entries()) for (const skill of ['good', 'clumsy'] as const) {
      let s: Shift | null = null, last: { text: string; at: number } | null = null; const cut: string[] = [], check = play(i, 77, skill, r => ({ ...r, say(text) { const now = s?.t ?? 0; if (last && !/says: |^(Arms|Left arm|Right arm|Salute)/.test(last.text) && now - last.at < Math.min(5, last.text.length / 18)) cut.push(`${(now - last.at).toFixed(1)} s for "${last.text}"`); last = { text, at: now }; } }), x => { s = x; });
      expect(check.s.over || check.s.cone, d.id).toBe(true); expect(cut, d.id).toEqual([]);
    }
  });
  it('leaves the warning about the bee up long enough to read', () => {
    const { out } = reporter(); let told = '', shown = 0; const s = new Shift(function* (x) { x.begin(['down', 'down']); x.buzz(); for (let i = 0; i < 40; i++) { yield x.sec(0.5); x.hint(); } }, places, { ...out, hint: t => { told = t; } }, rng(5), 0.2);
    for (let i = 0; i < 60 * 19; i++) { s.step(1 / 60, still); if (/^Bee!/.test(told)) shown += 1 / 60; } expect(shown).toBeGreaterThan(5); expect(told).toBe('');
  });
  it('never blames anybody for traffic that a ceremony holds up', () => { const { out } = reporter(), s = new Shift(function* (x) { x.spawn(0, 'car', 40); x.begin(['down', 'down']); x.silence = 60; yield x.sec(60); }, places, out, rng(5), 1); for (let i = 0; i < 60 * 50; i++) s.step(1 / 60, still); expect(s.stats.honks).toBeGreaterThan(5); expect(s.dignity).toBe(100); });
});
describe('the week', () => {
  const line = (r: ReturnType<typeof play>[]) => r.map(({ s }) => `${s.cone ? 'CONE' : Math.round(s.dignity)} in ${Math.round(s.t)}s, ${s.stats.crashes}c ${s.stats.stings}s`).join(' | ');
  it.each(DAYS.map((d, i) => [d.title, i] as const))('%s can be finished well by a careful player', (_, i) => { const runs = [11, 222, 3333, 44].map(seed => play(i, seed, 'good')); console.log('careful', DAYS[i]!.id, line(runs)); for (const r of runs) { expect(r.s.over).toBe(true); expect(r.s.dignity).toBeGreaterThan(60); expect(r.s.t).toBeLessThan(180); } });
  it('gets harder for a clumsy one, but not hopeless', () => { const mean = DAYS.map((d, i) => { const runs = [1, 2, 3, 4, 5, 6].map(n => play(i, n * 101, 'clumsy')); console.log('clumsy ', d.id, line(runs)); return runs.reduce((a, r) => a + r.s.dignity, 0) / runs.length; }), avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length; console.log('mean', mean.map(Math.round).join(' ')); expect(avg(mean.slice(0, 2))).toBeGreaterThan(avg(mean.slice(-3))); expect(Math.min(...mean)).toBeGreaterThan(5); });
  it('doing nothing makes you a cone on ceremony days', () => { for (const i of [2, 6, 7, 9, 11, 12, 13, 14, 15]) { const { s, log } = play(i, 5, 'idle'); expect(s.cone, DAYS[i]!.id).toBe(true); expect(log.photos.length).toBeGreaterThan(0); } });
});
