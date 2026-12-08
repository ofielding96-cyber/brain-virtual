/** Field journal, badges, certificate, glossary, misconception checker and curriculum view. */
import { h, table, fmt, esc, announce } from '../ui/dom.js';
import { CHECKPOINTS, STOPS } from '../data/stops.js';
import { GLOSSARY } from '../data/glossary.js';
import { MISCONCEPTIONS } from '../data/misconceptions.js';
import { questionById } from '../data/questions.js';
import { SPEC, LEVELS, CROSS_EXPEDITION, REQUIRED_PRACTICALS } from '../data/curriculum.js';
import { questionCard } from './assessment.js';

export function journalView(app) {
  const st = app.state;
  const nameId = 'jn-name';
  const name = h('input', { id: nameId, type: 'text', value: st.name || '', maxlength: 60, autocomplete: 'off', oninput: e => { st.name = e.target.value; app.saveProgressSoon(); } });
  const visited = Object.keys(st.visited).length;
  const badges = h('ul', { class: 'badges' }, CHECKPOINTS.map(c => h('li', { class: st.badges[c.id] ? 'earned' : '' }, h('span', { class: 'bi', 'aria-hidden': 'true' }, c.icon), h('span', {}, h('strong', {}, c.badge), h('br'), st.badges[c.id] ? 'Earned ✓' : 'Not yet — complete the Checkpoint ' + c.n + ' challenge'))));
  const entries = h('div', { class: 'entries' });
  const draw = () => entries.replaceChildren(...(st.journal.length ? [...st.journal].reverse().map(e => h('article', { class: 'entry' }, h('h4', {}, e.title), h('p', { class: 'meta' }, `${new Date(e.time).toLocaleString()} · ${e.type}`), h('pre', {}, e.text),
    h('button', { class: 'btn ghost small', onclick: () => { st.journal.splice(st.journal.indexOf(e), 1); app.saveProgress(); draw(); announce('Entry deleted'); } }, 'Delete entry'))) : [h('p', { class: 'hint' }, 'No entries yet. Use “Add to journal” on points of interest, save investigations and simulator snapshots.')]));
  draw();
  const nb = Object.keys(st.badges).length;
  return h('div', { class: 'journal' },
    h('div', { class: 'ctrl' }, h('label', { for: nameId }, 'Explorer name (for your certificate; stored only on this device)'), name),
    table('Progress', ['Measure', 'Value'], [['Stops visited', `${visited} of ${STOPS.length}`], ['Points of interest inspected', String(Object.keys(st.hotspots).length)], ['Activities completed', String(Object.keys(st.labs).length)], ['Badges', `${nb} of 9`], ['Pathway', st.pathway], ['Exam questions answered', String(Object.keys(st.exam).length)]]),
    h('h3', {}, 'Badges'), badges,
    h('div', { class: 'row' },
      h('button', { class: 'btn primary', onclick: () => app.openLab('certificate') }, nb === 9 ? 'View certificate' : `Certificate (${nb}/9 badges)`),
      h('button', { class: 'btn', onclick: () => printJournal(app) }, 'Print journal'),
      h('button', { class: 'btn', onclick: () => download('neural-expedition-journal.txt', journalText(app), 'text/plain') }, 'Export journal (text)'),
      h('button', { class: 'btn ghost', onclick: () => download('neural-expedition-progress.json', JSON.stringify(st, null, 1), 'application/json') }, 'Export progress (JSON)'),
      importButton(app)),
    h('h3', {}, 'Journal entries'), entries);
}
function importButton(app) {
  const inp = h('input', { type: 'file', accept: 'application/json', id: 'imp', class: 'sr-only', onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const d = JSON.parse(await f.text()); if (d.version !== 1 || typeof d.visited !== 'object') throw new Error('Not a Neural Expedition progress file'); Object.assign(app.state, d); app.saveProgress(); announce('Progress imported'); app.openLab('journal'); }
    catch (err) { alert('Could not import: ' + err.message); }
  } });
  return h('span', {}, inp, h('label', { for: 'imp', class: 'btn ghost', tabindex: '0', onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } } }, 'Import progress'));
}
export function journalText(app) {
  const st = app.state;
  return [`NEURAL EXPEDITION — FIELD JOURNAL`, `Explorer: ${st.name || '(unnamed)'}`, `Exported: ${new Date().toLocaleString()}`, `Badges: ${CHECKPOINTS.filter(c => st.badges[c.id]).map(c => c.badge).join(', ') || 'none yet'}`, '',
    ...st.journal.map(e => `## ${e.title}\n${new Date(e.time).toLocaleString()} (${e.type})\n${e.text}\n`)].join('\n');
}
function download(name, text, type) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function printJournal(app) {
  const area = document.getElementById('print-area');
  area.innerHTML = `<h1>Neural Expedition — Field Journal</h1><p>Explorer: ${esc(app.state.name || '')}</p>` + app.state.journal.map(e => `<h2>${esc(e.title)}</h2><p><em>${esc(new Date(e.time).toLocaleString())}</em></p><pre>${esc(e.text)}</pre>`).join('');
  document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500);
}
export function certificateView(app) {
  const st = app.state; const nb = Object.keys(st.badges).length; const done = nb === 9;
  const cert = h('div', { class: 'certificate' + (done ? '' : ' draft') },
    h('p', { class: 'series' }, 'Biology Expeditions · Expedition 8'), h('h3', {}, done ? 'Certificate of Expedition' : 'Expedition progress record'),
    h('p', {}, 'This certifies that'), h('p', { class: 'cname' }, st.name || 'Explorer'),
    h('p', {}, done ? 'has completed Neural Expedition: The Body’s Control Centre, earning all nine expedition badges.' : `has earned ${nb} of 9 badges on Neural Expedition: The Body’s Control Centre.`),
    h('ul', { class: 'badges mini' }, CHECKPOINTS.map(c => h('li', { class: st.badges[c.id] ? 'earned' : '' }, h('span', { 'aria-hidden': 'true' }, c.icon), ' ', c.badge, st.badges[c.id] ? ' ✓' : ' —'))),
    h('p', { class: 'meta' }, `Pathway: ${st.pathway} · ${new Date().toLocaleDateString()}`));
  return h('div', {}, cert, h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: () => { const area = document.getElementById('print-area'); area.replaceChildren(cert.cloneNode(true)); document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); } }, 'Print certificate')),
    done ? null : h('p', { class: 'hint' }, 'Earn each badge by scoring 60% or more in the checkpoint challenge (available on each checkpoint’s stops).'));
}
export function glossaryView(app) {
  const q = h('input', { type: 'search', id: 'gl-q', placeholder: 'Search terms…', autocomplete: 'off' });
  const list = h('dl', { class: 'glossary' });
  const draw = () => { const f = q.value.toLowerCase(); list.replaceChildren(...Object.entries(GLOSSARY).filter(([, g]) => !f || g.word.toLowerCase().includes(f) || g.def.toLowerCase().includes(f)).sort((a, b) => a[1].word.localeCompare(b[1].word)).flatMap(([k, g]) => [h('dt', { id: 'g-' + k }, g.word, app.settings.syllables ? h('span', { class: 'syl' }, ` (${g.syl})`) : null, h('button', { class: 'icon-btn say', 'aria-label': 'Say ' + g.word, onclick: () => app.say(g.word + '. ' + g.def) }, '🔊')), h('dd', {}, g.def, g.root ? h('span', { class: 'root' }, ' Word root: ' + g.root + '.') : null)])); };
  q.addEventListener('input', draw); draw();
  return h('div', {}, h('label', { for: 'gl-q', class: 'sr-only' }, 'Search glossary'), q, list);
}
export function misconceptionView(app) {
  const wrap = h('div', { class: 'miscon' });
  MISCONCEPTIONS.forEach((m, i) => {
    const fb = h('div', { class: 'feedback', 'aria-live': 'polite' }); const nm = 'mc' + i;
    const seen = new Set();
    const links = m.links.filter(l => { const s = STOPS.find(x => x.id === l) || STOPS.find(x => (x.hotspots || []).some(hs => hs.id === l)); const k = s ? s.id : l; if (seen.has(k)) return false; seen.add(k); return true; }).map(l => { const s = STOPS.find(x => x.id === l) || STOPS.find(x => (x.hotspots || []).some(hs => hs.id === l)); const qq = questionById(l); if (s) return h('button', { class: 'btn ghost small', onclick: () => app.goto(s.id) }, 'Visit: ' + s.title); if (qq?.question) return h('button', { class: 'btn ghost small', onclick: () => app.openQuestion(qq.id) }, 'Practise question'); if (app.hasLab(l)) return h('button', { class: 'btn ghost small', onclick: () => app.openLab(l) }, 'Activity: ' + app.labTitle(l)); return null; }).filter(Boolean);
    wrap.append(h('div', { class: 'card' }, h('p', {}, h('strong', {}, `${m.id}. `), `“${m.wrong}”`),
      h('div', { class: 'row', role: 'group', 'aria-label': 'Is this statement true or false?' },
        h('button', { class: 'btn small', onclick: () => { fb.dataset.mark = 'bad'; fb.textContent = '✗ This is a common misconception. ' + m.right; } }, 'True'),
        h('button', { class: 'btn small', onclick: () => { fb.dataset.mark = 'ok'; fb.textContent = '✓ Correct — it is false. ' + m.right; app.state.misconceptions = { ...(app.state.misconceptions || {}), [m.id]: true }; app.saveProgressSoon(); } }, 'False')), fb, h('div', { class: 'row' }, links)));
  });
  return h('div', {}, h('p', {}, `Each statement below is a common misconception (${MISCONCEPTIONS.length} in the register). Decide whether it is true or false, then follow the links to the stops, activities and questions that address it.`), wrap);
}
export function curriculumView(app) {
  const sel = h('select', { id: 'cur-ref' }, h('option', { value: '' }, 'All specification points'), SPEC.map(s => h('option', { value: s.ref }, `${s.ref} ${s.title}`)));
  const out = h('div', {});
  const draw = () => {
    const ref = sel.value;
    const specs = ref ? SPEC.filter(s => s.ref === ref) : SPEC;
    out.replaceChildren(...specs.map(s => {
      const stops = STOPS.filter(st => (st.spec || []).includes(s.ref) || (st.hotspots || []).some(hs => (hs.spec || []).includes(s.ref)));
      return h('section', { class: 'spec' }, h('h4', {}, `${s.ref} ${s.title} `, h('span', { class: 'tag' + (s.tier === 'HT' ? ' ht' : '') }, s.tier === 'HT' ? 'Higher Tier' : s.tier === 'mixed' ? 'Both tiers + HT points' : 'Both tiers'), s.separate ? h('span', { class: 'tag sep' }, 'Biology only') : null),
        h('ul', {}, s.points.map(p => h('li', {}, p))),
        stops.length ? h('div', { class: 'row' }, stops.map(st => h('button', { class: 'btn ghost small', onclick: () => app.goto(st.id) }, `${st.cp.slice(2)}. ${st.title}`, st.level !== 'core' ? ` (${LEVELS[st.level].short})` : ''))) : h('p', { class: 'hint' }, 'Covered in activities and questions.'));
    }), h('h3', {}, 'Required practicals'), h('ul', {}, REQUIRED_PRACTICALS.map(r => h('li', {}, h('button', { class: 'btn ghost small', onclick: () => app.openLab(r.id) }, `RP${r.n}: ${r.title}`)))),
      h('h3', {}, 'Classification key'), table('Activity classification', ['Label', 'Meaning'], Object.values(LEVELS).map(l => [l.label, l.desc]).concat([['Biology only', 'Separate Biology (8461) content; not in Combined Science. Recorded independently of tier.']])),
      h('h3', {}, 'Across the Biology Expeditions series'), table('Cross-expedition links', ['Topic', 'Main home', 'In this expedition'], CROSS_EXPEDITION.map(c => [c.topic, c.home, c.here])));
    if (ref) app.highlightSpec?.(ref); else app.highlightSpec?.(null);
  };
  sel.addEventListener('change', draw); draw();
  return h('div', {}, h('div', { class: 'ctrl' }, h('label', { for: 'cur-ref' }, 'Filter by AQA 8461 specification point'), sel), out);
}
export function questionView(id, app) {
  const q = questionById(id);
  return q ? questionCard(q, { onAnswer: ok => { app.state.exam[id] = ok; app.saveProgress(); } }) : h('p', {}, 'Question not found.');
}
