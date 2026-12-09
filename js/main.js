/**
 * Neural Expedition — application shell.
 * Route and stops, 3-D environment lifecycle, hotspots, panels, labs, persistence, accessibility settings,
 * read-aloud, URL parameters and the ONE shared body simulation that drives the glucose and skin scenes,
 * the simulators and their graphs.
 * Structure reused from Botanical Expedition (Biology Expeditions #7); controls, simulation wiring and
 * intro are new for this expedition.
 */
import { Engine, webglAvailable, THREE } from './core/engine.js';
import { ENVIRONMENTS, loadEnvironment } from './scenes/index.js';
import { PARTICLE_KEY } from './scenes/common.js';
import { STOPS, CHECKPOINTS, SCALES, SCALE_LABELS, MISSIONS, stopsFor, levelVisible } from './data/stops.js';
import { GLOSSARY } from './data/glossary.js';
import { MISCONCEPTIONS } from './data/misconceptions.js';
import { LEVELS } from './data/curriculum.js';
import { CONTRACEPTION, METHOD_GROUPS, METHOD_VIEW, effText } from './data/reproduction.js';
import { t, setLang } from './data/strings.js';
import { load, save, clearAll, DEFAULT_PROGRESS, DEFAULT_SETTINGS } from './ui/store.js';
import { h, $, $$, dialog, announce, slider, select, checkbox, topDialog, fmt } from './ui/dom.js';
import { resolveLab } from './labs/index.js';
import { createRunner, PRESETS } from './sim/runner.js';
import { describeBody } from './sim/body.js';
import { timeFromDistance } from './sim/ruler.js';
import { LabelManager } from './ui/labels.js';

const params = new URLSearchParams(location.search);
setLang(params.get('lang') || 'en');
const state = load('progress', DEFAULT_PROGRESS);
const settings = load('settings', DEFAULT_SETTINGS);
if (settings.reducedMotion == null) settings.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PATHWAYS = ['ks3', 'foundation', 'higher', 'advanced'], LENGTHS = ['express', 'core', 'full'], MODES = ['guided', 'free'];
const missionId = params.get('mission')?.toLowerCase();
const session = {
  pathway: PATHWAYS.includes(params.get('pathway')) ? params.get('pathway') : null,
  length: LENGTHS.includes(params.get('length')) ? params.get('length') : null,
  mode: MODES.includes(params.get('mode')) ? params.get('mode') : null,
  mission: MISSIONS[missionId] ? missionId : null
};
const quality = params.get('quality') === 'low' || settings.lowGraphics ? 'low' : 'high';
const hasGL = params.get('nogl') !== '1' && webglAvailable();

/* ────────────────────────────── the shared body simulation */
const body = createRunner({ rate: 10 });
let driveAcc = 0;
body.subscribe(() => { const n = performance.now(); if (n - driveAcc > 200) { driveAcc = n; driveEnv(); } });

/* ────────────────────────────── app object (API shared with labs) */
let engine = null, env = null, envId = null, route = [], current = null, overrides = new Set(), markerEls = [], speaking = false, saveTimer = null, labels = null;
const app = {
  state, settings, body,
  get pathway() { return session.pathway || state.pathway; },
  get length() { return session.length || state.length; },
  get mode() { return session.mode || state.mode; },
  get reducedMotion() { return !!settings.reducedMotion; },
  get env() { return env; }, get envId() { return envId; },
  saveProgress() { save('progress', state); },
  saveProgressSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(() => save('progress', state), 400); },
  addJournal(entry) { state.journal.push({ time: Date.now(), ...entry }); app.saveProgress(); announce(t('added')); },
  completeLab(id) { if (!state.labs[id]) { state.labs[id] = Date.now(); app.saveProgress(); } },
  awardBadge(cp) {
    if (state.badges[cp]) return;
    state.badges[cp] = Date.now(); const c = CHECKPOINTS.find(x => x.id === cp);
    state.journal.push({ time: Date.now(), type: 'badge', title: `Badge earned: ${c.badge}`, text: `${c.icon} Checkpoint ${c.n}: ${c.title}` });
    app.saveProgress(); renderCpNav(); announce(`Badge earned: ${c.badge}`);
  },
  hasLab: id => !!resolveLab(id), labTitle: id => resolveLab(id)?.title || id,
  openLab, goto, openQuestion: id => openLab('q:' + id),
  setEnvOption(k, v) { if (!env?.setOption) return; overrides.add(k); env.setOption(k, v); },
  /** Labs push state into a scene, but only if that scene is the one on screen. */
  envSet(name, opts) { if (envId !== name || !env?.setOption) return false; if (name === 'skin' && 'preset' in opts) skinFollow = false; for (const [k, v] of Object.entries(opts)) { overrides.add(k); env.setOption(k, v); } return true; },
  envGet(name, key) { return envId === name ? env?.getState?.()[key] : undefined; },
  focusAnchor, gotoEnv: async id => { await showEnvironment(id, null); },
  say, highlightSpec
};
window.__app = app;

/* ────────────────────────────── settings */
function applySettings() {
  const b = document.body.classList;
  b.toggle('reduce-motion', !!settings.reducedMotion); b.toggle('high-contrast', !!settings.highContrast);
  b.toggle('large-text', !!settings.largeText); b.toggle('dyslexia', !!settings.dyslexia); b.toggle('no-labels', !settings.labels);
  if (engine) engine.reducedMotion = !!settings.reducedMotion;
  env?.setOption?.('labels', !!settings.labels);
  if (labels) { labels.setEnabled(!!settings.labels); requestAnimationFrame(() => labels.measure()); }
  const lt = document.getElementById('btn-labels'); if (lt) { lt.setAttribute('aria-pressed', settings.labels ? 'true' : 'false'); lt.querySelector('.tl').textContent = settings.labels ? 'Labels on' : 'Labels off'; }
  save('settings', settings);
}
applySettings();

function settingsDialog() {
  const rows = [
    checkbox({ label: t('settingsReduced'), checked: settings.reducedMotion, onChange: v => { settings.reducedMotion = v; applySettings(); } }),
    checkbox({ label: t('settingsContrast'), checked: settings.highContrast, onChange: v => { settings.highContrast = v; applySettings(); } }),
    checkbox({ label: t('settingsLarge'), checked: settings.largeText, onChange: v => { settings.largeText = v; applySettings(); engine?.resize(); } }),
    checkbox({ label: t('settingsDyslexia'), checked: settings.dyslexia, onChange: v => { settings.dyslexia = v; applySettings(); } }),
    checkbox({ label: t('settingsLabels'), checked: settings.labels, onChange: v => { settings.labels = v; applySettings(); } }),
    checkbox({ label: t('settingsSyllables'), checked: settings.syllables, onChange: v => { settings.syllables = v; applySettings(); } }),
    slider({ label: t('settingsRate'), min: 0.6, max: 1.4, step: 0.1, value: settings.rate, format: v => v.toFixed(1) + '×', onInput: v => { settings.rate = v; applySettings(); } }),
    checkbox({ label: t('settingsLow'), checked: quality === 'low', onChange: v => { settings.lowGraphics = v; applySettings(); const u = new URL(location.href); u.searchParams.delete('quality'); if (v) u.searchParams.set('quality', 'low'); location.href = u.toString(); } })
  ];
  const pw = select({ label: t('pathway'), value: app.pathway, options: PATHWAYS.map(p => [p, t('pathway_' + p)]), onChange: v => { if (session.pathway) session.pathway = v; else state.pathway = v; app.saveProgress(); buildRoute(); if (current?.env === 'body') env?.setOption?.('pathway', app.pathway); if (current) renderPanel(current); renderCpNav(); } });
  const reset = h('button', { class: 'btn ghost', onclick: () => { if (confirm(t('resetConfirm'))) { clearAll(); location.href = location.pathname; } } }, t('reset'));
  dialog({ title: t('settings'), content: h('div', {}, h('h3', {}, 'Display and reading'), ...rows, h('h3', {}, 'Learning'), pw,
    h('p', { class: 'hint' }, `Graphics: ${quality === 'low' ? 'low' : 'standard'} quality${hasGL ? '' : ' (3D unavailable — text mode)'}. Speech: ${'speechSynthesis' in window ? 'available' : 'not available in this browser'}. Nothing in this expedition flashes.`), reset) });
}

/* ────────────────────────────── route */
function buildRoute() {
  // missions are complete teaching sequences: never filtered by pathway level or by saved progress
  if (session.mission) route = MISSIONS[session.mission].map(id => STOPS.find(s => s.id === id)).filter(Boolean);
  else route = stopsFor({ length: app.length, pathway: app.pathway });
}
const stopById = id => STOPS.find(s => s.id === id);
function routeIndex(s) { return route.findIndex(r => r.id === s?.id); }

