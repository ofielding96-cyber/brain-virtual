/**
 * Simulators driven by the ONE shared body simulation (app.body, see js/sim/runner.js). Changing a control here
 * changes the 3-D scenes and every other graph, because they all read the same state. Time is accelerated and labelled.
 */
import { h, slider, select, checkbox, table, fmt, announce } from '../ui/dom.js';
import { graphFigure } from '../ui/graph.js';
import { describeBody } from '../sim/body.js';
import { PRESETS } from '../sim/runner.js';
import { hormones, series } from '../sim/cycle.js';

const isHT = app => app.pathway === 'higher' || app.pathway === 'advanced';

/** Live graph that redraws (throttled) whenever the shared body changes; stops when removed from the page. */
function liveGraph(app, optsFn) {
  const fig = graphFigure(optsFn(), h); let last = 0, unsub;
  unsub = app.body.subscribe(() => {
    if (!fig.isConnected) { if (last) unsub(); return; }
    const now = performance.now(); if (now - last < 250) return; last = now; fig.redraw(optsFn());
  });
  return fig;
}
/** Live text read-out (aria-live off: updated often; a "Describe now" button announces on demand). */
function liveText(app, fn, cls = 'readout') {
  const el = h('div', { class: cls }); const upd = () => { el.replaceChildren(...[].concat(fn())); };
  upd(); let last = 0, seen = false; const unsub = app.body.subscribe(() => { if (!el.isConnected) { if (seen) unsub(); return; } seen = true; const now = performance.now(); if (now - last > 300) { last = now; upd(); } });
  return el;
}
/** Shared play / speed / reset strip, with the accelerated-time label. */
function timeBar(app, { resetOver } = {}) {
  const B = app.body;
  const play = h('button', { class: 'btn', onclick: () => { B.playing = !B.playing; play.textContent = B.playing ? 'Pause simulation' : 'Play simulation'; } }, B.playing ? 'Pause simulation' : 'Play simulation');
  const clock = liveText(app, () => `Simulated time: ${Math.floor(B.s.t / 60)} h ${String(Math.floor(B.s.t % 60)).padStart(2, '0')} min`, 'clock');
  return h('div', { class: 'timebar' },
    h('p', { class: 'accel' }, h('strong', {}, '⏩ Accelerated time: '), `1 real second ≈ ${B.rate} simulated minutes. Values come from a simplified model, not real measurements.`),
    h('div', { class: 'row' }, play, clock,
      select({ label: 'Speed', value: B.rate, options: [[2, '2 min/s'], [5, '5 min/s'], [10, '10 min/s'], [30, '30 min/s'], [60, '1 h/s']], onChange: v => { B.rate = +v; } }),
      h('button', { class: 'btn ghost', onclick: () => { B.advance(60); announce('Skipped forward 1 simulated hour'); } }, 'Skip 1 h'),
      h('button', { class: 'btn ghost', onclick: () => { B.reset(resetOver); announce('Simulation reset'); } }, 'Reset')));
}
const window4h = B => ({ xMin: Math.max(0, B.s.t - 240), xMax: Math.max(240, B.s.t) });
const snapshot = (app, title, text) => h('button', { class: 'btn ghost', onclick: () => app.addJournal({ type: 'simulation', title, text: text() + '\n(Simulated data from a model; accelerated time.)' }) }, 'Save snapshot to journal');

