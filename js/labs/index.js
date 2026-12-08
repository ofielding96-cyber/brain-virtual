/** Registry of every lab / panel id referenced by stops, hotspots, misconceptions and URLs. */
import { h } from '../ui/dom.js';
import { ACTIVITIES } from './activities.js';
import { SIMULATORS } from './simulators.js';
import { INVESTIGATIONS, openInvestigation } from './investigations.js';
import { examPractice, mathsPractice, checkpointChallenge, extendedResponse } from './assessment.js';
import { journalView, certificateView, glossaryView, misconceptionView, curriculumView, questionView } from './journal.js';
import { CHECKPOINTS } from '../data/stops.js';
import { EXTENDED, questionById } from '../data/questions.js';

export const LABS = {};
for (const [id, a] of Object.entries(ACTIVITIES)) LABS[id] = { ...a, kind: 'activity' };
for (const [id, a] of Object.entries(SIMULATORS)) LABS[id] = { ...a, kind: 'simulator', wide: true };
for (const [id, inv] of Object.entries(INVESTIGATIONS)) LABS[id] = { title: inv.title, spec: inv.spec, kind: 'investigation', wide: true, level: inv.levelTag === 'Higher Tier' ? 'higher' : undefined, render: app => openInvestigation(id, app) };
Object.assign(LABS, {
  exam: { title: 'Exam practice', kind: 'assessment', wide: true, render: examPractice },
  maths: { title: 'Maths skills practice', kind: 'assessment', render: mathsPractice },
  journal: { title: 'Field journal', kind: 'tool', wide: true, render: journalView },
  certificate: { title: 'Certificate', kind: 'tool', render: certificateView },
  glossary: { title: 'Glossary', kind: 'tool', render: glossaryView },
  misconceptions: { title: 'Misconception checker', kind: 'tool', wide: true, render: misconceptionView },
  curriculum: { title: 'Curriculum filter: AQA GCSE Biology 8461', kind: 'tool', wide: true, render: curriculumView },
  practicals: { title: 'Investigations', kind: 'tool', render: app => h('div', {}, h('p', {}, 'Six full investigations, including Required Practical 7: objective, prediction, variables, method, experiment, results, calculations, graph, conclusion, evaluation and feedback. Each saves to your field journal.'),
    h('ul', { class: 'lab-list' }, Object.entries(INVESTIGATIONS).filter(([, v]) => v.levelTag !== 'Higher Tier' || app.pathway === 'higher' || app.pathway === 'advanced').filter(([, v]) => !v.sep || app.state.sepScience !== false).map(([k, v]) => h('li', {}, h('button', { class: 'btn ghost', onclick: () => app.openLab(k) }, v.title, app.state.labs[k] ? ' ✓' : ''))))) }
});
export function resolveLab(id) {
  if (LABS[id]) return LABS[id];
  const [kind, arg] = id.split(':');
  if (kind === 'challenge') { const cp = CHECKPOINTS.find(c => c.id === arg); if (cp) return { title: `Checkpoint ${cp.n} challenge: ${cp.title}`, kind: 'assessment', render: app => checkpointChallenge(arg, app) }; }
  if (kind === 'er') { const e = EXTENDED.find(x => x.id === arg); if (e) return { title: 'Extended response: ' + e.title, kind: 'assessment', wide: true, render: app => extendedResponse(arg, app) }; }
  if (kind === 'q') { const q = questionById(arg); if (q) return { title: 'Practice question', kind: 'assessment', render: app => questionView(arg, app) }; }
  return null;
}

export const LAB_IDS = Object.keys(LABS);
