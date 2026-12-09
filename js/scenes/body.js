/**
 * The body's communication network (organism scale; 1 unit ≈ 10 cm).
 * Nervous system: brain + spinal cord (CNS, cream), peripheral nerves (yellow), receptors (sense organs, skin),
 * effectors (muscles, glands). Endocrine system: pituitary, thyroid, adrenal glands, pancreas, ovaries or testes,
 * with hormone markers carried IN THE BLOOD to target organs (symbolic markers; each stands for many molecules).
 * Options: show ('all'|'cns'|'pns'|'receptors'|'effectors'|'endocrine'), signal (bool: stimulus → receptor → CNS →
 * effector, impulses as membrane bands), hormone (null|'adrenaline'|'insulin'|'glucagon'|'tsh'|'thyroxine'|'adh'|'fsh'|'lh'|'oestrogen'|'testosterone'),
 * axis ('none'|'thyroid'), sex ('female'|'male'), focus ('all'|gland: isolate one gland), pathway (TRH only shows
 * on the 'advanced' pathway), speed.
 */
import { THREE, V, PAL, bioMat, membraneMat, impulseMat, Pathway, curve, blobGeo, shaped, flowAlong, backdrop, lightRig, anchors, labelSprite, arrow, setOpacity, clamp, rng, instanced } from './common.js';
import { buildHumanoid, BODY_POS, organ } from './humanoid.js';

// Gland positions for this scene: adrenal glands sit as caps on the upper pole of each kidney; the pancreas lies
// across the back of the abdomen in front of the kidneys, below the adrenals, so it does not hide them.
const B = { ...BODY_POS, adrenalL: V(0.9, 0.99, -0.72), adrenalR: V(-0.9, 1.19, -0.72), pancreas: V(0.3, 0.6, -0.12) };

export const HORMONES = {
  adrenaline: { name: 'Adrenaline', from: 'adrenal', color: PAL.adrenaline, targets: ['heart', 'liver', 'muscle'], note: 'Adrenal glands → blood → heart (beats faster), liver (glycogen → glucose), muscles: prepares the body for “fight or flight”.' },
  insulin: { name: 'Insulin', from: 'pancreas', color: PAL.insulin, targets: ['liver', 'muscle'], note: 'Pancreas → blood → liver and muscle cells take up glucose and store it as glycogen.' },
  glucagon: { name: 'Glucagon (HT)', from: 'pancreas', color: PAL.glucagon, targets: ['liver'], note: 'Pancreas → blood → liver converts glycogen back into glucose.' },
  tsh: { name: 'TSH', from: 'pituitary', color: PAL.tsh, targets: ['thyroid'], note: 'Pituitary → blood → thyroid gland releases thyroxine.' },
  thyroxine: { name: 'Thyroxine', from: 'thyroid', color: PAL.thyroxine, targets: ['heart', 'liver', 'muscle', 'brain'], note: 'Thyroid → blood → most body cells: controls the basal metabolic rate.' },
  adh: { name: 'ADH', from: 'pituitary', color: PAL.adh, targets: ['kidney'], note: 'Pituitary → blood → kidneys reabsorb more water (Renal Expedition).' },
  fsh: { name: 'FSH', from: 'pituitary', color: PAL.fsh, targets: ['ovary'], note: 'Pituitary → blood → ovaries: an egg matures; the ovary makes oestrogen.' },
  lh: { name: 'LH', from: 'pituitary', color: PAL.lh, targets: ['ovary'], note: 'Pituitary → blood → ovary: stimulates the release of an egg (ovulation).' },
  oestrogen: { name: 'Oestrogen', from: 'ovary', color: 0x9a9a9a, targets: ['uterus', 'pituitary'], note: 'Ovaries → blood → uterus lining builds up; also acts on the pituitary.' },
  testosterone: { name: 'Testosterone', from: 'testis', color: PAL.testosterone, targets: ['testis', 'muscle'], note: 'Testes → blood → stimulates sperm production and male secondary sexual characteristics.' }
};

