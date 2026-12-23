import { expect, it } from 'vitest';
import { Desk } from '../src/sim/desk';
const n = () => {};
it('the promotion always ends, whatever you press', () => { for (const every of [0, 2, 0.3]) { const said: string[] = [], d = new Desk({ say: t => said.push(t), hint: n, sound: n, bump: n, crash: n, bee: n }, () => 0.37); let p = 0; while (!d.over && d.t < 200) { d.update(1 / 60); if (every && (p += 1 / 60) > every) { p = 0; d.press(); } } expect(d.over).toBe(true); expect(d.watched).toBe(true); expect(d.stung).toBe(every > 0); if (every === 2) expect(d.through).toBeGreaterThan(3); } });
