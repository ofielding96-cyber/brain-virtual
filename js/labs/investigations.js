/**
 * The six investigations, each run in the shared investigation shell (investigation.js, reused from Botanical Expedition)
 * and each saved to the field journal:
 *  1 rp7          Required Practical 7 — ruler-drop reaction time (simulated participant; t = √(2d/g), g = 9.81 m/s²)
 *  2 reactionLive Live on-screen reaction test (REAL measurements on this device)
 *  3 lensLab      Focusing, eye defects and correcting lenses (ray-traced eye model)
 *  4 glucoseData  Glucose tolerance data from three fictional participants (shared body model)
 *  5 thermoLab    Modelling cooling by sweating: wet and dry wrapped tubes (Newtonian cooling model)
 *  6 cycleLab     Hormone levels across the menstrual cycle from fictional blood-test data
 */
import { h, slider, select, checkbox, fmt, announce } from '../ui/dom.js';
import { runInvestigation, noiseGen, mean } from './investigation.js';
import { G, distanceFromTime, timeFromDistance } from '../sim/ruler.js';
import { eyeOptics, CONDITIONS, EYE, PL0, trace, requiredAccommodation } from '../sim/optics.js';
import { createBody, stepBody, bodyEvent, DEFAULT_INPUTS } from '../sim/body.js';
import { hormones } from '../sim/cycle.js';

const reduced = () => document.body.classList.contains('reduce-motion');
const wait = ms => new Promise(r => setTimeout(r, reduced() ? Math.min(ms, 120) : ms));
const sf = (x, n = 2) => Number.isFinite(x) ? +x.toPrecision(n) : NaN;

