/**
 * Reproductive systems (organ scale, CP9).
 * Female, front (coronal) section with the front half cut away: uterus with a rounded fundus, myometrium, endometrium
 * (a basal layer that stays and a functional layer whose thickness follows the shared cycle model, js/sim/cycle.js),
 * a distinct cavity, cervix and cervical canal, vagina; curved oviducts with an open fimbrial funnel (not joined to the
 * ovary); oval ovaries with follicles at several stages. The dominant follicle grows, ruptures at ovulation, the egg is
 * swept into the oviduct, and the corpus luteum forms and later regresses. Menstruation sheds the functional layer only.
 * Either ovary can release the egg (an irregular sequence, not alternation). A simplified sagittal section is optional.
 * Male (side view, simplified): testes in the scrotum, epididymis, sperm ducts, glands, urethra, penis.
 * Options: day (1…length), length (cycle length, days), sex ('female'|'male'), section ('front'|'sagittal'),
 *   ovary ('auto'|'left'|'right'), playing, speed (days per second), contraception (hormonal methods suppress ovulation;
 *   the method diagrams themselves are in the Contraception Laboratory, js/scenes/contraception.js).
 */
import { THREE, V, PAL, bioMat, membraneMat, blobGeo, curve, varTubeGeo, backdrop, lightRig, anchors, labelSprite, setLabelText, rng, clamp, smooth } from './common.js';
import { hormones, ovary } from '../sim/cycle.js';

import { CONTRACEPTION } from '../data/reproduction.js';
export { CONTRACEPTION };

