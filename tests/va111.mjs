// V1.1.1 visual acceptance: node tests/va111.mjs <outdir> [baseUrl] — captures the 17 views in docs/VISUAL_ACCEPTANCE.md
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const out = process.argv[2], base = process.argv[3] || 'http://localhost:8123';
const shots = [
  ['01-brain-external', 'c5-regions', '', null],
  ['02-brain-sagittal', 'c5-section', '', null],
  ['03-brain-sagittal-stem-cerebellum', 'c5-section', '', { pos: [-1.6, -2.4, 12.5], target: [-1.6, -2.4, 0], fov: 44 }],
  ['04-brain-sagittal-diencephalon', 'c5-section', '', { pos: [0.3, 0.6, 10.5], target: [0.3, 0.2, 0], fov: 44 }],
  ['05-brain-sagittal-oblique', 'c5-section', '', { pos: [12, 3, 23], target: [0, -1, 0], fov: 44 }],
  ['06-skin-neutral', 'c8-thermo-effectors', "window.__app.envSet('skin',{preset:'normal',settle:1})", 'vessels'],
  ['07-skin-warm', 'c8-thermo-effectors', "window.__app.envSet('skin',{preset:'hot',settle:1})", 'vessels'],
  ['08-skin-cold', 'c8-thermo-effectors', "window.__app.envSet('skin',{preset:'cold',settle:1})", 'vessels'],
  ['09-skin-transition', 'c8-thermo-effectors', "window.__app.envSet('skin',{preset:'cold',settle:1}); setTimeout(()=>window.__app.envSet('skin',{preset:'hot'}),1600)", 'vessels'],
  ['10-junction-deep-artery-arteriole', 'c8-thermo-effectors', "window.__app.envSet('skin',{preset:'normal',settle:1})", { pos: [-4.2, -3.85, 4.4], target: [-4.9, -4.85, -0.25], fov: 44 }],
  ['11-junction-arteriole-shunt', 'c8-thermo-effectors', "window.__app.envSet('skin',{preset:'normal',settle:1})", { pos: [-4.1, -2.85, 4.0], target: [-4.8, -3.9, -0.25], fov: 44 }],
  ['12-junction-venous', 'c8-thermo-effectors', "window.__app.envSet('skin',{preset:'normal',settle:1})", { pos: [-3.2, -4.15, 4.4], target: [-2.5, -4.45, 0], fov: 46 }],
  ['13-capillary-connections', 'c8-thermo-effectors', "window.__app.envSet('skin',{preset:'hot',settle:1})", { pos: [-3.85, -0.75, 4.6], target: [-3.85, -1.3, -0.25], fov: 44 }],
  ['14-hair-follicle-warm', 'c8-thermo-effectors', "window.__app.envSet('skin',{preset:'hot',settle:1})", 'hair'],
  ['15-hair-follicle-cold', 'c8-thermo-effectors', "window.__app.envSet('skin',{preset:'cold',settle:1})", 'hair'],
  ['16-skin-oblique-left', 'c8-thermo-effectors', "window.__app.envSet('skin',{preset:'normal',settle:1})", { pos: [-12, 1, 9], target: [-3.8, -3, -0.3], fov: 44 }],
  ['17-skin-oblique-above', 'c8-thermo-effectors', "window.__app.envSet('skin',{preset:'cold',settle:1})", { pos: [-1, 5, 7], target: [-3.8, -2.5, -0.3], fov: 44 }],
];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [name, stop, setup, view] of shots) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`${base}/index.html?skipIntro&stop=${stop}&pathway=higher`);
  await p.waitForFunction(() => window.__ready && window.__app.env, null, { timeout: 60000 });
  await p.waitForTimeout(800);
  if (setup) await p.evaluate(setup);
  if (view) await p.evaluate(v => window.__engine.flyTo(typeof v === 'string' ? window.__app.env.views[v] : v, 0), view);
  await p.waitForTimeout(name.includes('transition') ? 2150 : 2500);
  await p.screenshot({ path: `${out}/${name}.png` });
  console.log(name, errs.join(' | ') || 'ok'); await p.close();
}
await b.close();
