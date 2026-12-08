/** Exam practice, checkpoint challenges, extended responses and maths skills. */
import { h, fmt, table, select, announce } from '../ui/dom.js';
import { QUESTIONS, EXTENDED, challengeFor } from '../data/questions.js';
import { CHECKPOINTS } from '../data/stops.js';
import { MISCONCEPTIONS } from '../data/misconceptions.js';
import { graphFigure } from '../ui/graph.js';
import { photosynthesisTerms } from '../sim/plantModel.js';

const tierOk = (q, pathway) => q.tier !== 'H' || pathway === 'higher' || pathway === 'advanced';

/** Render one question item; onAnswer(correct:boolean). */
export function questionCard(q, { onAnswer, n } = {}) {
  const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
  const tags = h('p', { class: 'qtags' }, h('span', { class: 'tag' }, q.ao), h('span', { class: 'tag' }, q.marks + (q.marks === 1 ? ' mark' : ' marks')), q.tier === 'H' ? h('span', { class: 'tag ht' }, 'Higher Tier') : null, q.sep ? h('span', { class: 'tag sep' }, 'Biology only') : null, ...q.spec.map(s => h('span', { class: 'tag ghost' }, s)));
  const name = 'q_' + q.id;
  let body, getAnswer;
  if (q.type === 'mcq') {
    const order = q.options.map((o, i) => i).sort((a, b) => ((a * 5 + q.id.length) % q.options.length) - ((b * 5 + q.id.length) % q.options.length));
    body = h('fieldset', {}, h('legend', {}, (n ? n + '. ' : '') + q.question), order.map(i => h('div', { class: 'opt' }, h('input', { type: 'radio', name, id: name + i, value: i }), h('label', { for: name + i }, q.options[i]))));
    getAnswer = () => { const c = body.querySelector('input:checked'); return c ? +c.value : null; };
  } else if (q.type === 'multi') {
    body = h('fieldset', {}, h('legend', {}, (n ? n + '. ' : '') + q.question), q.options.map((o, i) => h('div', { class: 'opt' }, h('input', { type: 'checkbox', name, id: name + i, value: i }), h('label', { for: name + i }, o))));
    getAnswer = () => [...body.querySelectorAll('input:checked')].map(c => +c.value);
  } else {
    const inp = h('input', { type: 'text', inputmode: 'decimal', id: name, autocomplete: 'off' });
    body = h('div', {}, h('label', { for: name, class: 'qtext' }, (n ? n + '. ' : '') + q.question), h('div', { class: 'row' }, inp, h('span', { class: 'unit' }, q.unit)));
    getAnswer = () => { const v = parseFloat(inp.value.replace(/[£,\s]/g, '').replace(/[^0-9.\-eE]/g, '')); return Number.isFinite(v) ? v : null; };
  }
  let answered = false;
  const btn = h('button', { class: 'btn', onclick: () => {
    const a = getAnswer();
    if (a == null || (Array.isArray(a) && !a.length)) { fb.textContent = 'Choose or enter an answer first.'; return; }
    let ok;
    if (q.type === 'mcq') ok = a === q.answer;
    else if (q.type === 'multi') ok = a.length === q.answers.length && q.answers.every(x => a.includes(x));
    else ok = Math.abs(a - q.answer) <= q.tolerance + 1e-9;
    fb.dataset.mark = ok ? 'ok' : 'bad';
    const mis = (q.misconceptions || []).map(id => MISCONCEPTIONS.find(m => m.id === id)).filter(Boolean);
    fb.replaceChildren(h('strong', {}, ok ? '✓ Correct. ' : '✗ Not quite. '),
      q.type === 'numeric' ? `Answer: ${q.answer} ${q.unit}. ${q.working}` : q.type === 'multi' ? `Correct: ${q.answers.map(i => q.options[i]).join('; ')}. ${q.explain}` : (ok ? q.explain : `The answer is “${q.options[q.answer]}”. ${q.explain}`),
      !ok && mis.length ? h('div', { class: 'mis' }, 'Common misconception: ', mis.map(m => `“${m.wrong}” — ${m.right}`).join(' ')) : '');
    if (!answered) { answered = true; onAnswer?.(ok); }
  } }, 'Check answer');
  return h('div', { class: 'qcard', 'data-q': q.id }, tags, body, btn, fb);
}