/* ────────────────────────────── 3D */
const SCALE_STEP = { organism: 1, organ: 5, tissue: 500, cell: 5000, organelle: 50000, molecule: 5e7 };
async function showEnvironment(id, stop) {
  if (!hasGL) { envId = id; updateHud(id, stop); return; }
  if (envId !== id) {
    const fromScale = envId ? (current && stopById(current)?.scale) || ENVIRONMENTS[envId].scale : null;
    const toScale = stop?.scale || ENVIRONMENTS[id].scale;
    if (fromScale && fromScale !== toScale) playTransition(fromScale, toScale);
    $('#loading').hidden = false;
    try {
      const builder = await loadEnvironment(id);
      const entry = e => { const v = e.views[stop?.view] || e.views.overview; if (!v) return null; if (settings.reducedMotion) return v;
        const p = v.pos.map((c, i) => v.target[i] + (c - v.target[i]) * 1.3); const d = Math.hypot(...p.map((c, i) => c - v.target[i]));
        const k = e.maxDistance && d > e.maxDistance ? e.maxDistance / d : 1; return { ...v, pos: p.map((c, i) => v.target[i] + (c - v.target[i]) * k) }; };
      const built = await engine.setEnvironment(id, builder, {}, { entry });
      if (engine.envId !== id) return;
      env = built; envId = id; overrides = new Set(); legend(env); labels?.setScene(env.group);
      env.setOption?.('labels', !!settings.labels);
    } catch (e) {
      console.error(e); $('#loading').textContent = 'This environment could not be loaded. The text and activities still work.'; return;
    }
    $('#loading').hidden = true;
  }
  updateHud(id, stop);
}
function playTransition(from, to) {
  const el = $('#transition'); const fi = SCALES.indexOf(from), ti = SCALES.indexOf(to);
  const ratio = SCALE_STEP[to] / SCALE_STEP[from];
  el.querySelector('.from').textContent = SCALE_LABELS[from]; el.querySelector('.to').textContent = SCALE_LABELS[to];
  el.querySelector('.arr').textContent = ti > fi ? '→ zoom in' : '→ zoom out';
  el.querySelector('.mag').textContent = ratio >= 1 ? `about ×${fmtBig(ratio)}` : `about ÷${fmtBig(1 / ratio)}`;
  el.classList.add('on'); setTimeout(() => el.classList.remove('on'), settings.reducedMotion ? 900 : 1500);
  announce(`Changing scale: ${SCALE_LABELS[from]} to ${SCALE_LABELS[to]}`);
}
const fmtBig = x => x >= 1e6 ? (x / 1e6).toFixed(0) + ' million' : x >= 1000 ? Math.round(x).toLocaleString() : Math.round(x).toString();
function updateHud(id, stop) {
  const E = ENVIRONMENTS[id];
  $('#env-title').textContent = E.title;
  const sc = stop?.scale || E.scale;
  const btnScale = $('#btn-scale'); if (btnScale) btnScale.querySelector('.tl').textContent = 'Scale: ' + SCALE_LABELS[sc];
  $('#ladder').replaceChildren(...SCALES.map(s => {
    const target = s === sc ? null : scaleTarget(s, stop);
    return h('li', { class: s === sc ? 'on' : '' }, h('button', { 'aria-current': s === sc ? 'true' : null, disabled: s !== sc && !target ? true : null, title: target ? 'Go to: ' + target.title : s === sc ? 'Current scale' : 'No stop at this scale on your route',
      onclick: () => { closeScaleMenu(); if (target) goto(target.id); } }, SCALE_LABELS[s]));
  }));
  const sb = $('#scalebar'); sb.querySelector('.lab').textContent = E.scaleBar + ' (approx.)';
  if (env && engine) {
    const cam = engine.camera, dist = cam.position.distanceTo(engine.controls.target);
    const px = E.scaleUnits / (2 * dist * Math.tan(cam.fov * Math.PI / 360)) * engine.container.clientHeight;
    sb.querySelector('.bar').style.width = Math.max(14, Math.min(260, px)) + 'px';
  }
  const alt = $('#view-alt'); if (alt && stop) alt.textContent = `3D view: ${E.title}. ${stop.title}. Points of interest: ${visibleHotspots(stop).map(x => x.title).join('; ') || 'none'}. The text panel describes everything shown.`;
}
/** Nearest stop at a given scale: same checkpoint first, then anywhere on the route. */
function scaleTarget(scale, stop) {
  const pool = route.length ? route : STOPS; const i = Math.max(0, pool.findIndex(s => s.id === stop?.id));
  const cands = pool.filter(s => s.scale === scale); if (!cands.length) return null;
  const same = cands.filter(s => s.cp === stop?.cp); const list = same.length ? same : cands;
  return list.reduce((a, b) => Math.abs(pool.indexOf(b) - i) < Math.abs(pool.indexOf(a) - i) ? b : a);
}
function closeScaleMenu() { const l = $('#ladder'), b = $('#btn-scale'); if (!l || l.hidden) return; l.hidden = true; b?.setAttribute('aria-expanded', 'false'); }
function toggleScaleMenu() { const l = $('#ladder'), b = $('#btn-scale'); l.hidden = !l.hidden; b.setAttribute('aria-expanded', l.hidden ? 'false' : 'true'); if (!l.hidden) l.querySelector('button:not([disabled])')?.focus(); }
function applyStopOptions(stop) {
  if (env?.setOption && stop.env === 'body') { env.setOption('pathway', app.pathway); env.setOption('focus', stop.options?.focus ?? 'all'); }
  if (!env?.setOption || !stop.options) return;
  for (const [k, v] of Object.entries(stop.options)) env.setOption(k, k === 'playing' && settings.reducedMotion ? false : v);
  if (settings.reducedMotion && ['glucose', 'skin', 'bloodstream', 'eye'].includes(stop.env)) env.setOption('settle', 1);
}
/** Is this stop linked to the shared body simulation? (glucose stops without fixed values, or a bodySim control) */
const follows = stop => !!stop && (stop.controls?.includes('bodySim') || (stop.env === 'glucose' && !Object.keys(stop.options || {}).length));
let skinFollow = false;
function driveEnv() {
  if (!env?.setOption) return;
  const stop = stopById(current); const s = body.s;
  const fixed = new Set([...(follows(stop) ? [] : Object.keys(stop?.options || {})), ...overrides]);
  let map = null;
  if (envId === 'glucose' && follows(stop)) map = { glucose: s.glucose, insulin: s.insulin, glucagon: app.pathway === 'ks3' || app.pathway === 'foundation' ? 0.25 : s.glucagon, glycogenLiver: s.glycogenLiver, glycogenMuscle: s.glycogenMuscle, gut: s.stomach + s.gut, diabetes: body.inputs.diabetes };
  if (envId === 'skin' && skinFollow) map = { dilation: (s.dilation + 1) / 2, sweat: Math.min(1, s.sweat / 2), shiver: Math.min(1, s.shiver), coreTemp: +s.temp.toFixed(1), skinTemp: +Math.max(20, Math.min(36.5, 33 + (body.inputs.ambient - 21) * 0.25 + s.dilation * 1.5)).toFixed(1) };
  if (!map) return;
  for (const [k, v] of Object.entries(map)) if (!fixed.has(k)) env.setOption(k, v);
}
function focusAnchor(name) {
  if (!env || !engine) return;
  const a = env.anchors?.[name]; if (!a) return;
  const cam = engine.camera, tgt = engine.controls.target;
  const dir = cam.position.clone().sub(tgt); const d = dir.length(); dir.normalize();
  const nd = Math.max(engine.controls.minDistance * 1.5, d * 0.6);
  engine.flyTo({ pos: a.clone().add(dir.multiplyScalar(nd)).toArray(), target: a.toArray(), fov: cam.fov }, settings.reducedMotion ? 0 : 1.2);
}