export function buildReproduction({ quality = 'high', embedded = false } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group(); const R = rng(91);
  if (!embedded) { backdrop(group, '#22184e', '#05060f'); lightRig(group, { sky: 0xfff0f8, ground: 0x2a2040, keyPos: [4, 12, 14] }); }
  const fog = new THREE.FogExp2(0x080716, 0.008);
  const S = { day: 1, length: 28, sex: 'female', playing: false, speed: 1.5, contraception: 'none', section: 'front', ovary: 'auto', cycleN: 0, status: true };
  const femAll = new THREE.Group(), male = new THREE.Group(); group.add(femAll, male);

  /* ───────────── FEMALE (front/coronal section: the front half of the uterus, cervix and vagina is cut away)
   * Outlines are smooth right-hand half profiles (x ≥ 0, drawn top → bottom) mirrored to the left. Each layer has a flat cut face
   * at z = 0 and a curved back half, so the section stays closed when the camera orbits. */
  const fem = new THREE.Group(), sag = new THREE.Group(); femAll.add(fem, sag);
  const sm = (pts, n) => curve(pts.map(([x, y]) => V(x, y, 0))).getSpacedPoints(n).map(p => [Math.max(0, p.x), p.y]);
  /** Offset a half outline inwards by t (towards the cavity); folds at tight corners are removed, then smoothed. */
  function offIn(line, t) {
    let out = line.map(([x, y], i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      let nx = ty, ny = -tx; if (i === line.length - 1) { nx = -1; ny = 0; }
      return [i === 0 ? 0 : Math.max(0.012, x + nx * t), y + ny * t, tx, ty];
    });
    out = out.filter((p, i) => i === 0 || i === out.length - 1 || ((p[0] - out[i - 1][0]) * p[2] + (p[1] - out[i - 1][1]) * p[3]) > 0);
    for (let k = 0; k < 2; k++) out = out.map((p, i) => i === 0 || i === out.length - 1 ? p : [Math.max(i === 0 ? 0 : 0.012, (out[i - 1][0] + p[0] * 2 + out[i + 1][0]) / 4), (out[i - 1][1] + p[1] * 2 + out[i + 1][1]) / 4]);
    return out.map(p => [p[0], p[1]]);
  }
  const clean = poly => poly.filter((p, i) => i === 0 || Math.hypot(p[0] - poly[i - 1][0], p[1] - poly[i - 1][1]) > 1e-4);
  const halfRing = (outer, inner) => clean([...outer, ...inner.slice().reverse()]);
  function faceGeo(poly, sg) { return new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(sg * x, y)))); }
  function face(poly, mat, z = 0, pick = '') { const g = new THREE.Group(); for (const sg of [1, -1]) { const m = new THREE.Mesh(faceGeo(poly, sg), mat); m.position.z = z; m.userData.pick = pick; g.add(m); } return g; }
  function backGeo(line, dFn, seg = low ? 14 : 24) {
    const pos = [], idx = [], n = line.length;
    for (let j = 0; j <= seg; j++) { const th = Math.PI * j / seg, c = Math.cos(th), sn = Math.sin(th); for (const [x, y] of line) pos.push(x * c, y, -dFn(x, y) * sn); }
    for (let j = 0; j < seg; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = (j + 1) * n + i; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  }
  const myoMat = bioMat({ color: PAL.uterus, roughness: 0.6, side: THREE.DoubleSide, mottle: 0.25 });
  const myoCut = bioMat({ color: 0xe3a0a2, roughness: 0.7, side: THREE.DoubleSide, mottle: 0.3, mottleScale: 2 });
  const basalMat = bioMat({ color: 0xa8506e, roughness: 0.7, side: THREE.DoubleSide, mottle: 0.3, mottleScale: 3 });
  const liningMat = bioMat({ color: PAL.lining, roughness: 0.75, side: THREE.DoubleSide, mottle: 0.45, mottleScale: 3 });
  const canalMat = bioMat({ color: 0xf2c6c8, roughness: 0.5, side: THREE.DoubleSide, mottle: 0.15 });
  const glandMat = bioMat({ color: 0xf0a0a8, roughness: 0.5 }), arteryMat = bioMat({ color: 0x9a1028, roughness: 0.4 });
  const TB = 0.07; // basal layer: constant thickness, never shed
  const waveGeo = (amp, turns, r) => { const g = new THREE.TubeGeometry(curve(Array.from({ length: 13 }, (_, i) => V(amp * Math.sin(i / 12 * Math.PI * 2 * turns), i / 12, 0))), 24, r, 5, false); return g; };
  const glandGeo = waveGeo(0.02, 1.5, 0.022), arteryGeo = waveGeo(0.035, 3, 0.012);
  /** A uterus (body + cervix) from half outlines; setT(tf) rebuilds the functional layer, its glands and spiral arteries. */
  function buildUterus({ out, J, canal, dOut, dCav, dCanal }) {
    const g = new THREE.Group();
    const hole = clean([...J, ...canal.slice(1)]);
    g.add(face(halfRing(out, hole.slice(0, -1)), myoCut, 0, 'myometrium: the thick muscular wall of the uterus'));
    const outer = new THREE.Mesh(backGeo(out, dOut), myoMat); outer.userData.pick = 'uterus (outer surface)'; g.add(outer);
    const canalBack = new THREE.Mesh(backGeo(canal, dCanal), canalMat); canalBack.userData.pick = 'cervical canal (lined with mucus-secreting cells)'; g.add(canalBack);
    const basalIn = offIn(J, TB);
    g.add(face(halfRing(J, basalIn), basalMat, 0.001, 'basal layer of the endometrium: stays during menstruation and regrows the lining'));
    const K = low ? 9 : 15, idxs = Array.from({ length: K }, (_, k) => Math.round(4 + (J.length - 10) * k / (K - 1)));
    const glands = new THREE.InstancedMesh(glandGeo, glandMat, K * 2), arts = new THREE.InstancedMesh(arteryGeo, arteryMat, K * 2);
    glands.userData.pick = 'uterine glands in the functional layer'; arts.userData.pick = 'spiral arteries supplying the lining'; glands.frustumCulled = arts.frustumCulled = false; g.add(glands, arts);
    let func = null, cav = null, T = -1, cavLine = null;
    const M = new THREE.Matrix4(), Q_ = new THREE.Quaternion(), Z = V(0, 0, 1), P_ = V(), S_ = V();
    function setT(tf, secretory, shedding) {
      if (Math.abs(tf - T) < 0.004) return; T = tf;
      if (func) { g.remove(func, cav); func.children.forEach(m => m.geometry.dispose()); cav.geometry.dispose(); }
      cavLine = offIn(J, TB + tf);
      func = face(halfRing(basalIn, cavLine), liningMat, 0.002, 'functional layer of the endometrium: thickens each cycle and is shed at menstruation'); g.add(func);
      cav = new THREE.Mesh(backGeo(cavLine, dCav), liningMat); cav.userData.pick = 'uterine cavity (lined by the endometrium)'; g.add(cav);
      let n = 0;
      for (const i of idxs) for (const sg of [1, -1]) {
        const a = J[i - 1], b = J[i + 1]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l;
        const nx = sg * ty, ny = -tx; Q_.setFromAxisAngle(Z, Math.atan2(ny, nx) - Math.PI / 2);
        const base = basalIn[Math.min(basalIn.length - 1, i)] || J[i];
        P_.set(sg * base[0], base[1], 0.006); S_.set(1 + secretory * 0.9, Math.max(0.01, tf * 0.85), 1); M.compose(P_, Q_, S_); glands.setMatrixAt(n, M);
        P_.set(sg * base[0] + ty * sg * 0.06, base[1] - tx * 0.06, 0.008); S_.set(1, Math.max(0.01, tf * 0.92), 1); M.compose(P_, Q_, S_); arts.setMatrixAt(n, M); n++;
      }
      glands.instanceMatrix.needsUpdate = arts.instanceMatrix.needsUpdate = true; glands.visible = arts.visible = tf > 0.06 && !shedding;
    }
    return { g, setT, get cavLine() { return cavLine; }, J, basalIn };
  }
  // coronal profiles (cm, approximately life size)
  const UT_OUT = sm([[0, 3.5], [0.75, 3.43], [1.45, 3.16], [1.86, 2.7], [1.98, 2.1], [1.8, 1.35], [1.36, 0.7], [0.96, 0.2], [0.83, -0.3], [0.79, -0.9], [0.72, -1.3], [0.5, -1.58], [0.17, -1.66]], low ? 60 : 96);
  const J_COR = sm([[0, 3.08], [0.6, 3.04], [1.05, 2.92], [1.3, 2.66], [1.26, 2.25], [0.98, 1.6], [0.62, 0.95], [0.32, 0.48], [0.16, 0.26]], low ? 40 : 64);
  const CANAL = sm([[0.16, 0.26], [0.12, 0.0], [0.15, -0.5], [0.2, -1.0], [0.15, -1.45], [0.17, -1.66]], 24);
  const uterusC = buildUterus({ out: UT_OUT, J: J_COR, canal: CANAL, dOut: x => 0.62 * x, dCav: x => 0.22 * x, dCanal: x => 0.9 * x }); fem.add(uterusC.g);
  // vagina: muscular tube below the cervix; the cervix projects into its upper end (the vaginal vault)
  const VAG_OUT = sm([[0.78, -0.8], [1.0, -1.2], [0.98, -1.8], [0.86, -2.8], [0.8, -3.8], [0.82, -4.7]], 40);
  const VAG_IN = sm([[0.74, -0.97], [0.85, -1.25], [0.8, -1.8], [0.66, -2.8], [0.58, -3.8], [0.6, -4.7]], 40);
  const vagMat = bioMat({ color: 0xd88a92, roughness: 0.65, side: THREE.DoubleSide, mottle: 0.25 }), vagLumen = bioMat({ color: 0xb8606e, roughness: 0.6, side: THREE.DoubleSide, mottle: 0.4, mottleScale: 4 });
  fem.add(face(halfRing(VAG_OUT, VAG_IN), vagMat, 0, 'vagina (muscular wall)'));
  { const m = new THREE.Mesh(backGeo(VAG_OUT, x => 0.55 * x), vagMat); m.userData.pick = 'vagina'; fem.add(m); const l = new THREE.Mesh(backGeo(VAG_IN, x => 0.3 * x), vagLumen); l.userData.pick = 'vagina (inside)'; fem.add(l); }
  // oviducts (curved, widening to the ampulla and an open funnel with fimbriae) and ovaries
  const ductMat = membraneMat(0xe8a0a8, 0.6, 0.4, { roughness: 0.5, side: THREE.DoubleSide });
  const ovMat = membraneMat(PAL.ovary, 0.55, 0.35, { roughness: 0.6 });
  const folMats = { primordial: bioMat({ color: 0xfbe8d8 }), primary: bioMat({ color: 0xf8dcc0 }), wall: new THREE.MeshStandardMaterial({ color: 0xffe9b8, transparent: true, opacity: 0.5, roughness: 0.25, depthWrite: false }), albicans: bioMat({ color: 0xf6f2ea, roughness: 0.8 }) };
  const ovid = [], ovaries = [];
  for (const sg of [-1, 1]) {
    const c = curve([V(sg * 1.86, 2.86, 0), V(sg * 2.45, 3.12, -0.05), V(sg * 3.1, 3.3, -0.08), V(sg * 3.8, 3.24, -0.02), V(sg * 4.32, 2.9, 0.1), V(sg * 4.55, 2.4, 0.25), V(sg * 4.42, 2.0, 0.35)]);
    const tube = new THREE.Mesh(varTubeGeo(c, u => 0.09 + 0.11 * smooth(0.25, 0.7, u) + 0.26 * smooth(0.86, 1, u) ** 2, { seg: 80, radial: 14 }), ductMat); tube.userData.pick = 'oviduct (fallopian tube): the egg is moved along it towards the uterus'; fem.add(tube);
    const intra = new THREE.Mesh(new THREE.TubeGeometry(curve([V(sg * 1.22, 2.7, 0.004), V(sg * 1.55, 2.8, 0.004), V(sg * 1.9, 2.87, 0.004)]), 10, 0.045, 6, false), canalMat); intra.userData.pick = 'oviduct passing through the uterine wall into the cavity'; fem.add(intra);
    const E = c.getPointAt(1), T = c.getTangentAt(1); const a = V(0, 0, 1).cross(T).normalize(), b = T.clone().cross(a).normalize();
    const fimb = new THREE.Group(); const NFi = low ? 9 : 14;
    for (let k = 0; k < NFi; k++) { const ph = k / NFi * Math.PI * 2, d = a.clone().multiplyScalar(Math.cos(ph)).addScaledVector(b, Math.sin(ph)); const base = E.clone().addScaledVector(d, 0.33); const tip = base.clone().addScaledVector(d, 0.2 + R() * 0.08).addScaledVector(T, 0.26 + R() * 0.1);
      const m = new THREE.Mesh(varTubeGeo(curve([base, base.clone().lerp(tip, 0.5).addScaledVector(d, 0.06), tip]), u => 0.055 - 0.03 * u, { seg: 8, radial: 6, capEnd: true }), ductMat); m.userData.pick = 'fimbriae: finger-like edges of the funnel sweep the released egg into the oviduct (not joined to the ovary)'; fimb.add(m); }
    fem.add(fimb);
    const ov = new THREE.Group(); ov.position.set(sg * 3.5, 1.05, 0.2); fem.add(ov);
    const body = new THREE.Mesh(blobGeo(1, { seg: 36, amp: 0.05, seed: sg + 4, sx: 0.88, sy: 0.52, sz: 0.5 }), ovMat); body.userData.pick = 'ovary'; ov.add(body);
    // follicles at different stages (static cohort): many primordial, some primary, a few antral, an old corpus albicans
    const inEll = (rMin, rMax) => { for (;;) { const p = V(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); const l = p.length(); if (l > 0.2 && l < 1) { p.multiplyScalar((rMin + R() * (rMax - rMin)) / l); return p.multiply(V(0.88, 0.52, 0.5)); } } };
    const NP = low ? 14 : 26; const prim = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), folMats.primordial, NP); const M = new THREE.Matrix4();
    for (let k = 0; k < NP; k++) { M.makeTranslation(inEll(0.72, 0.9)); prim.setMatrixAt(k, M); } prim.userData.pick = 'primordial follicles (each holds an immature egg cell)'; ov.add(prim);
    for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.05 + R() * 0.02, 12, 8), folMats.primary); f.position.copy(inEll(0.55, 0.78)); f.userData.pick = 'growing follicle'; ov.add(f); }
    for (let k = 0; k < 2; k++) { const f = new THREE.Group(); const w = new THREE.Mesh(new THREE.SphereGeometry(0.11 + R() * 0.03, 16, 12), folMats.wall); const o = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), folMats.primordial); o.position.set(0.05, 0.02, 0.03); f.add(w, o); f.position.copy(inEll(0.45, 0.6)); w.userData.pick = 'antral follicle (fluid-filled)'; ov.add(f); }
    const alb = new THREE.Mesh(blobGeo(0.08, { seg: 12, amp: 0.25, seed: sg * 7 }), folMats.albicans); alb.position.copy(inEll(0.3, 0.5)); alb.userData.pick = 'corpus albicans (scar of an old corpus luteum)'; ov.add(alb);
    const lig = new THREE.Mesh(new THREE.TubeGeometry(curve([V(sg * 1.72, 2.3, -0.12), V(sg * 2.2, 1.6, 0), V(sg * 2.66, 1.1, 0.15)]), 12, 0.07, 6, false), bioMat({ color: 0xe8c0c0 })); lig.userData.pick = 'ovarian ligament (holds the ovary near the uterus)'; fem.add(lig);
    const sus = new THREE.Mesh(varTubeGeo(curve([V(sg * 4.36, 1.0, 0.2), V(sg * 4.9, 1.3, 0.0), V(sg * 5.5, 1.75, -0.3)]), u => 0.08 - 0.04 * u, { seg: 12, radial: 6 }), bioMat({ color: 0xe8c0c0, opacity: 0.6 })); sus.userData.pick = 'suspensory ligament (carries the ovarian blood vessels)'; fem.add(sus);
    // site of the dominant follicle: the part of the ovary nearest the funnel
    const dir = E.clone().sub(ov.position).divide(V(1, 1, 1)); dir.normalize(); const sc = 1 / Math.hypot(dir.x / 0.88, dir.y / 0.52, dir.z / 0.5);
    ovid.push({ c, tube, sg, E, T }); ovaries.push({ ov, sg, dir, surf: sc });
  }
  // dominant follicle → ovulation → corpus luteum (built once, moved to whichever ovary releases the egg this cycle)
  const dom = new THREE.Group(); dom.userData.pick = 'follicle: an egg maturing (stimulated by FSH)';
  const domWall = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshStandardMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.42, roughness: 0.2, depthWrite: false })); domWall.userData.pick = 'follicle: an egg maturing (stimulated by FSH)';
  const domFluid = new THREE.Mesh(new THREE.SphereGeometry(0.86, 20, 14), new THREE.MeshStandardMaterial({ color: 0xfff8e8, transparent: true, opacity: 0.18, depthWrite: false }));
  dom.add(domWall, domFluid);
  const eggMat = bioMat({ color: 0xfff6e8, emissive: 0xfff0d0, emissiveIntensity: 0.3, roughness: 0.4 });
  const coronaMat = new THREE.MeshStandardMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.3, roughness: 0.5, depthWrite: false });
  const makeEgg = () => { const e = new THREE.Group(); const o = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), eggMat); const c = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), coronaMat); o.userData.pick = c.userData.pick = 'egg cell (shown much enlarged) with its surrounding layer of cells'; e.add(o, c); return e; };
  const eggInF = makeEgg(); dom.add(eggInF);
  const rupture = new THREE.Mesh(blobGeo(1, { seg: 16, amp: 0.3, seed: 3 }), bioMat({ color: 0xa02838, roughness: 0.5 })); rupture.userData.pick = 'ruptured follicle (just after ovulation)';
  const corpus = new THREE.Mesh(blobGeo(1, { seg: 22, amp: 0.18, freq: 2.2, seed: 9 }), bioMat({ color: 0xf0c040, roughness: 0.6 })); corpus.userData.pick = 'corpus luteum (forms from the empty follicle; makes progesterone)';
  const egg = makeEgg(); fem.add(egg);
  [dom, eggInF, egg, rupture, corpus].forEach(o => o.traverse(m => { m.userData.noOcclude = true; }));
  // menstruation: fragments of the functional layer and blood leave through the cervical canal and vagina
  const NF = low ? 16 : 30; const flowGeo = blobGeo(1, { seg: 8, amp: 0.3, seed: 5 });
  const flowC = new THREE.InstancedMesh(flowGeo, bioMat({ color: 0x8a1020, roughness: 0.35 }), NF); flowC.frustumCulled = false; flowC.userData.pick = 'menstruation: the functional layer and blood leave through the cervix and vagina'; fem.add(flowC);
  const flowPathC = curve([V(0, 2.2, 0.05), V(0, 1.0, 0.05), V(0, 0.2, 0.05), V(0, -0.8, 0.05), V(0, -1.7, 0.05), V(0, -3.0, 0.02), V(0, -4.7, 0.02)]);
  const flowU = Array.from({ length: NF }, () => R()), flowR = Array.from({ length: NF }, () => 0.04 + R() * 0.05);

  /* ───────────── simplified sagittal (side) section: anterior is to the right */
  const flat = (pts, mat, { depth = 0.5, z = 0, pick = '' } = {}) => { const sh = new THREE.Shape(clean(pts).map(([x, y]) => new THREE.Vector2(x, y))); const gq = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2, curveSegments: 4 }); gq.translate(0, 0, -depth); const m = new THREE.Mesh(gq, mat); m.position.z = z; m.userData.pick = pick; sag.add(m); return m; };
  const strip = (pts, hw, n = 40) => { const c = curve(pts.map(p => V(p[0], p[1], 0))); const L = [], Rr = []; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), w = typeof hw === 'function' ? hw(i / n) : hw; L.push([p.x - t.y * w, p.y + t.x * w]); Rr.push([p.x + t.y * w, p.y - t.x * w]); } return [...L, ...Rr.reverse()]; };
  const ell = (cx, cy, rx, ry, n = 40, wob = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = 1 + wob * Math.sin(3 * a + 1); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
  const S_OUT = UT_OUT.map(([x, y]) => [x * 0.6, y]);
  const S_J = sm([[0, 3.05], [0.32, 3.0], [0.5, 2.7], [0.55, 2.0], [0.48, 1.25], [0.32, 0.6], [0.16, 0.26]], 48);
  const uterusS = buildUterus({ out: S_OUT, J: S_J, canal: CANAL, dOut: x => 1.5 * x, dCav: x => 0.9 * x, dCanal: x => 0.9 * x });
  uterusS.g.rotation.z = -0.85; uterusS.g.position.set(0.2, 0.6, 0); sag.add(uterusS.g); uterusS.g.updateMatrix();
  const toSag = (x, y) => V(x, y, 0).applyMatrix4(uterusS.g.matrix);
  const VC = [[-1.12, -0.62], [-0.72, -1.6], [-0.12, -2.8], [0.55, -3.9], [0.95, -4.4]];
  const shiftC = (pts, d) => { const c = curve(pts.map(p => V(p[0], p[1], 0))); return Array.from({ length: 9 }, (_, i) => { const p = c.getPointAt(i / 8), t = c.getTangentAt(i / 8); return [p.x - t.y * d, p.y + t.x * d]; }); };
  flat(strip(shiftC(VC, 0.21).slice(1), 0.12), vagMat, { pick: 'vagina (front wall)' });
  flat(strip(shiftC([[-1.35, -0.2], ...VC], -0.2), 0.12), vagMat, { pick: 'vagina (back wall)' });
  flat(strip(VC, 0.1), vagLumen, { depth: 0.3, z: -0.3, pick: 'inside the vagina' });
  const bladderWall = bioMat({ color: 0xe2b0a0, roughness: 0.6, mottle: 0.2 });
  flat(ell(1.95, -0.3, 1.0, 0.78, 44, 0.04), bladderWall, { depth: 0.9, pick: 'bladder (not part of the reproductive system: shown for orientation)' });
  flat(ell(1.95, -0.3, 0.84, 0.62, 44, 0.04), new THREE.MeshStandardMaterial({ color: 0xf0e090, transparent: true, opacity: 0.85, roughness: 0.3 }), { depth: 0.6, z: 0.03, pick: 'urine in the bladder' });
  flat(strip([[1.5, -1.0], [1.62, -2.2], [1.95, -3.95]], 0.09), bioMat({ color: 0xe8c090 }), { pick: 'urethra (carries urine; separate from the vagina)' });
  flat(ell(3.0, -2.3, 0.42, 0.78, 30, 0.05), bioMat({ color: 0xece0c4, roughness: 0.8 }), { depth: 1.4, pick: 'pubic bone (for orientation)' });
  const RC = [[-2.55, 3.3], [-2.85, 1.4], [-2.78, -0.6], [-2.3, -2.4], [-1.5, -3.7], [-1.2, -4.45]];
  flat(strip(RC, 0.5), bioMat({ color: 0xb98070, roughness: 0.6, mottle: 0.25 }), { depth: 0.9, pick: 'rectum (part of the gut: shown for orientation)' });
  flat(strip(RC, 0.26), bioMat({ color: 0x6e3a32, roughness: 0.7 }), { depth: 0.5, z: 0.03, pick: 'inside the rectum' });
  const sagOv = new THREE.Mesh(blobGeo(1, { seg: 24, amp: 0.05, sx: 0.85, sy: 0.5, sz: 0.5, seed: 2 }), membraneMat(PAL.ovary, 0.5, 0.35)); sagOv.position.set(0.55, 2.2, -1.5); sagOv.userData.pick = 'ovary (to the side of the uterus, behind this cut)'; sag.add(sagOv);
  const sagTube = new THREE.Mesh(varTubeGeo(curve([toSag(1.7, 2.8).setZ(-0.6), V(1.6, 3.3, -1.2), V(0.6, 3.1, -1.6), V(0.1, 2.5, -1.6)]), u => 0.07 + 0.12 * u, { seg: 30, radial: 10 }), ductMat); sagTube.userData.pick = 'oviduct (to the side, behind this cut)'; sag.add(sagTube);
  const NFs = low ? 10 : 18; const flowS = new THREE.InstancedMesh(flowGeo, flowC.material, NFs); flowS.frustumCulled = false; sag.add(flowS);
  const flowPathS = curve([toSag(0, 2.2), toSag(0, 0.8), toSag(0, -0.6), toSag(0, -1.66), ...VC.slice(1).map(([x, y]) => V(x, y, 0))].map(p => p.setZ(0.06)));

  /* labels (the LabelManager chooses which to show, avoids overlaps and draws leader lines) */
  const lab = (t, p, parent, o = {}) => { const s = labelSprite(t, o); s.position.copy(p); parent.add(s); return s; };
  const fLabels = [lab('Ovary', V(-3.5, 0.5, 0.5), fem, { priority: 6 }), lab('Ovary', V(3.5, 0.5, 0.5), fem, { priority: 5 }), lab('Oviduct', V(3.1, 3.42, 0), fem, { priority: 6 }), lab('Fimbriae (funnel)', V(-4.75, 2.05, 0.4), fem, { priority: 4 }),
    lab('Fundus of uterus', V(0.7, 3.44, 0.02), fem, { priority: 3 }), lab('Myometrium (muscle)', V(-1.65, 1.6, 0.02), fem, { priority: 4 }), lab('Uterine cavity', V(0, 2.1, 0.03), fem, { priority: 5 }),
    lab('Cervix', V(-0.6, -1.0, 0.02), fem, { priority: 5 }), lab('Cervical canal', V(0.16, -0.6, 0.03), fem, { priority: 3 }), lab('Vagina', V(0.92, -3.3, 0.02), fem, { priority: 5 })];
  const funcLab = lab('Endometrium: functional layer', V(), fem, { priority: 7 }), basalLab = lab('Basal layer (not shed)', V(), fem, { priority: 5 });
  const folLab = lab('Follicle', V(), fem, { priority: 8 }), clLab = lab('Corpus luteum', V(), fem, { priority: 8 }), eggLab = lab('Egg (enlarged)', V(), fem, { priority: 9 });
  const sLabels = [lab('Uterus', toSag(0.9, 2.6), sag, { priority: 6 }), lab('Endometrium', toSag(0.3, 1.6), sag, { priority: 6 }), lab('Cervix', toSag(0.45, -1.1), sag, { priority: 5 }), lab('Vagina', V(-0.1, -2.75, 0.05), sag, { priority: 6 }),
    lab('Bladder', V(2.2, -0.2, 0.1), sag, { priority: 5 }), lab('Urethra', V(1.75, -2.6, 0.05), sag, { priority: 3 }), lab('Rectum', V(-2.8, 0.5, 0.05), sag, { priority: 4 }), lab('Pubic bone', V(3.05, -2.0, 0.05), sag, { priority: 2 }), lab('Ovary (to the side)', V(0.55, 2.2, -1.2), sag, { priority: 3 }),
    lab('Front of body →', V(3.6, 3.6, 0), sag, { priority: 1 })];
  const sagFunc = lab('', V(), sag); sagFunc.visible = false;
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

  /* male labels */
  const mLab = (t, p, pr = 0) => lab(t, p, male, { priority: pr });
  const mLabels = [mLab('Testis', V(-0.15, -2.95, 0.8), 6), mLab('Sperm duct', V(-0.95, 0.4, 0.8), 5), mLab('Prostate gland', V(1.45, 1.55, 0.3), 4), mLab('Urethra', V(1.2, 0.05, 0.3), 4), mLab('Penis', V(2.35, -1.6, 0.3), 4), mLab('Scrotum', V(-1.25, -2.4, 0.6), 4), mLab('Glands', V(-1.9, 2.0, 0.4), 3), mLab('Bladder', V(1.45, 3.4, 0.2), 2)];
  const dayLab = labelSprite(' ', { kind: 'status' }); dayLab.position.set(0, 4.6, 0); group.add(dayLab); let dayTxt = '';
  const methodLab = labelSprite(' ', { kind: 'status' }); methodLab.position.set(0, -5.4, 0); group.add(methodLab); let methodTxt = '';

  /* Which ovary releases the egg this cycle. Either ovary can; it does not simply alternate, so a fixed irregular sequence
   * (by cycle number) is used unless the learner chooses. +1 = the person's left ovary (viewer's right, front view). */
  const SIDES = [-1, -1, 1, -1, 1, 1, 1, -1, 1, -1, -1, 1];
  const sideFor = () => S.ovary === 'left' ? 1 : S.ovary === 'right' ? -1 : SIDES[((S.cycleN % SIDES.length) + SIDES.length) % SIDES.length];
  const eggPaths = {};
  for (const o of ovaries) { const d = ovid.find(x => x.sg === o.sg); const site = o.ov.position.clone().addScaledVector(o.dir, o.surf);
    eggPaths[o.sg] = curve([site, site.clone().lerp(d.E, 0.5).add(V(0, 0, 0.05)), d.E, ...[0.95, 0.82, 0.68, 0.54, 0.4].map(u => d.c.getPointAt(u))]); }
  const jn = (line, k, t) => { const a = line[Math.max(0, k - 1)], b = line[Math.min(line.length - 1, k + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; return [line[k][0] + ty * t, line[k][1] - tx * t]; };

  /* update */
  const M4 = new THREE.Matrix4(), P = V(), Q = new THREE.Quaternion(), Sc = V(1, 1, 1);
  const clCol = new THREE.Color(0xf0c040), clOld = new THREE.Color(0xf2e8cc);
  let state = {};
  function apply(dt) {
    const L = S.length; const day = ((S.day - 1) % L + L) % L + 1;
    const H = hormones(day, { length: L }); let O = ovary(day, { length: L });
    const c = CONTRACEPTION[S.contraception] || CONTRACEPTION.none; const ef = c.effects || {}; const hormonal = !!c.hormonal;
    const noOv = ef.ovulation === 'stops'; if (noOv) O = { follicle: 0.12, corpus: 0, egg: null };   // no egg matures / no ovulation
    const lin = ef.lining ? Math.min(H.lining, 0.3) : H.lining;
    const femOn = S.sex === 'female', sagOn = S.section === 'sagittal'; femAll.visible = femOn; male.visible = !femOn; fem.visible = !sagOn; sag.visible = sagOn;
    const menses = H.phase.id === 'menstruation' && !hormonal;
    const secretory = H.phase.id === 'luteal' && !ef.lining ? clamp(H.progesterone, 0, 1) : 0;
    const tf = 0.03 + 0.47 * clamp((lin - 0.1) / 0.9, 0, 1);
    uterusC.setT(tf, secretory, menses); uterusS.setT(tf * 0.85, secretory, menses);
    liningMat.color.set(menses ? 0x8e1a2c : PAL.lining);
    const kk = Math.round(J_COR.length * 0.6), fp = jn(J_COR, kk, TB + tf / 2), bp = jn(J_COR, kk + 4, TB / 2);
    funcLab.position.set(-fp[0], fp[1], 0.02); basalLab.position.set(-bp[0], bp[1], 0.02);
    // ovary: dominant follicle → ovulation → corpus luteum, in whichever ovary releases the egg this cycle
    const sNow = sideFor(); const ovo = ovaries.find(o => o.sg === sNow);
    if (dom.parent !== ovo.ov) ovo.ov.add(dom, rupture, corpus);
    const fr = 0.06 + 0.3 * O.follicle; dom.visible = O.follicle > 0.02;
    dom.scale.setScalar(fr); dom.position.copy(ovo.dir).multiplyScalar(ovo.surf - fr * 0.45);
    eggInF.scale.setScalar(Math.min(1, fr / 0.25) / fr); eggInF.position.copy(ovo.dir).multiplyScalar(-0.6);
    rupture.visible = O.egg !== null && O.egg < 0.15; rupture.scale.setScalar(0.14); rupture.position.copy(ovo.dir).multiplyScalar(ovo.surf - 0.1);
    corpus.visible = O.corpus > 0.02; corpus.scale.setScalar(0.08 + 0.26 * O.corpus); corpus.position.copy(ovo.dir).multiplyScalar(ovo.surf - 0.08 - 0.2 * O.corpus);
    corpus.material.color.copy(clCol).lerp(clOld, H.d > 23 ? clamp((H.d - 23) / 5, 0, 1) : 0);
    egg.visible = O.egg !== null; if (egg.visible) { eggPaths[sNow].getPointAt(clamp(O.egg, 0, 1), P); egg.position.copy(P); egg.scale.setScalar(1 - 0.6 * smooth(0.75, 1, O.egg)); }
    folLab.visible = dom.visible && O.follicle > 0.3; folLab.position.copy(ovo.ov.position).add(dom.position);
    clLab.visible = corpus.visible && O.corpus > 0.3; clLab.position.copy(ovo.ov.position).add(corpus.position);
    eggLab.visible = egg.visible; eggLab.position.copy(egg.position);
    if (!sagOn) anchorsOut.follicle.copy(ovo.ov.position).add(dom.position);
    // menstruation: fragments of the functional layer and blood
    flowC.visible = flowS.visible = menses;
    if (menses) for (const [mesh, path, n] of [[flowC, flowPathC, NF], [flowS, flowPathS, NFs]]) { if (!mesh.parent.visible) continue;
      for (let i = 0; i < n; i++) { if (S.playing) flowU[i] = (flowU[i] + dt * 0.1) % 1; const u = flowU[i]; path.getPointAt(u, P); const w = u < 0.3 ? 0.35 : u < 0.55 ? 0.08 : 0.3; P.x += Math.sin(i * 2.1) * w * (mesh === flowS ? 0.4 : 1);
        Sc.setScalar(flowR[i] * Math.min(1, u * 10, (1 - u) * 10)); Q.setFromAxisAngle(V(0, 0, 1), i); M4.compose(P, Q, Sc); mesh.setMatrixAt(i, M4); }
      mesh.instanceMatrix.needsUpdate = true; }
    const sideWord = sNow === 1 ? 'left' : 'right';
    const ph = H.phase.id === 'menstruation' ? 'menstruation: the functional layer is shed' : H.phase.id === 'follicular' ? 'follicle maturing, lining rebuilding' : H.phase.id === 'ovulation' ? (O.egg !== null ? `ovulation: egg released from the ${sideWord} ovary` : 'egg about to be released') : 'after ovulation: lining maintained';
    const dt_ = femOn ? `Day ${Math.floor(day)} of ${L}: ${noOv ? `${c.short}: no egg matures or is released` : ef.lining ? `${c.short}: thin lining, thick cervical mucus; ${ph}` : ph}` : 'Male reproductive system (side view)';
    if (dt_ !== dayTxt) { dayTxt = dt_; setLabelText(dayLab, dt_); }
    const k = S.contraception; condom.visible = k === 'condom'; vas.visible = k === 'vasectomy';
    const mt = k === 'none' ? ' ' : `${c.name}${c.sti ? ': also reduces the risk of STIs' : ': does NOT protect against STIs'}`;
    if (mt !== methodTxt) { methodTxt = mt; setLabelText(methodLab, mt, { bg: c.sti ? 'rgba(10,60,40,0.88)' : 'rgba(80,20,40,0.88)' }); }
    methodLab.visible = S.status && k !== 'none'; dayLab.visible = S.status;
    state = { day: +day.toFixed(1), length: L, phase: H.phase.id, phaseText: H.phase.name, hormones: { fsh: H.fsh, lh: H.lh, oestrogen: H.oestrogen, progesterone: H.progesterone }, liningRel: +lin.toFixed(2),
      functionalLayer: +tf.toFixed(3), basalLayer: TB, functionalShedding: menses, follicle: +O.follicle.toFixed(2), corpusLuteum: +O.corpus.toFixed(2), eggReleased: O.egg !== null, eggAlongOviduct: O.egg === null ? null : +O.egg.toFixed(2),
      ovulationSide: noOv ? null : sideWord, ovulationStopped: noOv, contraception: k, hormonal, stiProtection: c.sti, sex: S.sex, section: S.section };
  }
  const COR = { ovary: [-3.5, 1.65, 0.6], ovaryR: [3.5, 1.65, 0.6], follicle: [-3.1, 1.5, 0.5], oviduct: [-3.1, 3.4, 0.1], funnel: [-4.45, 1.85, 0.5], uterus: [1.5, 2.7, 0.05], lining: [-0.9, 1.95, 0.04], cervix: [0, -1.0, 0.05], vagina: [0, -3.2, 0.05],
    testis: [-0.15, -1.9, 0.6], epididymis: [-0.65, -1.9, 0.5], spermDuct: [-0.3, 1.0, 0.75], prostate: [0.15, 1.55, 0.5], glands: [-1.15, 2.0, 0.4], urethra: [0.9, -0.4, 0.3], penis: [1.7, -1.4, 0.5], scrotum: [-0.2, -2.8, 0.6] };
  const s2 = (x, y) => toSag(x, y).toArray();
  const SAG = { ...COR, ovary: [0.55, 2.2, -1.0], ovaryR: [0.55, 2.2, -1.0], follicle: [0.55, 2.2, -1.0], oviduct: [1.0, 3.2, -1.0], funnel: [0.1, 2.5, -1.2], uterus: s2(0.6, 3.2), lining: s2(0.25, 1.8), cervix: s2(0.4, -1.0), vagina: [-0.1, -2.7, 0.1] };
  const anchorsOut = anchors(COR);
  const MALE_ANCHORS = new Set(['testis', 'epididymis', 'spermDuct', 'prostate', 'glands', 'urethra', 'penis', 'scrotum']);
  const setSection = v => { S.section = v === 'sagittal' ? 'sagittal' : 'front'; const src = S.section === 'sagittal' ? SAG : COR; for (const [k2, p] of Object.entries(src)) anchorsOut[k2].set(...p); };
  apply(0);

  const env = {
    group, fog, background: 0x080716, minDistance: 2, maxDistance: 50, near: 0.05, far: 300,
    legend: [
      { label: 'Endometrium: functional layer (thickness follows the cycle; shed at menstruation)', color: PAL.lining },
      { label: 'Endometrium: basal layer (stays; regrows the lining)', color: 0xa8506e },
      { label: 'Myometrium (muscle wall of the uterus)', color: 0xe3a0a2 },
      { label: 'Follicle (egg maturing)', color: 0xffe2a8 },
      { label: 'Corpus luteum (makes progesterone)', color: 0xf0c040 },
      { label: 'Egg (shown much enlarged)', color: 0xfff6e8 }
    ],
    legendNote: 'Front section: the front half of the uterus, cervix and vagina is cut away (a simplified side section is also available). The egg is shown much enlarged. Representative 28-day cycle: real cycles vary in length and in the timing of ovulation. Either ovary can release the egg; it does not simply alternate. Time is accelerated.',
    views: {
      overview: { pos: [0, 0.3, 15.5], target: [0, 0.1, 0], fov: 46 },
      uterus: { pos: [0, 0.9, 12], target: [0, 0.8, 0], fov: 44 },
      lining: { pos: [-0.6, 1.6, 5.2], target: [-0.4, 1.6, 0], fov: 42 },
      ovary: { pos: [-3.7, 1.8, 4.4], target: [-3.6, 1.5, 0.2], fov: 42 },
      oviduct: { pos: [-3.0, 2.6, 6.8], target: [-3.1, 2.4, 0], fov: 44 },
      cervix: { pos: [0.3, -1.7, 6], target: [0, -1.7, 0], fov: 44 },
      sagittal: { pos: [0.2, -0.2, 15], target: [0.2, -0.3, 0], fov: 44 },
      male: { pos: [0.6, 0.2, 10], target: [0.2, 0.4, 0], fov: 46 },
      testis: { pos: [0.6, -1.6, 6.5], target: [-0.2, -1.8, 0], fov: 44 }
    },
    anchors: anchorsOut,
    /** Hotspots for the other sex's anatomy are hidden until that system is shown. */
    anchorHidden: name => (S.sex === 'female') === MALE_ANCHORS.has(name),
    update(dt) { if (S.playing && dt > 0) { S.day += dt * S.speed; if (S.day >= S.length + 1) { S.day -= S.length; S.cycleN++; } } apply(dt); },
    setOption(k, v) {
      if (k === 'day') S.day = +v; else if (k === 'length') S.length = clamp(+v, 21, 35); else if (k === 'sex') S.sex = v; else if (k === 'playing') S.playing = !!v;
      else if (k === 'speed') S.speed = +v; else if (k === 'contraception') S.contraception = CONTRACEPTION[v] ? v : 'none';
      else if (k === 'section') setSection(v); else if (k === 'status') S.status = !!v; else if (k === 'ovary') S.ovary = ['left', 'right'].includes(v) ? v : 'auto';
      else if (k === 'labels') [...fLabels, ...sLabels, ...mLabels, funcLab, basalLab].forEach(l => l.visible = !!v);
      apply(0);
    },
    getState() { return { ...state }; },
    dispose() { }
  };
  return env;
}