export function examPractice(app) {
  const f = { cp: 'all', ao: 'all', sep: app.state.sepScience !== false };
  const list = h('div', {}); const summary = h('div', { class: 'score', 'aria-live': 'polite' });
  const score = { asked: 0, right: 0, ao: { AO1: [0, 0], AO2: [0, 0], AO3: [0, 0] } };
  const draw = () => {
    const qs = QUESTIONS.filter(q => (f.cp === 'all' || q.cp === f.cp) && (f.ao === 'all' || q.ao === f.ao) && tierOk(q, app.pathway) && (f.sep || !q.sep));
    const aoCount = ['AO1', 'AO2', 'AO3'].map(a => `${a}: ${qs.filter(q => q.ao === a).reduce((s, q) => s + q.marks, 0)} marks`).join(' · ');
    list.replaceChildren(h('p', { class: 'hint' }, `${qs.length} questions (${aoCount}).`), ...qs.map((q, i) => questionCard(q, { n: i + 1, onAnswer: ok => {
      score.asked++; if (ok) score.right++; score.ao[q.ao][1]++; if (ok) score.ao[q.ao][0]++;
      app.state.exam[q.id] = ok; app.saveProgress();
      summary.textContent = `Score this session: ${score.right} / ${score.asked}. ` + Object.entries(score.ao).filter(([, v]) => v[1]).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(' · ');
    } })));
  };
  draw();
  return h('div', {}, h('p', {}, 'Exam-style questions tagged by assessment objective: AO1 knowledge and understanding, AO2 application, AO3 analysis and evaluation. Higher Tier items appear on the Higher and Advanced pathways.'),
    h('div', { class: 'row filters' },
      select({ label: 'Checkpoint', value: 'all', options: [['all', 'All checkpoints'], ...CHECKPOINTS.map(c => [c.id, `${c.n}. ${c.title}`])], onChange: v => { f.cp = v; draw(); } }),
      select({ label: 'Assessment objective', value: 'all', options: [['all', 'All AOs'], ['AO1', 'AO1 knowledge'], ['AO2', 'AO2 application'], ['AO3', 'AO3 analysis/evaluation']], onChange: v => { f.ao = v; draw(); } }),
      select({ label: 'Course', value: f.sep ? 'sep' : 'comb', options: [['sep', 'Biology (separate science)'], ['comb', 'Combined Science (hide Biology-only)']], onChange: v => { f.sep = v === 'sep'; app.state.sepScience = f.sep; app.saveProgress(); draw(); } })),
    summary, list, h('h3', {}, 'Extended responses (6 marks)'), extendedList(app));
}

export function checkpointChallenge(cpId, app) {
  const qs = challengeFor(cpId, app.pathway);
  const res = {}; const out = h('div', { class: 'score', 'aria-live': 'polite' });
  const cp = CHECKPOINTS.find(c => c.id === cpId);
  const finish = () => {
    const n = Object.keys(res).length; const right = Object.values(res).filter(Boolean).length;
    out.textContent = `${right} / ${qs.length} correct${n < qs.length ? ` (${qs.length - n} still to answer)` : ''}.`;
    if (n === qs.length) {
      app.state.challenges[cpId] = { right, total: qs.length, time: Date.now() };
      const passed = right >= Math.ceil(qs.length * 0.6);
      if (passed) app.awardBadge(cpId);
      out.textContent += passed ? ` Badge earned: ${cp.icon} ${cp.badge}!` : ' Score 60% or more to earn the badge — review the stops and try again.';
      app.saveProgress();
    }
  };
  return h('div', {}, h('p', {}, `${cp.summary} Answer all ${qs.length} questions. 60% or more earns the ${cp.badge} badge.`), ...qs.map((q, i) => questionCard(q, { n: i + 1, onAnswer: ok => { res[q.id] = ok; finish(); } })), out,
    h('button', { class: 'btn ghost', onclick: () => app.openLab('challenge:' + cpId) }, 'Restart challenge'));
}