/* ───────────── 1. Required Practical 7: ruler drop */
export const RP7_EFFECT = { 'Dominant hand': 0, 'Non-dominant hand': 0.015, 'Distracted (counting backwards)': 0.045 };
/** One simulated catch: returns { tS, dCm, missed }. Includes a small learning effect and occasional anomalies. */
export function rulerCatch(condition, trial, noise, rnd = Math.random) {
  let t = 0.175 + (RP7_EFFECT[condition] ?? 0) + 0.03 * Math.exp(-trial / 4) + noise(0.016);
  if (rnd() < 0.07) t += 0.06 + rnd() * 0.03;                 // lapse of attention → anomaly
  t = Math.max(0.12, t);
  const d = Math.round(distanceFromTime(t) * 2) / 2;          // read to the nearest 0.5 cm
  return { tS: t, dCm: d, missed: d > 30 };
}
const RP7 = {
  id: 'rp7', title: 'Investigation 1 — Required Practical 7: a factor affecting reaction time', practical: 7, spec: ['4.5.2.1'],
  objective: 'Plan and carry out an investigation into the effect of a factor on human reaction time, using the ruler-drop test.',
  background: `A partner holds a 30 cm ruler with the zero level with the top of your thumb. Without warning they drop it and you catch it as quickly as you can. The shorter the distance it falls, the shorter your reaction time. The ruler accelerates under gravity, so the distance is not proportional to time: t = √(2d ÷ g), with d in metres and g = ${G} m/s². This is a conscious response — you see the ruler move and decide to catch it — so it is slower than a reflex.`,
  equipment: ['30 cm ruler (read to the nearest 0.5 cm)', 'A table to rest the forearm on, hand over the edge', 'A partner', 'Conversion table or calculator for t = √(2d/g)'],
  safety: ['Low hazard. Do not let the ruler fall onto feet or faces.', 'Ethics: participants must volunteer and can stop at any time; do not share individual results without permission.', 'If testing caffeine or energy drinks: not suitable in school without teacher approval — use a safe factor such as hand or distraction.'],
  prediction: { question: 'Compared with the dominant hand, catching while distracted (counting backwards aloud) will make the mean distance…', options: ['larger (slower reaction time)', 'smaller (faster reaction time)', 'the same', 'zero'], best: 0, explain: 'The brain is processing another task, so it takes longer to respond to the visual stimulus.' },
  variables: { 'Condition (dominant hand / non-dominant hand / distraction)': 'IV', 'Distance the ruler falls before it is caught': 'DV', 'The person catching': 'CV', 'Starting position of the ruler (zero at top of thumb)': 'CV', 'Forearm resting on the table edge': 'CV', 'Ruler dropped without warning': 'CV', 'Number of practice drops before recording': 'CV' },
  hypothesis: 'Changing the independent variable and keeping control variables the same makes it a fair (valid) test.',
  method: ['Sit with your forearm resting on the table, hand over the edge, thumb and finger apart.', 'Your partner holds the ruler vertically with the zero level with the top of your thumb.', 'Have two or three practice drops first, so a learning effect does not affect your results.', 'Your partner drops the ruler without warning; catch it as quickly as you can.', 'Read the distance at the top of your thumb to the nearest 0.5 cm.', 'Repeat at least five times for each condition and calculate a mean, leaving out anomalies.', 'Convert each mean distance to a reaction time using t = √(2d ÷ g).'],
  table: { xLabel: 'Condition', yLabel: 'Distance fallen', yShort: 'Distance', unit: 'cm', dp: 1 },
  minReadings: 9,
  experiment(el, record, { st, app }) {
    const noise = noiseGen(Date.now() & 0xffff); let cond = 'Dominant hand';
    const fig = h('div', { class: 'appar', role: 'img', 'aria-label': 'A vertical 30 cm ruler between finger and thumb. After a catch, a marker shows where it was caught.' });
    const draw = (d = null) => { fig.innerHTML = `<svg viewBox="0 0 160 330" width="120" class="ruler-svg"><rect x="60" y="10" width="34" height="300" rx="3" fill="#f3e7b5" stroke="#6b5a1e"/>${Array.from({ length: 31 }, (_, i) => `<line x1="60" x2="${i % 5 ? 70 : 78}" y1="${10 + i * 10}" y2="${10 + i * 10}" stroke="#4a3d10"/>${i % 5 ? '' : `<text x="80" y="${14 + i * 10}" font-size="9" fill="#4a3d10">${i}</text>`}`).join('')}${d != null ? `<rect x="40" y="${10 + Math.min(d, 30) * 10 - 4}" width="74" height="8" fill="none" stroke="#c23b7a" stroke-width="3"/><text x="2" y="${14 + Math.min(d, 30) * 10}" font-size="10" fill="currentColor">caught</text>` : ''}<text x="2" y="14" font-size="10" fill="currentColor">thumb</text></svg>`; };
    draw();
    const out = h('p', { class: 'reading', 'aria-live': 'polite' });
    const go = h('button', { class: 'btn primary', onclick: async () => {
      go.disabled = true; out.textContent = 'Ready… (the ruler will be dropped without warning)';
      await wait(500 + Math.random() * 900);
      const trial = st.readings.length; const c = rulerCatch(cond, trial, noise);
      app.envSet?.('reaction', { catchAt: Math.min(30, c.dCm) });
      draw(c.missed ? 30 : c.dCm);
      if (c.missed) out.textContent = 'Missed! The ruler fell past the 30 cm mark — not recorded. (Missed catches are a limitation of a 30 cm ruler.)';
      else { record(cond, c.dCm); out.textContent = `${cond}: caught at ${fmt(c.dCm, 1)} cm → reaction time ≈ ${fmt(timeFromDistance(c.dCm), 3)} s.`; }
      go.disabled = false;
    } }, 'Drop the ruler');
    el.append(h('div', { class: 'split' }, fig, h('div', {},
      select({ label: 'Condition (independent variable)', value: cond, options: Object.keys(RP7_EFFECT).map(k => [k, k]), onChange: v => cond = v }),
      h('p', { class: 'hint' }, 'The participant is simulated, with realistic variation, a learning effect in the first few drops and occasional lapses of attention. Collect at least three catches per condition (five is better).'),
      go, out)));
  },
  calc: [
    { question: r => { const row = r[0]; return `Calculate the mean distance for “${row?.x}” from the included repeats (${row?.values.map(v => fmt(v, 1)).join(', ')} cm).`; }, answer: r => r[0]?.mean, tol: 0.06, unit: 'cm', working: (r, st, a) => `Add the included readings and divide by how many there are: mean = ${fmt(a, 2)} cm.` },
    { question: r => `Use t = √(2d ÷ g) with g = ${G} m/s² to convert your mean for “${r[0]?.x}” into a reaction time in seconds (3 decimal places). Remember to convert cm to m.`, answer: r => timeFromDistance(r[0]?.mean), tol: 0.0015, unit: 's', working: (r, st, a) => `d = ${fmt(r[0]?.mean, 2)} cm = ${fmt(r[0]?.mean / 100, 4)} m; t = √(2 × ${fmt(r[0]?.mean / 100, 4)} ÷ ${G}) = ${fmt(a, 3)} s.` },
    { question: r => r.length > 1 ? `Calculate the percentage difference between the mean reaction distance for “${r[r.length - 1].x}” and “${r[0].x}”, relative to “${r[0].x}” (1 d.p.).` : 'Collect data for at least two conditions first.', answer: r => r.length > 1 ? (r[r.length - 1].mean - r[0].mean) / r[0].mean * 100 : NaN, tol: 0.15, unit: '%', working: (r, st, a) => `(${fmt(r[r.length - 1].mean, 2)} − ${fmt(r[0].mean, 2)}) ÷ ${fmt(r[0].mean, 2)} × 100 = ${fmt(a, 1)}%.` }
  ],
  graph: { title: 'Mean distance fallen for each condition', yLabel: 'Mean distance (cm)', categorical: true },
  conclusion: { question: 'Which conclusion is best supported?', prompt: r => 'Means: ' + r.map(x => `${x.x} ${fmt(x.mean, 1)} cm (≈ ${fmt(timeFromDistance(x.mean), 3)} s)`).join('; ') + '.',
    options: ['For this person, distraction increased reaction time; the difference between hands was smaller and may lie within the spread of the repeats.', 'Distraction makes everyone react more slowly.', 'The non-dominant hand is always twice as slow.', 'Reaction time was not affected by anything.'],
    best: 0, explain: 'Compare differences with the range of the repeats. One participant cannot show what is true for everyone.' },
  evaluation: { options: [
    { text: 'Practice drops before recording reduce the learning effect.', valid: true, why: 'Valid: early catches are slower while the person gets used to the task.' },
    { text: 'Testing only one person means the conclusion cannot be generalised.', valid: true, why: 'Valid: use more participants to see if the pattern holds.' },
    { text: 'The partner might drop the ruler after a predictable pause, so the catcher anticipates it.', valid: true, why: 'Valid: vary the waiting time so the drop is unpredictable.' },
    { text: 'A 30 cm ruler is long enough to catch every drop.', valid: false, why: 'Not valid: slow catches can miss the end of the ruler, so a longer ruler or a different method may be needed.' },
    { text: 'Catching the ruler is a reflex, so the brain is not involved.', valid: false, why: 'Not valid: it is a conscious response to a visual stimulus.' },
    { text: 'An electronic timer or computer test could give a higher resolution.', valid: true, why: 'Valid: compare with the live reaction test (Investigation 2).' }] },
  keyPoints: ['t = √(2d ÷ g): convert cm to m first; g = 9.81 m/s².', 'IV: the factor you change; DV: distance (→ time); control: person, hand position, starting point, practice.', 'Repeat, find a mean, identify anomalies and give the range.', 'Ruler catching is a conscious response, not a reflex.']
};

