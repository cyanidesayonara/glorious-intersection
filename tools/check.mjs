// Everything that must hold before a commit. npm run check
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile), bad = [], walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const src = walk('src'), text = [...src, ...walk('tests'), ...walk('docs'), ...walk('tools').filter(f => !f.includes('__pycache__')), 'index.html', 'README.md', 'AGENTS.md', 'CREDITS.md'].filter(f => /\.(ts|js|mjs|py|md|html|css)$/.test(f));
for (const f of text) { const t = readFileSync(f, 'utf8'); if (t.split('\n').length > 600) bad.push(`${f}: over 600 lines, split it`); if (/\p{Extended_Pictographic}/u.test(t.replace(/[©®™↶↷]/g, ''))) bad.push(`${f}: contains an emoji`); }
// The rules must run without a picture: that is what lets tests play whole days in milliseconds.
for (const f of src.filter(f => /src[\\/](sim|data)[\\/]/.test(f))) { const t = readFileSync(f, 'utf8'); for (const m of t.matchAll(/from '([^']+)'/g)) if (/three|\/view\/|\/app\/|\/audio\//.test(m[1])) bad.push(`${f}: imports ${m[1]}, but sim and data must not know about pictures`); if (/\b(document|window|localStorage|performance)\./.test(t)) bad.push(`${f}: touches the page`); }
for (const f of src.filter(f => /src[\\/]view[\\/]/.test(f))) if (/from '\.\.\/app\//.test(readFileSync(f, 'utf8'))) bad.push(`${f}: view must not import app`);
const step = async (name, cmd, args) => { const t = Date.now(); try { await run(cmd, args, { maxBuffer: 1e8 }); console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { bad.push(`${name} failed:\n${e.stdout ?? ''}${e.stderr ?? ''}`); } };
await Promise.all([step('types', 'npx', ['tsc', '--noEmit']), step('tests', 'npx', ['vitest', 'run']), step('build', 'npx', ['vite', 'build', '--logLevel', 'warn'])]);
try { const all = walk('dist'), sum = l => l.reduce((a, f) => a + statSync(f).size, 0) / 1e6, small = sum(all.filter(f => !/_4k/.test(f))), js = sum(all.filter(f => f.endsWith('.js'))); console.log(`     download ${small.toFixed(1)} MB, script ${js.toFixed(2)} MB, extra on strong machines ${(sum(all) - small).toFixed(1)} MB`); if (small > 14) bad.push('download is over the 14 MB budget'); if (js > 1.4) bad.push('script is over the 1.4 MB budget'); } catch { /* the build already failed above */ }
if (bad.length) { console.error(`\n${bad.join('\n')}\n\n${bad.length} problems`); process.exit(1); } console.log('ALL OK');