export function extendedList(app) {
  const items = EXTENDED.filter(e => tierOk(e, app.pathway));
  return h('div', { class: 'er-list' }, items.map(e => h('button', { class: 'btn ghost er-btn', onclick: () => app.openLab('er:' + e.id) }, `${e.title} — “${e.command}” (${e.marks} marks)${e.tier === 'H' ? ' · HT' : ''}${e.sep ? ' · Biology only' : ''}`)));
}

export function extendedResponse(id, app) {
  const e = EXTENDED.find(x => x.id === id);
  const saved = app.state.er[id] || {};
  const ta = h('textarea', { rows: 10, id: 'er-' + id, 'aria-describedby': 'erg-' + id }, saved.text || '');
  const wc = h('span', { class: 'hint' });
  const updWc = () => { wc.textContent = `${(ta.value.trim().match(/\S+/g) || []).length} words`; };
  ta.addEventListener('input', () => { updWc(); app.state.er[id] = { ...(app.state.er[id] || {}), text: ta.value }; app.saveProgressSoon(); }); updWc();
  const reveal = h('div', { hidden: true });
  const checks = e.indicative.map((p, i) => h('div', { class: 'opt' }, h('input', { type: 'checkbox', id: `ind-${id}-${i}`, checked: saved.points?.includes(i) }), h('label', { for: `ind-${id}-${i}` }, p)));
  const lvlOut = h('p', { class: 'feedback', 'aria-live': 'polite' });
  const suggest = () => {
    const n = checks.filter(c => c.querySelector('input').checked).length;
    const lv = n >= 5 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0;
    lvlOut.textContent = `You ticked ${n} indicative points. That suggests Level ${lv} (${e.levels.find(l => l.level === lv).marks} marks) — but levels also depend on how well ideas are linked and explained. Read the descriptors and choose your level below.`;
    return lv;
  };
  checks.forEach(c => c.querySelector('input').addEventListener('change', suggest));
  const lvSel = select({ label: 'My self-assessed level', value: saved.level ?? '', options: [['', 'Choose…'], ...e.levels.map(l => [l.level, `Level ${l.level} (${l.marks} marks)`])], onChange: v => { app.state.er[id] = { ...(app.state.er[id] || {}), level: +v, points: checks.map((c, i) => c.querySelector('input').checked ? i : -1).filter(i => i >= 0) }; app.saveProgress(); } });
  const dataFig = e.data?.type === 'limiting' ? graphFigure({ title: 'Rate of photosynthesis against light intensity (data for the question)', xLabel: 'Light intensity (arbitrary units)', yLabel: 'Rate (arbitrary units)', yMin: 0, xMin: 0, xMax: 100, series: [{ name: 'A: 0.04% CO₂, 20 °C', points: [0, 10, 20, 30, 40, 50, 60, 80, 100].map(x => [x, +(20 * (1 - Math.exp(-x / 12))).toFixed(1)]), line: true }, { name: 'B: 0.1% CO₂, 20 °C', points: [0, 10, 20, 30, 40, 50, 60, 80, 100].map(x => [x, +(45 * (1 - Math.exp(-x / 27))).toFixed(1)]), line: true }] }, h) : null;
  return h('div', { class: 'er' },
    h('p', { class: 'qtags' }, h('span', { class: 'tag' }, e.command), h('span', { class: 'tag' }, e.marks + ' marks'), ...Object.entries(e.ao).map(([k, v]) => h('span', { class: 'tag ghost' }, `${k}: ${v}`)), e.tier === 'H' ? h('span', { class: 'tag ht' }, 'Higher Tier') : null, e.sep ? h('span', { class: 'tag sep' }, 'Biology only') : null),
    h('p', { class: 'lead' }, e.question), dataFig,
    h('p', { id: 'erg-' + id, class: 'hint' }, e.guidance),
    h('details', {}, h('summary', {}, 'Planning support'), h('ul', {}, e.plan.map(p => h('li', {}, p)))),
    h('label', { for: 'er-' + id }, 'Your answer (saved automatically on this device; it is not marked by the computer):'), ta, wc,
    h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: () => { reveal.hidden = false; reveal.querySelector('h3').focus(); } }, 'Self-assess my answer'),
      h('button', { class: 'btn ghost', onclick: () => { app.addJournal({ type: 'extended', title: 'Extended response: ' + e.title, text: e.question + '\n\nMy answer:\n' + ta.value + (app.state.er[id]?.level != null ? `\n\nSelf-assessed level: ${app.state.er[id].level}` : '') }); } }, 'Save to journal')),
    reveal.appendChild(h('div', {}, h('h3', { tabindex: '-1' }, 'Mark scheme (levels of response)'),
      table('Level descriptors', ['Level', 'Marks', 'Descriptor'], e.levels.map(l => [String(l.level), l.marks, l.descriptor])),
      h('h4', {}, 'Indicative content — tick each point your answer includes'), ...checks, lvlOut, lvSel,
      h('details', {}, h('summary', {}, 'Model answer'), h('p', {}, e.model)),
      e.misconceptions.length ? h('div', { class: 'callout' }, h('strong', {}, 'Avoid: '), e.misconceptions.join('; ') + '.') : '')) && reveal);
}

