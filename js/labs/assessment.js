/** Exam practice, checkpoint challenges, extended responses and maths skills. */
import { h, fmt, table, select, announce } from '../ui/dom.js';
import { QUESTIONS, EXTENDED, challengeFor } from '../data/questions.js';
import { CHECKPOINTS } from '../data/stops.js';
import { MISCONCEPTIONS } from '../data/misconceptions.js';
import { graphFigure } from '../ui/graph.js';
import { distanceFromTime, timeFromDistance, G } from '../sim/ruler.js';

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
    summary, list, h('h3', {}, 'Extended responses (levels-marked, self-assessed)'), extendedList(app));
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
    const top = Math.max(...e.levels.map(l => l.level)); const frac = n / e.indicative.length;
    const lv = n === 0 ? 0 : Math.max(1, Math.min(top, Math.ceil(frac * top + 0.0001)));
    lvlOut.textContent = `You ticked ${n} indicative points. That suggests Level ${lv} (${e.levels.find(l => l.level === lv).marks} marks) — but levels also depend on how well ideas are linked and explained. Read the descriptors and choose your level below.`;
    return lv;
  };
  checks.forEach(c => c.querySelector('input').addEventListener('change', suggest));
  const lvSel = select({ label: 'My self-assessed level', value: saved.level ?? '', options: [['', 'Choose…'], ...e.levels.map(l => [l.level, `Level ${l.level} (${l.marks} marks)`])], onChange: v => { app.state.er[id] = { ...(app.state.er[id] || {}), level: +v, points: checks.map((c, i) => c.querySelector('input').checked ? i : -1).filter(i => i >= 0) }; app.saveProgress(); } });
  const dataFig = e.id === 'er-reaction-eval' ? table('Student A results (ruler-drop distance / cm)', ['', 'Drop 1', 'Drop 2', 'Drop 3', 'Drop 4', 'Drop 5', 'Mean'], [['Before drink', '16', '15', '17', '14', '14', '15.2'], ['20 min after', '13', '12', '14', '13', '12', '12.8']])
    : e.id === 'er-glucose' ? graphFigure({ title: 'Blood glucose after a meal (simulated data from the body model)', xLabel: 'Time after meal (min)', yLabel: 'Blood glucose (mmol/dm³)', yMin: 0, xMin: 0, xMax: 240, series: [{ name: 'Person without diabetes', points: [[0, 5.0], [15, 7.4], [30, 8.0], [60, 6.9], [90, 6.0], [120, 5.5], [180, 5.1], [240, 5.0]], line: true }, { name: 'Person with untreated Type 1 diabetes', points: [[0, 9.0], [15, 12.0], [30, 14.5], [60, 17.5], [90, 18.6], [120, 18.9], [180, 18.4], [240, 17.6]], line: true, dash: true }] }, h) : null;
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
  ruler: { label: 'Ruler drop: distance → reaction time', gen: () => { const d = rnd(8, 30, 1); const t = timeFromDistance(d); return { q: `A ruler was caught after falling ${d} cm. Use t = √(2d ÷ g), g = ${G} m/s², to calculate the reaction time in s (3 d.p.).`, a: +t.toFixed(3), tol: 0.0011, unit: 's', work: `d = ${d} cm = ${(d / 100).toFixed(3)} m; t = √(2 × ${(d / 100).toFixed(3)} ÷ ${G}) = ${t.toFixed(3)} s` }; } },
  mean: { label: 'Mean, excluding an anomaly', gen: () => { const v = [rnd(11, 19), rnd(11, 19), rnd(11, 19), rnd(11, 19)]; const anom = rnd(30, 38); const all = [...v.slice(0, 2), anom, ...v.slice(2)]; const m = v.reduce((a, b) => a + b) / 4; return { q: `Ruler-drop distances were ${all.join(', ')} cm. Identify the anomaly, then calculate the mean of the remaining results (1 d.p.).`, a: +m.toFixed(1), tol: 0.06, unit: 'cm', work: `${anom} cm is anomalous; (${v.join(' + ')}) ÷ 4 = ${m.toFixed(1)} cm` }; } },
  range: { label: 'Range and uncertainty', gen: () => { const v = [rnd(150, 260), rnd(150, 260), rnd(150, 260), rnd(150, 260)]; const r = Math.max(...v) - Math.min(...v); return { q: `Online reaction times were ${v.join(', ')} ms. The uncertainty is often given as ± half the range. Calculate it in ms.`, a: r / 2, tol: 0.51, unit: 'ms', work: `range = ${Math.max(...v)} − ${Math.min(...v)} = ${r} ms; ± ${r} ÷ 2 = ± ${r / 2} ms` }; } },
  percent: { label: 'Percentage change', gen: () => { const a = rnd(180, 260), b = rnd(160, 320); const p = (b - a) / a * 100; return { q: `Mean reaction time changed from ${a} ms to ${b} ms. Calculate the percentage change to 1 decimal place (use − for a decrease).`, a: +p.toFixed(1), tol: 0.06, unit: '%', work: `(${b} − ${a}) ÷ ${a} × 100 = ${p.toFixed(1)}%` }; } },
  rate: { label: 'Rate of change of blood glucose', gen: () => { const a = rnd(4.5, 5.5, 1), b = rnd(7.0, 9.5, 1), t = [15, 20, 30, 40][rnd(0, 3)]; const r = (b - a) / t; return { q: `Blood glucose rose from ${a} to ${b} mmol/dm³ in ${t} min. Calculate the mean rate of increase in mmol/dm³ per min (3 d.p.).`, a: +r.toFixed(3), tol: 0.0011, unit: 'mmol/dm³ per min', work: `(${b} − ${a}) ÷ ${t} = ${r.toFixed(3)} mmol/dm³ per min` }; } },
  speed: { label: 'Impulse speed', gen: () => { const d = rnd(0.5, 1.2, 2), ms = rnd(8, 25); const v = d / (ms / 1000); return { q: `An impulse travels ${d} m along a motor neurone in ${ms} ms. Calculate its speed in m/s (1 d.p.).`, a: +v.toFixed(1), tol: 0.06, unit: 'm/s', work: `${ms} ms = ${ms / 1000} s; speed = ${d} ÷ ${ms / 1000} = ${v.toFixed(1)} m/s` }; } },
  units: { label: 'Units: ms and s', gen: () => { const s2 = rnd(0.12, 0.45, 3); return { q: `Convert a reaction time of ${s2} s into milliseconds.`, a: Math.round(s2 * 1000), tol: 0.6, unit: 'ms', work: `1 s = 1000 ms, so ${s2} × 1000 = ${Math.round(s2 * 1000)} ms` }; } },
  standard: { label: 'Standard form', gen: () => { const um = rnd(2, 9) * 10 ** rnd(0, 1); const exp = um >= 10 ? -5 : -6; const man = um / (um >= 10 ? 10 : 1); return { q: `A neurone cell body is ${um} µm across. Write this in metres in standard form, a × 10^${exp} m. Enter a.`, a: +man.toFixed(2), tol: 0.006, unit: `× 10^${exp} m`, work: `1 µm = 10⁻⁶ m, so ${um} µm = ${um} × 10⁻⁶ m = ${man} × 10^${exp} m` }; } },
  graph: { label: 'Reading a hormone graph', gen: () => { const peak = rnd(12, 16), base = rnd(5, 15), top = rnd(60, 90); return { q: `On a fictional LH graph, LH is ${base} units on day ${peak - 3} and ${top} units on day ${peak}. Calculate how many times greater the day-${peak} value is (1 d.p.).`, a: +(top / base).toFixed(1), tol: 0.06, unit: '×', work: `${top} ÷ ${base} = ${(top / base).toFixed(1)} times` }; } },
  rearrange: { label: 'Rearranging t = √(2d/g) (HT)', ht: true, gen: () => { const ms = rnd(150, 260); const d = distanceFromTime(ms / 1000); return { q: `A person’s reaction time is ${ms} ms. Rearrange t = √(2d ÷ g) to calculate how far the ruler falls, in cm (1 d.p.). g = ${G} m/s².`, a: +d.toFixed(1), tol: 0.06, unit: 'cm', work: `d = g t² ÷ 2 = ${G} × ${(ms / 1000).toFixed(3)}² ÷ 2 = ${(d / 100).toFixed(4)} m = ${d.toFixed(1)} cm` }; } }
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
  return h('div', {}, h('p', {}, 'Practise the maths skills used in this topic: reaction-time calculations, means, ranges, percentage change, rates and graph reading. Each “New numbers” button generates a fresh question with a worked solution.'), wrap);
}