function glucoseGraph(app) {
  const B = app.body;
  return liveGraph(app, () => ({ title: 'Blood glucose (simulated)', xLabel: 'Simulated time (min)', yLabel: 'Glucose (mmol/dm³)', yMin: 0, yMax: Math.max(12, ...B.points('glucose').map(p => p[1] + 1)), ...window4h(B),
    series: [{ name: 'Blood glucose', points: B.points('glucose'), markEvery: 20 }] }));
}
function hormoneGraph(app) {
  const B = app.body;
  return liveGraph(app, () => ({ title: 'Pancreatic hormones (relative units)', xLabel: 'Simulated time (min)', yLabel: 'Relative level', yMin: 0, ...window4h(B),
    series: [{ name: 'Insulin', points: B.points('insulin'), markEvery: 20 }, ...(isHT(app) ? [{ name: 'Glucagon (HT)', points: B.points('glucagon'), markEvery: 20 }] : [])] }));
}
function tempGraph(app) {
  const B = app.body;
  return liveGraph(app, () => ({ title: 'Core body temperature (simulated)', xLabel: 'Simulated time (min)', yLabel: 'Temperature (°C)', yMin: 35, yMax: 39.5, ...window4h(B),
    series: [{ name: 'Core temperature', points: B.points('temp'), markEvery: 20 }, { name: 'Normal (37 °C)', points: [[window4h(B).xMin, 37], [window4h(B).xMax, 37]], markers: false }] }));
}
function effectorGraph(app) {
  const B = app.body;
  return liveGraph(app, () => ({ title: 'Effector responses (relative)', xLabel: 'Simulated time (min)', yLabel: 'Response level', yMin: -1, yMax: 4, ...window4h(B),
    series: [{ name: 'Arteriole width (+ dilated, − constricted)', points: B.points('dilation'), markEvery: 20 }, { name: 'Sweating', points: B.points('sweat'), markEvery: 20 }, { name: 'Shivering', points: B.points('shiver'), markEvery: 20 }] }));
}
const glucoseReadout = app => liveText(app, () => { const s = app.body.s; const d = describeBody(s);
  return table('Current state', ['Measure', 'Value'], [['Blood glucose', `${fmt(s.glucose)} mmol/dm³ (${d.glucose})`], ['Insulin', fmt(s.insulin, 2) + ' (relative)'], ...(isHT(app) ? [['Glucagon (HT)', fmt(s.glucagon, 2) + ' (relative)']] : []), ['Liver glycogen', fmt(s.glycogenLiver, 0) + ' g'], ['Muscle glycogen', fmt(s.glycogenMuscle, 0) + ' g'], ['Food still being digested', fmt(s.stomach + s.gut, 0) + ' g carbohydrate'], ['Glucose lost in urine', fmt(s.urineGlucose, 1) + ' g']]); });
const tempReadout = app => liveText(app, () => { const s = app.body.s; const d = describeBody(s);
  return table('Current state', ['Measure', 'Value'], [['Core temperature', `${fmt(s.temp, 2)} °C (${d.temperature})`], ['Skin arterioles', d.vessels], ['Sweat glands', d.sweating], ['Skeletal muscles', d.shivering], ['Energy released (relative)', fmt(s.heatProduced, 2)], ['Energy transferred to surroundings (relative)', fmt(s.heatLost, 2)]]); });

function diabetesSelect(app) {
  return select({ label: 'Person', value: app.body.inputs.diabetes, options: [['none', 'No diabetes'], ['type1', 'Type 1 diabetes (pancreas does not produce enough insulin)'], ['type2', 'Type 2 diabetes (cells respond poorly to insulin)']], onChange: v => app.body.set('diabetes', v) });
}
function mealButtons(app) {
  const B = app.body;
  return h('div', { class: 'row' },
    h('button', { class: 'btn', onclick: () => { B.event('meal', 75); announce('Meal eaten: 75 g carbohydrate'); } }, '🍝 Eat a meal'),
    h('button', { class: 'btn', onclick: () => { B.event('sugaryDrink', 40); announce('Sugary drink'); } }, '🥤 Sugary drink'),
    h('button', { class: 'btn', onclick: () => { B.event('insulinInjection'); announce('Insulin injected'); } }, '💉 Inject insulin'),
    slider({ label: 'Exercise', min: 0, max: 1, step: 0.1, value: B.inputs.exercise, format: v => v === 0 ? 'resting' : Math.round(v * 100) + '%', onInput: v => B.set('exercise', v) }));
}
function environmentControls(app) {
  const B = app.body;
  const amb = slider({ label: 'Air temperature', min: -5, max: 45, step: 1, value: B.inputs.ambient, unit: '°C', onInput: v => B.set('ambient', v) });
  const hum = slider({ label: 'Humidity', min: 0, max: 0.95, step: 0.05, value: B.inputs.humidity, format: v => Math.round(v * 100) + '%', onInput: v => B.set('humidity', v) });
  const clo = slider({ label: 'Clothing', min: 0, max: 1, step: 0.1, value: B.inputs.clothing, format: v => v < 0.3 ? 'light' : v < 0.7 ? 'medium' : 'heavy', onInput: v => B.set('clothing', v) });
  const ex = slider({ label: 'Exercise', min: 0, max: 1, step: 0.1, value: B.inputs.exercise, format: v => v === 0 ? 'resting' : Math.round(v * 100) + '%', onInput: v => B.set('exercise', v) });
  const pre = select({ label: 'Scenario', value: '', options: [['', 'Choose a scenario…'], ...Object.entries(PRESETS).map(([k, p]) => [k, p.label])], onChange: v => { B.preset(v); amb.setValue(B.inputs.ambient); hum.setValue(B.inputs.humidity); clo.setValue(B.inputs.clothing); ex.setValue(B.inputs.exercise); } });
  return h('div', { class: 'controls' }, pre, amb, hum, clo, ex);
}

