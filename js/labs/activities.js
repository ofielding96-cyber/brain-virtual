/** Sorting, matching, labelling, sequencing and prediction activities (checked by selection, never by keyword).
 *  sortTask and sequenceTask are reused from Botanical Expedition; all activity content is new. */
import { h, announce, table, slider, select, checkbox, fmt } from '../ui/dom.js';
import { CONTRACEPTION, IVF_STAGES, METHOD_GROUPS, effText } from '../data/reproduction.js';

/** Generic categorise activity: items → categories via select menus (fully keyboard accessible). */
export function sortTask({ intro, categories, items, id, app, explain }) {
  const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
  const answers = {};
  const rows = items.map((it, i) => {
    const sid = id + 's' + i;
    const s = h('select', { id: sid, onchange: e => answers[i] = e.target.value }, h('option', { value: '' }, 'Choose…'), categories.map(c => h('option', { value: c }, c)));
    return h('div', { class: 'ctrl sort-row' }, h('label', { for: sid }, it.text), s);
  });
  const check = h('button', { class: 'btn primary', onclick: () => {
    let ok = 0;
    rows.forEach((r, i) => { const good = answers[i] === items[i].cat; r.dataset.mark = good ? 'ok' : 'bad'; if (good) ok++; let w = r.querySelector('.why'); if (!w) { w = h('div', { class: 'why' }); r.append(w); } w.textContent = good ? '' : (items[i].why || `Answer: ${items[i].cat}.`); });
    fb.textContent = `${ok} of ${items.length} correct.` + (ok === items.length ? ' Excellent — activity complete.' : ' Look at the rows marked ✗ and try again.');
    if (ok === items.length) app.completeLab(id);
  } }, 'Check answers');
  return h('div', { class: 'activity' }, h('p', {}, intro), h('div', { class: 'sort-list' }, rows), check, fb, explain ? h('details', {}, h('summary', {}, 'Summary'), h('p', {}, explain)) : null);
}
/** Sequencing task with up/down buttons. */
export function sequenceTask({ intro, steps, id, app }) {
  const order = steps.map((s, i) => ({ s, i })).sort((a, b) => ((a.i * 7 + 3) % steps.length) - ((b.i * 7 + 3) % steps.length));
  if (order.every((x, k) => x.i === k)) order.reverse();
  const ol = h('ol', { class: 'method-list' }); const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
  let checked = false;
  const draw = (focusIdx, which) => {
    ol.replaceChildren(...order.map((m, k) => h('li', { 'data-mark': checked ? (m.i === k ? 'ok' : 'bad') : null }, h('span', {}, m.s), h('span', { class: 'mv' },
      h('button', { class: 'icon-btn', 'aria-label': 'Move up: ' + m.s, disabled: k === 0, onclick: () => { [order[k - 1], order[k]] = [order[k], order[k - 1]]; checked = false; draw(k - 1, 0); } }, '▲'),
      h('button', { class: 'icon-btn', 'aria-label': 'Move down: ' + m.s, disabled: k === order.length - 1, onclick: () => { [order[k + 1], order[k]] = [order[k], order[k + 1]]; checked = false; draw(k + 1, 1); } }, '▼')))));
    if (focusIdx != null) ol.children[focusIdx]?.querySelectorAll('button')[which]?.focus();
  };
  draw();
  return h('div', { class: 'activity' }, h('p', {}, intro), ol, h('button', { class: 'btn primary', onclick: () => { checked = true; draw(); const ok = order.filter((m, k) => m.i === k).length; fb.textContent = `${ok} of ${order.length} in the correct position.` + (ok === order.length ? ' Sequence complete!' : ''); if (ok === order.length) app.completeLab(id); } }, 'Check order'), fb);
}


const motionOK = app => !app.reducedMotion;

/** Label-a-diagram task: numbered markers on an SVG, a select per number. */
function labelTask({ id, app, intro, svg, labels, options }) {
  const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
  const rows = labels.map((l, i) => {
    const sid = `${id}-l${i}`;
    const s = h('select', { id: sid }, h('option', { value: '' }, 'Choose…'), options.map(o => h('option', { value: o }, o)));
    return h('div', { class: 'ctrl sort-row' }, h('label', { for: sid }, `Label ${i + 1}`), s);
  });
  const fig = h('figure', { class: 'diagram' }); fig.innerHTML = svg;
  fig.append(h('figcaption', {}, 'Numbered labels point to structures. Text alternative: ' + labels.map((l, i) => `${i + 1}: ${l.where}`).join('; ') + '.'));
  const check = h('button', { class: 'btn primary', onclick: () => {
    let ok = 0;
    rows.forEach((r, i) => { const good = r.querySelector('select').value === labels[i].name; r.dataset.mark = good ? 'ok' : 'bad'; if (good) ok++; let w = r.querySelector('.why'); if (!w) { w = h('div', { class: 'why' }); r.append(w); } w.textContent = good ? labels[i].fn : 'Look at the position: ' + labels[i].where + '.'; });
    fb.textContent = `${ok} of ${labels.length} correct.` + (ok === labels.length ? ' All labelled — activity complete.' : '');
    if (ok === labels.length) app.completeLab(id);
  } }, 'Check labels');
  return h('div', { class: 'activity' }, h('p', {}, intro), h('div', { class: 'split' }, fig, h('div', { class: 'sort-list' }, rows)), check, fb);
}

