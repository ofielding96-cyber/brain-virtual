// usage: node tests/labs.e2e.mjs — opens every lab/tool/investigation via ?lab= / ?practical=, clicks every button
// and changes every input inside it (a crude fuzz), and checks URL parameters. Reports console/page errors.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const { LAB_IDS } = await import('../js/labs/index.js').catch(() => ({ LAB_IDS: null }));
const { CHECKPOINTS, MISSIONS } = await import('../js/data/stops.js');
const { EXTENDED } = await import('../js/data/questions.js');
const ids = [...(LAB_IDS || []), ...CHECKPOINTS.map(c => 'challenge:' + c.id), ...EXTENDED.map(e => 'er:' + e.id)];
const only = process.env.ONLY;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
const p = await ctx.newPage(); p.on('dialog', d => d.dismiss());
let errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));
let bad = 0; const report = (ok, id, extra = '') => { if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', id, extra, errs.join(' | ').slice(0, 700)); };
async function fuzz() {
  for (let round = 0; round < 3; round++) {
    const n = await p.evaluate(() => {
      const d = [...document.querySelectorAll('dialog[open], .dlg')].pop(); if (!d) return -1;
      let c = 0;
      for (const el of d.querySelectorAll('input[type=range], select')) { if (el.tagName === 'SELECT') el.selectedIndex = (el.selectedIndex + 1) % el.options.length; else el.value = el.max; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); c++; }
      for (const el of d.querySelectorAll('input[type=radio], input[type=checkbox]')) { if (!el.checked) { el.click(); c++; } }
      for (const el of d.querySelectorAll('input[type=number], input[type=text]:not([readonly]), textarea')) { if (!el.value) { el.value = el.tagName === 'TEXTAREA' ? 'Insulin is released by the pancreas so glucose moves into cells and is stored as glycogen.' : '0.2'; el.dispatchEvent(new Event('input', { bubbles: true })); c++; } }
      for (const el of [...d.querySelectorAll('button')]) { if (/close|✕|×|print|reset all|download|export/i.test(el.textContent + (el.getAttribute('aria-label') || ''))) continue; if (el.disabled || !el.isConnected) continue; el.click(); c++; }
      return c;
    });
    if (n < 0) return; await p.waitForTimeout(250);
  }
}
const homes = { rp7: 'c4-reaction', reactionLive: 'c4-reaction', lensLab: 'c6-defects', glucoseData: 'c8-diabetes', thermoLab: 'c8-thermo-effectors', cycleLab: 'c9-cycle', cycleSim: 'c9-cycle', glucoseSim: 'c8-glucose', thermoSim: 'c8-thermo-effectors' };
for (const id of ids.filter(i => !only || i.includes(only))) {
  errs = [];
  await p.goto(`http://localhost:8123/index.html?skipIntro&pathway=advanced&stop=${homes[id] || 'c1-arrival'}&lab=${encodeURIComponent(id)}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }).catch(() => errs.push('timeout'));
  await p.waitForTimeout(300);
  const open = await p.evaluate(() => !![...document.querySelectorAll('dialog[open], .dlg')].length);
  await fuzz();
  report(open && !errs.length, 'lab ' + id, open ? '' : '(no dialog)');
}
if (!only) {
  // practical= opens investigation
  for (const pr of ['rp7', 'lensLab']) { errs = []; await p.goto(`http://localhost:8123/index.html?practical=${pr}`); await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }).catch(() => errs.push('timeout')); await p.waitForTimeout(300);
    const t = await p.evaluate(() => document.querySelector('dialog[open] h2, .dlg h2')?.textContent || ''); report(!!t && !errs.length, 'practical ' + pr, t); }
  // missions ignore saved progress
  await p.evaluate(() => { localStorage.setItem('neuralExpedition.progress', JSON.stringify({ started: true, current: 'c9-ivf', visited: { 'c9-ivf': 1 } })); });
  for (const m of Object.keys(MISSIONS)) { errs = []; await p.goto(`http://localhost:8123/index.html?mission=${m}`); await p.waitForTimeout(2200);
    const st = await p.evaluate(() => ({ app: !document.querySelector('#app').hidden, t: document.querySelector('#stop-title')?.textContent }));
    report(st.app && !!st.t && !errs.length, 'mission ' + m + ' (with saved progress)', st.t); }
  // quality=low, nogl fallback, start screen
  for (const q of ['quality=low&skipIntro&stop=c3-sequence', 'nogl=1&stop=c5-regions', '']) { errs = []; await p.goto(`http://localhost:8123/index.html?${q}`); await p.waitForTimeout(2500); report(!errs.length, 'params "' + q + '"'); }
  const keys = await p.evaluate(() => Object.keys(localStorage)); report(keys.every(k => k.startsWith('neuralExpedition.')), 'storage namespace', keys.join(','));
}
await b.close(); console.log(bad ? `${bad} failing` : 'all ok'); process.exit(bad ? 1 : 0);
