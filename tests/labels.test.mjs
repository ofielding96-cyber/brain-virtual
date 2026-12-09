// Label-layout regression: node tests/labels.test.mjs [stopFilter]
// For every stop: at rest, while the camera orbits and zooms, and after a resize, checks that the labels shown
// (scene labels + hotspot labels) do not overlap each other, the hotspot dots or the HUD, and stay inside the view.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const { STOPS } = await import('../js/data/stops.js');
const filter = process.argv[2];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
let errs = []; p.on('pageerror', e => errs.push(String(e)));
const probe = () => p.evaluate(() => {
  const L = window.__labels; if (!L) return null;
  const view = document.querySelector('.view'), vr = view.getBoundingClientRect();
  const rects = L.report(); const W = vr.width, H = vr.height;
  const hud = [...view.querySelectorAll('.hud > *')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return { x: r.left - vr.left, y: r.top - vr.top, w: r.width, h: r.height }; }).filter(r => r.w && r.h);
  const dots = [...document.querySelectorAll('#markers .marker')].filter(m => m.style.display !== 'none').map(m => { const r = m.querySelector('.dot').getBoundingClientRect(); return { x: r.left - vr.left, y: r.top - vr.top, w: r.width, h: r.height }; });
  const ov = (a, c) => a.x < c.x + c.w - 1 && a.x + a.w - 1 > c.x && a.y < c.y + c.h - 1 && a.y + a.h - 1 > c.y;
  let lab = 0, hudN = 0, dotN = 0, out = 0;
  rects.forEach((a, i) => { rects.slice(i + 1).forEach(c => { if (ov(a, c)) lab++; }); if (hud.some(c => ov(a, c))) hudN++; if (dots.some(c => ov(a, c))) dotN++; if (a.x < 0 || a.y < 0 || a.x + a.w > W || a.y + a.h > H) out++; });
  return { shown: rects.length, lab, hud: hudN, dot: dotN, out };
});
let bad = 0, total = 0;
for (const s of STOPS.filter(s => !filter || s.id.includes(filter))) {
  errs = [];
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.goto(`http://localhost:8123/index.html?skipIntro&pathway=advanced&stop=${s.id}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.waitForTimeout(800);
  const res = { rest: await probe() };
  // orbit and zoom during camera movement
  await p.evaluate(() => { const e = window.__engine; const c = e.controls; const o = e.camera.position.clone().sub(c.target); const a = 0.5; const x = o.x * Math.cos(a) - o.z * Math.sin(a), z = o.x * Math.sin(a) + o.z * Math.cos(a); o.x = x; o.z = z; o.multiplyScalar(0.75); e.camera.position.copy(c.target).add(o); c.update(); });
  await p.waitForTimeout(500); res.orbit = await probe();
  await p.setViewportSize({ width: 900, height: 700 }); await p.waitForTimeout(700); res.resize = await probe();
  for (const [k, r] of Object.entries(res)) { total++; if (!r) continue; const fail = r.lab + r.hud + r.dot + r.out; if (fail) bad++; if (fail || process.env.V) console.log(fail ? 'BAD' : 'ok ', s.id, k, JSON.stringify(r)); }
  if (errs.length) { bad++; console.log('ERR', s.id, errs.join(' | ')); }
}
await b.close(); console.log(bad ? `${bad} failing of ${total}` : `all ${total} label checks ok`); process.exit(bad ? 1 : 0);