const EYE_SVG = `<svg viewBox="0 0 420 300" role="img" aria-label="Simplified cross-section of the human eye with numbered labels" class="eye-svg">
<defs><marker id="dot" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5"><circle cx="3" cy="3" r="3" fill="currentColor"/></marker></defs>
<g fill="none" stroke="currentColor" stroke-width="2">
<circle cx="210" cy="150" r="112" stroke-width="6" opacity=".55"/>
<path d="M300 92 A108 108 0 0 1 300 208" stroke-width="5" stroke-dasharray="1 0" opacity=".9"/>
<path d="M112 98 Q72 150 112 202" stroke-width="3"/>
<ellipse cx="135" cy="150" rx="16" ry="38" stroke-width="3"/>
<line x1="118" y1="102" x2="118" y2="128" stroke-width="4"/><line x1="118" y1="172" x2="118" y2="198" stroke-width="4"/>
<ellipse cx="136" cy="92" rx="10" ry="7" stroke-width="3"/><ellipse cx="136" cy="208" rx="10" ry="7" stroke-width="3"/>
<line x1="136" y1="99" x2="136" y2="112" stroke-dasharray="3 2"/><line x1="136" y1="201" x2="136" y2="188" stroke-dasharray="3 2"/>
<path d="M318 140 L392 132 M318 160 L392 168" stroke-width="3"/>
</g>
<g font-size="15" font-weight="700" fill="currentColor" stroke="none">
<line x1="86" y1="150" x2="40" y2="150" stroke="currentColor"/><circle cx="30" cy="150" r="11" fill="none" stroke="currentColor"/><text x="25" y="155">1</text>
<line x1="118" y1="115" x2="60" y2="70" stroke="currentColor"/><circle cx="52" cy="62" r="11" fill="none" stroke="currentColor"/><text x="47" y="67">2</text>
<line x1="140" y1="150" x2="175" y2="285" stroke="currentColor"/><circle cx="178" cy="292" r="0" /><text x="170" y="296">3</text>
<line x1="136" y1="86" x2="150" y2="18" stroke="currentColor"/><text x="146" y="14">4</text>
<line x1="136" y1="196" x2="90" y2="270" stroke="currentColor"/><text x="80" y="285">5</text>
<line x1="304" y1="110" x2="350" y2="60" stroke="currentColor"/><text x="354" y="58">6</text>
<line x1="380" y1="150" x2="400" y2="210" stroke="currentColor"/><text x="398" y="228">7</text>
<line x1="250" y1="40" x2="270" y2="14" stroke="currentColor"/><text x="272" y="14">8</text>
</g></svg>`;

