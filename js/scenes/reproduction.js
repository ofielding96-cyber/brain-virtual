/**
 * Reproductive systems (organ scale, CP9).
 * Female (front view, uterus cut open): ovaries (follicle grows → ovulation → corpus luteum), oviducts (egg travels),
 * uterus with a lining whose THICKNESS follows the shared cycle model (js/sim/cycle.js), cervix, vagina; menstruation.
 * Male (side view, simplified): testes in the scrotum, epididymis, sperm ducts, glands, urethra, penis.
 * Contraception overlays show where/how each method acts. Hormonal methods: no protection against STIs.
 * Options: day (1…length), length (cycle length, days), sex ('female'|'male'), playing, speed (days per second),
 *   contraception ('none'|'pill'|'progesterone'|'implant'|'condom'|'femaleCondom'|'diaphragm'|'iud'|'spermicide'|'sterilisation'|'abstinence').
 */
import { THREE, V, PAL, bioMat, membraneMat, blobGeo, curve, varTubeGeo, latheShell, backdrop, lightRig, anchors, labelSprite, rng, approach, clamp } from './common.js';
import { hormones, ovary } from '../sim/cycle.js';

export const CONTRACEPTION = {
  none: { name: 'No contraception', hormonal: false, sti: false, how: '' },
  pill: { name: 'Oral contraceptive pill (combined)', hormonal: true, sti: false, how: 'Contains oestrogen and progesterone: inhibits FSH production so no eggs mature.' },
  progesterone: { name: 'Progesterone-only methods (injection, patch)', hormonal: true, sti: false, how: 'Slow release of progesterone: inhibits the maturation and release of eggs (for months or years); thickens cervical mucus.' },
  implant: { name: 'Implant (under the skin of the arm)', hormonal: true, sti: false, how: 'Slowly releases progesterone for months or years: inhibits the maturation and release of eggs.' },
  condom: { name: 'Condom (barrier)', hormonal: false, sti: true, how: 'Barrier: prevents sperm reaching an egg. Condoms also protect against sexually transmitted infections (STIs).' },
  femaleCondom: { name: 'Female condom (barrier)', hormonal: false, sti: true, how: 'Barrier inside the vagina: prevents sperm reaching an egg; also protects against STIs.' },
  diaphragm: { name: 'Diaphragm (barrier)', hormonal: false, sti: false, how: 'A dome over the cervix: stops sperm entering the uterus. Usually used with spermicide.' },
  iud: { name: 'Intrauterine device (IUD)', hormonal: false, sti: false, how: 'Placed in the uterus: prevents an embryo implanting (some IUDs also release hormones).' },
  spermicide: { name: 'Spermicidal agent', hormonal: false, sti: false, how: 'Kills or disables sperm. Not very effective on its own.' },
  sterilisation: { name: 'Surgical sterilisation', hormonal: false, sti: false, how: 'Oviducts (female) or sperm ducts (male) are cut or tied: eggs or sperm cannot pass. Usually permanent.' },
  abstinence: { name: 'Abstaining from intercourse', hormonal: false, sti: true, how: 'No intercourse — or avoiding intercourse when an egg may be in the oviduct.' }
};

