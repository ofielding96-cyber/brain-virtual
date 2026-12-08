/**
 * Unit tests for the pure simulation models (node tests/unit.test.mjs).
 * Optics (accommodation, defects, corrections), the shared body model (glucose, temperature, thyroxine, adrenaline, ADH),
 * the menstrual-cycle model and the reaction-time (ruler-drop) equation.
 */
import assert from 'node:assert/strict';
import { eyeOptics, correctingPower, CONDITIONS, EYE, PL0 } from '../js/sim/optics.js';
import { createBody, stepBody, bodyEvent, DEFAULT_INPUTS } from '../js/sim/body.js';
import { hormones, ovary, series } from '../js/sim/cycle.js';

let pass = 0, fail = 0; const results = [];
function test(name, fn) { try { fn(); pass++; results.push(['✓', name]); } catch (e) { fail++; results.push(['✗', name + ' — ' + e.message]); } }
const run = (over = {}, inputs = {}, minutes = 240, events = []) => { const s = createBody(over); const peak = { glucose: s.glucose, temp: s.temp }; for (let m = 0; m < minutes; m++) { for (const [t, e] of events) if (t === m) bodyEvent(s, e); stepBody(s, { ...DEFAULT_INPUTS, ...inputs }, 1); peak.glucose = Math.max(peak.glucose, s.glucose); peak.temp = Math.max(peak.temp, s.temp); } return { s, peak }; };
import { G, distanceFromTime as dist, timeFromDistance as time } from '../js/sim/ruler.js';
import { createRunner } from '../js/sim/runner.js';
import { lensBlur, coolingTemp, rulerCatch, glucoseTrace } from '../js/labs/investigations.js';

/* ── optics */
test('normal eye: distant object focused on the retina (relaxed lens)', () => { const o = eyeOptics({ condition: 'normal', distanceM: 1000 }); assert.ok(o.inFocus, 'blur ' + o.blurMm); assert.ok(Math.abs(o.Pl - PL0) < 0.2, 'lens relaxed'); });
test('normal eye: near object needs a more powerful (fatter) lens', () => { const far = eyeOptics({ condition: 'normal', distanceM: 1000 }), near = eyeOptics({ condition: 'normal', distanceM: 0.25 }); assert.ok(near.Pl > far.Pl + 3, `${near.Pl} vs ${far.Pl}`); assert.ok(near.inFocus); });
test('myopia: distant objects blurred, focus in front of the retina', () => { const o = eyeOptics({ condition: 'myopia', distanceM: 1000 }); assert.ok(!o.inFocus); assert.ok(o.focusOffsetMm < 0, 'focus in front: ' + o.focusOffsetMm); });
test('myopia: near objects can be focused', () => { assert.ok(eyeOptics({ condition: 'myopia', distanceM: 0.25 }).inFocus); });
test('myopia corrected by a CONCAVE (diverging, negative) lens', () => { const p = correctingPower('glasses', EYE.xRetina0 + CONDITIONS.myopia.dRetina); assert.ok(p < -2 && p > -7, 'P = ' + p); assert.ok(eyeOptics({ condition: 'myopia', correction: 'glasses', distanceM: 1000 }).inFocus); });
test('hyperopia: near objects blurred, focus behind the retina', () => { const o = eyeOptics({ condition: 'hyperopia', distanceM: 0.25 }); assert.ok(!o.inFocus); assert.ok(o.focusOffsetMm > 0, 'behind: ' + o.focusOffsetMm); });
test('hyperopia: distant objects can be focused (by accommodating)', () => { assert.ok(eyeOptics({ condition: 'hyperopia', distanceM: 1000 }).inFocus); });
test('hyperopia corrected by a CONVEX (converging, positive) lens', () => { const p = correctingPower('glasses', EYE.xRetina0 + CONDITIONS.hyperopia.dRetina); assert.ok(p > 1 && p < 6, 'P = ' + p); assert.ok(eyeOptics({ condition: 'hyperopia', correction: 'glasses', distanceM: 0.25 }).inFocus); });
test('hyperopia is not presbyopia: presbyopia has a normal eyeball length', () => { assert.equal(CONDITIONS.presbyopia.dRetina, 0); assert.notEqual(CONDITIONS.hyperopia.dRetina, 0); });
test('contact lens and laser corrections focus distant objects for myopia', () => { for (const c of ['contact', 'laser']) assert.ok(eyeOptics({ condition: 'myopia', correction: c, distanceM: 1000 }).inFocus, c); });