/* ───────────── 2. Live on-screen reaction test (real data) */
const LIVE = {
  id: 'reactionLive', title: 'Investigation 2 — Live reaction-time test', spec: ['4.5.2.1'], realData: true,
  objective: 'Measure your own reaction time to a visual signal on screen and investigate how one factor affects it.',
  background: 'When the panel changes from “Wait” (grey square) to “GO” (bright circle), press the Space bar or tap as quickly as you can. The change is a single change — it does not flash. These are real measurements from your device; screens and keyboards add a delay (latency), often 10–50 ms or more, so compare conditions on the same device.',
  equipment: ['This device (keyboard, mouse or touch screen)', 'A quiet place', 'Optional: a partner to read numbers for the distraction condition'],
  safety: ['Take breaks; stop if you feel tired or uncomfortable.', 'The test does not use flashing images.', 'Your data stays on this device unless you export it.'],
  prediction: { question: 'Compared with your dominant hand, your mean reaction time with your non-dominant hand will be…', options: ['slightly longer', 'much shorter', 'exactly the same every time', 'zero'], best: 0, explain: 'Most people are a little slower with their non-dominant hand, but the difference can be smaller than the variation between attempts.' },
  variables: { 'Hand used / distraction': 'IV', 'Reaction time measured by the computer': 'DV', 'Same device and input method': 'CV', 'Same lighting and posture': 'CV', 'Random waiting time before “GO”': 'CV' },
  method: ['Choose the condition (independent variable).', 'Rest a finger on the Space bar (or ready to tap).', 'Press “Start trial” and watch the panel.', 'When it changes to “GO”, press as quickly as you can.', 'Ignore “too soon” presses: they are not recorded.', 'Repeat at least five times for each condition, then calculate means.'],
  table: { xLabel: 'Condition', yLabel: 'Reaction time', yShort: 'Time', unit: 'ms', dp: 0 },
  minReadings: 6,
  experiment(el, record) {
    let cond = 'Dominant hand', phase = 'idle', t0 = 0, timer = 0;
    const out = h('p', { class: 'reading', 'aria-live': 'assertive' });
    const pad = h('div', { class: 'rt-pad', tabindex: '0', role: 'button', 'aria-label': 'Reaction panel. Press Space or tap when it says GO.', 'data-phase': 'idle' }, h('span', { class: 'rt-shape', 'aria-hidden': 'true' }, '■'), h('span', { class: 'rt-text' }, 'Press “Start trial”'));
    const setPad = (p, text, shape) => { phase = p; pad.dataset.phase = p; pad.querySelector('.rt-text').textContent = text; pad.querySelector('.rt-shape').textContent = shape; };
    const respond = e => {
      if (e) e.preventDefault();
      if (phase === 'wait') { clearTimeout(timer); setPad('idle', 'Too soon! Not recorded.', '✕'); out.textContent = 'Too soon — wait for GO. Not recorded.'; return; }
      if (phase !== 'go') return;
      const ms = Math.round(performance.now() - t0); setPad('idle', `${ms} ms`, '✓');
      if (ms > 1500) { out.textContent = `${ms} ms — too slow to count (over 1.5 s). Not recorded.`; return; }
      record(cond, ms); out.textContent = `${cond}: ${ms} ms recorded.`;
    };
    pad.addEventListener('pointerdown', respond);
    pad.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') respond(e); });
    const start = h('button', { class: 'btn primary', onclick: () => {
      setPad('wait', 'Wait…', '■'); out.textContent = 'Wait for GO…'; pad.focus();
      timer = setTimeout(() => { setPad('go', 'GO!', '●'); t0 = performance.now(); }, 1500 + Math.random() * 2500);
    } }, 'Start trial');
    el.append(select({ label: 'Condition', value: cond, options: [['Dominant hand', 'Dominant hand'], ['Non-dominant hand', 'Non-dominant hand'], ['Distracted (counting backwards)', 'Distracted (counting backwards in 3s aloud)']], onChange: v => cond = v }),
      start, pad, out, h('p', { class: 'hint' }, 'Keyboard: after “Start trial”, focus moves to the panel; press Space when it shows GO. Screen-reader users: the panel’s text changes to “GO!”; announcement delays make this test unsuitable for comparing with other people — compare your own conditions only.'));
  },
  calc: [
    { question: r => `Calculate your mean reaction time for “${r[0]?.x}” (nearest ms).`, answer: r => r[0]?.mean, tol: 1, unit: 'ms', working: (r, st, a) => `Sum of included times ÷ number of times = ${fmt(a, 0)} ms.` },
    { question: r => `Your mean for “${r[0]?.x}” is ${fmt(r[0]?.mean, 0)} ms. Use d = ½gt² (g = ${G} m/s²) to calculate how far a dropped ruler would fall in this time, in cm (1 d.p.).`, answer: r => distanceFromTime(r[0]?.mean / 1000), tol: 0.15, unit: 'cm', working: (r, st, a) => `t = ${fmt(r[0]?.mean / 1000, 3)} s; d = ½ × ${G} × ${fmt(r[0]?.mean / 1000, 3)}² = ${fmt(a / 100, 4)} m = ${fmt(a, 1)} cm.` },
    { question: r => `Calculate the range of your times for “${r[0]?.x}”.`, answer: r => r[0]?.range, tol: 1, unit: 'ms', working: (r, st, a) => `Largest − smallest included time = ${fmt(a, 0)} ms. Half the range (±${fmt(a / 2, 0)} ms) is a simple estimate of uncertainty.` }
  ],
  graph: { title: 'Mean reaction time for each condition (real data)', yLabel: 'Mean reaction time (ms)', categorical: true },
  conclusion: { question: 'Which statement best describes how to judge your results?', options: ['A difference between conditions is only convincing if it is larger than the spread (range) of the repeats.', 'Any difference, however small, proves the factor has an effect.', 'Computer measurements have no error.', 'One trial per condition is enough.'], best: 0, explain: 'Random variation between attempts can be as large as the effect of the factor.' },
  evaluation: { options: [
    { text: 'Device latency adds the same delay to every trial, so comparing conditions on the same device is still fair.', valid: true, why: 'Valid: a systematic error affects all results similarly.' },
    { text: 'The random waiting time prevents you from anticipating “GO”.', valid: true, why: 'Valid: anticipation would make times unrealistically short.' },
    { text: 'Results from this device can be compared directly with a friend’s results on a different phone.', valid: false, why: 'Not valid: different devices have different latency.' },
    { text: 'More repeats reduce the effect of random error on the mean.', valid: true, why: 'Valid.' }] },
  keyPoints: ['Real data has random error (variation between repeats) and may have systematic error (device latency).', 'Compare conditions using means and ranges.', 'Reaction time to a visual signal is a conscious response.']
};

