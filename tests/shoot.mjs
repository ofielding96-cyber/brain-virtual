// usage: node tests/shoot.mjs out.png "env=synapse&view=overview" [more pairs: out2.png "query2" …]
// Uses Playwright Chromium with SwiftShader (software WebGL) — results show correctness, not real-device speed.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const args = process.argv.slice(2); const W = +(process.env.W || 1280), H = +(process.env.H || 800), WAIT = +(process.env.WAIT || 1500);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (let i = 0; i < args.length; i += 2) {
  const [out, query] = [args[i], args[i + 1]];
  const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e)));
  await p.goto(`http://localhost:8123/tests/viewer.html?${query}&wait=${WAIT}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 90000 }).catch(() => errs.push('timeout'));
  await p.screenshot({ path: out });
  console.log(out, JSON.stringify(await p.evaluate(() => [window.__stats, window.__state])), errs.join('\n'));
  await p.close();
}
await b.close();