export function buildBody({ quality = 'high' } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group(); const R = rng(11);
  backdrop(group, '#1a1d52', '#05060f');
  lightRig(group, { sky: 0xf0f0ff, ground: 0x2a2040, keyPos: [8, 16, 18] });
  const fog = new THREE.FogExp2(0x070818, 0.008);
  const S = { show: 'all', signal: false, hormone: null, axis: 'none', sex: 'female', focus: 'all', pathway: null, T: 0, speed: 1 };
  const { skin, parts: skinParts } = buildHumanoid(group, { low });

  /* ── CNS */
  const cns = new THREE.Group(); group.add(cns);
  const brain = organ(blobGeo(0.8, { seg: low ? 40 : 64, amp: 0.035, freq: 7, seed: 2, sx: 1.0, sy: 0.78, sz: 1.18 }), 0xe0aaa2, { mottle: 0.4, mottleScale: 6 });
  brain.position.copy(B.brain).add(V(0, 0.1, -0.05)); brain.userData.pick = 'brain'; cns.add(brain);
  const cereb = organ(blobGeo(0.42, { seg: 32, amp: 0.03, freq: 9, sx: 1.4, sy: 0.7, sz: 0.9 }), 0xd29a92); cereb.position.set(0, 7.35, -0.62); cereb.userData.pick = 'cerebellum'; cns.add(cereb);
  const cordCrv = curve([[0, 7.25, -0.45], [0, 6.2, -0.72], [0, 4.6, -1.15], [0, 2.4, -1.2], [0, 0.4, -1.05], [0, -1.5, -1.0]]);
  const cordMat = impulseMat(0xf0e2c4, { swell: 0.02, emissiveStrength: 0.7 });
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCrv, 80, 0.13, 12, false), cordMat); cord.userData.pick = 'spinal cord'; cns.add(cord);
  // vertebral column (faint) around the cord
  const vert = []; for (let i = 0; i < 24; i++) { const p = cordCrv.getPointAt(0.04 + i * 0.04); vert.push({ p: [p.x, p.y, p.z - 0.08], s: [0.32, 0.18, 0.3] }); }
  const spine = instanced(new THREE.SphereGeometry(1, 12, 8), bioMat({ color: PAL.bone, opacity: 0.28, roughness: 0.8 }), vert); spine.userData.pick = 'vertebral column'; group.add(spine);

  /* ── PNS: nerves from the cord to the limbs and trunk */
  const pns = new THREE.Group(); group.add(pns);
  const nerveMat = bioMat({ color: 0xf2d27a, roughness: 0.5, rim: 0xfff0c0, rimStrength: 0.2 });
  const nerveRoutes = [];
  [-1, 1].forEach(sg => {
    nerveRoutes.push([[0, 5.6, -0.8], [sg * 1.0, 5.0, -0.5], [sg * 2.2, 4.6, -0.1], [sg * 2.75, 2.8, -0.02], [sg * 2.95, 1.0, 0.08], [sg * 3.12, -0.8, 0.32], [sg * 3.22, -1.9, 0.46]]);
    nerveRoutes.push([[0, -1.2, -1.0], [sg * 0.6, -3.5, -0.6], [sg * 0.95, -5.6, -0.1], [sg * 1.0, -8.0, 0.0], [sg * 0.9, -10.5, -0.05], [sg * 0.84, -13.2, 0.0]]);
    for (let k = 0; k < 6; k++) { const y = 4.0 - k * 1.0; nerveRoutes.push([[0, y, -1.15], [sg * 1.0, y - 0.2, -0.9], [sg * 1.75, y - 0.45, 0.1], [sg * 1.1, y - 0.6, 0.95]]); }
  });
  nerveRoutes.forEach((pts, i) => { const m = new THREE.Mesh(new THREE.TubeGeometry(curve(pts), 40, i % 8 < 2 ? 0.05 : 0.03, 6, false), nerveMat); m.userData.pick = 'nerve (peripheral nervous system)'; pns.add(m); });
  // the demo route uses impulse material: receptor in the right fingertip → sensory nerve → cord → brain → cord → motor nerve → right biceps
  const routeMat = (c) => impulseMat(c, { swell: 0.03, emissiveStrength: 0.8 });
  const sensPts = [[-3.25, -2.45, 0.5], [-3.12, -0.8, 0.34], [-2.95, 1.0, 0.1], [-2.75, 2.8, 0.0], [-2.2, 4.6, -0.08], [-1.0, 5.0, -0.5], [-0.05, 5.6, -0.82]];
  const sensC = curve(sensPts), upC = curve([[0, 5.6, -0.82], [0, 6.4, -0.7], [0, 7.4, -0.3], [0, 7.95, 0.0]]), downC = curve([[0.06, 7.95, 0.05], [0.06, 7.3, -0.35], [0.06, 6.3, -0.75], [0.06, 5.5, -0.85]]), motC = curve([[0.06, 5.5, -0.85], [-1.0, 4.9, -0.42], [-2.1, 4.5, 0.05], [-2.6, 3.6, 0.32], [-2.62, 3.1, 0.38]]);
  const rt = [[sensC, PAL.sensory, 0.05], [upC, PAL.relay, 0.04], [downC, PAL.relay, 0.04], [motC, PAL.motor, 0.05]].map(([c, col, r]) => { const mat = routeMat(col); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 60, r, 8, false), mat); m.visible = false; group.add(m); return { m, mat, len: c.getLength() }; });
  const routePath = new Pathway(rt.map(r => ({ mat: r.mat, len: r.len }))); routePath.setBand(0.8);

  /* ── receptors: eyes, ears, skin receptors */
  const recG = new THREE.Group(); group.add(recG);
  const eyeM = bioMat({ color: PAL.sclera, roughness: 0.3 }), irisM = bioMat({ color: PAL.iris, roughness: 0.4 });
  [-1, 1].forEach(sg => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 14), eyeM); e.position.set(sg * 0.34, 7.65, 1.08); e.userData.pick = 'eye (receptors: light)'; const ir = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), irisM); ir.position.set(sg * 0.34, 7.65, 1.207); recG.add(e, ir);
    const ear = new THREE.Mesh(blobGeo(0.2, { seg: 16, sx: 0.4, sy: 1.2, sz: 0.8 }), bioMat({ color: 0xe8b898 })); ear.position.set(sg * 1.12, 7.55, -0.1); ear.userData.pick = 'ear (receptors: sound, balance)'; recG.add(ear); });
  const skinRec = []; for (let i = 0; i < 60; i++) { const sg = i % 2 ? 1 : -1; const u = R(); const p = i < 30 ? curve([[sg * 3.05, 0.6, 0.3], [sg * 3.2, -1.6, 0.45], [sg * 3.25, -2.45, 0.5]]).getPointAt(u) : V((R() - 0.5) * 3.2, -4 + R() * 9, 1.05 + R() * 0.15); skinRec.push({ p: [p.x + (R() - 0.5) * 0.2, p.y, p.z + 0.12], s: 0.045 }); }
  const skinRecM = instanced(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: PAL.sensory, emissive: PAL.sensory, emissiveIntensity: 0.4 }), skinRec); skinRecM.userData.pick = 'receptors in the skin (touch, pressure, temperature, pain)'; recG.add(skinRecM);
  const tongue = organ(blobGeo(0.18, { seg: 12, sx: 1, sy: 0.35, sz: 1.3 }), 0xd8707a); tongue.position.set(0, 6.9, 0.98); tongue.scale.setScalar(0.7); tongue.userData.pick = 'tongue (receptors: taste)'; recG.add(tongue);

  /* ── effectors: muscles (and glands, below) */
  const effG = new THREE.Group(); group.add(effG);
  const musM = bioMat({ color: PAL.muscle, roughness: 0.55, opacity: 0.85, rim: 0xffb0a0, rimStrength: 0.2 });
  const muscles = [[-2.55, 3.15, 0.38, 0.28, 0.85, 0.28, 'biceps (effector)'], [2.55, 3.15, 0.38, 0.28, 0.85, 0.28, 'biceps (effector)'], [-0.95, -7.8, 0.35, 0.55, 1.6, 0.5, 'thigh muscle (effector)'], [0.95, -7.8, 0.35, 0.55, 1.6, 0.5, 'thigh muscle (effector)'], [-0.6, 0.0, 0.95, 0.45, 1.4, 0.18, 'abdominal muscle'], [0.6, 0.0, 0.95, 0.45, 1.4, 0.18, 'abdominal muscle']];
  const muscleMeshes = muscles.map(([x, y, z, sx, sy, sz, n]) => { const m = new THREE.Mesh(blobGeo(1, { seg: 24, amp: 0.04 }), musM); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.userData.pick = n; effG.add(m); return m; });
  // context organs (faint): heart, lungs, liver, kidneys, stomach
  const ctxG = new THREE.Group(); group.add(ctxG);
  const heart = organ(shaped(0.62, 32, (x, y, z) => [x * (1 - 0.3 * (y + 1) / 2), y * 1.1 - 0.25 * x * x, z * 0.85]), 0xb8323a, { opacity: 0.85 }); heart.position.copy(B.heart); heart.rotation.z = -0.4; heart.userData.pick = 'heart'; ctxG.add(heart);
  const liver = organ(shaped(1, 32, (x, y, z) => [x * 1.35, y * 0.55 * (1 - 0.35 * x), z * 0.8]), 0x8a3a30, { opacity: 0.7 }); liver.position.copy(B.liver); liver.rotation.z = 0.15; liver.userData.pick = 'liver'; ctxG.add(liver);
  const kidMeshes = [B.kidneyL, B.kidneyR].map(p => { const k = organ(shaped(0.42, 24, (x, y, z) => [x * 0.75 - 0.25 * Math.max(0, 0.5 - y * y) * Math.sign(p.x) * 0, y * 1.25, z * 0.6]), 0x8f3a3a, { opacity: 0.8 }); k.position.copy(p); k.userData.pick = 'kidney'; ctxG.add(k); return k; });
  const lungM = bioMat({ color: 0xe89aa0, opacity: 0.25, roughness: 0.6, depthWrite: false }); [-1, 1].forEach(sg => { const l = new THREE.Mesh(shaped(1, 24, (x, y, z) => [x * 0.8 * (1 - 0.5 * (y + 1) / 2), y * 1.4, z * 0.8]), lungM); l.position.set(sg * 1.05, 3.6, -0.15); l.userData.pick = 'lungs'; ctxG.add(l); });
  const stomach = organ(shaped(0.6, 24, (x, y, z) => [x * 1.2, y * 0.8 + 0.2 * x, z * 0.7]), 0xd89a8a, { opacity: 0.6 }); stomach.position.copy(B.stomach); stomach.userData.pick = 'stomach'; ctxG.add(stomach);

  /* ── endocrine glands */
  const endo = new THREE.Group(); group.add(endo);
  const gl = (geo, color, pos, name, rot = 0) => { const m = organ(geo, color, { emissive: color, emissiveIntensity: 0.12 }); m.position.copy(pos); m.rotation.z = rot; m.userData.pick = name; endo.add(m); return m; };
  const glands = {
    pituitary: gl(blobGeo(0.12, { seg: 16, sx: 1.2, sy: 0.9 }), PAL.pituitary, B.pituitary, 'pituitary gland'),
    hypothalamus: gl(blobGeo(0.1, { seg: 12, sx: 1.4, sy: 0.7 }), PAL.hypothalamus, B.hypothalamus, 'hypothalamus (brain)'),
    thyroid: gl(shaped(0.21, 24, (x, y, z) => [x * 1.4, y * 0.75 * (1 - 0.5 * Math.exp(-x * x * 8)), z * 0.45]), PAL.thyroid, B.thyroid, 'thyroid gland'),
    adrenalL: gl(shaped(0.2, 16, (x, y, z) => [x * 0.9, y * 0.7 + 0.25 * (1 - x * x), z * 0.5]), PAL.adrenal, B.adrenalL, 'adrenal gland'),
    adrenalR: gl(shaped(0.2, 16, (x, y, z) => [x * 0.9, y * 0.7 + 0.25 * (1 - x * x), z * 0.5]), PAL.adrenal, B.adrenalR, 'adrenal gland'),
    pancreas: gl(shaped(0.5, 24, (x, y, z) => [x * 1.9, y * 0.35 * (1.2 - 0.4 * x), z * 0.4]), PAL.pancreas, B.pancreas, 'pancreas', 0.15),
    ovaryL: gl(blobGeo(0.16, { seg: 14, sx: 1.4, sy: 0.9 }), PAL.ovary, B.ovaryL, 'ovary'),
    ovaryR: gl(blobGeo(0.16, { seg: 14, sx: 1.4, sy: 0.9 }), PAL.ovary, B.ovaryR, 'ovary'),
    testisL: gl(blobGeo(0.17, { seg: 14, sx: 0.85, sy: 1.25 }), PAL.testis, B.testisL, 'testis'),
    testisR: gl(blobGeo(0.17, { seg: 14, sx: 0.85, sy: 1.25 }), PAL.testis, B.testisR, 'testis')
  };
  const uterus = organ(shaped(0.42, 24, (x, y, z) => [x * (0.6 + 0.4 * (y + 1) / 2), y * 0.9, z * 0.55]), PAL.uterus, { opacity: 0.9 }); uterus.position.copy(B.uterus); uterus.userData.pick = 'uterus'; endo.add(uterus);
  const glandLabels = new THREE.Group(); group.add(glandLabels);
  const GL = [['Pituitary gland', 'pituitary', B.pituitary, [0, -0.05, 0.12]], ['Thyroid gland', 'thyroid', B.thyroid, [0.25, 0, 0.12]], ['Adrenal gland (on top of kidney)', 'adrenal', B.adrenalL, [0.05, 0.12, 0.15]], ['Adrenal gland', 'adrenal', B.adrenalR, [-0.05, 0.12, 0.15]], ['Pancreas', 'pancreas', B.pancreas, [0.6, 0, 0.22]], ['Kidney', 'kidney', B.kidneyL, [0.2, -0.2, 0.3]], ['Ovary', 'gonad', B.ovaryL, [0.1, 0, 0.12]], ['Ovary', 'gonad', B.ovaryR, [-0.1, 0, 0.12]], ['Uterus', 'uterusLab', B.uterus, [0, 0.1, 0.25]], ['Testis', 'gonad', B.testisL, [0.1, 0, 0.15]], ['Testis', 'gonad', B.testisR, [-0.1, 0, 0.15]]];
  GL.forEach(([t, k, p, [dx, dy, dz]]) => { const s = labelSprite(t, { px: 0.026 }); s.position.set(p.x + dx, p.y + dy, p.z + dz); s.userData.gland = k; s.userData.side = Math.sign(p.x); s.userData.male = t === 'Testis'; s.userData.female = t === 'Ovary' || t === 'Uterus'; glandLabels.add(s); });

  /* ── blood vessels (faint) and hormone transport */
  const vesM = bioMat({ color: PAL.artery, opacity: 0.32, roughness: 0.5, depthWrite: false });
  const aorta = curve([[0.3, 3.2, 0.2], [0.35, 4.3, -0.1], [-0.1, 4.2, -0.75], [-0.05, 2.5, -0.85], [0, 0.5, -0.85], [0, -2.6, -0.7], [0, -3.4, -0.5]]);
  const vessels = new THREE.Group(); group.add(vessels);
  vessels.add(new THREE.Mesh(new THREE.TubeGeometry(aorta, 60, 0.16, 10, false), vesM));
  [[[0.1, 4.25, -0.4], [0.15, 5.2, 0.25], [0.12, 6.6, 0.3], [0.05, 7.4, 0.2]], [[0, 1.2, -0.85], [-0.6, 1.5, -0.1], [-0.9, 1.75, 0.3]], [[0, 1.0, -0.85], [0.6, 0.9, -0.5], [0.95, 0.35, -0.7]], [[0, -2.8, -0.7], [-0.9, -6, 0.1], [-0.95, -9, 0.1]], [[0, 4.2, -0.6], [-1.6, 4.5, -0.1], [-2.7, 3.2, 0.1]]].forEach(p => vessels.add(new THREE.Mesh(new THREE.TubeGeometry(curve(p), 30, 0.07, 8, false), vesM)));
  const aortaLUT = []; for (let i = 0; i <= 120; i++) aortaLUT.push({ u: i / 120, p: aorta.getPointAt(i / 120) });
  function nearestOnAorta(p) { let best = aortaLUT[0], bd = Infinity; for (const e of aortaLUT) { const d = e.p.distanceToSquared(p); if (d < bd) { bd = d; best = e; } } return best; }
  const POS = { pituitary: B.pituitary, thyroid: B.thyroid, adrenal: B.adrenalL, pancreas: B.pancreas, ovary: B.ovaryL, testis: B.testisL, heart: B.heart, liver: B.liver, muscle: V(-2.55, 3.15, 0.38), kidney: B.kidneyL, brain: B.brain, uterus: B.uterus };
  const hormoneGeo = new THREE.OctahedronGeometry(0.09, 0);
  let flows = [];
  function setHormone(id) {
    flows.forEach(f => { group.remove(f.group, f.extra); f.extra.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); }); }); flows = [];
    if (!id || !HORMONES[id]) return;
    const H = HORMONES[id]; const src = POS[H.from];
    // the secretion stage: markers leave the gland into its vein (short emerging puff), shown at the gland
    const rel = new THREE.Group(); const relMat = new THREE.MeshStandardMaterial({ color: H.color, emissive: H.color, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(hormoneGeo, relMat); m.userData.ph = i / 6; m.userData.pick = H.name + ' leaving the gland and entering the blood'; rel.add(m); }
    const relLab = labelSprite(`${H.name.replace(' (HT)', '')} secreted into the blood`, { px: 0.024, color: '#ffffff' }); relLab.position.copy(src).add(V(0, 0.05, 0.2)); relLab.userData.labelPriority = 2; rel.add(relLab);
    const entry = nearestOnAorta(src);
    const releaseFlow = { group: rel, extra: new THREE.Group(), update(dt) { rel.children.forEach(m => { if (!m.isMesh) return; m.userData.ph = (m.userData.ph + dt * 0.35) % 1; m.position.copy(src).lerp(entry.p, m.userData.ph); m.scale.setScalar(0.6 + 0.4 * Math.sin(m.userData.ph * Math.PI)); }); } };
    group.add(rel, releaseFlow.extra); flows.push(releaseFlow);
    const vein = new THREE.Mesh(new THREE.TubeGeometry(curve([src, src.clone().lerp(entry.p, 0.5).add(V(0, 0, -0.1)), entry.p]), 16, 0.035, 6, false), vesM); releaseFlow.extra.add(vein);
    for (const t of H.targets) {
      const dst = POS[t]; // route: gland → its vein → main blood vessels (aorta region) → branch to the target organ
      const exit = nearestOnAorta(dst); const a = Math.min(entry.u, exit.u), b = Math.max(entry.u, exit.u);
      const along = []; for (let k = 1; k < 4; k++) along.push(aorta.getPointAt(a + (b - a) * k / 4));
      if (entry.u > exit.u) along.reverse();
      const c = curve([src, entry.p, ...along, exit.p, dst]);
      const f = flowAlong(c, { types: [{ geo: hormoneGeo, mat: new THREE.MeshStandardMaterial({ color: H.color, emissive: H.color, emissiveIntensity: 0.45, roughness: 0.4 }), n: low ? 10 : 18, pick: H.name + ' (hormone, symbolic marker)' }], radius: 0.06, speed: 0.09, rand: R });
      const extra = new THREE.Group(); f.extra = extra; group.add(f.group, extra); flows.push(f);
      const tgt = new THREE.Mesh(new THREE.TorusGeometry(t === 'brain' ? 0.5 : 0.3, 0.02, 8, 32), new THREE.MeshBasicMaterial({ color: H.color, transparent: true, opacity: 0.55, depthWrite: false })); tgt.position.copy(dst); tgt.lookAt(dst.clone().add(V(0, 0, 1))); tgt.userData.noOcclude = true; extra.add(tgt);
      const lab = labelSprite('target: ' + (t === 'muscle' ? 'muscles' : t === 'brain' ? 'brain cells' : t), { px: 0.022, color: '#ffffff' }); lab.position.copy(dst).add(V(0, 0, 0.3)); extra.add(lab);
    }
  }

  /* ── thyroxine feedback axis (HT): TRH, TSH, thyroxine with + / − arrows */
  const axis = new THREE.Group(); group.add(axis); axis.visible = false;
  // Arrows run in front of the face and neck (z ≈ 1.3) so neither the arrows nor their labels cover the glands;
  // each label is anchored on its own arrow and placed by the label manager (leader line if it has to move).
  const mkA = (a, b, col, sign, text, adv = false) => { const g = new THREE.Group(); g.add(arrow(a, b, col, 0.025, 0.9)); const l = labelSprite(`${text} (${sign})`, { px: 0.024, color: sign === '−' ? '#ffd0d0' : '#d8ffd8', bg: sign === '−' ? 'rgba(80,10,20,0.85)' : 'rgba(10,50,20,0.85)' }); l.position.copy(a.clone().lerp(b, 0.5)); l.userData.labelPriority = 3; g.add(l); g.userData.advanced = adv; axis.add(g); return g; };
  const Z = 1.35, pit = V(0, B.pituitary.y, Z), thy = V(0, B.thyroid.y, Z);
  const trhArrow = mkA(V(-0.15, B.hypothalamus.y + 0.25, Z), pit.clone().add(V(-0.15, 0.08, 0)), PAL.hypothalamus, '+', 'TRH from hypothalamus', true);
  mkA(pit.clone().add(V(0.22, -0.08, 0)), thy.clone().add(V(0.22, 0.12, 0)), PAL.tsh, '+', 'TSH in the blood');
  mkA(thy.clone().add(V(-0.28, 0.12, 0)), pit.clone().add(V(-0.28, -0.1, 0)), 0xff6060, '−', 'high thyroxine inhibits TSH release');
  mkA(thy.clone().add(V(0.3, -0.12, 0)), V(1.2, 4.7, Z - 0.2), PAL.thyroxine, '+', 'thyroxine → body cells: metabolic rate');
  const axisDots = [[pit, PAL.pituitary], [thy, PAL.thyroid]].map(([p, c]) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: c })); d.position.copy(p); d.userData.noOcclude = true; axis.add(d); const lb = labelSprite(p === pit ? 'Pituitary gland' : 'Thyroid gland', { px: 0.025 }); lb.position.copy(p); lb.userData.labelPriority = 4; axis.add(lb);
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([p, p === pit ? B.pituitary : B.thyroid.clone().add(V(0, 0, 0.12))]), new THREE.LineDashedMaterial({ color: c, dashSize: 0.06, gapSize: 0.05 })); ln.computeLineDistances(); axis.add(ln); return d; });

  /* ── visibility / isolation */
  const sets = { cns: [cns], pns: [pns], receptors: [recG], effectors: [effG], endocrine: [endo, glandLabels] };
  function layout() {
    const all = S.show === 'all';
    for (const [k, objs] of Object.entries(sets)) objs.forEach(o => setOpacity(o, all || S.show === k || (S.show === 'effectors' && k === 'endocrine') ? 1 : 0.08));
    setOpacity(ctxG, all ? 1 : 0.12); setOpacity(vessels, S.hormone || S.show === 'endocrine' ? 1 : 0.35); spine.visible = S.show === 'all' || S.show === 'cns';
    const endoMode = S.show === 'endocrine' || S.show === 'effectors';
    // kidneys stay clearly visible in the endocrine view: the adrenal glands are identified by sitting on top of them
    kidMeshes.forEach(k => setOpacity(k, all ? 0.8 : endoMode ? (S.focus === 'all' || S.focus === 'adrenal' ? 1 : 0.2) : 0.12));
    const fem = S.sex === 'female';
    // isolate one gland: the others fade so the chosen one can be examined on its own
    const GROUP = { pituitary: ['pituitary', 'hypothalamus'], thyroid: ['thyroid'], adrenal: ['adrenalL', 'adrenalR'], pancreas: ['pancreas'], gonad: ['ovaryL', 'ovaryR', 'testisL', 'testisR'] };
    const eo = all || endoMode ? 1 : 0.08;
    for (const [k, m] of Object.entries(glands)) setOpacity(m, eo * (S.focus === 'all' || GROUP[S.focus]?.includes(k) ? 1 : 0.12));
    setOpacity(uterus, eo * (S.focus === 'all' || S.focus === 'gonad' ? 1 : 0.1));
    if (!fem) glands.ovaryL.visible = glands.ovaryR.visible = uterus.visible = false; else glands.testisL.visible = glands.testisR.visible = false; // separate female / male configurations
    glandLabels.children.forEach(l => { const g = l.userData.gland; l.visible = endoMode && (l.userData.male ? !fem : l.userData.female ? fem : true) && (S.focus === 'all' || g === S.focus || (S.focus === 'adrenal' && g === 'kidney') || (S.focus === 'gonad' && g === 'uterusLab')) && !(S.axis === 'thyroid' && (g === 'pituitary' || g === 'thyroid')); });
    rt.forEach(r => r.m.visible = S.signal);
    axis.visible = S.axis === 'thyroid';
    trhArrow.visible = S.pathway === 'advanced'; // TRH is beyond GCSE: shown on the advanced pathway only
    env?.anchors.gonad.copy(fem ? B.ovaryL : B.testisL);
    setHormone(S.hormone && HORMONES[S.hormone] && (HORMONES[S.hormone].from !== 'ovary' || fem) && (HORMONES[S.hormone].from !== 'testis' || !fem) ? S.hormone : S.hormone);
  }
  const CYCLE = 9;
  const env = {
    group, fog, background: 0x070818, minDistance: 2, maxDistance: 60, near: 0.05, far: 400,
    legend: [
      { label: 'Central nervous system (brain and spinal cord)', color: 0xf0e2c4 },
      { label: 'Nerves (peripheral nervous system)', color: 0xf2d27a },
      { label: 'Receptors (blue dots: skin receptors)', color: PAL.sensory },
      { label: 'Effectors: muscles (red) and glands', color: PAL.muscle },
      { label: 'Hormone markers in the blood (symbolic)', color: PAL.gland }
    ],
    legendNote: 'Simplified human figure (not to scale in detail). Hormone markers are symbols: each represents very many molecules, and hormones are carried in blood plasma.',
    views: {
      overview: { pos: [0, 0.5, 34], target: [0, -2.5, 0], fov: 44 },
      torso: { pos: [0, 3, 18], target: [0, 2.0, 0], fov: 44 },
      head: { pos: [2.2, 7.4, 6.5], target: [0, 7.0, 0], fov: 40 },
      neck: { pos: [2.6, 6.6, 6.8], target: [0, 6.5, 0.2], fov: 40 },
      back: { pos: [6, 3, -16], target: [0, 2, -0.8], fov: 44 },
      abdomen: { pos: [3, 1.5, 11], target: [0, 0.8, 0], fov: 42 },
      pelvis: { pos: [2.5, -3.5, 10], target: [0, -4.4, 0.2], fov: 42 },
      thyroidAxis: { pos: [3.4, 6.6, 7.8], target: [0.3, 6.45, 0.6], fov: 38 },
      gPituitary: { pos: [1.4, 7.3, 3.2], target: [0, 7.15, 0.2], fov: 36 },
      gThyroid: { pos: [1.0, 5.95, 3.4], target: [0, 5.85, 0.45], fov: 34 },
      gAdrenal: { pos: [2.2, 1.4, -6.2], target: [0, 0.8, -0.7], fov: 38 },
      gPancreas: { pos: [1.4, 1.0, 5.6], target: [0.3, 0.6, -0.1], fov: 38 },
      gOvary: { pos: [1.2, -3.2, 5.8], target: [0, -3.6, 0.2], fov: 38 },
      gTestis: { pos: [1.2, -6.0, 4.6], target: [0, -6.35, 0.7], fov: 36 },
      arm: { pos: [-8, 2, 10], target: [-2.6, 1.5, 0.2], fov: 42 }
    },
    anchors: anchors({ brain: [0, 8.9, 0.3], spinalCord: [0, 2.5, -1.2], nerves: [-2.9, 0.5, 0.25], nerveLeg: [-1.0, -9.0, 0.05], eye: [0.36, 7.65, 1.2], ear: [1.25, 7.55, -0.1], skinReceptors: [-3.25, -2.3, 0.6], tongue: [0, 7.0, 0.9], muscle: [-2.6, 3.3, 0.7], thigh: [-0.95, -7.6, 0.85],
      pituitary: B.pituitary, hypothalamus: B.hypothalamus, thyroid: B.thyroid.clone().add(V(0, 0, 0.15)), adrenal: B.adrenalL, pancreas: B.pancreas.clone().add(V(0.4, 0, 0.3)), ovary: B.ovaryL, testis: B.testisL, gonad: B.ovaryL.clone(), uterus: B.uterus, heart: B.heart.clone().add(V(0, 0, 0.4)), liver: B.liver.clone().add(V(0, 0, 0.5)), kidney: B.kidneyL, blood: [0, 1.6, -0.85] }),
    update(dt, elapsed) {
      S.T += dt * S.speed;
      if (S.signal) { const t = (S.T % CYCLE) / (CYCLE - 2); routePath.setFronts([t <= 1 ? t * routePath.total : null]); const k = clamp((S.T % CYCLE - (CYCLE - 2)) / 1.2, 0, 1); muscleMeshes[0].scale.set(0.28 * (1 + 0.25 * Math.sin(k * Math.PI)), 0.85 * (1 - 0.15 * Math.sin(k * Math.PI)), 0.28 * (1 + 0.25 * Math.sin(k * Math.PI))); }
      flows.forEach(f => f.update(dt * S.speed));
    },
    setOption(k, v) { if (k in S) S[k] = v === 'none' && k === 'hormone' ? null : v; if (k === 'signal') S.T = 0; layout(); },
    getState() { const t = (S.T % CYCLE); const stage = !S.signal ? null : t < 0.5 ? 'stimulus' : t < (CYCLE - 2) * 0.42 ? 'sensory neurone → CNS' : t < (CYCLE - 2) * 0.72 ? 'CNS (brain and spinal cord) coordinates' : t < CYCLE - 2 ? 'motor neurone → effector' : 'effector (muscle) responds';
      return { show: S.show, signal: S.signal, signalStage: stage, hormone: S.hormone, hormoneInfo: S.hormone ? HORMONES[S.hormone] : null, axis: S.axis, sex: S.sex, focus: S.focus,
        trhShown: S.axis === 'thyroid' && S.pathway === 'advanced', ovariesShown: S.sex === 'female', testesShown: S.sex === 'male', adrenalAboveKidney: B.adrenalL.y > B.kidneyL.y + 0.4 }; },
    anchorHidden: name => (name === 'ovary' && S.sex !== 'female') || (name === 'testis' && S.sex !== 'male'),
    dispose() { flows.forEach(f => group.remove(f.group)); }
  };
  layout();
  return env;
}