/* ───────────── 3. Lens lab: focusing and correcting eye defects */
/** Blur (mm) for an eye + optional spectacle lens. The lens power is the eye's own prescription strength (±2 D for a
 *  normal eye) with the sign chosen by the lens type, so the wrong lens is traced honestly, not penalised by a fudge. */
export function lensBlur(eye, distanceM, lens = 'none', pupilMm = 4) {
  const C = CONDITIONS[eye] || CONDITIONS.normal; const xRetina = EYE.xRetina0 + C.dRetina; const u = distanceM >= 50 ? Infinity : distanceM * 1000;
  const P0 = Math.abs(eyeOptics({ condition: eye }).prescriptionD); const P = P0 < 0.25 ? 2 : P0;
  const Ps = lens === 'concave' ? -P : lens === 'convex' ? P : 0; const where = lens === 'none' ? 'none' : 'glasses';
  const opts = { u, Pc: EYE.Pc0, Ps, where, xRetina };
  const A = Math.max(0, Math.min(C.amp, requiredAccommodation(opts)));
  const edge = trace({ ...opts, Pl: PL0 + A, h: pupilMm / 2 }); const mid = trace({ ...opts, Pl: PL0 + A, h: 0.01 });
  const xf = mid.xFocus; const rel = !isFinite(xf) || xf > xRetina + 0.02 ? 'behind' : xf < xRetina - 0.02 ? 'in front of' : 'on';
  return { blurMm: Math.abs(edge.yRetina) * 2, rel, lensD: Ps };
}
const EYES = { normal: 'Normal eye', myopia: 'Myopic eye (short-sighted)', hyperopia: 'Hyperopic eye (long-sighted)' };
const LENS = {
  id: 'lensLab', title: 'Investigation 3 — Focusing, eye defects and corrective lenses', spec: ['4.5.2.3'], sep: true,
  objective: 'Use a model eye to measure how blurred the image on the retina is for objects at different distances, for normal, myopic and hyperopic eyes, and test which lens corrects each.',
  background: 'The model eye traces real light rays through the cornea and lens. The eye accommodates automatically as far as it can (the ciliary muscles contract to thicken the lens for near objects). The blur is the diameter of the patch of light on the retina from one point of the object: 0 means perfectly focused. Simplified: amplitude of accommodation is reduced so that effects are easy to see.',
  equipment: ['Model eye (ray-traced)', 'Objects at 0.25 m to 6 m', 'Spectacle lenses: none, concave (diverging), convex (converging)'],
  safety: ['Never look at the Sun or a laser, even through lenses.'],
  prediction: { question: 'For the myopic (short-sighted) eye, which objects will be most blurred?', options: ['Distant objects', 'Near objects', 'All equally', 'None'], best: 0, explain: 'In myopia, light from distant objects is focused in front of the retina.' },
  variables: { 'Distance of the object from the eye': 'IV', 'Blur on the retina': 'DV', 'Type of eye (normal / myopic / hyperopic)': 'IV', 'Pupil size': 'CV', 'Spectacle lens used (none for the first set)': 'CV' },
  hypothesis: 'This investigation has two independent variables: the distance, and the type of eye (shown as separate lines on the graph).',
  method: ['Choose the type of eye and set the lens to “none”.', 'Place the object at the first distance.', 'Let the eye accommodate, then measure the blur on the retina.', 'Repeat each measurement three times.', 'Repeat for each distance and each type of eye.', 'Then test a concave and a convex lens on each defective eye.'],
  table: { seriesLabel: 'Eye', xLabel: 'Object distance (m)', yLabel: 'Blur diameter on retina', yShort: 'Blur', unit: 'µm', dp: 0 },
  minReadings: 9,
  experiment(el, record, { app }) {
    const noise = noiseGen(Date.now() & 0xfff); let eye = 'myopia', dist = 6, corr = 'none';
    const out = h('p', { class: 'reading', 'aria-live': 'polite' });
    const go = h('button', { class: 'btn primary', onclick: () => {
      const { blurMm, rel } = lensBlur(eye, dist, corr); const blur = blurMm * 1000;
      const y = Math.max(0, Math.round(blur * (1 + noise(0.04)) + noise(2)));
      const label = EYES[eye] + (corr === 'none' ? '' : ` + ${corr} lens`);
      record(dist, y, { series: label });
      app.envSet?.('eye', { condition: eye, correction: corr === 'none' ? 'none' : 'glasses', distance: dist });
      out.textContent = `${label}, object at ${dist} m: blur ${y} µm. Light focuses ${rel} the retina.`;
    } }, 'Measure blur');
    el.append(select({ label: 'Eye', value: eye, options: Object.entries(EYES).map(([k, v]) => [k, v]), onChange: v => eye = v }),
      select({ label: 'Object distance', value: dist, options: [[6, '6 m (distant)'], [2, '2 m'], [1, '1 m'], [0.5, '0.5 m'], [0.25, '0.25 m (reading)']], onChange: v => dist = +v }),
      select({ label: 'Spectacle lens', value: corr, options: [['none', 'None'], ['concave', 'Concave (diverging)'], ['convex', 'Convex (converging)']], onChange: v => corr = v }),
      go, out, h('p', { class: 'hint' }, 'Tip: start with no lens and measure all distances for two types of eye. A blur below about 60 µm looks sharp.'));
  },
  calc: [
    { question: r => { const row = r.find(x => x.values.length >= 2) || r[0]; return `Calculate the mean blur for ${row?.series} at ${row?.x} m.`; }, answer: r => (r.find(x => x.values.length >= 2) || r[0])?.mean, tol: 1, unit: 'µm', working: (r, st, a) => `Mean = ${fmt(a, 1)} µm.` }
  ],
  graph: { title: 'Blur on the retina against object distance', xLabel: 'Object distance (m)', yLabel: 'Mean blur diameter (µm)', curve: true, xMin: 0, hint: 'Each type of eye is a separate line (shown by marker shape and dash as well as colour).' },
  conclusion: { question: 'Which conclusion matches the model?', options: ['The myopic eye blurs distant objects and is corrected by a concave lens; the hyperopic eye blurs near objects and is corrected by a convex lens.', 'Both defects are corrected by convex lenses.', 'The myopic eye blurs near objects.', 'Lenses cannot correct either defect.'], best: 0, explain: 'Myopia: focus in front of the retina → concave lens diverges the light first. Hyperopia: focus behind → convex lens converges it first.' },
  evaluation: { options: [
    { text: 'A model eye lets us change one variable at a time, which is hard in a real eye.', valid: true, why: 'Valid: a strength of modelling.' },
    { text: 'The model reduces the range of accommodation, so the near-point is further away than in most teenagers.', valid: true, why: 'Valid: a stated simplification.' },
    { text: 'Hyperopia only happens to elderly people.', valid: false, why: 'Not valid: hyperopia is usually due to a short eyeball and can occur at any age. Age-related loss of near focus is presbyopia.' },
    { text: 'Real eyes also have other optical imperfections not included in the model.', valid: true, why: 'Valid.' }] },
  keyPoints: ['Near: ciliary muscles contract, ligaments slacken, lens thicker.', 'Myopia → concave lens; hyperopia → convex lens.', 'Other treatments: contact lenses, laser surgery to change the cornea, replacement lens.']
};