export const ACTIVITIES = {
  controlSort: { title: 'Receptor, coordination centre or effector?', spec: ['4.5.1'], render: app => sortTask({ id: 'controlSort', app,
    intro: 'Every control system has receptors, coordination centres and effectors. Classify each part.',
    categories: ['Receptor', 'Coordination centre', 'Effector'],
    items: [
      { text: 'Light-sensitive cells in the retina', cat: 'Receptor' },
      { text: 'Temperature receptors in the skin', cat: 'Receptor' },
      { text: 'The brain', cat: 'Coordination centre', why: 'The brain processes information and coordinates a response; it is not itself an effector.' },
      { text: 'The spinal cord', cat: 'Coordination centre' },
      { text: 'The pancreas monitoring blood glucose concentration', cat: 'Coordination centre', why: 'AQA names the pancreas as a coordination centre for blood glucose.' },
      { text: 'The biceps muscle', cat: 'Effector', why: 'Muscles are effectors: they contract.' },
      { text: 'A sweat gland', cat: 'Effector', why: 'Glands are effectors: they secrete.' },
      { text: 'The adrenal gland releasing adrenaline', cat: 'Effector' }
    ], explain: 'Receptors detect stimuli; coordination centres (brain, spinal cord, pancreas) receive and process information; effectors (muscles or glands) bring about responses.' }) },

  pathwaySequence: { title: 'Stimulus to response', spec: ['4.5.2.1'], render: app => sequenceTask({ id: 'pathwaySequence', app,
    intro: 'A ball is thrown towards you and you catch it. Put the steps in order.',
    steps: ['Stimulus: light reflected from the moving ball', 'Receptors in the retina detect the light', 'Impulses travel along sensory neurones (optic nerve) to the brain', 'The brain (coordinator) processes the information', 'Impulses travel along motor neurones to arm and hand muscles', 'Effectors: muscles contract', 'Response: you catch the ball'] }) },

  neuroneSort: { title: 'Sensory, relay or motor?', spec: ['4.5.2.1'], render: app => sortTask({ id: 'neuroneSort', app,
    intro: 'Decide which type of neurone each statement describes. Some describe all neurones.',
    categories: ['Sensory neurone', 'Relay neurone', 'Motor neurone', 'All neurones'],
    items: [
      { text: 'Carries impulses from a receptor to the CNS', cat: 'Sensory neurone' },
      { text: 'Found inside the CNS, linking other neurones', cat: 'Relay neurone' },
      { text: 'Carries impulses from the CNS to an effector', cat: 'Motor neurone' },
      { text: 'Its axon ends on muscle fibres', cat: 'Motor neurone' },
      { text: 'Its cell body sits in a swelling (ganglion) just outside the spinal cord', cat: 'Sensory neurone', why: 'The dorsal root ganglion contains sensory neurone cell bodies.' },
      { text: 'Has a cell body with a nucleus', cat: 'All neurones' },
      { text: 'Passes signals on to the next cell across a synapse', cat: 'All neurones', why: 'Sensory and relay neurones synapse with neurones; motor neurones pass the signal to a muscle at a similar junction.' }
    ], explain: 'All three types carry electrical impulses. Their position in the pathway — and the direction they carry impulses — is what differs.' }) },

  actionPotential: { title: 'What travels along a neurone?', spec: ['4.5.2.1'], render: app => {
    const W = 640, Hh = 220;
    const cv = h('canvas', { width: W, height: Hh, class: 'ap-canvas', role: 'img', 'aria-label': 'Animated axon. A short region where the charges across the membrane are reversed moves from left to right. Charges stay in place; only the region of change moves.' });
    const st = { x: 0, playing: motionOK(app), speed: 1, myelin: false, raf: 0 };
    const readout = h('p', { class: 'readout', 'aria-live': 'polite' });
    const draw = () => {
      const c = cv.getContext('2d'); const css = getComputedStyle(cv);
      const fg = css.color || '#dfe6ff'; c.clearRect(0, 0, W, Hh);
      const top = 70, bot = 150, L = 40, R = W - 30;
      c.fillStyle = 'rgba(140,150,220,0.15)'; c.fillRect(L, top, R - L, bot - top);
      c.strokeStyle = fg; c.lineWidth = 2; c.beginPath(); c.moveTo(L, top); c.lineTo(R, top); c.moveTo(L, bot); c.lineTo(R, bot); c.stroke();
      if (st.myelin) { c.fillStyle = 'rgba(240,230,200,0.35)'; for (let x = L + 10; x < R - 50; x += 90) { c.fillRect(x, top - 18, 78, 14); c.fillRect(x, bot + 4, 78, 14); } }
      const pos = L + st.x * (R - L);
      c.font = 'bold 18px system-ui, sans-serif'; c.textAlign = 'center';
      for (let x = L + 12; x < R; x += 24) {
        const d = x - pos; const active = d > -22 && d < 22; const recovering = d <= -22 && d > -70;
        c.fillStyle = active ? '#ffb347' : fg;
        c.fillText(active ? '−' : '+', x, top - (st.myelin ? 24 : 8));
        c.fillText(active ? '+' : '−', x, top + 22);
        c.fillText(active ? '+' : '−', x, bot - 8);
        c.fillText(active ? '−' : '+', x, bot + (st.myelin ? 38 : 22));
        if (recovering) { c.fillStyle = 'rgba(255,180,70,0.15)'; c.fillRect(x - 12, top, 24, bot - top); }
      }
      c.strokeStyle = '#ffb347'; c.lineWidth = 3; c.setLineDash([6, 4]); c.strokeRect(pos - 24, top - 30, 48, bot - top + 60); c.setLineDash([]);
      c.fillStyle = fg; c.font = '13px system-ui, sans-serif'; c.textAlign = 'left';
      c.fillText('outside the neurone', L, 22); c.fillText('inside (axon)', L, (top + bot) / 2 + 5); c.fillText('Dashed box: the impulse — a region where the charges across the membrane are reversed', L, Hh - 8);
      readout.textContent = `Impulse position: ${Math.round(st.x * 100)}% along the axon. ${st.myelin ? 'Myelin sheath on: the impulse travels faster.' : 'No myelin sheath.'}`;
    };
    let last = 0;
    const loop = t => { const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (st.playing) { st.x += dt * 0.18 * st.speed * (st.myelin ? 2.5 : 1); if (st.x > 1) st.x = 0; } draw(); if (cv.isConnected) st.raf = requestAnimationFrame(loop); };
    requestAnimationFrame(t => { last = t; loop(t); });
    const play = h('button', { class: 'btn', onclick: () => { st.playing = !st.playing; play.textContent = st.playing ? 'Pause' : 'Play'; } }, st.playing ? 'Pause' : 'Play');
    const check = h('div', {}, h('p', {}, h('strong', {}, 'Check: '), 'What moves from one end of the axon to the other?'),
      ...[['Electrons flowing along the inside of the axon', false], ['A region where the charges across the membrane are briefly reversed', true], ['A tiny particle carried by the blood', false]].map(([t, ok]) => h('button', { class: 'btn ghost small', onclick: e => { const fbk = e.target.parentNode.querySelector('.feedback'); fbk.dataset.mark = ok ? 'ok' : 'bad'; fbk.textContent = ok ? '✓ Correct. The charges stay roughly where they are; the change moves along, like a stadium wave: people stand up and sit down in place, but the wave travels round.' : '✗ Not quite. Nothing flows along the axon like current in a wire. The impulse is a change across the membrane that travels along it.'; if (ok) app.completeLab('actionPotential'); } }, t)),
      h('div', { class: 'feedback', 'aria-live': 'polite' }));
    return h('div', { class: 'activity' },
      h('p', {}, 'A nerve impulse is an electrical signal — but it is not electrons flowing along the neurone like current in a wire. At rest the inside of the membrane is negative compared with the outside. During an impulse this is briefly reversed, and the reversal spreads to the next part of the membrane. Behind it, the membrane recovers.'),
      cv, readout,
      h('div', { class: 'row' }, play,
        h('button', { class: 'btn ghost', onclick: () => { st.playing = false; play.textContent = 'Play'; st.x = Math.min(1, st.x + 0.05); draw(); } }, 'Step ▶'),
        h('button', { class: 'btn ghost', onclick: () => { st.x = 0; draw(); } }, 'Restart'),
        checkbox({ label: 'Myelin sheath', checked: false, onChange: v => { st.myelin = v; draw(); } }),
        slider({ label: 'Animation speed', min: 0.25, max: 2, step: 0.25, value: 1, format: v => v + '×', onInput: v => st.speed = v })),
      h('p', { class: 'hint' }, 'Model, not to scale. Real impulses travel at roughly 1–100 m/s depending on the neurone. Advanced (beyond GCSE): the charge change is caused by ions moving across the membrane through channels, not along the axon.'),
      check);
  } },

  synapseSequence: { title: 'Crossing the synapse', spec: ['4.5.2.1'], render: app => sequenceTask({ id: 'synapseSequence', app,
    intro: 'Put the six stages of synaptic transmission in order.',
    steps: ['An electrical impulse arrives at the end of the first neurone', 'Vesicles move to the membrane and release neurotransmitter into the gap', 'Neurotransmitter diffuses across the gap', 'Neurotransmitter binds to receptors on the next neurone', 'A new electrical impulse is started in the next neurone', 'Neurotransmitter is removed, so the signal stops'] }) },

  reflexSequence: { title: 'The reflex arc', spec: ['4.5.2.1'], render: app => sequenceTask({ id: 'reflexSequence', app,
    intro: 'A finger touches a sharp pin. Put the reflex arc in order.',
    steps: ['Stimulus: the sharp pin', 'Pain receptors in the skin', 'Sensory neurone (cell body in the dorsal root ganglion)', 'Synapse, then relay neurone in the spinal cord', 'Synapse, then motor neurone (leaving through the ventral root)', 'Effector: muscle contracts', 'Response: the finger is pulled away'] }) },

  reflexPredict: { title: 'Predict: what if a pathway is damaged?', spec: ['4.5.2.1'], render: app => {
    const CASES = [
      { t: 'The sensory neurone from the hand is cut.', reflex: 'No', pain: 'No', why: 'No impulses reach the spinal cord, so neither the reflex nor the brain receives a signal.' },
      { t: 'The relay neurone of the reflex arc in the spinal cord is damaged, but the neurones going up to the brain are not.', reflex: 'No', pain: 'Yes', why: 'The reflex pathway is broken, but sensory impulses still travel up the spinal cord to the brain.' },
      { t: 'The motor neurone to the biceps is cut.', reflex: 'No', pain: 'Yes', why: 'The effector receives no impulses, so it cannot contract — even by choice. The brain still receives sensory impulses.' },
      { t: 'The spinal cord is injured above the level of the arm, so signals cannot pass between that part of the cord and the brain.', reflex: 'Yes', pain: 'No', why: 'The reflex arc is intact below the injury, so the withdrawal still happens, but impulses cannot reach the brain.' },
      { t: 'The skin of the hand is numbed with local anaesthetic, which stops the receptors producing impulses.', reflex: 'No', pain: 'No', why: 'No impulses start, so neither the reflex nor awareness happens.' }
    ];
    let right = 0; const done = new Set();
    const out = h('p', { class: 'score', 'aria-live': 'polite' });
    const cards = CASES.map((c, i) => {
      const fb = h('div', { class: 'feedback', 'aria-live': 'polite' }); let r = '', p = '';
      return h('div', { class: 'qcard' }, h('p', {}, h('strong', {}, `Case ${i + 1}. `), c.t),
        h('div', { class: 'row' },
          select({ label: 'Does the hand withdraw (reflex)?', value: '', options: [['', 'Choose…'], ['Yes', 'Yes'], ['No', 'No']], onChange: v => r = v }),
          select({ label: 'Does the person feel the pain?', value: '', options: [['', 'Choose…'], ['Yes', 'Yes'], ['No', 'No']], onChange: v => p = v }),
          h('button', { class: 'btn', onclick: () => { if (!r || !p) { fb.textContent = 'Choose both answers first.'; return; } const ok = r === c.reflex && p === c.pain; fb.dataset.mark = ok ? 'ok' : 'bad'; fb.textContent = (ok ? '✓ ' : `✗ Reflex: ${c.reflex}; pain felt: ${c.pain}. `) + c.why; if (!done.has(i)) { done.add(i); if (ok) right++; } out.textContent = `${right} of ${done.size} correct first time.`; if (done.size === CASES.length) app.completeLab('reflexPredict'); } }, 'Check')),
        h('button', { class: 'btn ghost small', onclick: () => app.envSet?.('reflex', { cut: ['sensory', 'relay', 'motor', 'none', 'none'][i] }) }, 'Show in 3D (where modelled)'), fb);
    });
    return h('div', { class: 'activity' }, h('p', {}, 'In the reflex arc, impulses also travel up the spinal cord to the brain — so you become aware of the pain, but only after the reflex has started. Predict what happens in each case.'), ...cards, out);
  } },

  brainSort: { title: 'Brain regions and their functions', spec: ['4.5.2.2'], sep: true, render: app => sortTask({ id: 'brainSort', app,
    intro: 'Match each function to the region of the brain responsible.',
    categories: ['Cerebral cortex', 'Cerebellum', 'Medulla'],
    items: [
      { text: 'Consciousness', cat: 'Cerebral cortex' },
      { text: 'Memory', cat: 'Cerebral cortex' },
      { text: 'Language', cat: 'Cerebral cortex' },
      { text: 'Intelligence', cat: 'Cerebral cortex' },
      { text: 'Coordinating muscular activity, e.g. balance when walking', cat: 'Cerebellum' },
      { text: 'Controlling heart rate', cat: 'Medulla' },
      { text: 'Controlling breathing rate', cat: 'Medulla' }
    ], explain: 'Cerebral cortex: consciousness, intelligence, memory and language. Cerebellum: coordination of muscular activity. Medulla: unconscious activities such as heartbeat and breathing.' }) },

  brainCases: { title: 'Brain investigators: fictional case files (Higher Tier)', spec: ['4.5.2.2'], level: 'higher', sep: true, render: app => {
    const CASES = [
      { t: 'Patient A (fictional) had a stroke. Since then they understand speech but struggle to find the words they want. Doctors studied which region was damaged.', region: 'Cerebral cortex', method: 'Studying patients with brain damage' },
      { t: 'During surgery for epilepsy, Patient B (fictional) is awake. A tiny electric current applied to one area makes their left hand twitch.', region: 'Cerebral cortex', method: 'Electrically stimulating the brain' },
      { t: 'Patient C (fictional) has an unsteady walk and poor balance. A scan shows a tumour at the back of the brain, below the cortex.', region: 'Cerebellum', method: 'MRI scanning' },
      { t: 'Patient D (fictional) has a slow, irregular breathing rhythm after an injury at the base of the brain, where it joins the spinal cord.', region: 'Medulla', method: 'MRI scanning' }
    ];
    const solved = new Set();
    const cards = CASES.map((c, i) => { const fb = h('div', { class: 'feedback', 'aria-live': 'polite' }); let r = '', m = '';
      return h('div', { class: 'qcard' }, h('p', {}, c.t), h('div', { class: 'row' },
        select({ label: 'Region involved', value: '', options: [['', 'Choose…'], ...['Cerebral cortex', 'Cerebellum', 'Medulla'].map(x => [x, x])], onChange: v => r = v }),
        select({ label: 'Method used to find out', value: '', options: [['', 'Choose…'], ...['Studying patients with brain damage', 'Electrically stimulating the brain', 'MRI scanning'].map(x => [x, x])], onChange: v => m = v }),
        h('button', { class: 'btn', onclick: () => { const ok = r === c.region && m === c.method; fb.dataset.mark = ok ? 'ok' : 'bad'; fb.textContent = ok ? '✓ Correct.' : `✗ Region: ${c.region}; method: ${c.method}.`; if (ok) solved.add(i); if (solved.size === CASES.length) app.completeLab('brainCases'); } }, 'Check')),
        h('button', { class: 'btn ghost small', onclick: () => app.envSet?.('brain', { highlight: { 'Cerebral cortex': 'cortex', Cerebellum: 'cerebellum', Medulla: 'medulla' }[c.region] }) }, 'Highlight in 3D'), fb); });
    return h('div', { class: 'activity' }, h('p', {}, 'Neuroscientists map brain regions to functions by studying patients with brain damage, by electrically stimulating parts of the brain, and with MRI scans. All patients here are fictional.'), ...cards,
      h('h4', {}, 'Evaluating methods'),
      table('Benefits and risks', ['Method', 'Benefit', 'Limitation or risk'], [
        ['Studying brain damage', 'Links a damaged region to a lost function in real people', 'Damage is rarely confined to one region; often studied after the event; cannot be planned'],
        ['Electrical stimulation', 'Direct test of what a small area does', 'Needs surgery (invasive); risk of infection and damage; only possible during operations'],
        ['MRI scanning', 'Non-invasive; detailed images of living brains', 'Expensive; shows structure or activity, not a complete explanation; unsuitable for some patients (e.g. metal implants)']]),
      h('p', { class: 'hint' }, 'The brain is complex and delicate, so investigating and treating brain disorders is very difficult: surgery may damage other areas, and many drugs cannot easily reach the brain.'));
  } },

  eyeLabel: { title: 'Label the eye', spec: ['4.5.2.3'], sep: true, render: app => labelTask({ id: 'eyeLabel', app,
    intro: 'Choose the correct name for each numbered structure. Feedback gives each structure’s function.',
    svg: EYE_SVG,
    options: ['Cornea', 'Iris', 'Lens', 'Ciliary muscle', 'Suspensory ligaments', 'Retina', 'Optic nerve', 'Sclera'],
    labels: [
      { name: 'Cornea', where: 'transparent curved front of the eye', fn: 'Cornea: transparent; refracts light into the eye.' },
      { name: 'Iris', where: 'coloured ring in front of the lens', fn: 'Iris: circular and radial muscles control pupil size and so the amount of light reaching the retina.' },
      { name: 'Lens', where: 'transparent oval structure behind the pupil', fn: 'Lens: changes shape to focus light onto the retina.' },
      { name: 'Ciliary muscle', where: 'ring of muscle above the lens', fn: 'Ciliary muscles: contract or relax to change the lens shape (accommodation).' },
      { name: 'Suspensory ligaments', where: 'fibres joining the ring of muscle to the lens (lower side)', fn: 'Suspensory ligaments: connect the ciliary muscles to the lens; tight → thin lens.' },
      { name: 'Retina', where: 'inner layer at the back of the eye', fn: 'Retina: contains receptors sensitive to light intensity and colour.' },
      { name: 'Optic nerve', where: 'cable leaving the back of the eye', fn: 'Optic nerve: carries impulses from the retina to the brain.' },
      { name: 'Sclera', where: 'tough white outer layer', fn: 'Sclera: tough outer layer that protects the eye.' }
    ] }) },

  glandMatch: { title: 'Glands and their hormones', spec: ['4.5.3.1'], render: app => sortTask({ id: 'glandMatch', app,
    intro: 'Which endocrine gland secretes each hormone?',
    categories: ['Pituitary gland', 'Thyroid', 'Adrenal gland', 'Pancreas', 'Ovary', 'Testis'],
    items: [
      { text: 'FSH', cat: 'Pituitary gland' }, { text: 'LH', cat: 'Pituitary gland' }, { text: 'TSH', cat: 'Pituitary gland' }, { text: 'ADH', cat: 'Pituitary gland' },
      { text: 'Thyroxine', cat: 'Thyroid' }, { text: 'Adrenaline', cat: 'Adrenal gland' },
      { text: 'Insulin', cat: 'Pancreas' }, { text: 'Glucagon (HT)', cat: 'Pancreas' },
      { text: 'Oestrogen', cat: 'Ovary' }, { text: 'Progesterone', cat: 'Ovary' }, { text: 'Testosterone', cat: 'Testis' }
    ], explain: 'The pituitary is the “master gland”: several of its hormones act on other glands (TSH on the thyroid; FSH and LH on the ovaries).' }) },

  compareSim: { title: 'Nervous or hormonal?', spec: ['4.5.3.1'], render: app => {
    const race = h('div', { class: 'race', role: 'img', 'aria-label': 'Comparison of a nerve impulse reaching the foot in about a hundredth of a second with a hormone carried in the blood, which takes tens of seconds to circulate.' });
    const run = () => {
      race.replaceChildren(
        h('div', { class: 'lane' }, h('span', {}, 'Nerve impulse (motor neurone, ~1 m)'), h('div', { class: 'track' }, h('div', { class: 'runner nerve', style: `animation-duration:${motionOK(app) ? 0.4 : 0}s` }, '⚡')), h('span', { class: 'time' }, '≈ 0.01–0.02 s')),
        h('div', { class: 'lane' }, h('span', {}, 'Hormone in the blood'), h('div', { class: 'track' }, h('div', { class: 'runner hormone', style: `animation-duration:${motionOK(app) ? 8 : 0}s` }, '⬢')), h('span', { class: 'time' }, '≈ tens of seconds to circulate; effects last minutes to days')));
    };
    run();
    return h('div', { class: 'activity' }, h('p', {}, 'Both systems coordinate the body, but in different ways. Animation speeds are illustrative (hormone time shown accelerated).'), race,
      h('button', { class: 'btn ghost', onclick: run }, 'Replay'),
      sortTask({ id: 'compareSim', app, intro: 'Classify each feature.', categories: ['Nervous system', 'Endocrine system', 'Both'],
        items: [
          { text: 'Signals are electrical impulses', cat: 'Nervous system' },
          { text: 'Chemicals carried in the blood', cat: 'Endocrine system' },
          { text: 'Very fast response', cat: 'Nervous system' },
          { text: 'Effects usually last longer', cat: 'Endocrine system' },
          { text: 'Acts on a precise target via a neurone', cat: 'Nervous system' },
          { text: 'Can affect many target organs around the body', cat: 'Endocrine system' },
          { text: 'Uses receptors, coordination and effectors to control the body', cat: 'Both' },
          { text: 'Uses chemicals that bind to receptors', cat: 'Both', why: 'Hormones bind to receptors on target cells; neurotransmitters bind to receptors at synapses.' }
        ] }));
  } },

  contraceptionCompare: { title: 'Contraception Laboratory: comparison tool', spec: ['4.5.3.5'], render: app => {
    const ids = METHOD_GROUPS.flatMap(g => g[2]);
    const f = { kind: 'all', time: 'all', sti: 'all' };
    const out = h('div', { class: 'table-wrap', 'aria-live': 'polite' });
    const show = id => { if (!app.envSet?.('contraception', { method: id })) announce('Open the Contraception Laboratory stop to see this method in 3D.'); else announce(`${CONTRACEPTION[id].short} shown in the laboratory.`); };
    const ul = list => h('ul', {}, (list || []).map(x => h('li', {}, x)));
    const draw = () => {
      const rows = ids.filter(id => { const c = CONTRACEPTION[id];
        return (f.kind === 'all' || (f.kind === 'h') === !!c.hormonal) && (f.time === 'all' || (f.time === 'p') === /^Permanent/.test(c.permanence)) && (f.sti === 'all' || !!c.sti); });
      out.replaceChildren(h('table', { class: 'compare-table' }, h('caption', {}, `Contraceptive methods compared (${rows.length} shown)`),
        h('thead', {}, h('tr', {}, ['Method', 'How it works', 'Hormonal?', 'Temporary or permanent?', 'STIs', 'Advantages', 'Limitations', 'Effectiveness over a year (NHS)', 'Model'].map(x => h('th', { scope: 'col' }, x)))),
        h('tbody', {}, rows.map(id => { const c = CONTRACEPTION[id];
          return h('tr', {}, h('th', { scope: 'row' }, c.short), h('td', {}, c.how), h('td', {}, c.hormonal ? `Yes: ${c.hormones}` : 'No'), h('td', {}, c.permanence), h('td', {}, c.sti ? 'Reduces the risk' : 'No protection'),
            h('td', {}, ul(c.pros)), h('td', {}, ul(c.cons)), h('td', {}, effText(c)), h('td', {}, h('button', { class: 'btn small', onclick: () => show(id), 'aria-label': `Show ${c.short} in the 3D laboratory` }, 'Show'))); }))));
    };
    draw();
    return h('div', { class: 'activity' },
      h('p', {}, 'Filter the methods, then use the table to compare them. Each "Show" button displays the method in the 3D Contraception Laboratory.'),
      h('div', { class: 'compare-filters' },
        select({ label: 'Type', value: 'all', options: [['all', 'All methods'], ['h', 'Hormonal'], ['n', 'Non-hormonal']], onChange: v => { f.kind = v; draw(); } }),
        select({ label: 'Duration', value: 'all', options: [['all', 'All'], ['t', 'Temporary or reversible'], ['p', 'Permanent']], onChange: v => { f.time = v; draw(); } }),
        select({ label: 'STIs', value: 'all', options: [['all', 'All'], ['y', 'Reduces STI risk']], onChange: v => { f.sti = v; draw(); } })),
      out,
      h('p', { class: 'callout' }, h('strong', {}, 'About the figures: '), 'effectiveness figures are from the NHS overview “How effective is contraception at preventing pregnancy?” (nhs.uk). Perfect use means always used correctly; typical use includes real-life mistakes. They describe large groups of people and are for comparison only, not personal advice. The menstrual cycle model in this app is illustrative: real cycles and ovulation timing vary, so it must not be used to plan contraception.'),
      h('p', { class: 'callout' }, h('strong', {}, 'Remember: '), 'hormonal methods, IUDs, diaphragms and sterilisation give no protection against sexually transmitted infections. Condoms reduce the risk (as does not having intercourse).'),
      sortTask({ id: 'contraceptionCompare', app, intro: 'Classify each method.', categories: ['Hormonal', 'Barrier', 'Other non-hormonal'],
        items: [
          { text: 'Combined pill', cat: 'Hormonal' }, { text: 'Implant', cat: 'Hormonal' }, { text: 'Injection or skin patch', cat: 'Hormonal' },
          { text: 'Hormonal IUS', cat: 'Hormonal', why: 'The IUS releases progestogen, so it is a hormonal method even though it sits in the uterus.' },
          { text: 'External condom', cat: 'Barrier' }, { text: 'Diaphragm', cat: 'Barrier' },
          { text: 'Spermicidal agent', cat: 'Other non-hormonal' }, { text: 'Vasectomy', cat: 'Other non-hormonal' },
          { text: 'Copper IUD', cat: 'Other non-hormonal', why: 'A copper IUD contains no hormones; copper affects sperm and eggs.' }
        ], explain: 'When evaluating methods, consider how it works, effectiveness with typical use, side effects, whether it must be remembered, reversibility and STI protection.' }),
      sortTask({ id: 'contraceptionSite', app, intro: 'Where does each method mainly act?', categories: ['Ovary (no egg released)', 'Cervix or vagina', 'Inside the uterus', 'Oviducts or sperm ducts'],
        items: [
          { text: 'Contraceptive implant', cat: 'Ovary (no egg released)' }, { text: 'Combined pill', cat: 'Ovary (no egg released)', why: 'It inhibits FSH, so no follicle matures in the ovary.' },
          { text: 'Diaphragm', cat: 'Cervix or vagina' }, { text: 'Spermicide', cat: 'Cervix or vagina' },
          { text: 'Copper IUD', cat: 'Inside the uterus' }, { text: 'Hormonal IUS', cat: 'Inside the uterus', why: 'It releases progestogen inside the uterus; the thicker cervical mucus is one of its effects.' },
          { text: 'Female sterilisation', cat: 'Oviducts or sperm ducts' }, { text: 'Vasectomy', cat: 'Oviducts or sperm ducts' }
        ], explain: 'Use the laboratory to check each one: the sperm stop where the method acts.' }));
  } },

  ivfSequence: { title: 'IVF step by step (Higher Tier)', spec: ['4.5.3.6'], level: 'higher', sep: true, render: app => h('div', {},
    sequenceTask({ id: 'ivfSequence', app, intro: 'Put the stages of IVF in order.', steps: IVF_STAGES.map(s => s.text) }),
    h('h4', {}, 'Evaluating IVF'),
    table('Issues with fertility treatment', ['Issue', 'Detail'], [
      ['Success rate', 'Many cycles do not result in a pregnancy, so treatment may be repeated.'],
      ['Emotional and physical stress', 'Repeated hormone treatment and procedures can be stressful.'],
      ['Multiple births', 'Inserting more than one embryo increases the chance of twins or triplets, which carries risks for mother and babies.'],
      ['Ethics', 'Unused embryos may be stored, donated or destroyed; people hold different views.']]),
    h('p', { class: 'hint' }, 'Biology-only, Higher Tier. FSH and LH may also be given to women who do not produce enough FSH, to stimulate eggs to mature (fertility drug).')) }
};