export const SIMULATORS = {
  simulator: { title: 'Body simulator: one shared model', spec: ['4.5.1', '4.5.2.4', '4.5.3.2'], render: app => {
    const B = app.body;
    return h('div', { class: 'sim' },
      h('p', {}, 'Everything in this expedition that shows blood glucose, body temperature or hormone levels reads this one simulated body. Change something here and the 3-D pancreas, liver and skin change too.'),
      timeBar(app),
      h('div', { class: 'split' }, h('div', {}, h('h4', {}, 'Blood glucose'), diabetesSelect(app), mealButtons(app), glucoseGraph(app), glucoseReadout(app)),
        h('div', {}, h('h4', {}, 'Body temperature'), environmentControls(app), tempGraph(app), tempReadout(app))),
      h('div', { class: 'row' },
        checkbox({ label: 'Homeostasis switched on (turn off to see what happens without negative feedback)', checked: B.inputs.regulation, onChange: v => B.set('regulation', v) }),
        h('button', { class: 'btn ghost', onclick: () => { B.event('fright'); announce('Fright: adrenaline released'); } }, '😱 Sudden fright (adrenaline)')),
      snapshot(app, 'Body simulator snapshot', () => { const s = B.s; const d = describeBody(s); return `Time ${Math.round(s.t)} min. Glucose ${fmt(s.glucose)} mmol/dm³ (${d.glucose}); insulin ${fmt(s.insulin, 2)}. Core temperature ${fmt(s.temp, 2)} °C; ${d.vessels}; ${d.sweating}; ${d.shivering}. Air ${B.inputs.ambient} °C, exercise ${Math.round(B.inputs.exercise * 100)}%, person: ${B.inputs.diabetes}.`; }));
  } },

  glucoseSim: { title: 'Blood glucose control', spec: ['4.5.3.2'], render: app => {
    const B = app.body;
    return h('div', { class: 'sim' },
      h('p', {}, 'Eat a meal and watch the pancreas respond. Insulin causes glucose to move from the blood into cells; in liver and muscle cells excess glucose is stored as glycogen.' + (isHT(app) ? ' If glucose falls too low, glucagon causes glycogen to be converted back into glucose.' : '')),
      timeBar(app), diabetesSelect(app), mealButtons(app),
      h('div', { class: 'split' }, glucoseGraph(app), hormoneGraph(app)), glucoseReadout(app),
      h('div', { class: 'row' }, h('button', { class: 'btn ghost', onclick: () => app.goto?.('c8-glucose') }, 'See it in 3-D (pancreas and liver)'),
        snapshot(app, 'Blood glucose snapshot', () => `Person: ${B.inputs.diabetes}. Glucose ${fmt(B.s.glucose)} mmol/dm³; insulin ${fmt(B.s.insulin, 2)}; liver glycogen ${fmt(B.s.glycogenLiver, 0)} g at ${Math.round(B.s.t)} min.`)),
      h('details', {}, h('summary', {}, 'Try these'), h('ul', {},
        h('li', {}, 'Eat a meal with no diabetes. How high does glucose rise, and how long does it take to return to about 5 mmol/dm³?'),
        h('li', {}, 'Switch to Type 1. Eat the same meal. Then inject insulin. What changes?'),
        h('li', {}, 'Switch to Type 2. Why is insulin high but glucose still high?'),
        isHT(app) ? h('li', {}, 'Set exercise to 80% with no food for 2 hours. Watch glucagon and liver glycogen.') : null)));
  } },

  feedbackSim: { title: 'Negative feedback explorer', spec: ['4.5.1', '4.5.3.7'], render: app => {
    const B = app.body; let which = 'glucose';
    const LOOPS = {
      glucose: { name: 'Blood glucose', unit: 'mmol/dm³', key: 'glucose', normal: 5, high: ['Blood glucose rises (e.g. after a meal)', 'Pancreas detects the rise', 'Pancreas releases insulin', 'Glucose moves into cells; liver and muscle store glycogen', 'Blood glucose falls back to normal'], low: ['Blood glucose falls', 'Pancreas detects the fall', 'Pancreas releases glucagon (HT)', 'Liver converts glycogen to glucose', 'Blood glucose rises back to normal'], hi: s => s.glucose > 6, lo: s => s.glucose < 4.4 },
      temperature: { name: 'Core temperature', unit: '°C', key: 'temp', normal: 37, high: ['Core temperature rises', 'Thermoregulatory centre in the brain detects it', 'Impulses to skin effectors', 'Vasodilation and sweating transfer more energy to the surroundings', 'Temperature falls back to normal'], low: ['Core temperature falls', 'Thermoregulatory centre detects it', 'Impulses to effectors', 'Vasoconstriction, less sweating, shivering', 'Temperature rises back to normal'], hi: s => s.temp > 37.2, lo: s => s.temp < 36.8 },
      thyroxine: { name: 'Thyroxine (HT)', unit: 'relative', key: 'thyroxine', normal: 1, high: ['Thyroxine rises above normal', 'Detected in the brain', 'Pituitary releases less TSH', 'Thyroid releases less thyroxine', 'Thyroxine falls back to normal'], low: ['Thyroxine falls below normal', 'Detected in the brain', 'Pituitary releases more TSH', 'Thyroid releases more thyroxine', 'Thyroxine rises back to normal'], hi: s => s.thyroxine > 1.08, lo: s => s.thyroxine < 0.92 }
    };
    const loopEl = h('div', { class: 'loop' });
    const draw = () => { const L = LOOPS[which]; const s = B.s; const dir = L.hi(s) ? 'high' : L.lo(s) ? 'low' : null;
      loopEl.replaceChildren(h('p', {}, h('strong', {}, `${L.name}: ${fmt(s[L.key], 2)} ${L.unit}. `), dir ? `Above or below normal → the “${dir === 'high' ? 'too high' : 'too low'}” branch is active.` : 'Within the normal range: no correction needed.' + (B.inputs.regulation ? '' : ' (Feedback is switched off.)')),
        ...['high', 'low'].map(b => h('ol', { class: 'loop-list' + (dir === b ? ' active' : ''), 'aria-label': (b === 'high' ? 'If too high' : 'If too low') + (dir === b ? ' (active now)' : '') }, h('li', { class: 'loop-head' }, (dir === b ? '▶ ' : '') + (b === 'high' ? 'If too high' : 'If too low')), ...L[b].map(x => h('li', {}, x))))); };
    let lt = 0, seen = false; const unsub = B.subscribe(() => { if (!loopEl.isConnected) { if (seen) unsub(); return; } seen = true; const n = performance.now(); if (n - lt > 400) { lt = n; draw(); } }); draw();
    const graph = liveGraph(app, () => { const L = LOOPS[which]; const w = window4h(B); return { title: L.name + ' and its normal value', xLabel: 'Simulated time (min)', yLabel: `${L.name} (${L.unit})`, ...w, series: [{ name: L.name, points: B.points(L.key), markEvery: 20 }, { name: 'Normal value (set point)', points: [[w.xMin, L.normal], [w.xMax, L.normal]], markers: false }] }; });
    return h('div', { class: 'sim' },
      h('p', {}, 'In negative feedback, a change away from the normal level triggers a response that reverses the change. Levels still go up and down a little — they are kept within a narrow range, not exactly constant.'),
      timeBar(app),
      select({ label: 'Controlled variable', value: which, options: Object.entries(LOOPS).filter(([k]) => k !== 'thyroxine' || isHT(app)).map(([k, L]) => [k, L.name]), onChange: v => { which = v; draw(); } }),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => B.event('meal', 75) }, 'Disturb: meal'),
        h('button', { class: 'btn', onclick: () => { B.preset('hot'); announce('Hot day'); } }, 'Disturb: hot day'),
        h('button', { class: 'btn', onclick: () => { B.preset('cold'); announce('Cold day'); } }, 'Disturb: cold day'),
        isHT(app) ? h('button', { class: 'btn', onclick: () => { B.s.thyroxine += 0.6; B.notify(); } }, 'Disturb: thyroxine raised') : null,
        checkbox({ label: 'Feedback switched on', checked: B.inputs.regulation, onChange: v => B.set('regulation', v) })),
      h('div', { class: 'split' }, graph, loopEl),
      h('p', { class: 'callout' }, h('strong', {}, 'Not every hormone is a feedback loop: '), 'adrenaline is released in response to fear or stress, not because its own level has changed, and it falls once the stimulus passes and it is broken down.'));
  } },

  thermoSim: { title: 'Thermoregulation lab', spec: ['4.5.2.4'], sep: true, render: app => {
    const B = app.body;
    return h('div', { class: 'sim' },
      h('p', {}, 'The thermoregulatory centre in the brain contains receptors sensitive to the temperature of the blood, and receives impulses from temperature receptors in the skin. Change the conditions and watch the effectors respond.'),
      timeBar(app), environmentControls(app),
      h('div', { class: 'split' }, tempGraph(app), effectorGraph(app)), tempReadout(app),
      h('p', { class: 'callout' }, 'Blood vessels do not move. The arterioles supplying skin capillaries change diameter: wider (vasodilation) → more blood flows near the surface; narrower (vasoconstriction) → less.'),
      h('div', { class: 'row' }, h('button', { class: 'btn ghost', onclick: () => app.goto?.('c8-thermo-effectors') }, 'See it in 3-D (skin)'),
        snapshot(app, 'Thermoregulation snapshot', () => { const d = describeBody(B.s); return `Air ${B.inputs.ambient} °C, humidity ${Math.round(B.inputs.humidity * 100)}%, exercise ${Math.round(B.inputs.exercise * 100)}%. Core ${fmt(B.s.temp, 2)} °C. ${d.vessels}; ${d.sweating}; ${d.shivering}.`; })));
  } },

  thyroidSim: { title: 'Thyroxine and adrenaline (Higher Tier)', spec: ['4.5.3.7'], level: 'higher', render: app => {
    const B = app.body;
    const g1 = liveGraph(app, () => ({ title: 'Thyroxine axis (relative levels)', xLabel: 'Simulated time (min)', yLabel: 'Relative level', yMin: 0, ...window4h(B), series: [{ name: 'TSH (pituitary)', points: B.points('tsh'), markEvery: 20 }, { name: 'Thyroxine (thyroid)', points: B.points('thyroxine'), markEvery: 20 }] }));
    const g2 = liveGraph(app, () => ({ title: 'Adrenaline and heart rate', xLabel: 'Simulated time (min)', yLabel: 'Adrenaline (relative) / heart rate ÷ 50', yMin: 0, ...window4h(B), series: [{ name: 'Adrenaline', points: B.points('adrenaline'), markEvery: 20 }, { name: 'Heart rate ÷ 50', points: B.points('heartRate').map(([t, v]) => [t, v / 50]), markEvery: 20 }] }));
    return h('div', { class: 'sim' },
      h('p', {}, 'Thyroxine stimulates the basal metabolic rate and is controlled by negative feedback: high thyroxine → the pituitary releases less TSH → the thyroid releases less thyroxine. Adrenaline is different: it is released in times of fear or stress and prepares the body for “flight or fight”.'),
      timeBar(app),
      h('div', { class: 'row' },
        checkbox({ label: 'Enough iodine in the diet (needed to make thyroxine)', checked: B.inputs.iodine, onChange: v => B.set('iodine', v) }),
        slider({ label: 'Extra thyroxine given', min: 0, max: 1, step: 0.1, value: B.inputs.thyroxineDose, format: v => v ? '+' + v : 'none', onInput: v => B.set('thyroxineDose', v) }),
        h('button', { class: 'btn', onclick: () => { B.event('fright'); announce('Fright: adrenaline released'); } }, '😱 Sudden fright')),
      h('div', { class: 'split' }, g1, g2),
      liveText(app, () => `Metabolic rate ${fmt(B.s.metabolicRate, 2)} (relative); heart rate ${Math.round(B.s.heartRate)} beats/min; adrenaline ${fmt(B.s.adrenaline, 2)}.`),
      h('details', {}, h('summary', {}, 'Things to notice'), h('ul', {},
        h('li', {}, 'Give extra thyroxine: TSH falls (negative feedback), so the thyroid makes less.'),
        h('li', {}, 'Remove iodine: thyroxine falls, TSH rises — but the thyroid cannot respond fully.'),
        h('li', {}, 'Fright: adrenaline rises quickly and then falls as it is broken down. Nothing “detects” adrenaline being too high and switches it off — it is not a negative feedback loop.'))),
      h('p', { class: 'hint' }, 'Thyroxine changes over days to weeks in reality; this model compresses it.'));
  } },

  cycleSim: { title: 'Menstrual cycle explorer', spec: ['4.5.3.4'], render: app => {
    const st = { day: app.envGet?.('reproduction', 'day') || 1, length: 28, playing: false };
    const ht = isHT(app);
    const info = h('div', { class: 'readout', 'aria-live': 'polite' });
    const opts = () => { const ser = series(0.5, st.length); const pick = k => ser.map(p => [p.day, p[k]]);
      return { title: `Relative hormone levels: representative ${st.length}-day cycle`, xLabel: 'Day of cycle', yLabel: 'Relative level', yMin: 0, yMax: 1.2, xMin: 1, xMax: st.length,
        series: [{ name: 'FSH', points: pick('fsh'), markEvery: 6 }, { name: 'LH', points: pick('lh'), markEvery: 6 }, { name: 'Oestrogen', points: pick('oestrogen'), markEvery: 6 }, { name: 'Progesterone', points: pick('progesterone'), markEvery: 6 }, { name: 'Uterus lining thickness', points: pick('lining'), markEvery: 6 }],
        vlines: [{ x: st.day, text: 'Day ' + Math.floor(st.day) }] }; };
    const fig = graphFigure(opts(), h);
    const update = (push = true) => { const H0 = hormones(st.day, { length: st.length });
      info.replaceChildren(h('p', {}, h('strong', {}, `Day ${Math.floor(st.day)}: `), H0.phase.name + '.'),
        h('p', {}, `FSH ${fmt(H0.fsh, 2)} · LH ${fmt(H0.lh, 2)} · oestrogen ${fmt(H0.oestrogen, 2)} · progesterone ${fmt(H0.progesterone, 2)} (relative).`),
        ht ? h('p', { class: 'hint' }, H0.phase.id === 'follicular' ? 'Rising oestrogen inhibits FSH and (near ovulation) stimulates the LH surge.' : H0.phase.id === 'ovulation' ? 'High oestrogen stimulates the LH surge, which triggers ovulation.' : H0.phase.id === 'luteal' ? 'Progesterone inhibits FSH and LH and maintains the lining.' : 'Progesterone has fallen, so FSH is no longer inhibited and rises.') : null);
      fig.redraw(opts()); if (push) app.envSet?.('reproduction', { day: st.day, length: st.length }); };
    const day = slider({ label: 'Day of cycle', min: 1, max: st.length, step: 0.5, value: st.day, onInput: v => { st.day = v; update(); } });
    const len = slider({ label: 'Cycle length', min: 21, max: 35, step: 1, value: 28, unit: 'days', onInput: v => { st.length = v; day.input.max = v; if (st.day > v) { st.day = v; day.setValue(v); } update(); } });
    let raf = 0, lastT = 0;
    const loop = t => { if (!st.playing || !fig.isConnected) { st.playing = false; play.textContent = 'Play'; return; } const dt = Math.min(0.1, (t - lastT) / 1000); lastT = t; st.day += dt * 2; if (st.day > st.length + 0.99) st.day = 1; day.setValue(+st.day.toFixed(1)); update(); raf = requestAnimationFrame(loop); };
    const play = h('button', { class: 'btn', onclick: () => { st.playing = !st.playing; play.textContent = st.playing ? 'Pause' : 'Play'; if (st.playing) { lastT = performance.now(); raf = requestAnimationFrame(loop); } } }, 'Play');
    update(false);
    return h('div', { class: 'sim' },
      h('p', {}, 'The graph and the 3-D ovary and uterus use the same model, so they stay in step. 28 days is a representative average: real cycles vary in length and ovulation day varies too.'), h('p', { class: 'callout' }, h('strong', {}, 'Not a contraceptive tool: '), 'this is an illustrative model. It cannot predict anyone’s fertile days and must not be used to plan or avoid pregnancy.'),
      h('p', { class: 'accel' }, h('strong', {}, '⏩ Accelerated time: '), 'when playing, 1 real second ≈ 2 days.'),
      h('div', { class: 'row' }, play, day, len), fig, info,
      h('div', { class: 'row' }, h('button', { class: 'btn ghost', onclick: () => app.goto?.('c9-cycle') }, 'See it in 3-D'),
        snapshot(app, 'Menstrual cycle snapshot', () => { const H0 = hormones(st.day, { length: st.length }); return `Day ${Math.floor(st.day)} of a ${st.length}-day cycle: ${H0.phase.name}. FSH ${fmt(H0.fsh, 2)}, LH ${fmt(H0.lh, 2)}, oestrogen ${fmt(H0.oestrogen, 2)}, progesterone ${fmt(H0.progesterone, 2)}.`; })));
  } }
};