/* ───────────── 4. Glucose tolerance data (shared body model) */
const PEOPLE = { 'Participant A': 'none', 'Participant B': 'type1', 'Participant C': 'type2' };
const traceCache = {};
export function glucoseTrace(diabetes) {
  if (traceCache[diabetes]) return traceCache[diabetes];
  const s = createBody(); const inp = { ...DEFAULT_INPUTS, diabetes, sensitivity: 0.07 };   // participant C: marked insulin resistance
  for (let m = 0; m < 600; m++) stepBody(s, inp, 1);              // settle (fasting baseline)
  bodyEvent(s, 'sugaryDrink', 75); const out = {};
  for (let m = 0; m <= 180; m++) { if (m % 15 === 0) out[m] = { glucose: s.glucose, insulin: s.insulin }; stepBody(s, inp, 1); }
  return (traceCache[diabetes] = out);
}
const GLU = {
  id: 'glucoseData', title: 'Investigation 4 — Glucose tolerance data', spec: ['4.5.3.2'],
  objective: 'Use blood glucose readings from three fictional participants after a glucose drink to identify who may have diabetes, and which type.',
  background: 'In a glucose tolerance test, a person who has not eaten for several hours drinks a solution containing 75 g of glucose. Blood glucose is measured at intervals. In this activity the readings come from the shared body model with small measurement variation; the participants are fictional. Values are illustrative, not diagnostic thresholds; real diagnosis is carried out by medical professionals.',
  equipment: ['Glucose meter and test strips (simulated)', 'Glucose drink (75 g)', 'Timer'],
  safety: ['Blood sampling uses sterile single-use lancets; dispose of sharps safely.', 'Ethics: medical data is confidential; participants give informed consent.'],
  prediction: { question: 'A person whose cells respond poorly to insulin will have blood glucose that…', options: ['rises higher and stays high for longer', 'does not rise at all', 'falls below normal straight away', 'is identical to everyone else'], best: 0, explain: 'Glucose is not moved into cells effectively, so it stays high.' },
  variables: { 'Time after the drink': 'IV', 'Blood glucose concentration': 'DV', 'Mass of glucose in the drink': 'CV', 'Time since last meal (fasting)': 'CV', 'Activity during the test (resting)': 'CV', 'Participant': 'IV' },
  method: ['Participant fasts overnight.', 'Measure fasting blood glucose (time 0).', 'Participant drinks 75 g of glucose in water.', 'Measure blood glucose every 30 minutes for 2–3 hours.', 'Repeat readings with a fresh strip to check repeatability.', 'Plot glucose against time for each participant.'],
  table: { seriesLabel: 'Participant', xLabel: 'Time (min)', yLabel: 'Blood glucose', yShort: 'Glucose', unit: 'mmol/dm³', dp: 1 },
  minReadings: 12,
  experiment(el, record) {
    const noise = noiseGen(Date.now() & 0xfff); let who = 'Participant A', t = 0;
    const out = h('p', { class: 'reading', 'aria-live': 'polite' });
    const go = h('button', { class: 'btn primary', onclick: () => { const v = glucoseTrace(PEOPLE[who])[t].glucose; const y = Math.max(2, +(v + noise(0.15)).toFixed(1)); record(t, y, { series: who }); out.textContent = `${who}, ${t} min: ${fmt(y, 1)} mmol/dm³.`; } }, 'Take a reading');
    const all = h('button', { class: 'btn', onclick: () => { for (const tt of [0, 30, 60, 90, 120, 150, 180]) { const y = +(glucoseTrace(PEOPLE[who])[tt].glucose + noise(0.15)).toFixed(1); record(tt, Math.max(2, y), { series: who }); } out.textContent = `Recorded a full set of readings for ${who}.`; } }, 'Record full set (0–180 min)');
    el.append(select({ label: 'Participant (fictional)', value: who, options: Object.keys(PEOPLE).map(k => [k, k]), onChange: v => who = v }),
      select({ label: 'Time after drink', value: t, options: [0, 30, 60, 90, 120, 150, 180].map(x => [x, x + ' min']), onChange: v => t = +v }),
      h('div', { class: 'row' }, go, all), out);
  },
  calc: [
    { question: r => { const a = r.filter(x => x.series === 'Participant A'); return a.length >= 2 ? `For Participant A, calculate the mean rate of change of blood glucose between ${a[0].x} and ${a[1].x} min (mmol/dm³ per min, 3 d.p.).` : 'Record at least two times for Participant A first.'; }, answer: r => { const a = r.filter(x => x.series === 'Participant A'); return a.length >= 2 ? (a[1].mean - a[0].mean) / (a[1].x - a[0].x) : NaN; }, tol: 0.002, unit: 'mmol/dm³ per min', working: (r, st, a) => `change in glucose ÷ change in time = ${fmt(a, 3)} mmol/dm³ per min.` },
    { question: r => { const c = r.filter(x => x.series === 'Participant C'); return c.length >= 2 ? `For Participant C, calculate the percentage change in glucose from ${c[0].x} min to ${c[c.length - 1].x} min (1 d.p.).` : 'Record at least two times for Participant C first.'; }, answer: r => { const c = r.filter(x => x.series === 'Participant C'); return c.length >= 2 ? (c[c.length - 1].mean - c[0].mean) / c[0].mean * 100 : NaN; }, tol: 0.2, unit: '%', working: (r, st, a) => `(final − initial) ÷ initial × 100 = ${fmt(a, 1)}%.` }
  ],
  graph: { title: 'Blood glucose after a 75 g glucose drink', xLabel: 'Time after drink (min)', yLabel: 'Blood glucose (mmol/dm³)', curve: true, xMin: 0 },
  conclusion: { prompt: () => 'Extra data (insulin, relative units, at 60 min): ' + Object.entries(PEOPLE).map(([k, d]) => `${k} ${fmt(glucoseTrace(d)[60].insulin, 2)}`).join('; ') + '.',
    question: 'Using the glucose AND insulin data, which conclusion is best supported?', options: ['A has normal control; B probably has Type 1 diabetes (very little insulin); C probably has Type 2 diabetes (insulin present but glucose stays high).', 'B has Type 2 and C has Type 1.', 'All three have diabetes.', 'Glucose data alone always tells you the type of diabetes.'], best: 0, explain: 'Type 1: pancreas does not produce enough insulin. Type 2: cells no longer respond to insulin, so insulin may be normal or high.' },
  evaluation: { options: [
    { text: 'Three participants are not enough to draw general conclusions about diabetes.', valid: true, why: 'Valid.' },
    { text: 'Participants should not exercise during the test, because exercise uses glucose.', valid: true, why: 'Valid: exercise is a control variable.' },
    { text: 'Type 2 diabetes is always caused by eating sugar.', valid: false, why: 'Not valid: obesity is a risk factor; genetics and lifestyle also contribute.' },
    { text: 'Repeating readings with fresh strips checks the repeatability of the meter.', valid: true, why: 'Valid.' }] },
  keyPoints: ['Insulin causes glucose to move into cells; liver and muscle store excess as glycogen.', 'Type 1: insufficient insulin → insulin injections. Type 2: cells resistant → diet and exercise (sometimes drugs).', 'Interpret graphs: peak height, time to return to baseline, rate of change.']
};