/* ────────────────────────────── markers and labels */
/** Rectangles (relative to the 3-D view) that labels must keep clear of: every HUD element that is showing. */
function getHudRects() {
  const view = $('.view'); if (!view) return []; const vr = view.getBoundingClientRect();
  return [...view.querySelectorAll('.hud > *, #loading, #cinematic')].filter(e => !e.hidden && e.offsetParent !== null).map(e => {
    const r = e.getBoundingClientRect(); return { x: r.left - vr.left, y: r.top - vr.top, w: r.width, h: r.height, hud: true };
  }).filter(r => r.w > 0 && r.h > 0);
}
function visibleHotspots(stop) { return (stop.hotspots || []).filter(hs => session.mission || (hs.level || 'core') === (stop.level || 'core') || levelVisible(hs.level, app.pathway)); }
function buildMarkers(stop) {
  const layer = $('#markers'); layer.replaceChildren(); markerEls = [];
  if (!env) return;
  const hsl = [];
  visibleHotspots(stop).forEach((hs, i) => {
    const anchor = env.anchors?.[hs.anchor]; if (!anchor) return;
    const open = () => openHotspot(stop, hs, true);
    const b = h('button', { class: 'marker' + (state.hotspots[hs.id] ? ' seen' : ''), 'aria-label': `Point of interest ${i + 1}: ${hs.title}`, tabindex: '-1', onclick: open },
      h('span', { class: 'dot ' + hs.level, 'aria-hidden': 'true' }, i + 1));
    const lbl = h('span', { class: 'lbl hs-lbl', 'aria-hidden': 'true', onclick: open }, hs.title);
    layer.append(b, lbl); markerEls.push({ el: b, lbl, anchor, id: hs.id, name: hs.anchor });
    hsl.push({ id: hs.id, anchor, el: lbl, dot: b });
  });
  labels?.setHotspots(hsl);
}
function updateMarkers() {
  if (!engine) return;
  const w = engine.container.clientWidth, hgt = engine.container.clientHeight;
  for (const m of markerEls) {
    const p = engine.project(m.anchor);
    const vis = p.visible && p.x > 8 && p.x < w - 8 && p.y > 8 && p.y < hgt - 8 && !env?.anchorHidden?.(m.name);
    m.el.style.display = vis ? '' : 'none';
    if (vis) m.el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`, m.el.style.left = '0', m.el.style.top = '0';
  }
  labels?.update(engine);
}

/* ────────────────────────────── panel */
function stopText(stop) {
  const p = app.pathway, T = stop.text;
  const parts = [];
  if (p === 'ks3') parts.push(h('p', {}, T.ks3 || T.gcse));
  else {
    parts.push(h('p', {}, T.gcse));
    if (T.higher && (p === 'higher' || p === 'advanced' || session.mission)) parts.push(h('p', { class: 'extra' }, h('span', { class: 'tag higher' }, 'HT'), ' ', T.higher));
    if (T.advanced && p === 'advanced') parts.push(h('p', { class: 'extra adv' }, h('span', { class: 'tag beyond' }, 'Enrichment'), ' ', T.advanced));
  }
  return parts;
}
function levelTag(level, sep) {
  return [level && level !== 'core' ? h('span', { class: 'tag ' + level }, LEVELS[level].label) : h('span', { class: 'tag' }, LEVELS.core.label), sep ? h('span', { class: 'tag sep' }, t('sep')) : null];
}
function renderPanel(stopId) {
  const stop = stopById(stopId); const cp = CHECKPOINTS.find(c => c.id === stop.cp);
  const idx = routeIndex(stop);
  const panel = $('#panel');
  const say1 = h('button', { class: 'btn ghost small', id: 'btn-read', 'aria-pressed': 'false', onclick: () => toggleRead(stop) }, '🔊 ' + t('readAloud'));
  const terms = h('div', { class: 'terms' }); const pop = h('div', { 'aria-live': 'polite' });
  for (const k of stop.terms || []) {
    const g = GLOSSARY[k]; if (!g) continue;
    terms.append(h('button', { class: 'term', 'aria-expanded': 'false', onclick: e => {
      const open = e.currentTarget.getAttribute('aria-expanded') === 'true';
      $$('.term', terms).forEach(b => b.setAttribute('aria-expanded', 'false'));
      if (open) { pop.replaceChildren(); return; }
      e.currentTarget.setAttribute('aria-expanded', 'true');
      pop.replaceChildren(h('div', { class: 'termpop' }, h('strong', {}, g.word), settings.syllables ? h('span', { class: 'syl' }, ` (${g.syl})`) : null, h('button', { class: 'icon-btn say', 'aria-label': 'Say ' + g.word, onclick: () => say(g.word + '. ' + g.def) }, '🔊'), h('br'), g.def, g.root ? h('div', { class: 'hint' }, 'Word root: ' + g.root) : null));
    } }, g.word));
  }
  skinFollow = stop.env === 'skin' && !!stop.controls?.includes('bodySim');
  const controls = (stop.controls || []).map(k => controlFor(k, stop)).filter(Boolean);
  const mis = (stop.misconceptions || []).map(id => MISCONCEPTIONS.find(m => m.id === id)).filter(Boolean);
  const hsList = h('ul', { class: 'hs-list', id: 'hs-list' });
  const inspector = h('div', { id: 'inspector' });
  visibleHotspots(stop).forEach((hs, i) => hsList.append(h('li', {}, h('button', { class: state.hotspots[hs.id] ? 'seen' : '', 'aria-expanded': 'false', 'aria-controls': 'inspector', 'data-hs': hs.id, onclick: () => openHotspot(stop, hs, false) }, h('span', { class: 'n' }, i + 1), h('span', {}, hs.title), hs.level !== 'core' ? h('span', { class: 'tag ' + hs.level }, LEVELS[hs.level].short) : null))));
  const labIds = [...new Set([stop.lab, ...(stop.labs || []), ...visibleHotspots(stop).map(x => x.lab)].filter(Boolean))];
  const labs = h('div', { class: 'row' }, labIds.map(id => h('button', { class: 'btn', onclick: () => openLab(id) }, (state.labs[id] ? '✓ ' : '') + (resolveLab(id)?.title || id))),
    h('button', { class: 'btn primary', onclick: () => openLab('challenge:' + stop.cp) }, `${cp.icon} ${t('challenge')} ${cp.n}${state.badges[cp.id] ? ' ★' : ''}`));
  const prev = h('button', { class: 'btn', id: 'btn-prev', disabled: idx <= 0, onclick: () => step(-1) }, '← ' + t('prev'));
  const next = h('button', { class: 'btn primary', id: 'btn-next', onclick: () => step(1) }, idx >= route.length - 1 ? '📓 Finish: field journal' : t('next') + ' →');
  panel.replaceChildren(
    h('p', { class: 'crumb' }, `${t('checkpoint')} ${cp.n}: ${cp.title}`, idx >= 0 ? ` · ${t('stop')} ${idx + 1} / ${route.length}` : ' · outside your route', session.mission ? h('span', { class: 'tag' }, 'Mission: ' + session.mission) : null),
    h('h2', { id: 'stop-title', tabindex: '-1' }, stop.title),
    h('p', { class: 'crumb' }, ...levelTag(stop.level, stop.sep), ...(stop.spec || []).map(s => h('span', { class: 'tag ghost' }, 'AQA ' + s)), h('span', { class: 'tag ghost' }, SCALE_LABELS[stop.scale])),
    h('div', { class: 'row' }, say1),
    h('div', { class: 'stop-text', id: 'stop-text' }, stopText(stop)),
    terms.childNodes.length ? h('div', {}, h('h3', { class: 'sr-only' }, t('keyTerms')), terms, pop) : null,
    controls.length ? h('div', { class: 'sect' }, h('h3', {}, 'Controls'), controls) : null,
    mis.length && app.pathway !== 'ks3' ? h('div', { class: 'callout' }, h('strong', {}, 'Watch out: '), mis.map(m => h('div', {}, `✗ “${m.wrong}” ✓ ${m.right}`))) : null,
    visibleHotspots(stop).length ? h('div', { class: 'sect' }, h('h3', { id: 'hs-h' }, t('hotspots')), hsList, inspector) : null,
    h('div', { class: 'sect' }, h('h3', {}, t('labs')), labs),
    h('div', { class: 'nav-row' }, prev, next)
  );
}

/* ────────────────────────────── controls (one per key used by the stops) */
/** Live read-out polled from the scene's getState while it is on screen. */
function liveDL(envName, rowsFn, ms = 350) {
  const out = h('dl', { class: 'readout' });
  const tick = () => { if (!out.isConnected) return; const st = envId === envName && env?.getState?.(); if (st) out.replaceChildren(...rowsFn(st).filter(Boolean).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])); setTimeout(tick, ms); };
  setTimeout(tick, 60); return out;
}
/** Play / pause / step / replay / speed for timeline scenes (synapse, reflex, neurones). */
function player(stop, { stepLabel = 'Step ▶', hasStep = true, loop = true } = {}) {
  const o = { playing: settings.reducedMotion ? false : stop.options?.playing !== false };
  const play = h('button', { class: 'btn small', 'aria-pressed': 'false' });
  const setPlay = p => { o.playing = p; env?.setOption?.('playing', p); overrides.add('playing'); play.textContent = p ? '⏸ Pause' : '▶ Play'; play.setAttribute('aria-pressed', p ? 'false' : 'true'); };
  play.onclick = () => setPlay(!o.playing); setPlay(o.playing);
  return h('div', { class: 'row player' }, play,
    hasStep ? h('button', { class: 'btn small', onclick: () => { env?.setOption?.('step', true); o.playing = false; play.textContent = '▶ Play'; } }, stepLabel) : null,
    h('button', { class: 'btn small ghost', onclick: () => { env?.setOption?.('replay', true); setPlay(!settings.reducedMotion || o.playing); } }, '↺ Replay'),
    select({ label: 'Speed', value: stop.options?.speed ?? 1, options: [[0.25, 'Slow ×0.25'], [0.5, '×0.5'], [0.8, '×0.8'], [1, 'Normal'], [1.5, '×1.5']], onChange: v => { env?.setOption?.('speed', +v); overrides.add('speed'); } }),
    loop ? checkbox({ label: 'Loop', checked: stop.options?.loop ?? false, onChange: v => env?.setOption?.('loop', v) }) : null);
}
const GLAND_FOCUS = [['all', 'All glands'], ['pituitary', 'Pituitary gland'], ['thyroid', 'Thyroid gland'], ['adrenal', 'Adrenal glands'], ['pancreas', 'Pancreas'], ['gonad', 'Ovaries or testes']];
const HORMONE_OPTIONS = [['none', 'None'], ['adrenaline', 'Adrenaline'], ['insulin', 'Insulin'], ['glucagon', 'Glucagon (HT)'], ['tsh', 'TSH'], ['thyroxine', 'Thyroxine'], ['adh', 'ADH (HT)'], ['fsh', 'FSH'], ['lh', 'LH'], ['oestrogen', 'Oestrogen'], ['testosterone', 'Testosterone']];
const BRAIN_OPTIONS = [['none', 'None'], ['cortex', 'Cerebral cortex'], ['cerebellum', 'Cerebellum'], ['medulla', 'Medulla oblongata (brain stem)'], ['frontal', 'Frontal lobe (cortex)'], ['parietal', 'Parietal lobe (cortex)'], ['temporal', 'Temporal lobe (cortex)'], ['occipital', 'Occipital lobe (cortex)'], ['hypothalamus', 'Hypothalamus'], ['pituitary', 'Pituitary gland'], ['corpusCallosum', 'Corpus callosum (enrichment)'], ['thalamus', 'Thalamus (enrichment)'], ['midbrain', 'Midbrain (brain stem, enrichment)'], ['pons', 'Pons (brain stem, enrichment)'], ['spinalCord', 'Spinal cord']];
const EYE_PARTS = ['cornea', 'iris', 'lens', 'ciliary muscles', 'suspensory ligaments', 'retina', 'fovea', 'blind spot', 'optic nerve', 'sclera', 'choroid', 'aqueous humour', 'vitreous humour'];
function controlFor(k, stop) {
  const v = stop.options?.[k];
  const set = (key, val) => { env?.setOption?.(key, val); overrides.add(key); };
  switch (k) {
    /* body */
    case 'bodyShow': return select({ label: 'Show', value: stop.options?.show ?? 'all', options: [['all', 'Whole system'], ['cns', 'Central nervous system (brain and spinal cord)'], ['pns', 'Nerves (peripheral)'], ['receptors', 'Receptors (sense organs)'], ['effectors', 'Effectors (muscles and glands)'], ['endocrine', 'Endocrine glands']], onChange: x => set('show', x) });
    case 'bodySex': return select({ label: 'Body', value: stop.options?.sex ?? 'female', options: [['female', 'Female (ovaries)'], ['male', 'Male (testes)']], onChange: x => set('sex', x) });
    case 'bodyHormone': return h('div', {}, select({ label: 'Follow a hormone in the blood', value: stop.options?.hormone ?? 'none', options: HORMONE_OPTIONS.filter(([id]) => id !== 'glucagon' && id !== 'adh' || app.pathway !== 'ks3'), onChange: x => set('hormone', x) }),
      liveDL('body', st => st.hormoneInfo ? [['Hormone', st.hormoneInfo.name], ['Route', st.hormoneInfo.note]] : [['Hormone', 'none selected']]));
    case 'glandFocus': return select({ label: 'Isolate a gland', value: stop.options?.focus ?? 'all', options: GLAND_FOCUS, onChange: x => { set('focus', x); const sx = env?.getState?.().sex; const vw = { all: stop.view, pituitary: 'gPituitary', thyroid: 'gThyroid', adrenal: 'gAdrenal', pancreas: 'gPancreas', gonad: sx === 'male' ? 'gTestis' : 'gOvary' }[x]; const v = env?.views?.[vw]; if (v && engine) engine.flyTo(v, settings.reducedMotion ? 0 : 1.2); } });
    case 'bodySim': return bodySimControl(stop);
    /* neurones */
    case 'neuroneFocus': return select({ label: 'Focus on', value: stop.options?.focus ?? 'all', options: [['all', 'All three neurones'], ['sensory', 'Sensory neurone'], ['relay', 'Relay neurone'], ['motor', 'Motor neurone']], onChange: x => set('focus', x) });
    case 'neuronePlay': return h('div', {}, player(stop, { hasStep: false, loop: false }), liveDL('neurones', st => [['Stage', st.stage], ['Effector', st.muscleContracting ? 'muscle fibres contracting' : 'resting']]));
    case 'myelin': return checkbox({ label: 'Myelin sheath (insulates the axon; impulses travel faster)', checked: v ?? true, onChange: x => set('myelin', x) });
    /* synapse */
    case 'synapsePlayer': return h('div', {}, player(stop, { stepLabel: 'Next step ▶' }), liveDL('synapse', st => [['Step', ({ rest: 'Before step 1', arrive: 'Step 1 of 6', move: 'Step 2 of 6', release: 'Step 2 of 6', diffuse: 'Step 3 of 6', bind: 'Step 4 of 6', stimulate: 'Step 5 of 6', remove: 'Step 6 of 6', end: 'Finished' }[st.phaseId] || '') + ': ' + st.phaseName], ['Neurotransmitter', `${st.inVesicles} in vesicles · ${st.inCleft} in the gap · ${st.bound} bound · ${st.removed} removed`], ['Receptors activated', `${st.receptorsActive} of ${st.receptors}`], ['Next neurone', st.postImpulse ? 'new impulse travelling' : 'resting']]));
    case 'synapseAdvanced': return checkbox({ label: 'Show more detail (enrichment)', checked: v ?? false, onChange: x => set('advanced', x) });
    case 'synapseRemoval': return select({ label: 'How neurotransmitter is removed', value: v ?? stop.options?.removal ?? 'reuptake', options: [['reuptake', 'Taken back up and recycled'], ['enzyme', 'Broken down by an enzyme']], onChange: x => set('removal', x) });
    /* reflex */
    case 'reflexPlayer': return h('div', {}, player(stop, { stepLabel: 'Next stage ▶' }), liveDL('reflex', st => [['Stage', st.stageName], ['Muscle', st.muscleContracting ? 'contracting — pulling the forearm' : 'relaxed'], ['Awareness', st.painFelt ? 'impulses have reached the brain: pain is felt' : 'not yet aware']]));
    case 'reflexMode': return select({ label: 'Response', value: stop.options?.mode ?? 'reflex', options: [['reflex', 'Reflex (spinal cord coordinates)'], ['conscious', 'Conscious action (brain decides)']], onChange: x => { set('mode', x); env?.setOption?.('replay', true); } });
    case 'reflexCut': return select({ label: 'Damage (what if?)', value: stop.options?.cut ?? 'none', options: [['none', 'No damage'], ['sensory', 'Sensory neurone cut'], ['relay', 'Relay neurone damaged'], ['motor', 'Motor neurone cut']], onChange: x => { set('cut', x); env?.setOption?.('replay', true); } });
    case 'rulerDrop': return rulerControl();
    /* brain */
    case 'brainHighlight': return h('div', {}, select({ label: 'Highlight region', value: 'none', options: BRAIN_OPTIONS, onChange: x => set('highlight', x) }), liveDL('brain', st => st.highlightName ? [['Region', st.highlightName]] : []));
    case 'brainLobes': return checkbox({ label: 'Colour the four lobes of the cortex', checked: v ?? false, onChange: x => set('lobes', x) });
    case 'brainSection': return checkbox({ label: 'Cut the brain in half (section)', checked: v ?? true, onChange: x => set('section', x) });
    case 'brainMethods': return brainMethods();
    /* eye */
    case 'eyeHighlight': return select({ label: 'Highlight structure', value: 'none', options: [['none', 'None'], ...EYE_PARTS.map(p => [p, p[0].toUpperCase() + p.slice(1)])], onChange: x => set('highlight', x === 'none' ? null : x) });
    case 'eyeDistance': return select({ label: 'Object distance', value: String(stop.options?.distance ?? 6), options: [['inf', 'Very distant (stars)'], ['6', '6 m'], ['2', '2 m'], ['1', '1 m'], ['0.5', '50 cm'], ['0.25', '25 cm (reading)']], onChange: x => set('distance', x === 'inf' ? 'inf' : +x) });
    case 'eyeReadout': return liveDL('eye', st => [['Ciliary muscles', st.ciliary], ['Suspensory ligaments', st.ligaments], ['Lens', st.lensShape], ['Light focuses', `${st.focusRel} the retina${st.inFocus ? ' — sharp image' : ' — blurred'}`], st.correctionType !== 'none' ? ['Correcting lens', st.correctionType] : null, ['Pupil', `${st.pupilMm} mm (circular muscles ${st.circularMuscles}, radial muscles ${st.radialMuscles})`]]);
    case 'eyeLight': return slider({ label: 'Light intensity', min: 0, max: 1, step: 0.05, value: v ?? stop.options?.light ?? 0.6, format: x => x < 0.2 ? 'dim' : x > 0.75 ? 'bright' : 'medium', onInput: x => set('light', x) });
    case 'eyeCondition': return select({ label: 'Eye', value: stop.options?.condition ?? 'normal', options: [['normal', 'Normal vision'], ['myopia', 'Myopia (short-sighted)'], ['hyperopia', 'Hyperopia (long-sighted)'], ['presbyopia', 'Presbyopia — age-related (supporting context)']], onChange: x => set('condition', x) });
    case 'eyeCorrection': return select({ label: 'Correction', value: stop.options?.correction ?? 'none', options: [['none', 'None'], ['glasses', 'Spectacle lens'], ['contact', 'Contact lens'], ['laser', 'Laser surgery (reshapes cornea)'], ['replacement', 'Replacement lens (surgery)']], onChange: x => set('correction', x) });
    /* hormones */
    case 'bloodHormone': return h('div', {}, select({ label: 'Hormone in the blood', value: stop.options?.hormone ?? 'adrenaline', options: [['adrenaline', 'Adrenaline'], ['insulin', 'Insulin'], ['glucagon', 'Glucagon (HT)'], ['thyroxine', 'Thyroxine'], ['adh', 'ADH (HT)'], ['fsh', 'FSH'], ['oestrogen', 'Oestrogen'], ['testosterone', 'Testosterone']], onChange: x => set('hormone', x) }),
      h('p', { class: 'hint' }, 'Only cells with matching receptors (same shape as the marker) respond. Markers are symbolic.'));
    /* skin */
    case 'skinPreset': return skinPresetControl(stop);
    case 'skinSliders': return h('div', {},
      slider({ label: 'Arterioles (0 constricted → 1 dilated)', min: 0, max: 1, step: 0.05, value: 0.9, onInput: x => set('dilation', x) }),
      slider({ label: 'Sweating', min: 0, max: 1, step: 0.05, value: 0.8, onInput: x => set('sweat', x) }),
      slider({ label: 'Shivering', min: 0, max: 1, step: 0.05, value: 0, onInput: x => set('shiver', x) }),
      liveDL('skin', st => [['Arteriole diameter', `${st.arterioleDiameterRel}× normal (vessel does not move)`], ['Sweating', st.sweat > 0.3 ? 'yes — evaporation transfers energy' : 'little']]));
    /* reproduction */
    case 'reproSex': return select({ label: 'Show', value: stop.options?.sex ?? 'female', options: [['female', 'Female reproductive system'], ['male', 'Male reproductive system']], onChange: x => set('sex', x) });
    case 'reproCycle': return cycleControl(stop);
    case 'reproSection': return select({ label: 'Section', value: 'front', options: [['front', 'Front section (coronal)'], ['sagittal', 'Side section (sagittal, simplified)']], onChange: x => { set('section', x); const v = env?.views?.[x === 'sagittal' ? 'sagittal' : stop.view]; if (v && engine) engine.flyTo(v, settings.reducedMotion ? 0 : 1.2); } });
    case 'reproContraception': { const info = h('p', { class: 'readout' }); const show = x => { const c = CONTRACEPTION[x]; info.textContent = c.how ? `${c.how} Hormonal: ${c.hormonal ? 'yes' : 'no'}. STI protection: ${c.sti ? 'yes' : 'NO'}.` : ''; };
      show(stop.options?.contraception ?? 'none');
      return h('div', {}, select({ label: 'Method', value: stop.options?.contraception ?? 'none', options: Object.entries(CONTRACEPTION).map(([id, c]) => [id, c.name]), onChange: x => { set('contraception', x); show(x); } }), info); }
    case 'ivfStage': return ivfControl(stop);
    case 'contraMethod': return contraControl(stop);
    default: return null;
  }
}
function bodySimControl(stop) {
  const glucoseScene = stop.env === 'glucose';
  const play = h('button', { class: 'btn small', onclick: () => { body.playing = !body.playing; play.textContent = body.playing ? '⏸ Pause simulation' : '▶ Play simulation'; } }, body.playing ? '⏸ Pause simulation' : '▶ Play simulation');
  const out = h('dl', { class: 'readout' });
  const tick = () => { if (!out.isConnected) return; const s = body.s, d = describeBody(s);
    out.replaceChildren(...(glucoseScene ? [['Simulated time', `${Math.floor(s.t / 60)} h ${String(Math.floor(s.t % 60)).padStart(2, '0')} min`], ['Blood glucose', `${fmt(s.glucose)} mmol/dm³ (${d.glucose})`], ['Insulin', fmt(s.insulin, 2) + ' (relative)'], app.pathway === 'higher' || app.pathway === 'advanced' ? ['Glucagon (HT)', fmt(s.glucagon, 2)] : null, ['Liver glycogen', fmt(s.glycogenLiver, 0) + ' g']]
      : [['Simulated time', `${Math.floor(s.t / 60)} h ${String(Math.floor(s.t % 60)).padStart(2, '0')} min`], ['Core temperature', `${fmt(s.temp, 2)} °C (${d.temperature})`], ['Skin arterioles', d.vessels], ['Sweat glands', d.sweating], ['Muscles', d.shivering]]).filter(Boolean).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
    setTimeout(tick, 400); };
  setTimeout(tick, 60);
  const actions = glucoseScene
    ? [select({ label: 'Person', value: body.inputs.diabetes, options: [['none', 'No diabetes'], ['type1', 'Type 1 diabetes'], ['type2', 'Type 2 diabetes']], onChange: x => body.set('diabetes', x) }),
      h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => { body.event('meal', 75); announce('Meal eaten'); } }, '🍝 Eat a meal'), h('button', { class: 'btn small', onclick: () => { body.event('insulinInjection'); announce('Insulin injected'); } }, '💉 Inject insulin'), h('button', { class: 'btn small ghost', onclick: () => body.advance(30) }, '+30 min'))]
    : [select({ label: 'Conditions', value: '', options: [['', 'Choose…'], ...Object.entries(PRESETS).map(([id, p]) => [id, p.label])], onChange: x => { if (x) { body.preset(x); announce(PRESETS[x].label); } } }),
      h('button', { class: 'btn small ghost', onclick: () => body.advance(30) }, '+30 min')];
  return h('div', { class: 'bodysim' }, h('p', { class: 'accel' }, h('strong', {}, '⏩ Accelerated time: '), `1 s ≈ ${body.rate} simulated minutes. One shared body model drives this scene, the simulators and graphs.`),
    h('div', { class: 'row' }, play), ...actions, out, h('button', { class: 'btn small ghost', onclick: () => openLab(glucoseScene ? 'glucoseSim' : 'thermoSim') }, 'Open the full simulator with graphs'));
}
function skinPresetControl(stop) {
  const name = 'skin-' + Math.random().toString(36).slice(2, 6);
  const modes = [...(stop.controls?.includes('bodySim') ? [['follow', 'Follow the body simulation']] : []), ['hot', 'Too hot: vasodilation and sweating'], ['normal', 'Normal'], ['cold', 'Too cold: vasoconstriction and shivering']];
  const first = skinFollow ? 'follow' : stop.options?.preset ?? 'normal';
  const choose = m => { if (m === 'follow') { skinFollow = true; overrides.delete('dilation'); overrides.delete('sweat'); overrides.delete('shiver'); driveEnv(); } else { skinFollow = false; env?.setOption?.('preset', m); } };
  return h('fieldset', { class: 'choice' }, h('legend', {}, 'Skin response'), modes.map(([val, l]) => h('div', { class: 'opt' }, h('input', { type: 'radio', name, id: name + val, value: val, checked: val === first ? true : null, onchange: () => choose(val) }), h('label', { for: name + val }, l))));
}
function rulerControl() {
  const slow = select({ label: 'Replay speed', value: '1', options: [['1', 'Real time'], ['0.25', 'Slow motion ×0.25'], ['0.1', 'Very slow ×0.1']], onChange: x => app.setEnvOption('slow', +x) });
  const out = h('p', { class: 'readout', 'aria-live': 'polite' });
  const drop = h('button', { class: 'btn small primary', onclick: () => { const ms = Math.round(160 + Math.random() * 90); app.setEnvOption('reset', true); setTimeout(() => app.setEnvOption('drop', ms), settings.reducedMotion ? 0 : 400);
    const d = 0.5 * 9.81 * (ms / 1000) ** 2 * 100; out.textContent = `Demonstration catch: the ruler fell ${fmt(d, 1)} cm → t = √(2d ÷ g) = ${fmt(timeFromDistance(d), 3)} s.`; } }, 'Drop the ruler (demonstration)');
  return h('div', {}, h('div', { class: 'row' }, drop, h('button', { class: 'btn small ghost', onclick: () => app.setEnvOption('reset', true) }, 'Reset')), slow,
    select({ label: 'Hand', value: 'dominant', options: [['dominant', 'Dominant hand'], ['non-dominant', 'Non-dominant hand']], onChange: x => app.setEnvOption('hand', x) }), out,
    h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => openLab('rp7') }, 'Required Practical 7 investigation'), h('button', { class: 'btn small ghost', onclick: () => openLab('reactionLive') }, 'Live reaction test')));
}
function brainMethods() {
  const CASES = {
    mri: { opts: { mri: true, damage: 'none', electrode: 'none', highlight: 'none' }, text: 'MRI scanning: a fictional volunteer, “Patient M”, lies in the scanner. Images show brain structure in detail without surgery; functional scans show which areas are more active during a task.' },
    damage: { opts: { mri: false, damage: 'cerebellum', electrode: 'none', highlight: 'none' }, text: 'Studying brain damage: fictional “Patient C” has damage to the cerebellum after an injury and has difficulty with balance and coordinated movement — linking that region to that function.' },
    electrode: { opts: { mri: false, damage: 'none', electrode: 'frontal', highlight: 'frontal' }, text: 'Electrical stimulation: during surgery on fictional “Patient E”, a tiny current applied to the motor area at the back of the frontal lobe makes their hand twitch. Shown by a gently glowing probe (no flashing).' }
  };
  const info = h('p', { class: 'readout', 'aria-live': 'polite' });
  const name = 'bm-' + Math.random().toString(36).slice(2, 6);
  const choose = m => { for (const [k, x] of Object.entries(CASES[m].opts)) app.setEnvOption(k, x); info.textContent = CASES[m].text; };
  setTimeout(() => choose('mri'), 0);
  return h('div', {}, h('fieldset', { class: 'choice' }, h('legend', {}, 'Method (Higher Tier)'), [['mri', 'MRI scan'], ['damage', 'Patient with brain damage'], ['electrode', 'Electrical stimulation']].map(([val, l], i) => h('div', { class: 'opt' }, h('input', { type: 'radio', name, id: name + val, checked: i === 0 ? true : null, onchange: () => choose(val) }), h('label', { for: name + val }, l)))), info);
}
function cycleControl(stop) {
  const o = { day: stop.options?.day ?? 1, length: 28 };
  const day = slider({ label: 'Day of cycle', min: 1, max: 35, step: 0.5, value: o.day, onInput: x => { app.setEnvOption('day', x); app.setEnvOption('playing', false); play.textContent = '▶ Play'; } });
  const len = slider({ label: 'Cycle length', min: 21, max: 35, step: 1, value: 28, unit: 'days', onInput: x => app.setEnvOption('length', x) });
  let playing = settings.reducedMotion ? false : stop.options?.playing !== false;
  const play = h('button', { class: 'btn small', onclick: () => { playing = !playing; app.setEnvOption('playing', playing); play.textContent = playing ? '⏸ Pause' : '▶ Play'; } }, playing ? '⏸ Pause' : '▶ Play');
  const out = liveDL('reproduction', st => { if (st.day != null && Math.abs(+day.input.value - st.day) > 0.6) day.setValue(Math.round(st.day * 2) / 2); return [['Day', `${Math.floor(st.day ?? 1)} of ${st.length ?? 28}`], st.phaseText ? ['Phase', st.phaseText] : null, st.liningRel != null ? ['Uterus lining', (st.functionalShedding ? 'functional layer being shed (the basal layer stays)' : st.liningRel > 0.6 ? 'thick' : st.liningRel > 0.3 ? 'thickening' : 'thin')] : null, st.ovulationSide ? ['Ovary', `this cycle the egg comes from the ${st.ovulationSide} ovary (either ovary can; it does not simply alternate)`] : null]; });
  return h('div', {}, h('p', { class: 'accel' }, h('strong', {}, '⏩ Accelerated time: '), 'a whole cycle plays in under a minute.'), h('div', { class: 'row' }, play), day, len, out,
    h('button', { class: 'btn small', onclick: () => openLab('cycleSim') }, 'Hormone graph (synchronised)'));
}
function contraControl(stop) {
  const info = h('div', { class: 'readout method-info', 'aria-live': 'polite' }); const btns = [];
  const choose = (m, fly = true) => {
    app.setEnvOption('method', m); btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m ? 'true' : 'false'));
    const c = CONTRACEPTION[m];
    info.replaceChildren(h('p', {}, h('strong', {}, c.name)), c.how ? h('p', {}, c.how) : null, c.route ? h('p', {}, h('strong', {}, 'How it is used: '), c.route) : null,
      m === 'none' ? null : h('dl', {}, ...[['Hormonal?', c.hormonal ? `Yes: ${c.hormones}` : 'No'], ['Temporary or permanent?', c.permanence], ['STI protection?', c.sti ? 'Reduces the risk of STIs' : 'No'], ['Effectiveness over a year (NHS)', effText(c)]].flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
      c.aqa ? h('p', { class: 'small' }, h('strong', {}, 'AQA specification wording: '), c.aqa) : null);
    const v = env?.views?.[METHOD_VIEW[m]]; if (fly && v && engine) engine.flyTo(v, settings.reducedMotion ? 0 : 1.2);
  };
  const btn = id => { const b = h('button', { class: 'btn small', 'aria-pressed': 'false', onclick: () => choose(id) }, CONTRACEPTION[id].short); b.dataset.m = id; btns.push(b); return b; };
  const groups = METHOD_GROUPS.map(([, title, ids]) => h('div', { class: 'method-group', role: 'group', 'aria-label': title }, h('h4', {}, title), h('div', { class: 'row wrap' }, ids.map(btn))));
  setTimeout(() => choose(stop.options?.method ?? 'none', false), 0);
  return h('div', {}, h('p', { class: 'small' }, 'Choose a method to see where and how it acts. This is a model for learning about the biology, not advice about choosing contraception: a doctor, nurse or sexual health service can give personal advice.'),
    h('div', { class: 'row wrap' }, btn('none')), ...groups, info,
    h('button', { class: 'btn small primary', onclick: () => openLab('contraceptionCompare') }, 'Open the comparison tool'));
}
function ivfControl(stop) {
  let i = stop.options?.stage ?? 0;
  const out = liveDL('ivf', st => [['Stage', `${st.stage + 1} of 5: ${st.stageName}`], ['What happens', st.text]]);
  const go = d => { i = Math.max(0, Math.min(4, i + d)); app.setEnvOption('stage', i); app.setEnvOption('detail', true); const v = env?.views?.[env.getState().view]; if (v && engine) engine.flyTo(v, settings.reducedMotion ? 0 : 1.2); };
  const pick = select({ label: 'Show', value: 'overview', options: [['overview', 'Overview: all five stages'], ...['hormones', 'collect', 'fertilise', 'embryo', 'transfer'].map((id, k) => [String(k), `${k + 1} ${['Stimulation (FSH and LH)', 'Egg collection', 'Fertilisation in the lab', 'Early embryo', 'Transfer to the uterus'][k]}`])], onChange: x => { if (x === 'overview') { app.setEnvOption('detail', false); const v = env?.views?.overview; if (v && engine) engine.flyTo(v, settings.reducedMotion ? 0 : 1.2); } else go(+x - i); } });
  return h('div', {}, pick, h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => go(-1) }, '← Previous stage'), h('button', { class: 'btn small primary', onclick: () => go(1) }, 'Next stage →')), out);
}

function openHotspot(stop, hs, fromMarker) {
  state.hotspots[hs.id] = Date.now(); app.saveProgressSoon();
  $$('#hs-list button').forEach(b => { const on = b.dataset.hs === hs.id; b.setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) b.classList.add('seen'); });
  markerEls.forEach(m => { m.el.classList.toggle('on', m.id === hs.id); m.lbl?.classList.toggle('on', m.id === hs.id); if (m.id === hs.id) m.el.classList.add('seen'); });
  labels?.select(hs.id);
  const ins = $('#inspector'); if (!ins) return;
  const parts = [h('h4', { tabindex: '-1' }, hs.title), h('p', { class: 'crumb' }, ...levelTag(hs.level, hs.sep), ...(hs.spec || []).map(s => h('span', { class: 'tag ghost' }, s))), h('p', {}, hs.body)];
  if (hs.check) parts.push(miniCheck(hs));
  const mis = (hs.misconceptions || []).map(id => MISCONCEPTIONS.find(m => m.id === id)).filter(Boolean);
  if (mis.length) parts.push(h('p', { class: 'hint' }, 'Misconception: ', mis.map(m => `“${m.wrong}” → ${m.right}`).join(' ')));
  const row = h('div', { class: 'row' });
  if (env?.anchors?.[hs.anchor]) row.append(h('button', { class: 'btn ghost small', onclick: () => focusAnchor(hs.anchor) }, 'Show in 3D'));
  if (hs.lab) row.append(h('button', { class: 'btn small', onclick: () => openLab(hs.lab) }, 'Open: ' + (resolveLab(hs.lab)?.title || hs.lab)));
  if (hs.action?.type === 'goto') row.append(h('button', { class: 'btn small primary', onclick: () => goto(hs.action.stop) }, 'Go: ' + stopById(hs.action.stop).title + ' →'));
  row.append(h('button', { class: 'btn ghost small', onclick: e => { app.addJournal({ type: 'specimen', title: hs.title, text: hs.body }); e.currentTarget.textContent = '✓ ' + t('added'); e.currentTarget.disabled = true; } }, t('addJournal')));
  parts.push(row);
  ins.replaceChildren(h('div', { class: 'inspector', role: 'region', 'aria-label': 'Specimen inspector: ' + hs.title }, ...parts));
  if (fromMarker) { ins.scrollIntoView({ block: 'nearest', behavior: settings.reducedMotion ? 'auto' : 'smooth' }); }
  ins.querySelector('h4').focus({ preventScroll: !fromMarker });
}
function miniCheck(hs) {
  const c = hs.check, name = 'hc-' + hs.id, fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
  const order = c.options.map((_, i) => i).sort((a, b) => ((a * 3 + hs.id.length) % c.options.length) - ((b * 3 + hs.id.length) % c.options.length));
  const fs = h('fieldset', {}, h('legend', {}, `Quick check (${c.ao}): ${c.question}`), order.map(i => h('div', { class: 'opt' }, h('input', { type: 'radio', name, id: name + i, value: i }), h('label', { for: name + i }, c.options[i]))));
  return h('div', {}, fs, h('button', { class: 'btn small', onclick: () => {
    const sel = fs.querySelector('input:checked'); if (!sel) { fb.textContent = 'Choose an answer.'; return; }
    const ok = +sel.value === c.answer; fb.dataset.mark = ok ? 'ok' : 'bad'; fb.textContent = (ok ? '✓ ' : '✗ ' + c.options[c.answer] + '. ') + c.explain;
    state.checks[hs.id] = ok; app.saveProgressSoon();
  } }, t('check')), fb);
}

/* ────────────────────────────── navigation */
async function goto(stopId, { fly = true } = {}) {
  const stop = stopById(stopId); if (!stop) return;
  stopReading();
  while (topDialog()) topDialog().close();
  current = stop.id; state.visited[stop.id] = Date.now();
  if (!session.mission) state.current = stop.id;
  app.saveProgress();
  if (stop.env !== envId) { $('#markers').replaceChildren(); markerEls = []; labels?.setHotspots([]); labels?.setScene(null); }
  overrides = new Set();
  renderPanel(stop.id); renderCpNav();
  const u = new URL(location.href); if (u.searchParams.get('stop') !== stop.id && !session.mission) { u.searchParams.set('stop', stop.id); history.replaceState(null, '', u); }
  $('#panel').scrollTop = 0; $('#stop-title').focus({ preventScroll: true });
  announce(`${stop.title}. ${CHECKPOINTS.find(c => c.id === stop.cp).title}.`);
  await showEnvironment(stop.env, stop);
  if (current !== stop.id) return;
  if (env) {
    applyStopOptions(stop); driveEnv();
    const view = env.views[stop.view] || env.views.overview;
    if (fly) await engine.flyTo(view, settings.reducedMotion ? 0 : 1.6); else engine.flyTo(view, 0);
    buildMarkers(stop); updateHud(stop.env, stop);
  }
}
function step(d) {
  const i = routeIndex(stopById(current));
  if (d > 0 && i >= route.length - 1) { openLab('journal'); return; }
  const target = i < 0 ? route[0] : route[Math.max(0, Math.min(route.length - 1, i + d))];
  if (target) goto(target.id);
}
function renderCpNav() {
  const nav = $('#cpnav'); const cur = stopById(current)?.cp;
  nav.replaceChildren(...CHECKPOINTS.map(c => {
    const first = route.find(s => s.cp === c.id) || STOPS.find(s => s.cp === c.id && levelVisible(s.level, app.pathway));
    return h('button', { class: (c.id === cur ? 'on ' : '') + (state.badges[c.id] ? 'badge' : ''), 'aria-current': c.id === cur ? 'true' : null, title: `Checkpoint ${c.n}: ${c.title}${state.badges[c.id] ? ' (badge earned)' : ''}`, 'aria-label': `Checkpoint ${c.n}: ${c.title}${state.badges[c.id] ? ', badge earned' : ''}`, onclick: () => first && goto(first.id) }, c.n);
  }));
}
function highlightSpec(ref) {
  $$('#cpnav button').forEach((b, i) => b.classList.toggle('lit', !!ref && STOPS.some(s => s.cp === CHECKPOINTS[i].id && ((s.spec || []).includes(ref) || (s.hotspots || []).some(x => (x.spec || []).includes(ref))))));
}
function routeMap() {
  let ref = '';
  const all = session.mission ? route : STOPS.filter(s => levelVisible(s.level, app.pathway));
  const firstUnvisited = route.find(s => !state.visited[s.id]);
  const list = h('ul', { class: 'route' });
  const draw = () => list.replaceChildren(...CHECKPOINTS.filter(c => all.some(s => s.cp === c.id)).map(c => h('li', { class: 'cp' }, h('h3', {}, `${c.icon} ${c.n}. ${c.title}`, state.badges[c.id] ? ' ★' : ''),
    h('ol', {}, all.filter(s => s.cp === c.id).map(s => {
      const inRoute = routeIndex(s) >= 0;
      const locked = app.mode === 'guided' && !session.mission && inRoute && !state.visited[s.id] && s !== firstUnvisited;
      const match = ref && ((s.spec || []).includes(ref) || (s.hotspots || []).some(x => (x.spec || []).includes(ref)));
      return h('li', {}, h('button', { class: [state.visited[s.id] ? 'visited' : '', s.id === current ? 'cur' : '', match ? 'match' : ''].join(' '), disabled: locked || (!inRoute && app.mode === 'guided'), 'aria-current': s.id === current ? 'step' : null, onclick: () => goto(s.id) },
        state.visited[s.id] ? '✓ ' : '', s.title, s.level !== 'core' ? h('span', { class: 'tag ' + s.level }, LEVELS[s.level].short) : null, !inRoute ? h('span', { class: 'tag ghost' }, 'extra') : null, match ? h('span', { class: 'sr-only' }, '(matches filter)') : null));
    })))));
  draw();
  const filt = select({ label: 'Highlight stops for specification point', value: '', options: [['', 'None'], ...[...new Set(STOPS.flatMap(s => s.spec || []))].sort().map(r => [r, r])], onChange: v => { ref = v; draw(); highlightSpec(v); } });
  dialog({ title: t('map'), wide: true, content: h('div', {}, h('p', {}, session.mission ? `Mission “${session.mission}”: ${route.length} stops.` : app.mode === 'guided' ? 'Guided mode: revisit any stop you have seen, or continue to the next one.' : 'Free explore: jump to any stop.', ' Route: ', h('strong', {}, `${route.length} stops`), session.mission ? '' : ` (${t('length_' + app.length)}, ${t('pathway_' + app.pathway)}).`),
    filt, list, h('div', { class: 'row' }, h('button', { class: 'btn ghost', onclick: () => openLab('curriculum') }, t('curriculum')), h('button', { class: 'btn ghost', onclick: () => { stopReading(); showStart(true); } }, 'Change pathway / length / mode'))) });
}

/* ────────────────────────────── labs */
function openLab(id) {
  const lab = resolveLab(id); if (!lab) { console.warn('Unknown lab', id); return; }
  stopReading();
  let content;
  try { content = lab.render(app); } catch (e) { console.error(e); content = h('p', {}, 'This activity could not be opened.'); }
  const label = lab.level === 'higher' ? 'Higher Tier' : (lab.spec ? 'AQA ' + lab.spec.join(', ') : null);
  return dialog({ title: lab.title, content, wide: !!lab.wide, label, onClose: () => content.cleanup?.() });
}

/* ────────────────────────────── read aloud */
function say(text) {
  if (!('speechSynthesis' in window)) { announce('Speech is not available in this browser.'); return; }
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = settings.rate; speechSynthesis.speak(u);
}
function toggleRead(stop) {
  const b = $('#btn-read');
  if (speaking) { stopReading(); return; }
  if (!('speechSynthesis' in window)) { announce('Speech is not available in this browser.'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(stop.title + '. ' + $('#stop-text').innerText); u.lang = 'en-GB'; u.rate = settings.rate;
  u.onend = u.onerror = () => { speaking = false; if (b) { b.setAttribute('aria-pressed', 'false'); b.textContent = '🔊 ' + t('readAloud'); } };
  speechSynthesis.speak(u); speaking = true; b.setAttribute('aria-pressed', 'true'); b.textContent = '⏹ ' + t('stopReading');
}
function stopReading() { if ('speechSynthesis' in window) speechSynthesis.cancel(); speaking = false; const b = $('#btn-read'); if (b) { b.setAttribute('aria-pressed', 'false'); b.textContent = '🔊 ' + t('readAloud'); } }

/* ────────────────────────────── pause */
function setPaused(p) {
  if (engine) engine.paused = p; app.paused = p; body.playing = !p;
  const b = $('#btn-pause'); b.setAttribute('aria-pressed', String(p)); b.querySelector('.tl').textContent = p ? t('play') : t('pause'); b.querySelector('[aria-hidden]').textContent = p ? '▶' : '⏸';
  announce(p ? 'Animation and simulation paused' : 'Animation and simulation playing');
}

/* ────────────────────────────── tools menu & shortcuts */
const TOOLS = [['simulator', '🫀 Body simulator (shared model)'], ['practicals', '🧪 Investigations (6)'], ['exam', '📝 Exam practice'], ['maths', '➗ Maths skills'], ['glossary', '📖 Glossary'], ['misconceptions', '❓ Misconception checker'], ['curriculum', '🎯 Curriculum filter'], ['journal', '📓 Field journal & badges'], ['#shortcuts', '⌨️ Keyboard shortcuts'], ['#perf', '📊 Performance information']];
function toolsMenu() {
  const m = $('#tools-menu'), b = $('#btn-tools');
  m.replaceChildren(...TOOLS.map(([id, l]) => h('li', { role: 'none' }, h('button', { role: 'menuitem', onclick: () => { closeMenu(); id === '#shortcuts' ? shortcutsDialog() : id === '#perf' ? perfDialog() : openLab(id); } }, l))));
  const closeMenu = () => { m.hidden = true; b.setAttribute('aria-expanded', 'false'); };
  b.addEventListener('click', () => { const open = m.hidden; m.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (open) m.querySelector('button').focus(); });
  m.addEventListener('keydown', e => {
    const items = $$('button', m); const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    if (e.key === 'Escape') { closeMenu(); b.focus(); }
    if (e.key === 'Tab') closeMenu();
  });
  document.addEventListener('click', e => { if (!m.hidden && !m.contains(e.target) && !b.contains(e.target)) closeMenu(); });
}
const SHORTCUTS = [['N', 'Next stop'], ['P', 'Previous stop'], ['M', 'Route map'], ['L', 'Labels on / off'], ['J', 'Field journal'], ['G', 'Glossary'], ['S', 'Body simulator'], ['R', 'Read aloud / stop'], ['H', 'Jump to points of interest'], ['K', 'Pause / play animation and simulation'], ['1–9', 'Go to checkpoint'], ['V', 'Focus the 3D view; then arrow keys rotate and + / − zoom'], ['Esc', 'Close a dialog or menu'], ['?', 'This list']];
function shortcutsDialog() { dialog({ title: t('shortcuts'), content: h('table', { class: 'data' }, h('tbody', {}, SHORTCUTS.map(([k, d]) => h('tr', {}, h('th', { scope: 'row' }, h('kbd', {}, k)), h('td', {}, d))))) }); }
export function rendererInfo(renderer) {
  try { const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return { name: String(name), software: /swiftshader|llvmpipe|software|softpipe|basic render/i.test(String(name)) }; } catch { return { name: 'unknown', software: false }; }
}
function perfDialog() {
  const s = engine ? engine.stats() : null; const ri = engine ? rendererInfo(engine.renderer) : null;
  dialog({ title: 'Performance information', content: h('div', {}, s ? h('table', { class: 'data' }, h('tbody', {}, Object.entries({ 'Frames per second': s.fps, 'Draw calls': s.drawCalls, 'Triangles': s.triangles.toLocaleString(), 'Geometries in memory': s.geometries, 'Textures in memory': s.textures, 'Graphics quality': quality, 'Graphics renderer': ri.name + (ri.software ? ' (software rendering)' : '') }).map(([k, v]) => h('tr', {}, h('th', { scope: 'row' }, k), h('td', {}, String(v)))))) : h('p', {}, '3D is not running.'),
    ri?.software ? h('p', { class: 'callout' }, 'This browser is drawing 3D graphics in software (no graphics card acceleration). Frame rates here are much lower than on a typical school laptop or tablet with hardware acceleration, so they are not a measure of real-device performance.') : null,
    h('p', { class: 'hint' }, 'If the frame rate is low, turn on low graphics mode in Settings (or add ?quality=low to the address).')) });
}
function onKey(e) {
  if (topDialog() || e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = document.activeElement?.tagName;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
  if ($('#app').hidden) return;
  const k = e.key.toLowerCase();
  const view = document.activeElement === $('.view');
  if (view && engine && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', '+', '=', '-', '_'].includes(k)) { e.preventDefault(); orbitKey(k); return; }
  const act = { n: () => step(1), p: () => step(-1), m: routeMap, l: () => $('#btn-labels').click(), j: () => openLab('journal'), g: () => openLab('glossary'), s: () => openLab('simulator'), r: () => current && toggleRead(stopById(current)), h: () => { const f = $('#hs-list button'); if (f) f.focus(); }, k: () => setPaused(!app.paused), v: () => $('.view').focus(), '?': shortcutsDialog }[k];
  if (act) { e.preventDefault(); act(); return; }
  if (/^[1-9]$/.test(k)) { const c = CHECKPOINTS[+k - 1]; const s = route.find(x => x.cp === c.id) || STOPS.find(x => x.cp === c.id); if (s && (app.mode === 'free' || session.mission || state.visited[s.id])) goto(s.id); else announce('Guided mode: that checkpoint is ahead on your route.'); }
}
function orbitKey(k) {
  const c = engine.controls, cam = engine.camera; const off = cam.position.clone().sub(c.target);
  const sph = new THREE.Spherical().setFromVector3(off);
  if (k === 'arrowleft') sph.theta -= 0.12; if (k === 'arrowright') sph.theta += 0.12;
  if (k === 'arrowup') sph.phi = Math.max(0.1, sph.phi - 0.1); if (k === 'arrowdown') sph.phi = Math.min(Math.PI - 0.1, sph.phi + 0.1);
  if (k === '+' || k === '=') sph.radius = Math.max(c.minDistance, sph.radius * 0.88); if (k === '-' || k === '_') sph.radius = Math.min(c.maxDistance, sph.radius * 1.14);
  cam.position.copy(c.target).add(new THREE.Vector3().setFromSpherical(sph)); c.update();
}

/* ────────────────────────────── start screen & intro */
function choiceGroup(fs, name, values, cur) {
  fs.querySelectorAll('div').forEach(n => n.remove());
  values.forEach(v => fs.append(h('div', {}, h('input', { type: 'radio', name, id: name + '-' + v, value: v, checked: v === cur }), h('label', { for: name + '-' + v }, h('strong', {}, t(name + '_' + v)), h('span', {}, t(name + '_' + v + '_d'))))));
}
function showStart() {
  while (topDialog()) topDialog().close();
  $('#start').hidden = false; $('#app').hidden = true;
  choiceGroup($('#f-pathway'), 'pathway', PATHWAYS, app.pathway);
  choiceGroup($('#f-length'), 'length', LENGTHS, app.length);
  choiceGroup($('#f-mode'), 'mode', MODES, app.mode);
  const resumable = state.started && state.current;
  $('#btn-resume').hidden = !resumable; $('#btn-reset').hidden = !state.started;
  if (resumable) $('#btn-resume').textContent = `${t('resume')}: ${stopById(state.current)?.title || ''}`;
  $('#start-title').focus?.();
}
function readStartForm() {
  const f = new FormData($('#start-form'));
  state.pathway = f.get('pathway') || 'foundation'; state.length = f.get('length') || 'core'; state.mode = f.get('mode') || 'guided';
  session.pathway = session.length = session.mode = null; session.mission = null;
}
async function enterApp(firstStop, { intro = false, lab = null } = {}) {
  $('#start').hidden = true; $('#app').hidden = false;
  if (hasGL && !engine) {
    engine = new Engine($('#gl'), { quality, reducedMotion: !!settings.reducedMotion });
    labels = new LabelManager($('#labels'), { getHudRects }); labels.setEnabled(!!settings.labels); window.__labels = labels;
    engine.onFrame(dt => { if (!app.paused) body.tick(dt); updateMarkers(); if (current && env) updateScaleBarThrottled(); });
    $('.view').setAttribute('tabindex', '0'); $('.view').setAttribute('aria-describedby', 'env-title view-alt');
    window.__engine = engine;
  } else if (!hasGL && !app._simTimer) {
    const nogl = $('#nogl'); nogl.hidden = false; nogl.replaceChildren(h('div', {}, h('h2', {}, '3D view unavailable'), h('p', {}, t('noWebGL'))));
    let last = performance.now(); app._simTimer = setInterval(() => { const n = performance.now(); if (!app.paused) body.tick((n - last) / 1000); last = n; }, 250);
  }
  legend(); buildRoute(); renderCpNav();
  if (intro && hasGL && !params.has('skipIntro')) await cinematic();
  await goto(firstStop, { fly: !intro });
  if (lab) openLab(lab);
  window.__ready = true;
}
let sbT = 0; function updateScaleBarThrottled() { if (++sbT % 15 === 0) updateHud(envId, stopById(current)); }
async function cinematic() {
  const cin = $('#cinematic'); cin.hidden = false;
  const cap = cin.querySelector('.cap');
  let skipped = false; const skipBtn = $('#skip-intro');
  const skip = () => { skipped = true; }; skipBtn.onclick = skip; skipBtn.focus();
  const keySkip = e => { if (e.key === 'Escape' || e.key === 'Enter') skip(); }; document.addEventListener('keydown', keySkip);
  await showEnvironment('body', stopById('c1-arrival'));
  if (!env) { cin.hidden = true; document.removeEventListener('keydown', keySkip); return; }
  env.setOption('show', 'all'); env.setOption('signal', true); env.setOption('hormone', 'none');
  engine.flyTo(env.views.overview, 0);
  const lines = [
    'Right now, your body is making thousands of tiny adjustments every second — and you are not aware of most of them.',
    'Nerves carry electrical impulses — a change that travels along each neurone — in a fraction of a second.',
    'Glands release hormones into the blood: slower messages that can last for hours, days or years.',
    'Your expedition: from fingertip to brain to bloodstream. Discover how the body’s control centre keeps you alive. Begin.'];
  const wait = ms => new Promise(r => { const t0 = performance.now(); const tick = () => (skipped || performance.now() - t0 > ms) ? r() : requestAnimationFrame(tick); tick(); });
  for (let i = 0; i < lines.length && !skipped; i++) {
    cap.textContent = lines[i];
    if (i === 1) engine.flyTo(env.views.arm || env.views.overview, settings.reducedMotion ? 0 : 3.5);
    if (i === 2) { env.setOption('signal', false); env.setOption('show', 'endocrine'); env.setOption('hormone', 'adrenaline'); engine.flyTo(env.views.torso || env.views.overview, settings.reducedMotion ? 0 : 3.5); }
    if (i === 3) { env.setOption('show', 'all'); engine.flyTo(env.views.overview, settings.reducedMotion ? 0 : 3); }
    await wait(settings.reducedMotion ? 2600 : 4200);
  }
  document.removeEventListener('keydown', keySkip);
  env.setOption('hormone', 'none'); env.setOption('signal', false);
  cin.hidden = true;
}
/** Key: an environment may supply its own entries ({label, color}) and note; otherwise the series-wide key is shown.
 *  Swatches always sit beside a text label, so the key never relies on colour alone. */
function legend(e = null) {
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  const items = e?.legend || PARTICLE_KEY;
  const l = $('#legend'); l.querySelector('ul').replaceChildren(...items.map(p => h('li', {},
    p.gradient ? h('span', { class: 'sw grad', style: { background: `linear-gradient(90deg, ${p.gradient.map(hex).join(', ')})` } })
      : h('span', { class: 'sw', style: { background: hex(p.color) } }), p.label)));
  l.querySelector('.hint').textContent = e?.legendNote || t('legendNote');
}

/* ────────────────────────────── boot */
function wire() {
  $('#btn-map').addEventListener('click', routeMap);
  $('#btn-scale').addEventListener('click', toggleScaleMenu);
  $('#ladder').addEventListener('keydown', e => { if (e.key === 'Escape') { closeScaleMenu(); $('#btn-scale').focus(); } });
  document.addEventListener('pointerdown', e => { if (!e.target.closest?.('.scale-menu')) closeScaleMenu(); });
  $('#btn-labels').addEventListener('click', () => { settings.labels = !settings.labels; applySettings(); announce(settings.labels ? 'Labels shown' : 'Labels hidden'); });
  $('#btn-journal').addEventListener('click', () => openLab('journal'));
  $('#btn-settings').addEventListener('click', settingsDialog);
  $('#btn-pause').addEventListener('click', () => setPaused(!app.paused));
  $('#start-settings').addEventListener('click', e => { e.preventDefault(); settingsDialog(); });
  toolsMenu();
  document.addEventListener('keydown', onKey);
  $('#start-form').addEventListener('submit', e => { e.preventDefault(); readStartForm(); state.started = true; state.current = null; app.saveProgress(); buildRoute(); enterApp(route[0].id, { intro: true }); });
  $('#btn-resume').addEventListener('click', () => { readStartForm(); buildRoute(); enterApp(state.current); });
  $('#btn-reset').addEventListener('click', () => { if (confirm(t('resetConfirm'))) { clearAll(); location.href = location.pathname; } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopReading(); });
}
/** Where each investigation lives on the route (used by ?practical=). */
export const PRACTICAL_HOME = { rp7: 'c4-reaction', reactionLive: 'c4-reaction', lensLab: 'c6-defects', glucoseData: 'c8-diabetes', thermoLab: 'c8-thermo-effectors', cycleLab: 'c9-cycle' };
function boot() {
  wire();
  buildRoute();
  const practical = params.get('practical'); const labParam = params.get('lab'); const stopParam = params.get('stop');
  if (session.mission) { enterApp(stopParam && route.some(s => s.id === stopParam) ? stopParam : route[0].id, { lab: labParam }); return; }
  if (practical && resolveLab(practical)) { enterApp(stopParam && stopById(stopParam) ? stopParam : PRACTICAL_HOME[practical] || route[0].id, { lab: practical }); return; }
  if (stopParam && stopById(stopParam)) { if (!state.started) { state.started = true; app.saveProgress(); } enterApp(stopParam, { lab: labParam }); return; }
  if (labParam && resolveLab(labParam)) { enterApp(state.current || route[0].id, { lab: labParam }); return; }
  if (params.has('skipIntro') && state.started && state.current) { enterApp(state.current); return; }
  showStart();
  window.__ready = true;
}
boot();
