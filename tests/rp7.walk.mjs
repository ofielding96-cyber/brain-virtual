// usage: node tests/rp7.walk.mjs [shotdir] — walks Required Practical 7 through all 11 stages with simulated catches.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const dir = process.argv[2];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 860 } }); p.setDefaultTimeout(8000);
const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e)));
await p.goto('http://localhost:8123/index.html?practical=rp7');
await p.waitForFunction(() => window.__ready, null, { timeout: 30000 });
const dlg = p.locator('.dlg').last(); const next = dlg.getByRole('button', { name: 'Next →' });
for (let i = 0; i < 4; i++) { console.log('at', await dlg.locator('.stage-count').textContent()); await dlg.locator('input[type=radio]').first().check().catch(() => {}); await next.click(); }
const sel = dlg.locator('select').first();
for (const cond of (await sel.locator('option').allTextContents()).slice(0, 2)) {
  await sel.selectOption({ label: cond });
  for (let k = 0; k < 5; k++) { const btn = dlg.getByRole('button', { name: 'Drop the ruler' }); await btn.click(); await p.waitForFunction(() => ![...document.querySelectorAll('.dlg button')].find(b => b.textContent === 'Drop the ruler')?.disabled, null, { timeout: 5000 }); }
}
if (dir) await p.screenshot({ path: dir + '/rp7-experiment.png' });
const seen = [];
for (let i = 0; i < 7; i++) {
  if (await next.isDisabled()) break;
  await next.click(); await p.waitForTimeout(200);
  const label = await dlg.locator('.stage-count').textContent(); seen.push(label);
  for (const inp of await dlg.locator('input[type=number]').all()) await inp.fill('1');
  if (dir && /Results|Graph|Calculations/.test(label)) await p.screenshot({ path: `${dir}/rp7-${label.split(': ')[1].toLowerCase()}.png` });
}
console.log(seen.join('\n')); console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no errors');
await b.close(); process.exit(errs.length ? 1 : 0);