/* ── glucose */
test('fasting glucose steady near 5 mmol/dm³', () => { const { s } = run({}, {}, 300); assert.ok(Math.abs(s.glucose - 5) < 0.4, s.glucose); });
test('meal: glucose rises then returns towards normal (negative feedback)', () => { const { s, peak } = run({}, {}, 300, [[10, 'meal']]); assert.ok(peak.glucose > 6.5 && peak.glucose < 9.5, 'peak ' + peak.glucose); assert.ok(s.glucose < 6.0, 'end ' + s.glucose); });
test('meal: insulin rises and liver glycogen increases', () => { const s = createBody(); const g0 = s.glycogenLiver; bodyEvent(s, 'meal'); let maxI = 0; for (let m = 0; m < 120; m++) { stepBody(s, DEFAULT_INPUTS, 1); maxI = Math.max(maxI, s.insulin); } assert.ok(maxI > 0.8, 'insulin ' + maxI); assert.ok(s.glycogenLiver > g0, 'glycogen'); });
test('Type 1: much higher peak, little insulin', () => { const { peak, s } = run({}, { diabetes: 'type1' }, 240, [[10, 'meal']]); assert.ok(peak.glucose > 14, 'peak ' + peak.glucose); assert.ok(s.insulin < 0.2); });
test('Type 2: higher peak than normal (cells respond less to insulin)', () => { const n = run({}, {}, 240, [[10, 'meal']]).peak.glucose, t2 = run({}, { diabetes: 'type2' }, 240, [[10, 'meal']]).peak.glucose; assert.ok(t2 > n + 1.5, `${t2} vs ${n}`); });
test('regulation off: no corrective response after a meal', () => { const { s } = run({}, { regulation: false }, 300, [[10, 'meal']]); assert.ok(s.glucose > 7, s.glucose); });
test('exercise: glucagon rises (HT) and glycogen falls', () => { const s = createBody(); const g0 = s.glycogenLiver; let maxGcg = 0; for (let m = 0; m < 90; m++) { stepBody(s, { ...DEFAULT_INPUTS, exercise: 1 }, 1); maxGcg = Math.max(maxGcg, s.glucagon); } assert.ok(maxGcg > 0.5); assert.ok(s.glycogenLiver < g0); });

/* ── temperature */
test('core temperature ≈ 37 °C at 21 °C', () => { const { s } = run({}, {}, 400); assert.ok(Math.abs(s.temp - 37) < 0.2, s.temp); });
test('hot room: vasodilation and sweating; temperature held close to 37', () => { const { s } = run({}, { ambient: 38 }, 400); assert.ok(s.dilation > 0.2 && s.sweat > 0.3, `${s.dilation} ${s.sweat}`); assert.ok(s.temp < 37.8, s.temp); });
test('cold room: vasoconstriction and shivering', () => { const { s } = run({}, { ambient: 5 }, 400); assert.ok(s.dilation < -0.2 && s.shiver > 0.1, `${s.dilation} ${s.shiver}`); assert.ok(s.temp > 36.2, s.temp); });
test('regulation off in the heat: temperature rises dangerously', () => { const { s } = run({}, { ambient: 42, regulation: false }, 600); assert.ok(s.temp > 39.5, s.temp); });
test('exercise: temperature rises a little, sweating increases', () => { const { s } = run({}, { exercise: 1 }, 200); assert.ok(s.temp > 37.1 && s.temp < 38.5, s.temp); assert.ok(s.sweat > 0.5); });

/* ── thyroxine, adrenaline, ADH */
test('thyroxine low (no iodine) → TSH rises (negative feedback)', () => { const { s } = run({}, { iodine: false }, 3000); assert.ok(s.thyroxine < 0.7, 'T4 ' + s.thyroxine); assert.ok(s.tsh > 1.5, 'TSH ' + s.tsh); });
test('thyroxine dose → TSH falls', () => { const { s } = run({}, { thyroxineDose: 1 }, 3000); assert.ok(s.tsh < 0.8, s.tsh); });
test('adrenaline: fright raises heart rate; adrenaline then decays', () => { const s = createBody(); bodyEvent(s, 'fright'); stepBody(s, DEFAULT_INPUTS, 0.5); assert.ok(s.heartRate > 150, s.heartRate); for (let m = 0; m < 30; m++) stepBody(s, DEFAULT_INPUTS, 1); assert.ok(s.adrenaline < 0.2, s.adrenaline); });
test('dehydration (sweating) → ADH rises, less urine', () => { const { s } = run({}, { ambient: 38 }, 600); assert.ok(s.adh > 0.6, s.adh); assert.ok(s.urineRate < 1.0, s.urineRate); });

