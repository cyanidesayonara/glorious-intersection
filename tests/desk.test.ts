import { expect, it } from 'vitest';
import { Desk } from '../src/sim/desk';
const n = () => {};
it('the promotion always ends, whatever you press', () => { for (const every of [0, 2, 0.3]) { const said: string[] = [], d = new Desk({ say: t => said.push(t), hint: n, sound: n, bump: n, crash: n, bee: n }, () => 0.37); let p = 0; while (!d.over && d.t < 200) { d.update(1 / 60); if (every && (p += 1 / 60) > every) { p = 0; d.press(); } } expect(d.over).toBe(true); expect(d.watched).toBe(true); expect(d.stung).toBe(every > 0); if (every === 2) expect(d.through).toBeGreaterThan(3); } });
it('stamps forms and lets you check the button that does nothing', () => {
  const said: string[] = [], d = new Desk({ say: t => said.push(t), hint: n, sound: n, bump: n, crash: n, bee: n }, () => 0.37);
  expect(d.form?.stamped).toBe(false);
  d.stamp(); expect(d.stamped).toBe(1); expect(d.form?.stamped).toBe(true);
  for (let i = 0; i < 420; i++) d.update(1 / 60);
  expect(d.form?.stamped).toBe(false);
  d.stamp(); expect(d.stamped).toBe(2);
  const before = d.go; d.nothing(); d.nothing(); d.nothing();
  expect(d.nothings).toBe(3); expect(d.go).toBe(before);
  expect(said.some(s => /does nothing/i.test(s))).toBe(true);
});
