// Screenshots of the running dev server. node tools/shot.mjs out/ "look.html?view=face" "look.html?view=eye"
import { createRequire } from 'node:module';
const { chromium } = createRequire('/')('playwright'); const [out, ...urls] = process.argv.slice(2), [w, h] = (process.env.SIZE ?? '1100x900').split('x').map(Number);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(urls.map(async (u, i) => {
  const p = await b.newPage({ viewport: { width: w, height: h } }); const say = m => console.log(`[${i}]`, m.slice(0, 1500)); p.on('pageerror', e => say(e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text())) say(m.text()); });
  await p.goto(`http://localhost:5199/${u}`); await p.waitForFunction('window.ready', null, { timeout: 90000 }).catch(e => say(e.message)); await p.screenshot({ path: `${out}${i}.png` });
})); await b.close();