/* ───────────── 5. Thermoregulation model: cooling by evaporation */
export const COOL_K = { 'Dry paper towel': 0.0322, 'Wet paper towel': 0.0644, 'Wet towel + fan': 0.09 };
export function coolingTemp(cond, tMin, T0 = 60, Tair = 20) { return Tair + (T0 - Tair) * Math.exp(-(COOL_K[cond] ?? 0.03) * tMin); }
const THERMO = {
  id: 'thermoLab', title: 'Investigation 5 — Modelling cooling by sweating', spec: ['4.5.2.4'], sep: true,
  objective: 'Investigate whether evaporation of water increases the rate of cooling, as a model of how sweating cools the skin.',
  background: 'Boiling tubes of hot water represent the body. A wet paper towel represents sweat on the skin. The model shows the physics of evaporation; the body also uses vasodilation and vasoconstriction, which this model does not include.',
  equipment: ['Three boiling tubes and a rack', 'Kettle water at 60 °C (measuring cylinder)', 'Paper towels and elastic bands', 'Thermometers', 'Stopwatch', 'Small fan (optional)'],
  safety: ['Hot water can scald: use water no hotter than 60 °C, stand tubes in a rack, mop spills.', 'Keep the fan cable and plug away from water.'],
  prediction: { question: 'Which tube will cool fastest?', options: ['Wet towel with a fan', 'Dry towel', 'They all cool at the same rate', 'Wet towel without a fan'], best: 0, explain: 'Evaporation transfers energy from the tube; moving air increases the rate of evaporation.' },
  variables: { 'Covering (dry / wet / wet + fan)': 'IV', 'Temperature of the water': 'DV', 'Starting temperature': 'CV', 'Volume of water': 'CV', 'Size of paper towel': 'CV', 'Room temperature': 'CV' },
  method: ['Wrap each tube in a paper towel; wet the towels for the “wet” tubes.', 'Pour the same volume of 60 °C water into each tube.', 'Record the starting temperature.', 'Start the stopwatch and switch on the fan for the third tube.', 'Record the temperature every 2 minutes for 10 minutes.', 'Repeat the whole experiment and calculate means.'],
  table: { seriesLabel: 'Covering', xLabel: 'Time (min)', yLabel: 'Water temperature', yShort: 'Temp', unit: '°C', dp: 1 },
  minReadings: 12,
  experiment(el, record) {
    const noise = noiseGen(Date.now() & 0xfff); let cond = 'Dry paper towel';
    const out = h('p', { class: 'reading', 'aria-live': 'polite' });
    const go = h('button', { class: 'btn primary', onclick: async () => {
      go.disabled = true; const T0 = 60 + noise(0.4);
      for (let t = 0; t <= 10; t += 2) { const y = +(coolingTemp(cond, t, T0) + noise(0.3)).toFixed(1); record(t, y, { series: cond }); out.textContent = `${cond}: ${t} min → ${fmt(y, 1)} °C`; await wait(220); }
      out.textContent += ' (run complete; time accelerated)'; go.disabled = false;
    } }, 'Run for 10 minutes (accelerated)');
    el.append(select({ label: 'Covering', value: cond, options: Object.keys(COOL_K).map(k => [k, k]), onChange: v => cond = v }), go, out,
      h('p', { class: 'hint' }, 'Do one run for each covering, then repeat. Time is accelerated: 10 minutes takes about a second.'));
  },
  calc: [
    { question: r => { const s = r.filter(x => x.series === 'Wet paper towel'); return s.length >= 2 ? `Calculate the mean rate of cooling for the wet towel between ${s[0].x} and ${s[s.length - 1].x} min (°C per min, 2 d.p.).` : 'Record a run with the wet towel first.'; }, answer: r => { const s = r.filter(x => x.series === 'Wet paper towel'); return s.length >= 2 ? (s[0].mean - s[s.length - 1].mean) / (s[s.length - 1].x - s[0].x) : NaN; }, tol: 0.02, unit: '°C/min', working: (r, st, a) => `temperature drop ÷ time = ${fmt(a, 2)} °C per min.` }
  ],
  graph: { title: 'Cooling curves', xLabel: 'Time (min)', yLabel: 'Mean temperature (°C)', curve: true, xMin: 0 },
  conclusion: { question: 'Which conclusion is best supported?', options: ['Evaporation of water from the wet towel transferred energy away, so it cooled faster; a fan increased evaporation further. This models cooling by sweating.', 'Wet paper is colder, so it cools the tube.', 'The dry tube cooled fastest.', 'This proves sweating is the only way humans cool down.'], best: 0, explain: 'Sweat cools by evaporation, not because it is cold. A model supports but cannot prove an explanation about the body.' },
  evaluation: { options: [
    { text: 'The tubes started at slightly different temperatures, so compare the temperature drop rather than the final temperature.', valid: true, why: 'Valid.' },
    { text: 'A boiling tube is not a human: there is no blood flow, so vasodilation is not modelled.', valid: true, why: 'Valid: a limitation of the model.' },
    { text: 'Humidity in the room could affect evaporation, so it should be kept the same.', valid: true, why: 'Valid.' },
    { text: 'Blood vessels move to the surface of the skin to lose heat.', valid: false, why: 'Not valid: vessels do not move — arterioles dilate.' }] },
  keyPoints: ['Too hot: vasodilation and sweating; evaporation transfers energy to the environment.', 'Too cold: vasoconstriction, less sweating, shivering.', 'Models simplify: state their limitations.']
};

