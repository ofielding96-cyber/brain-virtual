// usage: node tests/continuity.e2e.mjs — V1.1.1 anatomical-continuity checks in a real browser (server on :8123).
//  Skin: every red blood cell inside a lumen at every dilation state AND while the arteriole is changing; every branch
//        starts/ends on its parent's centre line; centre lines (vessel depth) never move; arrector pili ends in the
//        dermis; the muscle shortens and the hair rises in the cold.
//  Brain: the sagittal section is continuous (no gaps down the brain stem or from the midbrain into the diencephalon),
//        key structures are where the anatomy puts them, and the spaces between structures are empty.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
let errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
let bad = 0; const ok = (c, name, extra = '') => { if (!c) bad++; console.log(c ? 'ok ' : 'BAD', name, extra); };

for (const quality of ['high', 'low']) {
  errs = [];
  await p.goto(`http://localhost:8123/index.html?skipIntro&stop=c8-thermo-effectors&pathway=higher${quality === 'low' ? '&quality=low' : ''}`);
  await p.waitForFunction(() => window.__ready && window.__app.env?.selfCheck, null, { timeout: 60000 });
  const states = [];
  for (const [label, preset] of [['normal', 'normal'], ['→ hot (mid-transition)', 'hot'], ['hot', 'hot'], ['→ cold (mid-transition)', 'cold'], ['cold', 'cold'], ['→ normal (mid-transition)', 'normal']]) {
    if (!label.startsWith('→')) await p.evaluate(pr => window.__app.envSet('skin', { preset: pr, settle: 1 }), preset);
    else await p.evaluate(pr => window.__app.envSet('skin', { preset: pr }), preset);
    // sample several frames: cells keep moving and (mid-transition) the arteriole keeps changing
    for (let k = 0; k < 4; k++) {
      await p.waitForTimeout(label.startsWith('→') ? 160 : 400);
      const r = await p.evaluate(() => ({ ...window.__app.env.selfCheck(), st: window.__app.env.getState() }));
      states.push({ label, ...r });
      ok(r.cellMaxOutside <= 0.002, `[${quality}] ${label} f${k}: every red blood cell inside a lumen`, `(worst ${r.cellMaxOutside}, dilation ${r.st.dilation})`);
      const g = Object.entries(r.junctionGaps).filter(([, v]) => v > 0.03);
      if (k === 0) ok(r.wallClearance > 0.01, `[${quality}] ${label}: no vessel walls intersect away from junctions`, `(min clearance ${r.wallClearance}: ${r.closestPair})`);
      ok(!g.length, `[${quality}] ${label} f${k}: all ${Object.keys(r.junctionGaps).length} junctions on the parent centre line`, g.map(([k2, v]) => `${k2}=${v}`).join(' '));
    }
  }
  const c0 = JSON.stringify(states[0].arterioleCentre);
  ok(states.every(s => JSON.stringify(s.arterioleCentre) === c0), `[${quality}] arteriole centre line identical in every state (no change of depth)`);
  const hot = states.find(s => s.label === 'hot'), cold = states.find(s => s.label === 'cold');
  ok(hot.st.arterioleDiameterRel > 1.4 && cold.st.arterioleDiameterRel < 0.6, `[${quality}] arteriole dilates when hot, constricts when cold`, `${hot.st.arterioleDiameterRel} / ${cold.st.arterioleDiameterRel}`);
  for (const s of [hot, cold]) ok(s.pili.attachInDermis && s.pili.fixedEndInDermis && s.pili.attachOnFollicle, `[${quality}] ${s.label}: arrector pili attached to the follicle wall and ends in the dermis`);
  ok(cold.pili.length < hot.pili.length * 0.9 && cold.hairTilt < hot.hairTilt - 0.2, `[${quality}] cold: arrector pili shorter, hair more upright`, `length ${hot.pili.length}→${cold.pili.length}, tilt ${hot.hairTilt}→${cold.hairTilt}`);
  ok(hot.st.sweat > 0.8 && cold.st.sweat < 0.1 && cold.st.shiver > 0.5, `[${quality}] more sweat when hot; none and shivering when cold`);
  ok(!errs.length, `[${quality}] skin: no console errors`, errs.join(' | ').slice(0, 300));
}

