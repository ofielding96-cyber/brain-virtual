// Records renderer statistics (draw calls, triangles, fps) for every environment at
// standard and low quality. Software rendering (SwiftShader): fps here is NOT a
// prediction of real-device fps; draw calls and triangles are device-independent.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const base = 'http://localhost:8123/index.html';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p0 = await b.newPage(); await p0.goto(base + '?skipIntro'); await p0.waitForFunction(() => window.__ready, null, { timeout: 90000 });
const stops = await p0.evaluate(() => import('./js/data/stops.js').then(m => m.STOPS.map(s => ({ id: s.id, env: s.env }))));
await p0.close();
const firstPerEnv = [...new Map(stops.map(s => [s.env, s])).values()];
const rows = [];
for (const s of firstPerEnv) for (const q of ['high', 'low']) {
  const p = await b.newPage({ viewport: { width: 1366, height: 800 } });
  const t0 = Date.now();
  await p.goto(`${base}?stop=${s.id}&skipIntro${q === 'low' ? '&quality=low' : ''}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 90000 });
  const load = Date.now() - t0;
  await p.waitForTimeout(4000);
  const st = await p.evaluate(() => window.__engine?.stats());
  rows.push({ env: s.env, stop: s.id, quality: q, loadMs: load, ...st });
  console.log(s.env, q, JSON.stringify(st), load + 'ms');
  await p.close();
}
await b.close();
writeFileSync('tests/perf-report.json', JSON.stringify(rows, null, 1) + '\n');