/* ───────────── 6. Menstrual-cycle hormone data */
const PARTS = { 'Participant P (28-day cycle)': 28, 'Participant Q (32-day cycle)': 32 };
const SCALE = { LH: 60, Oestrogen: 300, Progesterone: 20 };
const CYC = {
  id: 'cycleLab', title: 'Investigation 6 — Hormones across the menstrual cycle', spec: ['4.5.3.4'],
  objective: 'Analyse blood-test measurements of LH, oestrogen and progesterone across the cycle for two fictional participants, and use them to estimate the day of ovulation.',
  background: 'The data come from the same model as the menstrual cycle graph and 3-D anatomy, scaled to fictional units with measurement variation. 28 days is an average: cycles vary in length and ovulation day varies.',
  equipment: ['Blood test results (fictional)', 'Graph'],
  safety: ['Ethics: hormone data is personal medical information — keep it confidential.'],
  prediction: { question: 'On which measurements would you expect to see a sharp peak just before ovulation?', options: ['LH', 'Progesterone', 'None of the hormones', 'Only oestrogen, after ovulation'], best: 0, explain: 'The LH surge triggers ovulation.' },
  variables: { 'Day of the cycle': 'IV', 'Hormone concentration': 'DV', 'Time of day the blood sample is taken': 'CV', 'Method of analysing the sample': 'CV' },
  method: ['Choose a participant.', 'Choose the hormone to analyse.', 'Record the measurement for a range of days across the cycle.', 'Repeat for the other hormones.', 'Plot concentration against day for each hormone.', 'Identify the LH peak and compare the participants.'],
  table: { seriesLabel: 'Hormone', xLabel: 'Day', yLabel: 'Concentration', yShort: 'Level', unit: 'arbitrary units', dp: 1 },
  minReadings: 15,
  experiment(el, record) {
    const noise = noiseGen(Date.now() & 0xfff); let who = Object.keys(PARTS)[0], hormone = 'LH';
    const out = h('p', { class: 'reading', 'aria-live': 'polite' });
    const go = h('button', { class: 'btn primary', onclick: () => {
      const L = PARTS[who]; const days = []; for (let d = 1; d <= L; d += 2) days.push(d);
      for (const d of days) { const v = hormones(d, { length: L })[hormone.toLowerCase()] * SCALE[hormone]; record(d, Math.max(0, +(v * (1 + noise(0.05))).toFixed(1)), { series: `${hormone} — ${who.split(' (')[0]}` }); }
      out.textContent = `Recorded ${hormone} every 2 days for ${who}.`;
    } }, 'Analyse samples (every 2 days)');
    el.append(select({ label: 'Participant (fictional)', value: who, options: Object.keys(PARTS).map(k => [k, k]), onChange: v => who = v }),
      select({ label: 'Hormone', value: hormone, options: Object.keys(SCALE).map(k => [k, k]), onChange: v => hormone = v }), go, out,
      h('p', { class: 'hint' }, 'Units are arbitrary and differ between hormones, so compare the pattern (when each rises and falls), not the size of numbers between hormones.'));
  },
  calc: [
    { question: r => { const lh = r.filter(x => /^LH/.test(x.series)); return lh.length ? `From your LH data for ${lh[0].series.split('— ')[1]}, on which day was the highest LH value?` : 'Record LH data first.'; }, answer: r => { const s0 = r.find(x => /^LH/.test(x.series))?.series; const lh = r.filter(x => x.series === s0); if (!lh.length) return NaN; return lh.reduce((a, b) => b.mean > a.mean ? b : a).x; }, tol: 0.1, unit: 'day', working: (r, st, a) => `Read along the LH row to find the largest value: day ${a}. Ovulation follows the LH surge.` }
  ],
  graph: { title: 'Hormone concentrations across the cycle', xLabel: 'Day of cycle', yLabel: 'Concentration (arbitrary units)', curve: true, xMin: 0 },
  conclusion: { question: 'Which conclusion is best supported?', options: ['The LH surge happens before ovulation; in the longer cycle it occurs later. Progesterone is high after ovulation, maintaining the lining.', 'LH is highest during menstruation.', 'Progesterone peaks before ovulation.', 'All cycles have ovulation on exactly day 14.'], best: 0, explain: 'Cycle length and ovulation day vary between people.' },
  evaluation: { options: [
    { text: 'Sampling every 2 days could miss the exact day of the LH peak.', valid: true, why: 'Valid: daily sampling would give higher resolution around ovulation.' },
    { text: 'Two participants are not enough to generalise.', valid: true, why: 'Valid.' },
    { text: 'FSH and LH are made by the ovaries.', valid: false, why: 'Not valid: they are made by the pituitary gland.' }] },
  keyPoints: ['FSH: egg matures, oestrogen produced. Oestrogen: lining grows, inhibits FSH, stimulates LH (HT). LH: ovulation. Progesterone: maintains lining, inhibits FSH and LH (HT).', 'Read graphs for timing and patterns.']
};

export const INVESTIGATIONS = { rp7: RP7, reactionLive: LIVE, lensLab: LENS, glucoseData: GLU, thermoLab: THERMO, cycleLab: CYC };
export function openInvestigation(id, app) { return runInvestigation(INVESTIGATIONS[id], app); }