// brain: sample the section texture at world points
errs = [];
await p.goto('http://localhost:8123/index.html?skipIntro&stop=c5-section&pathway=higher');
await p.waitForFunction(() => window.__ready && window.__app.envId === 'brain', null, { timeout: 60000 });
const px = await p.evaluate(() => {
  let img; window.__app.env.group.traverse(o => { if (o.userData?.pick === 'sagittal section') img = o.material.map.image; });
  const g = img.getContext('2d'), W = img.width, H = img.height;
  const at = (x, y) => { const d = g.getImageData(Math.round((x + 10) / 20 * W), Math.round((8.5 - y) / 19 * H), 1, 1).data; return [d[0], d[1], d[2], d[3]]; };
  const stem = []; for (let y = 0.0; y > -9.2; y -= 0.1) { // walk down the centre of the brain stem and cord
    const ys = [0.2, -1.4, -3.0, -5.0, -7.2, -9.6], xs = [-0.4, -0.9, -1.35, -1.95, -2.35, -2.55]; let x = xs[0]; for (let i = 0; i < 5; i++) if (y <= ys[i] && y >= ys[i + 1]) x = xs[i] + (xs[i + 1] - xs[i]) * (y - ys[i]) / (ys[i + 1] - ys[i]);
    stem.push(at(x, y)[3]); }
  const up = []; for (let y = -0.8; y < 1.6; y += 0.1) up.push(at(-0.6 + (y + 0.8) * 0.0, y)[3]); // midbrain → thalamus
  return { stem, up, pons: at(0.35, -3.1), frontOfMedulla: at(0.35, -4.6), pit: at(1.75, -2.6), inf: at(1.52, -1.85), v4: at(-2.6, -2.75), cc: at(0.6, 3.22), lv: at(0.2, 2.7), hypo: at(1.2, -0.8),
    gapBelowHypo: at(0.9, -2.0), gapFront: at(2.9, -2.4), vermisCore: at(-3.9, -2.85), outsideCb: at(-8.6, -2.8), w: W };
});
const opaque = a => a[3] > 200, blueish = a => a[2] > a[0] + 20, clear = a => a[3] < 10;
ok(px.stem.every(a => a > 200), 'brain: brain stem and cord continuous from midbrain to cord (no gaps)', `${px.stem.filter(a => a <= 200).length} gaps`);
ok(px.up.every(a => a > 200), 'brain: midbrain continuous with the diencephalon/thalamus');
ok(opaque(px.pons) && clear(px.frontOfMedulla), 'brain: pons bulges forwards beyond the medulla');
ok(opaque(px.pit) && opaque(px.inf), 'brain: pituitary below the hypothalamus, joined by the infundibulum');
ok(opaque(px.v4) && blueish(px.v4), 'brain: fourth ventricle (CSF) between the pons and the cerebellum');
ok(opaque(px.cc) && opaque(px.lv) && blueish(px.lv), 'brain: corpus callosum with the lateral ventricle beneath it');
ok(opaque(px.hypo), 'brain: hypothalamus present');
ok(clear(px.gapBelowHypo) && clear(px.gapFront), 'brain: spaces between structures are empty (no stray shapes)');
ok(opaque(px.vermisCore), 'brain: cerebellum (vermis) with white-matter core');
ok(px.w >= 1024, 'brain: section texture resolution', px.w);
ok(!errs.length, 'brain: no console errors', errs.join(' | ').slice(0, 300));
await b.close();
console.log(bad ? `${bad} FAILED` : 'all continuity checks passed');
process.exit(bad ? 1 : 0);
