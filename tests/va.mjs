// Visual-acceptance capture: node tests/va.mjs <outdir> [filter]
// Loads the real app at each stop, applies a scene/simulation state, waits, and screenshots (1280×800).
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const [out = 'shots', filter] = process.argv.slice(2);
const env = (name, opts) => `window.__app.envSet(${JSON.stringify(name)}, ${JSON.stringify(opts)})`;
export const SHOTS = [
  ['01-endocrine', 'c7-glands', 'higher', ''],
  ['02-thyroxine-feedback', 'c8-thyroxine', 'higher', ''],
  ['03-skin-warm', 'c8-thermo-effectors', 'higher', "window.__app.envSet('skin', {preset: 'hot', settle: 1})"],
  ['04-skin-cold', 'c8-thermo-effectors', 'higher', "window.__app.envSet('skin', {preset: 'cold', settle: 1})"],
  ['05-female-system', 'c9-puberty', 'higher', ''],
  ['06-ovulation', 'c9-cycle', 'higher', env('reproduction', { day: 14, playing: false })],
  ['07-endometrial-thickening', 'c9-cycle', 'higher', env('reproduction', { day: 21, playing: false })],
  ['08-menstruation', 'c9-cycle', 'higher', env('reproduction', { day: 2, playing: false })],
  ['09-copper-iud', 'c9-contraception', 'higher', env('contraception', { method: 'copperIud' }) + ";window.__engine.flyTo(window.__app.env.views.uterus, 0)"],
  ['10-hormonal-ius', 'c9-contraception', 'higher', env('contraception', { method: 'ius' }) + ";window.__engine.flyTo(window.__app.env.views.uterus, 0)"],
  ['11-implant', 'c9-contraception', 'higher', env('contraception', { method: 'implant' }) + ";window.__engine.flyTo(window.__app.env.views.site, 0)"],
  ['12-barrier', 'c9-contraception', 'higher', env('contraception', { method: 'condom' }) + ";window.__engine.flyTo(window.__app.env.views.male, 0)"],
  ['13-sterilisation', 'c9-contraception', 'higher', env('contraception', { method: 'femaleSterilisation' }) + ";window.__engine.flyTo(window.__app.env.views.female, 0)"],
  ['14-brain-external', 'c5-regions', 'higher', ''],
  ['15-brain-sagittal', 'c5-section', 'higher', ''],
  ['16-reflex-arc', 'c4-arc', 'higher', env('reflex', { seek: 1.6 })],
  ['17-eye-accommodation', 'c6-accommodation', 'higher', env('eye', { distance: 0.25, settle: true })],
  ['18-ivf', 'c9-ivf', 'higher', ''],
];
if (process.argv[1].endsWith('va.mjs')) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  let errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  for (const [name, stop, pathway, setup] of SHOTS.filter(s => !filter || s[0].includes(filter))) {
    errs = [];
    await p.goto(`http://localhost:8123/index.html?skipIntro&stop=${stop}&pathway=${pathway}`);
    await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
    if (setup) await p.evaluate(setup);
    await p.waitForTimeout(+(process.env.WAIT || 2500));
    await p.screenshot({ path: `${out}/${name}.png` });
    console.log(name, errs.join(' | ') || 'ok');
  }
  await b.close();
}