/* ── menstrual cycle */
test('LH surge just before ovulation (day 13–14), higher than at day 7 and 21', () => { const peak = series(0.25).reduce((a, b) => b.lh > a.lh ? b : a); assert.ok(peak.day >= 13 && peak.day <= 14.5, 'LH peak day ' + peak.day); assert.ok(hormones(14).lh > hormones(7).lh * 4); });
test('oestrogen peaks before the LH surge', () => { const pe = series(0.25).reduce((a, b) => b.oestrogen > a.oestrogen ? b : a); assert.ok(pe.day < 14 && pe.day > 10, pe.day); });
test('progesterone highest after ovulation (day ~21)', () => { assert.ok(hormones(21).progesterone > hormones(7).progesterone * 5); });
test('FSH high early in the cycle; inhibited mid-luteal', () => { assert.ok(hormones(3).fsh > hormones(21).fsh); });
test('lining thinnest during menstruation, thickest after ovulation', () => { assert.ok(hormones(3).lining < hormones(10).lining); assert.ok(hormones(21).lining > hormones(10).lining); });
test('ovary: follicle before ovulation, egg released ~day 14, corpus luteum after', () => { assert.ok(ovary(10).follicle > 0.5); assert.equal(ovary(10).egg, null); assert.ok(ovary(15).egg !== null); assert.ok(ovary(20).corpus > 0.5); });
test('cycle length scaling: ovulation later in a 35-day cycle', () => { const l35 = series(0.25, 35).map(x => ({ ...x, day: x.day })); const p = l35.reduce((a, b) => b.lh > a.lh ? b : a); assert.ok(p.day > 16, p.day); });

/* ── reaction time */
test('ruler drop: t = √(2d/g): 20.0 cm → 0.202 s', () => { assert.ok(Math.abs(time(20) - 0.2019) < 0.0005, time(20)); });
test('ruler drop: g = 9.81 m/s²', () => { assert.equal(G, 9.81); });
test('ruler drop: inverse — 0.25 s → 30.7 cm', () => { assert.ok(Math.abs(dist(0.25) - 30.66) < 0.05, dist(0.25)); });

/* ── investigations and shared runner */
test('lens lab: myopia blurs distance, concave corrects it, convex makes it worse', () => { const n = lensBlur('myopia', 6).blurMm, c = lensBlur('myopia', 6, 'concave').blurMm, v = lensBlur('myopia', 6, 'convex').blurMm; assert.ok(n > 0.1 && c < 0.02 && v > n, [n, c, v]); assert.equal(lensBlur('myopia', 6).rel, 'in front of'); });
test('lens lab: hyperopia blurs near, convex corrects it; focus behind retina', () => { const n = lensBlur('hyperopia', 0.25), c = lensBlur('hyperopia', 0.25, 'convex'); assert.ok(n.blurMm > 0.1 && c.blurMm < 0.03, [n.blurMm, c.blurMm]); assert.equal(n.rel, 'behind'); });
test('thermo lab: wet towel cools faster than dry; matches question data (49 °C vs 41 °C at 10 min)', () => { assert.ok(Math.abs(coolingTemp('Dry paper towel', 10) - 49) < 0.3 && Math.abs(coolingTemp('Wet paper towel', 10) - 41) < 0.3); });
test('RP7: distraction increases distance; every noiseless catch is on a 30 cm ruler, read to 0.5 cm', () => { const z = () => 0, r = () => 0.5; const a = rulerCatch('Dominant hand', 20, z, r), b = rulerCatch('Distracted (counting backwards)', 20, z, r); assert.ok(b.dCm > a.dCm && !b.missed && (a.dCm * 2) % 1 === 0, [a.dCm, b.dCm]); });
test('glucose data: Type 1 has little insulin and highest glucose; Type 2 has high insulin and high glucose at 60 min', () => { const A = glucoseTrace('none')[60], B = glucoseTrace('type1')[60], C = glucoseTrace('type2')[60]; assert.ok(B.insulin < 0.1 && B.glucose > C.glucose && C.glucose > A.glucose && C.insulin > A.insulin, JSON.stringify({ A, B, C })); });
test('shared runner: meal raises glucose; subscribers are notified; reset restores baseline', () => { const R = createRunner({ rate: 10 }); let n = 0; R.subscribe(() => n++); R.event('meal', 75); R.advance(30); assert.ok(R.s.glucose > 6.5 && n > 0, R.s.glucose); R.reset(); assert.ok(Math.abs(R.s.glucose - 5) < 0.01); });

for (const [m, n] of results) console.log(m, n);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