/* ───────── Maths skills: generated items with worked solutions */
const rnd = (a, b, dp = 0) => +(a + Math.random() * (b - a)).toFixed(dp);
export const MATHS = {
  mean: { label: 'Calculating a mean', gen: () => { const v = [rnd(18, 30), rnd(18, 30), rnd(18, 30)]; const m = v.reduce((a, b) => a + b) / 3; return { q: `Bubble counts per minute were ${v.join(', ')}. Calculate the mean to 1 decimal place.`, a: +m.toFixed(1), tol: 0.06, unit: 'bubbles/min', work: `(${v.join(' + ')}) ÷ 3 = ${m.toFixed(1)}` }; } },
  rate: { label: 'Rate (compound measure)', gen: () => { const d = rnd(12, 60), t = [2, 4, 5, 10][rnd(0, 3)]; return { q: `A potometer bubble moved ${d} mm in ${t} minutes. Calculate the rate of water uptake in mm/min.`, a: +(d / t).toFixed(2), tol: 0.011, unit: 'mm/min', work: `rate = distance ÷ time = ${d} ÷ ${t} = ${(d / t).toFixed(2)} mm/min` }; } },
  percent: { label: 'Percentage change', gen: () => { const a = rnd(20, 60), b = rnd(10, 80); const p = (b - a) / a * 100; return { q: `The mass of a seedling changed from ${a} mg to ${b} mg. Calculate the percentage change to 1 decimal place (use − for a decrease).`, a: +p.toFixed(1), tol: 0.06, unit: '%', work: `(${b} − ${a}) ÷ ${a} × 100 = ${p.toFixed(1)}%` }; } },
  ratio: { label: 'Ratios', gen: () => { const lo = rnd(150, 300), up = rnd(30, 90); return { q: `A leaf has ${lo} stomata/mm² on the lower surface and ${up} on the upper surface. Express lower : upper as x : 1 (1 d.p.).`, a: +(lo / up).toFixed(1), tol: 0.06, unit: ': 1', work: `${lo} ÷ ${up} = ${(lo / up).toFixed(1)}, so ${(lo / up).toFixed(1)} : 1` }; } },
  sav: { label: 'Surface area : volume', gen: () => { const s = rnd(2, 6); const sa = 6 * s * s, v = s ** 3; return { q: `A cube-shaped cell has sides of ${s} µm. Calculate its surface area : volume ratio as x : 1 (2 d.p.).`, a: +(sa / v).toFixed(2), tol: 0.006, unit: ': 1', work: `SA = 6 × ${s}² = ${sa} µm²; V = ${s}³ = ${v} µm³; ratio = ${sa} ÷ ${v} = ${(sa / v).toFixed(2)} : 1` }; } },
  magnification: { label: 'Magnification', gen: () => { const img = rnd(15, 60), mag = [100, 200, 400, 1000][rnd(0, 3)]; const real = img / mag * 1000; return { q: `A chloroplast in a micrograph is ${img} mm long at ×${mag}. Calculate its real length in µm (1 d.p.).`, a: +real.toFixed(1), tol: 0.06, unit: 'µm', work: `real size = image ÷ magnification = ${img} mm ÷ ${mag} = ${(img / mag).toFixed(4)} mm = ${real.toFixed(1)} µm` }; } },
  units: { label: 'Unit conversion', gen: () => { const mm = rnd(0.01, 0.5, 3); return { q: `Convert ${mm} mm into micrometres (µm).`, a: +(mm * 1000).toFixed(1), tol: 0.06, unit: 'µm', work: `1 mm = 1000 µm, so ${mm} × 1000 = ${(mm * 1000).toFixed(1)} µm` }; } },
  density: { label: 'Stomatal density', gen: () => { const n = rnd(5, 40), area = [0.1, 0.125, 0.2, 0.25][rnd(0, 3)]; return { q: `${n} stomata were counted in a field of view of area ${area} mm². Calculate the stomatal density per mm².`, a: +(n / area).toFixed(1), tol: 0.06, unit: 'per mm²', work: `${n} ÷ ${area} = ${(n / area).toFixed(1)} per mm²` }; } },
  inverse: { label: 'Inverse square law (HT)', ht: true, gen: () => { const d1 = [10, 20][rnd(0, 1)], d2 = [15, 25, 30, 40, 50][rnd(0, 4)]; const r = (d1 / d2) ** 2 * 100; return { q: `Light intensity is 100 units at ${d1} cm. Calculate the intensity at ${d2} cm (1 d.p.).`, a: +r.toFixed(1), tol: 0.06, unit: 'units', work: `I ∝ 1/d²: 100 × (${d1}/${d2})² = ${r.toFixed(1)} units` }; } },
  profit: { label: 'Greenhouse profit (HT)', ht: true, gen: () => { const kg = rnd(200, 800), price = [1.2, 1.5, 1.8, 2][rnd(0, 3)], cost = rnd(300, 1200); const p = kg * price - cost; return { q: `Extra lighting costs £${cost} per week and increases yield by ${kg} kg. Tomatoes sell for £${price.toFixed(2)}/kg. Calculate the change in profit per week (£, negative for a loss).`, a: +p.toFixed(2), tol: 0.6, unit: '£', work: `extra income = ${kg} × £${price.toFixed(2)} = £${(kg * price).toFixed(2)}; change = £${(kg * price).toFixed(2)} − £${cost} = £${p.toFixed(2)}` }; } }
};
export function mathsPractice(app) {
  const wrap = h('div', { class: 'maths' });
  const ht = app.pathway === 'higher' || app.pathway === 'advanced';
  for (const [k, m] of Object.entries(MATHS)) {
    if (m.ht && !ht) continue;
    const box = h('div', { class: 'qcard' });
    const fresh = () => {
      const it = m.gen(); const id = 'm-' + k; const inp = h('input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off' }); const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
      box.replaceChildren(h('h4', {}, m.label), h('label', { for: id }, it.q), h('div', { class: 'row' }, inp, h('span', { class: 'unit' }, it.unit),
        h('button', { class: 'btn', onclick: () => { const v = parseFloat(inp.value.replace(/[£,\s]/g, '')); const ok = Number.isFinite(v) && Math.abs(v - it.a) <= it.tol; fb.dataset.mark = ok ? 'ok' : 'bad'; fb.textContent = (ok ? '✓ Correct. ' : '✗ ') + 'Working: ' + it.work + '.'; if (ok) { app.state.maths = app.state.maths || {}; app.state.maths[k] = (app.state.maths[k] || 0) + 1; app.saveProgress(); } } }, 'Check'),
        h('button', { class: 'btn ghost', onclick: fresh }, 'New numbers')), fb);
    };
    fresh(); wrap.append(box);
  }
  return h('div', {}, h('p', {}, 'Practise the maths skills used in this topic. Each “New numbers” button generates a fresh question with a worked solution.'), wrap);
}
