// A person who mashes everything. Whatever they do, every shift must end and every number must stay sane.
import { expect, it } from 'vitest';
import { DAYS, level } from '../src/data/days';
import { seeded } from '../src/data/people';
import { Shift, type Hands, type Reporter } from '../src/sim/shift';

const n = () => {}, out: Reporter = { say: n, hint: n, pop: n, sound: n, bump: n, photo: n, honk: n, tip: n, crash: n, restart: n, folded: n }, places = { site: (_: unknown, o: object) => Object.assign(o, { x: 0, y: 2, z: 0 }), head: (o: object) => Object.assign(o, { x: 0, y: 2, z: 0 }) } as never;
it.each(DAYS.map((d, i) => [d.id, i] as const))('%s survives mashing and always ends', (_, i) => {
  for (let seed = 1; seed <= 25; seed++) {
    const r = seeded(seed * 31 + i), s = new Shift(DAYS[i]!.script, places, out, r, level(i)), sticks = [{ x: 0, y: 0 }, { x: 0, y: 0 }], speed = [0, 0], press = r() * 0.05, hands: Hands = { sticks, speed, drift: 1, take: () => r() < press };
    let last = 100, cone = 0; for (let f = 0; f < 60 * 400 && !s.over && cone < 200; f++) {
      if (r() < 0.05) for (const st of sticks) { const a = r() * 7, m = r() < 0.3 ? 0 : 1; st.x = Math.cos(a) * m; st.y = Math.sin(a) * m; } if (seed % 5 === 0) s.dignity = 100; // the immortal ones must reach the end
      s.step(r() < 0.02 ? 1 / 20 : 1 / 60, hands); if (s.cone) cone++; expect(s.dignity >= 0 && s.dignity <= 100 && Number.isFinite(s.yaw)).toBe(true); for (const c of s.traffic.cars) if (!Number.isFinite(c.x + c.z + c.yaw)) throw new Error('a car left reality'); last = s.dignity;
    }
    expect(s.over || s.cone, `seed ${seed} stuck at ${Math.round(s.t)} s, dignity ${last}, cars ${s.traffic.cars.length}`).toBe(true); expect(s.traffic.cars.length).toBeLessThan(30);
  }
});
