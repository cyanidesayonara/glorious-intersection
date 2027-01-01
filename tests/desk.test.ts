import { expect, it } from 'vitest';
import { seeded } from '../src/data/people';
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
  // The remark waits until the last line has been read.
  for (let i = 0; i < 420; i++) d.update(1 / 60); d.nothing();
  expect(said.some(s => /does nothing/i.test(s))).toBe(true);
});
it('lets every line be read, and forgets the bee when it has gone', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const r = seeded(seed * 71), heard: string[] = [], cut: string[] = []; let last = { text: '', at: 0 }, hint = '', now = 0, think = 0;
    const d: Desk = new Desk({ say: text => { if (now - last.at < Math.min(5, last.text.length / 18) && !/promoted above/.test(text)) cut.push(`"${last.text}" by "${text}"`); last = { text, at: now }; heard.push(text); }, hint: h => { hint = h; }, sound: n, bump: n, crash: n, bee: n }, r), brave = r() < 0.5;
    while (!d.over && now < 200) {
      d.update(1 / 60); now += 1 / 60; expect(/bee/.test(hint) && d.bee === 'gone').toBe(false); if ((think -= 1 / 60) > 0) continue; think = 0.4 + r() * 0.8;
      if (d.form && !d.form.stamped) d.stamp(); else if (r() < 0.12) d.nothing(); if (r() < 0.3 && (d.bee !== 'on' || brave)) d.press();
    }
    expect(cut, `seed ${seed}`).toEqual([]); expect(d.over).toBe(true); expect(now).toBeLessThan(80); for (const w of [/Congratulations/, /Approved/, /may sit/, /A cone has/, /settling in/]) expect(heard.some(h => w.test(h)), `seed ${seed} ${w}`).toBe(true);
  }
});
