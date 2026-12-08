/** Sorting, matching and sequencing activities (checked by selection, never by keyword). */
import { h, announce, table, slider, fmt } from '../ui/dom.js';
import { graphFigure } from '../ui/graph.js';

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

export const ACTIVITIES = {
  processes: { title: 'Six processes that keep a plant alive', spec: ['4.2.3.2', '4.4.1.1', '4.4.2.1', '4.1.3.2', '4.1.3.3'], render: app => sortTask({ id: 'processes', app,
    intro: 'Match each description to the correct process.',
    categories: ['Osmosis', 'Active transport', 'Transpiration', 'Photosynthesis', 'Translocation', 'Respiration'],
    items: [
      { text: 'Water enters root hair cells from dilute soil water', cat: 'Osmosis' },
      { text: 'Nitrate ions are absorbed against a concentration gradient', cat: 'Active transport' },
      { text: 'Water vapour diffuses out of the leaf through stomata', cat: 'Transpiration' },
      { text: 'Carbon dioxide and water make glucose using light energy', cat: 'Photosynthesis' },
      { text: 'Dissolved sugars move through the phloem to a developing fruit', cat: 'Translocation' },
      { text: 'Glucose is broken down to release energy, day and night', cat: 'Respiration' }
    ], explain: 'Water uptake (osmosis), mineral uptake (active transport), transpiration, photosynthesis, translocation and respiration are linked: change one and the others respond.' }) },
  transportCompare: { title: 'Osmosis or active transport?', spec: ['4.1.3.2', '4.1.3.3'], render: app => sortTask({ id: 'transportCompare', app,
    intro: 'Decide whether each statement describes osmosis, active transport or both.',
    categories: ['Osmosis', 'Active transport', 'Both'],
    items: [
      { text: 'Needs energy from respiration', cat: 'Active transport' },
      { text: 'Moves water molecules only', cat: 'Osmosis' },
      { text: 'Moves substances against a concentration gradient', cat: 'Active transport' },
      { text: 'Takes place across the cell membrane', cat: 'Both' },
      { text: 'Uses carrier proteins', cat: 'Active transport' },
      { text: 'Is a passive process', cat: 'Osmosis' },
      { text: 'Happens in root hair cells', cat: 'Both' }
    ] }) },
  xylemPhloem: { title: 'Xylem versus phloem', spec: ['4.2.3.2'], render: app => sortTask({ id: 'xylemPhloem', app,
    intro: 'Sort each feature into xylem, phloem or both.',
    categories: ['Xylem', 'Phloem', 'Both'],
    items: [
      { text: 'Transports water and mineral ions', cat: 'Xylem' }, { text: 'Transports dissolved sugars', cat: 'Phloem' },
      { text: 'Cells are dead when mature', cat: 'Xylem' }, { text: 'Made of living cells', cat: 'Phloem' },
      { text: 'Walls strengthened by lignin', cat: 'Xylem' }, { text: 'End walls with pores (sieve plates)', cat: 'Phloem' },
      { text: 'Transport only from roots upwards to leaves', cat: 'Xylem' }, { text: 'Transport upwards and downwards', cat: 'Phloem' },
      { text: 'Found in vascular bundles', cat: 'Both' }, { text: 'Movement driven by transpiration', cat: 'Xylem', why: 'Xylem: transpiration pulls the water column up.' },
      { text: 'Movement called translocation', cat: 'Phloem' }
    ] }) },
  leafMatch: { title: 'Leaf tissues and their functions', spec: ['4.2.3.1'], render: app => sortTask({ id: 'leafMatch', app,
    intro: 'Match each leaf tissue or structure to its main adaptation or function.',
    categories: ['Waxy cuticle', 'Upper epidermis', 'Palisade mesophyll', 'Spongy mesophyll', 'Xylem', 'Phloem', 'Guard cells'],
    items: [
      { text: 'Reduces water loss by evaporation', cat: 'Waxy cuticle' }, { text: 'Transparent, so light passes through', cat: 'Upper epidermis' },
      { text: 'Many chloroplasts; most photosynthesis', cat: 'Palisade mesophyll' }, { text: 'Air spaces for gas exchange', cat: 'Spongy mesophyll' },
      { text: 'Brings water and mineral ions into the leaf', cat: 'Xylem' }, { text: 'Carries sugars out of the leaf', cat: 'Phloem' },
      { text: 'Open and close stomata', cat: 'Guard cells' }
    ] }) },
  transpirationSteps: { title: 'The transpiration pathway', spec: ['4.2.3.2'], render: app => sequenceTask({ id: 'transpirationSteps', app,
    intro: 'Put the steps of the transpiration stream in order, starting in the soil.',
    steps: ['Water enters root hair cells by osmosis.', 'Water moves across the root to the xylem.', 'Water is pulled up the xylem in the stem.', 'Water moves from the xylem into mesophyll cells in the leaf.', 'Water evaporates from mesophyll cell surfaces into the air spaces.', 'Water vapour diffuses through the air spaces.', 'Water vapour diffuses out of the leaf through open stomata.'] }) },
  glucoseUses: { title: 'What happens to glucose?', spec: ['4.4.1.3'], render: app => {
    const uses = [
      { id: 'resp', label: 'Respiration', note: 'Releases energy in every living cell.' },
      { id: 'starch', label: 'Starch (storage)', note: 'Insoluble, so no effect on osmosis; stored in leaves, seeds and tubers.' },
      { id: 'fat', label: 'Fats and oils (storage)', note: 'Energy-dense stores, e.g. in seeds.' },
      { id: 'cellulose', label: 'Cellulose (cell walls)', note: 'Strengthens cell walls; needed for growth.' },
      { id: 'protein', label: 'Amino acids → proteins', note: 'Needs nitrate ions from the soil too.' }
    ];
    const vals = { resp: 30, starch: 25, fat: 10, cellulose: 20, protein: 15 };
    let nitrate = true;
    const fig = graphFigure({ title: 'How a leaf uses 100 units of glucose (your allocation)', yLabel: 'Units of glucose', bars: [] }, h);
    const msg = h('p', { class: 'feedback', 'aria-live': 'polite' });
    const redraw = () => {
      const total = Object.values(vals).reduce((a, b) => a + b, 0);
      fig.redraw({ title: 'How a plant uses 100 units of glucose (your allocation)', yLabel: 'Units of glucose', bars: uses.map(u => ({ label: u.label, value: 100 * vals[u.id] / total * (u.id === 'protein' && !nitrate ? 0 : 1) })) });
      msg.textContent = !nitrate ? 'Without nitrate ions the plant cannot make amino acids, so protein synthesis stops and growth is stunted (nitrate deficiency).' : vals.resp < 10 ? 'Too little respiration: cells cannot release enough energy for active transport and growth.' : vals.cellulose < 5 ? 'Too little cellulose: new cell walls cannot be made, so the plant cannot grow.' : 'A balanced allocation: the plant respires, grows (cellulose and proteins) and stores energy (starch, fats and oils).';
    };
    const sliders = uses.map(u => slider({ label: u.label, min: 0, max: 60, value: vals[u.id], onInput: v => { vals[u.id] = v; redraw(); } }));
    const q = sortTask({ id: 'glucoseUses', app, intro: 'Check your understanding: is each statement a real use of glucose in plants?', categories: ['True use', 'Not a use'],
      items: [{ text: 'Converted into insoluble starch for storage', cat: 'True use' }, { text: 'Used to make cellulose for cell walls', cat: 'True use' }, { text: 'Absorbed from the soil as food', cat: 'Not a use', why: 'Plants make their own glucose; they do not absorb food from the soil.' }, { text: 'Combined with nitrate ions to make amino acids', cat: 'True use' }, { text: 'Turned into magnesium for chlorophyll', cat: 'Not a use', why: 'Magnesium is an element absorbed as Mg²⁺ ions; it cannot be made from glucose.' }, { text: 'Used in respiration', cat: 'True use' }, { text: 'Converted to fats or oils for storage', cat: 'True use' }] });
    setTimeout(redraw, 0);
    return h('div', {}, h('p', {}, 'Allocate the glucose made by photosynthesis. The model shows the consequences.'), ...sliders,
      h('div', { class: 'ctrl ctrl-check' }, h('input', { type: 'checkbox', id: 'gu-n', checked: true, onchange: e => { nitrate = e.target.checked; redraw(); } }), h('label', { for: 'gu-n' }, 'Nitrate ions available from the soil')),
      fig, msg, h('ul', { class: 'notes' }, uses.map(u => h('li', {}, h('strong', {}, u.label + ': '), u.note))), h('hr'), q);
  } },
  hormoneUses: { title: 'Plant hormones and their uses (Higher Tier, Biology only)', spec: ['4.5.4.1', '4.5.4.2'], level: 'higher', render: app => sortTask({ id: 'hormoneUses', app,
    intro: 'Match each use or effect to the plant hormone responsible.',
    categories: ['Auxin', 'Gibberellin', 'Ethene'],
    items: [
      { text: 'Selective weedkiller for broad-leaved weeds', cat: 'Auxin' }, { text: 'Rooting powder for cuttings', cat: 'Auxin' },
      { text: 'Promoting growth in tissue culture', cat: 'Auxin' }, { text: 'Controlling ripening of fruit during storage and transport', cat: 'Ethene' },
      { text: 'Ending seed dormancy', cat: 'Gibberellin' }, { text: 'Promoting flowering', cat: 'Gibberellin' }, { text: 'Increasing fruit size', cat: 'Gibberellin' },
      { text: 'Initiating seed germination', cat: 'Gibberellin' }, { text: 'Controls cell division and fruit ripening', cat: 'Ethene' },
      { text: 'Phototropism and gravitropism', cat: 'Auxin' }
    ], explain: 'Auxins: weedkillers, rooting powders, tissue culture. Ethene: ripening. Gibberellins: end dormancy, promote flowering, increase fruit size.' }) },
  tissueCulture: { title: 'Tissue culture: cloning plants', spec: ['4.5.4.2', '4.1.2.3'], level: 'higher', render: app => {
    const steps = sequenceTask({ id: 'tissueCulture', app, intro: 'Put the tissue culture steps in order.', steps: ['Take small pieces of tissue (explants), often from meristems, of the parent plant.', 'Sterilise the explants to kill microorganisms.', 'Place them on sterile agar containing nutrients and hormones (e.g. auxin).', 'Cells divide by mitosis to form a mass of cells, then shoots.', 'Move to agar with a different hormone balance so roots form.', 'Transfer the plantlets to compost in a greenhouse.'] });
    const pros = table('Evaluating tissue culture', ['Advantage', 'Disadvantage'], [['Many identical plants quickly and in a small space', 'All clones share the same alleles: a new disease could kill them all'], ['Preserves rare or endangered species', 'Expensive, skilled, sterile laboratory needed'], ['Copies plants with desirable features (e.g. disease resistance)', 'Reduced genetic variation in crops']]);
    return h('div', {}, steps, pros);
  } },
  surfaceArea: { title: 'Surface area and absorption', spec: ['4.1.3.1', '4.2.3.2'], render: app => {
    let hairs = 4, len = 8;
    const out = h('div', { 'aria-live': 'polite' });
    const fig = graphFigure({ title: 'Absorbing surface', bars: [] }, h);
    const redraw = () => {
      const cellSA = 2 * (10 * 10 + 10 * 10 + 10 * 10); const hairSA = hairs * Math.PI * 1 * 2 * len * 10; // µm²; hair radius 1 µm×? scaled: each hair 2 µm diameter, len×10 µm
      const vol = 1000 + hairs * Math.PI * 1 * 1 * len * 10;
      const ratioPlain = cellSA / 1000, ratio = (cellSA + hairSA) / vol;
      fig.redraw({ title: 'Surface area : volume ratio', yLabel: 'Surface area ÷ volume (per µm)', bars: [{ label: 'Cube cell, no hairs', value: ratioPlain }, { label: `Cell with ${hairs} hairs of ${len * 10} µm`, value: ratio }], format: v => v.toFixed(2) });
      out.textContent = `Surface area ${Math.round(cellSA + hairSA)} µm², volume ${Math.round(vol)} µm³, SA:V = ${ratio.toFixed(2)} : 1 (plain cube 0.60 : 1). A long thin extension adds a lot of surface area for little extra volume.`;
      if (hairs >= 6 && len >= 10) app.completeLab('surfaceArea');
    };
    setTimeout(redraw, 0);
    return h('div', {}, h('p', {}, 'Model: a 10 µm cube-shaped cell. Add root-hair extensions (each 2 µm wide) and see how the surface area : volume ratio changes. (Real root hair cells have one hair up to about 1 mm long.)'),
      slider({ label: 'Number of extensions', min: 0, max: 10, value: hairs, onInput: v => { hairs = v; redraw(); } }),
      slider({ label: 'Length of each extension (×10 µm)', min: 1, max: 20, value: len, onInput: v => { len = v; redraw(); } }), fig, out,
      h('p', { class: 'hint' }, 'SA:V = surface area ÷ volume. Larger SA:V → faster exchange per unit volume.'));
  } },
  reaction: { title: 'Balancing the photosynthesis equation', spec: ['4.4.1.1'], render: app => {
    const counts = { co2: 1, h2o: 1, glu: 1, o2: 1 };
    const out = h('div', { class: 'feedback', 'aria-live': 'polite' });
    const tally = () => {
      const L = { C: counts.co2, H: 2 * counts.h2o, O: 2 * counts.co2 + counts.h2o }, R = { C: 6 * counts.glu, H: 12 * counts.glu, O: 6 * counts.glu + 2 * counts.o2 };
      const ok = L.C === R.C && L.H === R.H && L.O === R.O;
      out.dataset.mark = ok ? 'ok' : '';
      out.textContent = `Left: C ${L.C}, H ${L.H}, O ${L.O}. Right: C ${R.C}, H ${R.H}, O ${R.O}. ` + (ok ? '✓ Balanced! 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂. Every atom is conserved; light supplies energy, not atoms.' : 'Not balanced yet — atoms cannot be created or destroyed.');
      if (ok) app.completeLab('reaction');
      app.setEnvOption?.('equation', 'net');
    };
    const sp = (k, label) => slider({ label, min: 1, max: 12, value: 1, onInput: v => { counts[k] = v; tally(); } });
    setTimeout(tally, 0);
    return h('div', {}, h('p', {}, 'Word equation (required): carbon dioxide + water → glucose + oxygen (light energy absorbed by chlorophyll). Use the sliders to balance the symbol equation (supporting context — AQA requires you to recognise the symbols).'),
      sp('co2', 'Number of CO₂'), sp('h2o', 'Number of H₂O'), sp('glu', 'Number of C₆H₁₂O₆'), sp('o2', 'Number of O₂'), out,
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => { app.setEnvOption?.('equation', 'net'); app.setEnvOption?.('restart', 1); } }, 'Replay the atom animation'),
        app.pathway === 'advanced' ? h('button', { class: 'btn ghost', onclick: () => { app.setEnvOption?.('equation', 'oxygenSource'); } }, 'Where does the oxygen come from? (Beyond GCSE)') : null),
      h('p', { class: 'hint' }, 'In the 3D theatre each atom is tracked from reactants to products. The light arrow is energy, not particles.'));
  } },
  diagnostics: { title: 'Plant health diagnostic station', spec: ['4.3.3.1', '4.3.1.2', '4.3.1.4'], render: app => {
    const SPECS = [
      { id: 'nitrate', label: 'Specimen B', obs: ['Plant much smaller than the healthy control', 'Older leaves pale green/yellow all over', 'No spots, no insects, no mosaic'], answer: 'Nitrate deficiency', why: 'Stunted growth: nitrate is needed for amino acids and proteins.' },
      { id: 'magnesium', label: 'Specimen C', obs: ['Normal size', 'Yellow between the veins; veins stay green (chlorosis)', 'No spots, no insects'], answer: 'Magnesium deficiency', why: 'Chlorosis: magnesium is needed to make chlorophyll.' },
      { id: 'tmv', label: 'Specimen D', obs: ['Mosaic pattern of light and dark green patches', 'Leaves slightly distorted', 'Growth reduced'], answer: 'Tobacco mosaic virus', why: 'TMV causes a mosaic pattern of discolouration; less photosynthesis, so less growth.' },
      { id: 'blackspot', label: 'Specimen E (rose)', obs: ['Purple-black spots on leaves', 'Leaves yellowing and falling early'], answer: 'Rose black spot (fungus)', why: 'Fungal disease; spread by spores in water or wind. Treat with fungicides and remove affected leaves.' },
      { id: 'aphid', label: 'Specimen F', obs: ['Small green insects clustered on stem tips', 'Sticky leaves; slightly curled young leaves'], answer: 'Aphids (insect pests)', why: 'Aphids feed on phloem sap, removing sugars; they can also spread viruses.' }
    ];
    const opts = ['Healthy', 'Nitrate deficiency', 'Magnesium deficiency', 'Tobacco mosaic virus', 'Rose black spot (fungus)', 'Aphids (insect pests)'];
    let done = 0; const wrap = h('div', { class: 'diag' });
    SPECS.forEach((s, i) => {
      const fb = h('div', { class: 'feedback', 'aria-live': 'polite' }); const sid = 'dg' + i;
      const sel = h('select', { id: sid }, h('option', { value: '' }, 'Diagnosis…'), opts.map(o => h('option', {}, o)));
      wrap.append(h('div', { class: 'card' }, h('h4', {}, s.label), h('ul', {}, s.obs.map(o => h('li', {}, o))),
        h('div', { class: 'row' }, h('button', { class: 'btn ghost', onclick: () => app.focusAnchor?.('specimen_' + s.id) }, 'Look in 3D'), h('label', { for: sid, class: 'sr-only' }, 'Diagnosis for ' + s.label), sel,
          h('button', { class: 'btn', onclick: () => { const ok = sel.value === s.answer; fb.dataset.mark = ok ? 'ok' : 'bad'; fb.textContent = ok ? '✓ ' + s.why : '✗ Look again at the observations. Compare with the healthy plant.'; if (ok && !s.done) { s.done = true; done++; if (done === SPECS.length) { app.completeLab('diagnostics'); app.addJournal({ type: 'diagnosis', title: 'Diagnostic station report', text: SPECS.map(x => `${x.label}: ${x.answer}`).join('\n') }); } } } }, 'Confirm')), fb));
    });
    return h('div', {}, h('p', {}, 'Compare each specimen with the healthy tomato. Not all yellow leaves mean infectious disease.'), wrap,
      app.pathway === 'higher' || app.pathway === 'advanced' ? h('p', { class: 'callout' }, 'Higher Tier (Biology only): identification can use a gardening manual or website, taking infected plants to a laboratory, or testing kits containing monoclonal antibodies.') : null);
  } }
};
