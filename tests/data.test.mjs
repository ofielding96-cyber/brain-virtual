/** Content integrity: stops, hotspots, anchors, missions, misconceptions and question links (node tests/data.test.mjs). */
import fs from 'node:fs';
import { STOPS, CHECKPOINTS, MISSIONS, stopsFor } from '../js/data/stops.js';
const src = f => fs.readFileSync(new URL('../js/scenes/' + f + '.js', import.meta.url), 'utf8');
const ENV_FILE = { body: 'body', neurones: 'neurones', synapse: 'synapse', reflex: 'reflex', reaction: 'reaction', brain: 'brain', eye: 'eye', bloodstream: 'bloodstream', glucose: 'glucose', skin: 'skin', reproduction: 'reproduction', contraception: 'contraception', ivf: 'ivf' };
function anchorsOf(env) {
  const s = src(ENV_FILE[env]); const names = re => new Set([...re.matchAll(/[{ ,]([a-zA-Z0-9]+): /g)].map(m => m[1]));
  // scenes either inline their anchors (anchors: anchors({...})) or keep the positions in a const COR = {...} map
  if (s.includes('const COR = {')) { const a = s.slice(s.indexOf('const COR = {')); return names(a.slice(12, a.indexOf('};'))); }
  const a = s.slice(s.indexOf('anchors: anchors(')); return names(a.slice(0, a.indexOf('}),') + 2));
}
function viewsOf(env) { const s = src(ENV_FILE[env]); const a = s.slice(s.indexOf('views: {')); return new Set([...a.slice(0, a.indexOf('anchors:')).matchAll(/([a-zA-Z0-9]+): \{ pos/g)].map(m => m[1])); }
let fail = 0, n = 0; const err = m => { fail++; console.log('✗', m); };
const hs = STOPS.flatMap(s => (s.hotspots || []).map(h => ({ ...h, stop: s })));
for (const s of STOPS) {
  n++;
  if (!ENV_FILE[s.env]) err(`${s.id}: unknown env ${s.env}`);
  else { if (!viewsOf(s.env).has(s.view)) err(`${s.id}: view ${s.view} not in ${s.env}`); const A = anchorsOf(s.env); for (const h of s.hotspots || []) if (!A.has(h.anchor)) err(`${h.id}: anchor ${h.anchor} not in ${s.env}`); }
  if (!CHECKPOINTS.find(c => c.id === s.cp)) err(`${s.id}: cp`);
  if (!s.text?.gcse || !s.text?.ks3) err(`${s.id}: text`);
}
const ids = new Set(); for (const x of [...STOPS, ...hs]) { if (ids.has(x.id)) err('duplicate id ' + x.id); ids.add(x.id); }
for (const [m, list] of Object.entries(MISSIONS)) for (const id of list) if (!STOPS.find(s => s.id === id)) err(`mission ${m}: ${id}`);
for (const k of ['nervous', 'neurones', 'synapses', 'reflexes', 'brain', 'eye', 'endocrine', 'glucose', 'temperature', 'feedback', 'reproduction', 'fertility']) if (!MISSIONS[k]) err('missing mission ' + k);
for (const h of hs) if (h.check && !(h.check.answer >= 0 && h.check.answer < h.check.options.length)) err(h.id + ' check answer');
console.log(`stops ${STOPS.length}, hotspots ${hs.length}, checks ${hs.filter(h => h.check).length}; express ${stopsFor({ length: 'express', pathway: 'higher' }).length}, core ${stopsFor({ length: 'core', pathway: 'higher' }).length}, full ${stopsFor({ length: 'full', pathway: 'advanced' }).length}`);
// Glossary, misconceptions and questions
const { GLOSSARY } = await import('../js/data/glossary.js');
const { MISCONCEPTIONS } = await import('../js/data/misconceptions.js');
const { QUESTIONS, EXTENDED, aoSummary } = await import('../js/data/questions.js');
for (const s of STOPS) for (const t of s.terms || []) if (!GLOSSARY[t]) err(`${s.id}: glossary term ${t}`);
for (const [k, g] of Object.entries(GLOSSARY)) if (!g.word || !g.syl || !g.def) err('glossary ' + k);
const labIds = new Set(STOPS.flatMap(s => [s.lab, ...(s.labs || []), ...(s.hotspots || []).map(h => h.lab)]).filter(Boolean));
let LAB_REGISTRY = null; LAB_REGISTRY = (await import('../js/labs/index.js')).LAB_IDS;
if (LAB_REGISTRY) for (const l of labIds) if (!LAB_REGISTRY.includes(l)) err('lab not registered: ' + l);
const qIds = new Set([...QUESTIONS, ...EXTENDED].map(q => q.id));
if (qIds.size !== QUESTIONS.length + EXTENDED.length) err('duplicate question id');
if (MISCONCEPTIONS.length !== 31) err('misconceptions: ' + MISCONCEPTIONS.length);
const mIds = new Set(MISCONCEPTIONS.map(m => m.id));
for (const m of MISCONCEPTIONS) for (const l of m.links) if (!ids.has(l) && !qIds.has(l) && !LAB_REGISTRY.includes(l)) err(`${m.id}: link ${l}`);
for (const s of STOPS) for (const x of [s, ...(s.hotspots || [])]) for (const m of x.misconceptions || []) if (!mIds.has(m)) err(`${x.id}: misconception ${m}`);
for (const q of QUESTIONS) { for (const m of q.misconceptions || []) if (!mIds.has(m)) err(`${q.id}: misconception ${m}`); if (q.type === 'mcq' && !(q.answer >= 0 && q.answer < q.options.length)) err(q.id + ' answer'); }
for (const id of ['er-reflex', 'er-synapse', 'er-accommodation', 'er-glucose', 'er-temperature', 'er-cycle', 'er-reaction-eval']) if (!qIds.has(id)) err('missing extended ' + id);
for (const e of EXTENDED) if (!e.levels?.length || !e.model || !e.indicative?.length) err(e.id + ' incomplete');
const used = new Set(STOPS.flatMap(s => s.terms || [])); const unusedM = [...mIds].filter(m => !STOPS.some(s => [s, ...(s.hotspots || [])].some(x => (x.misconceptions || []).includes(m))));
const ao = aoSummary(); const tot = ao.AO1 + ao.AO2 + ao.AO3;
console.log(`glossary ${Object.keys(GLOSSARY).length} (${used.size} used), misconceptions ${MISCONCEPTIONS.length} (${unusedM.length ? 'not on a stop: ' + unusedM.join(',') : 'all on stops'}), questions ${QUESTIONS.length} + extended ${EXTENDED.length}; AO ${['AO1', 'AO2', 'AO3'].map(k => k + ' ' + Math.round(100 * ao[k] / tot) + '%').join(' / ')}`);
for (const cp of CHECKPOINTS) if (QUESTIONS.filter(q => q.cp === cp.id && q.tier !== 'H').length < 5) err(cp.id + ': <5 foundation questions');
const extra = globalThis.__extraChecks; if (extra) fail += await extra({ STOPS, hs, ids, err });
console.log(fail ? `${fail} problems` : 'data OK'); if (fail) process.exit(1);
