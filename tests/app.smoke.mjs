// usage: node tests/app.smoke.mjs [outdir]  — loads every stop of the real app (SwiftShader), reports console errors.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const { STOPS, MISSIONS } = await import('../js/data/stops.js');
const out = process.argv[2] || 'shots'; const only = process.env.ONLY;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
let errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e.stack || e)));
let bad = 0;
const urls = STOPS.filter(s => !only || s.id.includes(only)).map(s => [s.id, `skipIntro&stop=${s.id}`]);
if (!only) for (const m of Object.keys(MISSIONS)) urls.push(['mission-' + m, `skipIntro&mission=${m}`]);
for (const [id, q] of urls) {
  errs = [];
  await p.goto(`http://localhost:8123/index.html?${q}`);
  await p.waitForTimeout(+(process.env.WAIT || 1800));
  const info = await p.evaluate(() => ({ title: document.querySelector('#stop-title')?.textContent, app: !document.querySelector('#app')?.hidden, markers: document.querySelectorAll('#markers .marker').length }));
  if (process.env.SHOOT) await p.screenshot({ path: `${out}/${id}.png` });
  const ok = !errs.length && info.app && info.title;
  if (!ok) bad++;
  console.log(ok ? 'ok ' : 'BAD', id, JSON.stringify(info), errs.join(' | ').slice(0, 600));
}
await b.close(); console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