export function buildReproduction({ quality = 'high' } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group(); const R = rng(91);
  backdrop(group, '#22184e', '#05060f');
  lightRig(group, { sky: 0xfff0f8, ground: 0x2a2040, keyPos: [4, 12, 14] });
  const fog = new THREE.FogExp2(0x080716, 0.008);
  const S = { day: 1, length: 28, sex: 'female', playing: false, speed: 1.5, contraception: 'none' };
  const fem = new THREE.Group(), male = new THREE.Group(); group.add(fem, male);

  /* ───────────── FEMALE */
  const uterus = new THREE.Group(); uterus.scale.z = 0.72; fem.add(uterus);
  const OUT = [[0.55, -1.6], [0.7, -1.0], [0.85, -0.4], [1.25, 0.4], [1.7, 1.3], [1.95, 2.1], [1.85, 2.7], [1.4, 3.15], [0.7, 3.4], [0.001, 3.48]];
  const INN = [[0.12, -1.6], [0.12, -0.6], [0.2, 0.2], [0.55, 1.2], [0.95, 2.2], [0.85, 2.72], [0.4, 2.95], [0.001, 3.0]];
  const ring = (outer, inner) => [...outer.slice().reverse(), ...inner]; // top(outer) → bottom(outer) … then inner bottom → top
  function cutFace(outer, inner, mat) { // flat section at z = 0 for both halves
    const g = new THREE.Group();
    for (const sg of [1, -1]) { const sh = new THREE.Shape(); const pts = [...outer, ...inner.slice().reverse()]; pts.forEach(([r, y], i) => i ? sh.lineTo(sg * r, y) : sh.moveTo(sg * r, y)); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat); g.add(m); }
    return g;
  }
  const myoMat = bioMat({ color: PAL.uterus, roughness: 0.6, side: THREE.DoubleSide, mottle: 0.25 });
  const myoCut = bioMat({ color: 0xe09aa0, roughness: 0.7, side: THREE.DoubleSide, mottle: 0.35 });
  const myo = new THREE.Mesh(latheShell(ring(OUT, INN), { seg: low ? 32 : 56, open: Math.PI }), myoMat); myo.userData.pick = 'uterus (muscular wall)'; uterus.add(myo);
  const myoFace = cutFace(OUT, INN, myoCut); myoFace.children.forEach(m => m.userData.pick = 'uterus wall (cut)'); uterus.add(myoFace);
  // lining (endometrium): inner offset of the cavity wall by the current thickness
  const liningMat = bioMat({ color: PAL.lining, roughness: 0.75, side: THREE.DoubleSide, mottle: 0.45, mottleScale: 3 });
  let lining = null, liningFace = null, liningT = -1;
  function offsetInner(t) {
    const pts = INN.map(([r, y]) => V(r, y, 0)); const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const tan = b.clone().sub(a).normalize(); let n = V(-tan.y, tan.x, 0); // left normal
      if (n.x > 0) n.negate(); // point into the cavity (towards the axis / downward at the top)
      const p = pts[i].clone().addScaledVector(n, t); out.push([Math.max(0.03, p.x), Math.min(p.y, pts[i].y)]);
    }
    out[out.length - 1][0] = 0.001; out[0][1] = INN[0][1] + 0.35; out[1][1] = Math.max(out[1][1], out[0][1] + 0.05);
    return out;
  }
  function setLining(th) {
    const t = 0.04 + 0.42 * th; if (Math.abs(t - liningT) < 0.004) return; liningT = t;
    if (lining) { uterus.remove(lining, liningFace); lining.geometry.dispose(); liningFace.children.forEach(m => m.geometry.dispose()); }
    const inner = offsetInner(t); const innSrc = INN.map(p => p.slice()); innSrc[0][1] = inner[0][1];
    lining = new THREE.Mesh(latheShell(ring(innSrc, inner), { seg: low ? 28 : 48, open: Math.PI }), liningMat); lining.userData.pick = 'uterus lining'; uterus.add(lining);
    liningFace = cutFace(innSrc, inner, liningMat); liningFace.position.z = 0.002; liningFace.children.forEach(m => m.userData.pick = 'uterus lining (thickness changes during the cycle)'); uterus.add(liningFace);
  }
  // vagina (back half), cervix label
  const vag = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 2.8, 28, 1, true, Math.PI / 2, Math.PI), bioMat({ color: 0xd88a90, roughness: 0.65, side: THREE.DoubleSide })); vag.position.set(0, -3.0, 0); vag.userData.pick = 'vagina'; fem.add(vag);
  // oviducts + fimbriae + ovaries + ligaments
  const ovid = [], ovaries = [];
  const ductMat = membraneMat(0xe8a0a8, 0.55, 0.4, { roughness: 0.5 });
  for (const sg of [-1, 1]) {
    const c = curve([V(sg * 1.75, 2.55, 0), V(sg * 2.6, 3.15, 0.1), V(sg * 3.5, 3.05, 0.2), V(sg * 4.15, 2.45, 0.25), V(sg * 4.25, 1.8, 0.3)]);
    const tube = new THREE.Mesh(varTubeGeo(c, u => 0.13 + 0.12 * u * u, { seg: 60, radial: 12 }), ductMat); tube.userData.pick = 'oviduct (fallopian tube)'; fem.add(tube);
    const fimb = new THREE.Group(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const base = V(sg * 4.25, 1.8, 0.3).add(V(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2)); const tip = base.clone().add(V(Math.cos(a) * 0.25 - sg * 0.1, -0.35 - R() * 0.15, Math.sin(a) * 0.25)); fimb.add(new THREE.Mesh(new THREE.TubeGeometry(curve([base, base.clone().lerp(tip, 0.5).add(V(0, 0.05, 0)), tip]), 6, 0.045, 5, false), ductMat)); }
    fimb.children.forEach(m => m.userData.pick = 'funnel of the oviduct (catches the released egg)'); fem.add(fimb);
    const ov = new THREE.Group(); ov.position.set(sg * 3.35, 1.25, 0.2); fem.add(ov);
    const body = new THREE.Mesh(blobGeo(1, { seg: 32, amp: 0.08, seed: sg + 4, sx: 0.85, sy: 0.52, sz: 0.55 }), membraneMat(PAL.ovary, 0.62, 0.35, { roughness: 0.6 })); body.userData.pick = 'ovary'; ov.add(body);
    for (let k = 0; k < 6; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.05 + R() * 0.04, 10, 8), bioMat({ color: 0xf6e0d0 })); f.position.set((R() - 0.5) * 1.1, (R() - 0.5) * 0.5, (R() - 0.5) * 0.5); f.userData.pick = 'immature follicles (each contains an egg cell)'; ov.add(f); }
    const lig = new THREE.Mesh(new THREE.TubeGeometry(curve([V(sg * 2.6, 1.25, 0.15), V(sg * 2.1, 1.45, 0.1), V(sg * 1.6, 1.7, 0)]), 10, 0.06, 6, false), bioMat({ color: 0xe8c0c0 })); fem.add(lig);
    ovid.push({ c, tube, sg }); ovaries.push(ov);
  }
  // dominant follicle, egg, corpus luteum (left ovary)
  const ovL = ovaries[0];
  const follicle = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ color: 0xfff2d8, transparent: true, opacity: 0.55, roughness: 0.2, depthWrite: false })); follicle.position.set(-0.25, 0.08, 0.22); follicle.userData.pick = 'follicle: an egg maturing (stimulated by FSH)'; ovL.add(follicle);
  const eggGeo = new THREE.SphereGeometry(0.085, 16, 12); const eggMat = bioMat({ color: 0xfff6e8, emissive: 0xfff0d0, emissiveIntensity: 0.25, roughness: 0.4 });
  const eggInF = new THREE.Mesh(eggGeo, eggMat); follicle.add(eggInF); eggInF.position.set(0.35, 0.1, 0.2); eggInF.scale.setScalar(1);
  const corpus = new THREE.Mesh(blobGeo(1, { seg: 20, amp: 0.15, seed: 9 }), bioMat({ color: 0xf0c040, roughness: 0.6 })); corpus.position.set(-0.2, 0.05, 0.25); corpus.userData.pick = 'corpus luteum (makes progesterone after ovulation)'; ovL.add(corpus);
  const egg = new THREE.Mesh(eggGeo, eggMat); egg.userData.pick = 'egg (released at ovulation)'; fem.add(egg);
  const eggPath = curve([V(-4.25, 1.75, 0.3), V(-4.25, 1.85, 0.3), V(-4.15, 2.45, 0.25), V(-3.5, 3.05, 0.2), V(-2.6, 3.15, 0.1), V(-1.75, 2.55, 0)]);
  // menstrual flow: droplets moving from the cavity down through the cervix and vagina
  const NF = low ? 14 : 24; const flow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), bioMat({ color: 0x8a1020, roughness: 0.3 }), NF); flow.frustumCulled = false; flow.userData.pick = 'menstruation: lining and blood lost through the vagina'; fem.add(flow);
  const flowPath = curve([V(0, 1.8, 0.05), V(0, 0.4, 0.05), V(0, -1.6, 0.05), V(0, -3.0, -0.05), V(0, -4.5, -0.1)]); const flowU = Array.from({ length: NF }, () => R());

  /* contraception overlays (female) */
  const cx = new THREE.Group(); fem.add(cx);
  const iud = new THREE.Group(); { const m = bioMat({ color: 0xd08a3a, roughness: 0.3, metalness: 0.5 }); const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), m); stem.position.y = 1.0; const arms = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), m); arms.rotation.z = Math.PI / 2; arms.position.y = 1.75; const coil = new THREE.Mesh(new THREE.TorusKnotGeometry(0.09, 0.025, 48, 6, 2, 9), m); coil.scale.y = 4; coil.position.y = 0.9; iud.add(stem, arms, coil); iud.position.z = 0.12; iud.children.forEach(c => c.userData.pick = 'intrauterine device (IUD) — prevents implantation'); } cx.add(iud);
  const diaphragm = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.4), new THREE.MeshStandardMaterial({ color: 0xc9b8f0, transparent: true, opacity: 0.75, roughness: 0.3, side: THREE.DoubleSide })); diaphragm.position.set(0, -2.15, 0.02); diaphragm.userData.pick = 'diaphragm over the cervix (barrier)'; cx.add(diaphragm);
  const fCondom = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 2.7, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.35, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false })); fCondom.position.set(0, -2.95, 0); fCondom.userData.pick = 'female condom (barrier; also protects against STIs)'; cx.add(fCondom);
  const clips = new THREE.Group(); for (const sg of [-1, 1]) { const p = curve([V(sg * 1.75, 2.55, 0), V(sg * 2.6, 3.15, 0.1), V(sg * 3.5, 3.05, 0.2)]).getPointAt(0.55); for (const dx of [-0.16, 0.16]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.42), bioMat({ color: 0xc0c8d8, metalness: 0.6, roughness: 0.3 })); c.position.copy(p).add(V(dx, 0, 0)); c.userData.pick = 'sterilisation: oviduct cut and tied'; clips.add(c); } } cx.add(clips);
  const mucus = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.7, 12), new THREE.MeshStandardMaterial({ color: 0xeef0d0, transparent: true, opacity: 0.8, roughness: 0.2 })); mucus.position.set(0, -1.25, 0.02); mucus.userData.pick = 'thick cervical mucus (progesterone) — sperm cannot pass'; cx.add(mucus);
  const spermicide = new THREE.Group(); for (let k = 0; k < 18; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshStandardMaterial({ color: 0xe8ffe8, transparent: true, opacity: 0.7 })); d.position.set((R() - 0.5) * 0.7, -2.2 - R() * 1.8, (R() - 0.5) * 0.3 - 0.1); spermicide.add(d); } spermicide.children.forEach(c => c.userData.pick = 'spermicide (kills or disables sperm)'); cx.add(spermicide);

  /* ───────────── MALE (side view, front of body to the right) */
  const mm = (c, o = {}) => bioMat({ color: c, roughness: 0.55, ...o });
  const bladder = new THREE.Mesh(blobGeo(1, { seg: 28, amp: 0.05, sx: 1.1, sy: 0.95, sz: 0.9 }), membraneMat(0xe8d070, 0.45, 0.4)); bladder.position.set(0.2, 2.9, 0); bladder.userData.pick = 'bladder (not part of the reproductive system — shown for orientation)'; male.add(bladder);
  const prostate = new THREE.Mesh(blobGeo(0.55, { seg: 20, amp: 0.1, seed: 2 }), mm(0xc89070)); prostate.position.set(0.15, 1.45, 0); prostate.userData.pick = 'prostate gland (adds fluid to make semen)'; male.add(prostate);
  const urethraC = curve([V(0.2, 2.0, 0), V(0.15, 1.2, 0), V(0.25, 0.3, 0), V(0.9, -0.4, 0), V(1.7, -1.4, 0), V(2.1, -2.2, 0)]);
  const urethra = new THREE.Mesh(new THREE.TubeGeometry(urethraC, 60, 0.08, 8, false), mm(0xf0d090)); urethra.userData.pick = 'urethra (carries semen and urine out of the body, at different times)'; male.add(urethra);
  const penisC = curve([V(0.35, 0.25, 0), V(0.9, -0.4, 0), V(1.7, -1.4, 0), V(2.15, -2.3, 0)]);
  const penis = new THREE.Mesh(varTubeGeo(penisC, u => 0.42 - u * 0.05, { seg: 40, radial: 20, capStart: true, capEnd: true }), mm(0xe0a890, { opacity: 0.55 })); penis.userData.pick = 'penis'; male.add(penis);
  const scrotum = new THREE.Mesh(blobGeo(1, { seg: 28, amp: 0.06, sx: 0.8, sy: 0.95, sz: 1.2 }), membraneMat(0xd8a088, 0.35, 0.45)); scrotum.position.set(-0.2, -1.9, 0); scrotum.userData.pick = 'scrotum (keeps the testes slightly cooler than the body)'; male.add(scrotum);
  const testes = [];
  for (const sz of [-0.48, 0.48]) {
    const t = new THREE.Mesh(blobGeo(1, { seg: 24, amp: 0.04, sx: 0.5, sy: 0.65, sz: 0.42, seed: sz }), mm(PAL.testis)); t.position.set(-0.15, -1.95, sz); t.userData.pick = 'testis (makes sperm and testosterone)'; male.add(t); testes.push(t);
    const epi = new THREE.Mesh(new THREE.TubeGeometry(curve([V(-0.45, -2.45, sz), V(-0.68, -2.0, sz), V(-0.62, -1.5, sz), V(-0.4, -1.3, sz)]), 16, 0.12, 8, false), mm(0xd8907a)); epi.userData.pick = 'epididymis (sperm stored and mature)'; male.add(epi);
    const ductC = curve([V(-0.4, -1.3, sz), V(-0.55, -0.4, sz * 1.15), V(-0.3, 1.0, sz * 1.5), V(-0.1, 3.4, sz * 1.6), V(-0.95, 3.6, sz * 1.0), V(-1.05, 2.2, sz * 0.55), V(-0.45, 1.55, sz * 0.15), V(0.15, 1.35, 0)]);
    const duct = new THREE.Mesh(new THREE.TubeGeometry(ductC, 60, 0.07, 8, false), mm(0xf0c8a0)); duct.userData.pick = 'sperm duct'; duct.userData.curve = ductC; male.add(duct);
    const ves = new THREE.Mesh(blobGeo(0.35, { seg: 16, amp: 0.2, seed: sz * 3, sy: 1.6 }), mm(0xd8b070)); ves.position.set(-1.15, 1.95, sz * 0.75); ves.rotation.z = 0.5; ves.userData.pick = 'gland (seminal vesicle: adds fluid to semen)'; male.add(ves);
  }
  const condom = new THREE.Mesh(varTubeGeo(penisC, u => 0.47 - u * 0.05, { seg: 40, radial: 20, capEnd: true }), new THREE.MeshStandardMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.4, roughness: 0.15, depthWrite: false })); condom.userData.pick = 'condom (barrier; also protects against STIs)'; male.add(condom);
  const vas = new THREE.Group(); for (const sz of [-0.48, 0.48]) for (const dy of [-0.15, 0.15]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.25), mm(0xc0c8d8, { metalness: 0.6 })); c.position.set(-0.5, -0.4 + dy, sz * 1.15); c.userData.pick = 'vasectomy: sperm ducts cut and tied'; vas.add(c); } male.add(vas);

  /* labels */
  const lab = (t, p, parent = group) => { const s = labelSprite(t, { px: 0.026 }); s.position.copy(p); parent.add(s); return s; };
  const fLabels = [lab('Ovary', V(-3.35, 0.55, 0.4), fem), lab('Ovary', V(3.35, 0.55, 0.4), fem), lab('Oviduct', V(2.9, 3.55, 0.2), fem), lab('Uterus', V(1.9, 3.3, 0.2), fem), lab('Uterus lining', V(0, 2.35, 0.3), fem), lab('Cervix', V(0.95, -1.4, 0.2), fem), lab('Vagina', V(0.95, -3.4, 0.2), fem)];
  const mLabels = [lab('Testis', V(-0.15, -2.95, 0.8), male), lab('Sperm duct', V(-0.95, 0.4, 0.8), male), lab('Prostate gland', V(1.45, 1.55, 0.3), male), lab('Urethra', V(1.2, 0.05, 0.3), male), lab('Penis', V(2.35, -1.6, 0.3), male), lab('Scrotum', V(-1.25, -2.4, 0.6), male), lab('Glands', V(-1.9, 2.0, 0.4), male), lab('Bladder', V(1.45, 3.4, 0.2), male)];
  let dayLab = null, dayTxt = '';
  const methodLab = labelSprite(' ', { px: 0.026 }); methodLab.position.set(0, -5.3, 0); group.add(methodLab); let methodTxt = '';
  const setSprite = (spr, txt, y, bg) => { const nl = labelSprite(txt, { px: 0.028, bg }); spr.material.map?.dispose(); spr.material = nl.material; spr.scale.copy(nl.scale); };
  dayLab = labelSprite(' ', { px: 0.03 }); dayLab.position.set(0, 4.6, 0); group.add(dayLab);

  /* update */
  const M4 = new THREE.Matrix4(), P = V(), Q = new THREE.Quaternion(), Sc = V(1, 1, 1);
  let state = {};
  function apply(dt) {
    const L = S.length; const day = ((S.day - 1) % L + L) % L + 1;
    const H = hormones(day, { length: L }); let O = ovary(day, { length: L });
    const c = CONTRACEPTION[S.contraception] || CONTRACEPTION.none; const hormonal = c.hormonal;
    if (hormonal) O = { follicle: 0.12, corpus: 0, egg: null };             // no egg matures / no ovulation
    const lin = hormonal ? Math.min(H.lining, 0.35) : H.lining;
    const fem_ = S.sex === 'female'; fem.visible = fem_; male.visible = !fem_;
    setLining(lin);
    liningMat.color.set(H.phase.id === 'menstruation' && !hormonal ? 0x9a2034 : PAL.lining);
    follicle.visible = O.follicle > 0.02; follicle.scale.setScalar(0.08 + O.follicle * 0.34);
    eggInF.scale.setScalar(1 / (0.08 + O.follicle * 0.34)); eggInF.position.set(0.45, 0.15, 0.25);
    corpus.visible = O.corpus > 0.02; corpus.scale.setScalar(0.06 + O.corpus * 0.3);
    const ster = S.contraception === 'sterilisation';
    egg.visible = O.egg !== null; if (egg.visible) { const u = ster ? Math.min(O.egg, 0.35) * 0.9 : O.egg * 0.75; eggPath.getPointAt(Math.min(1, u), P); egg.position.copy(P); }
    const menses = H.phase.id === 'menstruation' && !hormonal;
    flow.visible = menses; if (menses) { for (let i = 0; i < NF; i++) { if (S.playing) flowU[i] = (flowU[i] + dt * 0.12) % 1; flowPath.getPointAt(flowU[i], P); P.x += Math.sin(i * 2.1) * 0.08; Sc.setScalar(Math.min(1, flowU[i] * 8, (1 - flowU[i]) * 8)); M4.compose(P, Q, Sc); flow.setMatrixAt(i, M4); } flow.instanceMatrix.needsUpdate = true; }
    // overlays
    const k = S.contraception;
    iud.visible = k === 'iud'; diaphragm.visible = k === 'diaphragm'; fCondom.visible = k === 'femaleCondom'; clips.visible = ster; mucus.visible = k === 'progesterone' || k === 'implant' || k === 'pill'; spermicide.visible = k === 'spermicide' || k === 'diaphragm';
    condom.visible = k === 'condom'; vas.visible = ster;
    const dt_ = fem_ ? `Day ${Math.floor(day)} of ${L} — ${H.phase.id === 'menstruation' ? 'menstruation' : H.phase.id === 'follicular' ? 'egg maturing' : H.phase.id === 'ovulation' ? 'ovulation' : 'after ovulation'}${hormonal ? ' (hormonal contraception: no ovulation)' : ''}` : 'Male reproductive system (side view)';
    if (dt_ !== dayTxt) { dayTxt = dt_; setSprite(dayLab, dt_); }
    const mt = k === 'none' ? ' ' : `${c.name}${c.sti ? ' — also protects against STIs' : ' — does NOT protect against STIs'}`;
    if (mt !== methodTxt) { methodTxt = mt; setSprite(methodLab, mt, 0, c.sti ? 'rgba(10,60,40,0.88)' : 'rgba(80,20,40,0.88)'); methodLab.visible = k !== 'none'; }
    state = { day: +day.toFixed(1), length: L, phase: H.phase.id, phaseText: H.phase.name, hormones: { fsh: H.fsh, lh: H.lh, oestrogen: H.oestrogen, progesterone: H.progesterone }, liningRel: +lin.toFixed(2), follicle: +O.follicle.toFixed(2), corpusLuteum: +O.corpus.toFixed(2), eggReleased: O.egg !== null, contraception: k, hormonal, stiProtection: c.sti, sex: S.sex };
  }
  apply(0);

  const env = {
    group, fog, background: 0x080716, minDistance: 2, maxDistance: 50, near: 0.05, far: 300,
    legend: [
      { label: 'Uterus lining (thickness follows the cycle)', color: PAL.lining },
      { label: 'Follicle (egg maturing) — pale', color: 0xfff2d8 },
      { label: 'Corpus luteum (makes progesterone) — yellow', color: 0xf0c040 },
      { label: 'Egg', color: 0xfff6e8 }
    ],
    legendNote: 'Simplified; the uterus is cut open from the front. Representative 28-day cycle — real cycles vary in length and in the timing of ovulation. Time is accelerated.',
    views: {
      overview: { pos: [0, 0.6, 15], target: [0, 0.4, 0], fov: 46 },
      uterus: { pos: [0, 1.2, 8], target: [0, 1.0, 0], fov: 44 },
      ovary: { pos: [-3.2, 1.6, 4.5], target: [-3.35, 1.3, 0], fov: 42 },
      oviduct: { pos: [-2.8, 3.0, 6], target: [-3, 2.6, 0], fov: 44 },
      cervix: { pos: [0.4, -1.6, 6], target: [0, -1.8, 0], fov: 44 },
      male: { pos: [0.6, 0.2, 10], target: [0.2, 0.4, 0], fov: 46 },
      testis: { pos: [0.6, -1.6, 6.5], target: [-0.2, -1.8, 0], fov: 44 }
    },
    anchors: anchors({ ovary: [-3.35, 1.7, 0.5], ovaryR: [3.35, 1.7, 0.5], follicle: [-3.6, 1.4, 0.7], oviduct: [-2.6, 3.4, 0.2], funnel: [-4.3, 1.5, 0.4], uterus: [1.6, 2.4, 0.2], lining: [0, 2.0, 0.2], cervix: [0, -1.3, 0.3], vagina: [0, -3.2, 0.2],
      testis: [-0.15, -1.9, 0.6], epididymis: [-0.65, -1.9, 0.5], spermDuct: [-0.3, 1.0, 0.75], prostate: [0.15, 1.55, 0.5], glands: [-1.15, 2.0, 0.4], urethra: [0.9, -0.4, 0.3], penis: [1.7, -1.4, 0.5], scrotum: [-0.2, -2.8, 0.6] }),
    update(dt) { if (S.playing && dt > 0) { S.day += dt * S.speed; if (S.day >= S.length + 1) S.day -= S.length; } apply(dt); },
    setOption(k, v) {
      if (k === 'day') S.day = +v; else if (k === 'length') S.length = clamp(+v, 21, 35); else if (k === 'sex') S.sex = v; else if (k === 'playing') S.playing = !!v;
      else if (k === 'speed') S.speed = +v; else if (k === 'contraception') S.contraception = CONTRACEPTION[v] ? v : 'none';
      else if (k === 'labels') [...fLabels, ...mLabels].forEach(l => l.visible = !!v);
      apply(0);
    },
    getState() { return { ...state }; },
    dispose() { }
  };
  return env;
}
