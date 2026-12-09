/**
 * FLAGSHIP — The interactive eye (units: millimetres; optical axis = x; light travels in +x).
 * Every ray drawn inside the eye comes from the paraxial ray trace in ../sim/optics.js, so where the rays meet, the
 * read-outs and the lens shape always agree. Outside the eye the object distance is compressed (labelled) and the
 * ray angles there are exaggerated; the focusing calculation uses the real distance.
 * Accommodation: ciliary muscle contracts → ring narrows → suspensory ligaments slacken → lens becomes thicker and
 * more curved → refracts light more (near objects). Relaxed ciliary muscle → ligaments pulled tight → lens thin.
 * Pupil reflex: circular (sphincter) muscles contract in bright light → pupil smaller; radial (dilator) muscles contract
 * in dim light → pupil larger. The pupil is an opening (no geometry), not an object.
 * The retina's receptors send ELECTRICAL impulses along the optic nerve (gold bands) — not light.
 */
import { THREE, V, PAL, bioMat, membraneMat, impulseMat, Pathway, latheShell, curve, canvasTexture, backdrop, lightRig, anchors, labelSprite, approach, clamp } from './common.js';
import { eyeOptics, EYE, CONDITIONS } from '../sim/optics.js';

const lathe = (profile, open = 0, seg = 64, smoothN = 0) => { const g = latheShell(profile, { seg, open, smoothN }); g.rotateZ(-Math.PI / 2); return g; };
const CUT = Math.PI; // remove the half facing the camera (+z) in the section view

export function buildEye({ quality = 'high' } = {}) {
  const low = quality === 'low', SEG = low ? 40 : 72;
  const group = new THREE.Group();
  backdrop(group, '#1a1f4e', '#04050d');
  lightRig(group, { sky: 0xf0f0ff, ground: 0x2a2040, keyPos: [-10, 14, 16] });
  const fog = new THREE.FogExp2(0x06071a, 0.004);
  const S = { condition: 'normal', correction: 'none', distanceM: 6, light: 0.6, cutaway: true, accMode: 'auto', accManual: 0, highlight: null, rays: true, pupil: 4.6, A: 0.2, impulses: true };
  const parts = {}; const reg = (name, ...meshes) => { parts[name] = (parts[name] || []).concat(meshes); meshes.forEach(m => { m.userData.pick = name; }); };

  /* ── outer coat (sclera), choroid and retina: the posterior group stretches for myopia / shrinks for hyperopia */
  const back = new THREE.Group(); group.add(back);
  const scl = [[5.9, -10.6], [6.9, -9.7], [8.4, -8.0], [10.2, -5.2], [11.5, -1.5], [11.9, 1.5], [11.4, 5.0], [9.7, 8.2], [6.8, 10.6], [3.5, 11.8], [0.0001, 12.2]];
  const scleraMat = bioMat({ color: PAL.sclera, roughness: 0.7, mottle: 0.1, side: THREE.DoubleSide, rim: 0xffffff, rimStrength: 0.1 });
  const scleraCut = new THREE.Mesh(lathe(scl, CUT, SEG, 70), scleraMat), scleraFull = new THREE.Mesh(lathe(scl, 0, SEG, 70), scleraMat);
  const chor = scl.slice(1).map(([r, x]) => [r * 0.955, x * 0.955]);
  const choroidMat = bioMat({ color: PAL.choroid, roughness: 0.8, side: THREE.DoubleSide, mottle: 0.3 });
  const choroid = new THREE.Mesh(lathe(chor, CUT, SEG, 60), choroidMat);
  const ret = scl.slice(3).map(([r, x]) => [r * 0.926, x * 0.926]); ret.unshift([9.6, -6.0]);
  const retinaMat = bioMat({ color: PAL.retina, roughness: 0.75, side: THREE.DoubleSide, mottle: 0.35, mottleScale: 4, rim: 0xffb090, rimStrength: 0.15 });
  const retina = new THREE.Mesh(lathe(ret, CUT, SEG, 60), retinaMat);
  const vitreous = new THREE.Mesh(lathe(ret.map(([r, x]) => [r * 0.985, x * 0.985]).concat([[4.4, -7.0]]), CUT, 36, 40), membraneMat(PAL.vitreous, 0.07, 0.15));
  back.add(scleraCut, scleraFull, choroid, retina, vitreous);
  reg('sclera', scleraCut, scleraFull); reg('choroid', choroid); reg('retina', retina); reg('vitreous humour', vitreous);
  // fovea (macula) on the axis; optic disc (blind spot) where the nerve leaves
  const fovea = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshStandardMaterial({ color: 0xe8c060, roughness: 0.6, side: THREE.DoubleSide }));
  fovea.position.set(11.27, 0, -0.02); fovea.rotation.y = -Math.PI / 2; back.add(fovea); reg('fovea', fovea);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24), new THREE.MeshStandardMaterial({ color: 0xf6e2b0, roughness: 0.6, side: THREE.DoubleSide }));
  disc.position.set(10.86, -2.55, -1.86); disc.lookAt(V(0, 0, 0)); back.add(disc); reg('blind spot', disc);
  // the image is focused on the fovea (on the optical axis); the optic disc lies off the axis, towards the nose
  const fovLab = labelSprite('Fovea: light is focused here', { px: 0.024 }); fovLab.position.set(11.2, 0, -0.1); fovLab.userData.labelPriority = 1; back.add(fovLab);
  const discLab = labelSprite('Optic disc = blind spot (no light receptors)', { px: 0.024 }); discLab.position.set(10.8, -2.55, -1.86); back.add(discLab);
  // retinal blood vessels radiating from the optic disc (on the inside of the back half)
  const rAt = x => { for (let i = 0; i < ret.length - 1; i++) { const [r0, x0] = ret[i], [r1, x1] = ret[i + 1]; if ((x - x0) * (x - x1) <= 0) return r0 + (r1 - r0) * (x - x0) / (x1 - x0 || 1); } return 0.5; };
  const vesMat = bioMat({ color: 0xa8202a, roughness: 0.5 });
  [[-0.5, 1], [0.5, 1], [-0.9, -1], [0.9, -1]].forEach(([dy, sgn]) => {
    const pts = []; for (let k = 0; k <= 8; k++) { const x = 10.9 - k * 1.6; const r = rAt(x) * 0.985; const ph = 2.2 + sgn * (0.35 + k * 0.1) * Math.sign(dy) + dy * 0.2; pts.push(V(x, -r * Math.sin(ph), r * Math.cos(ph))); }
    if (pts.every(p => p.z < 0.1)) back.add(new THREE.Mesh(new THREE.TubeGeometry(curve(pts), 40, 0.09, 5), vesMat));
  });
  // optic nerve (impulse material) leaving the back of the eye towards the brain, with its sheath
  const nerveCrv = curve([[10.9, -2.55, -1.86], [12.6, -2.9, -2.3], [15.5, -3.2, -3.0], [20, -3.4, -3.8], [27, -3.6, -4.4]]);
  const nerveMat = impulseMat(PAL.opticNerve, { swell: 0.12, emissiveStrength: 0.8 });
  const nerve = new THREE.Mesh(new THREE.TubeGeometry(nerveCrv, 60, 1.35, 16, false), nerveMat); back.add(nerve); reg('optic nerve', nerve);
  const nervePath = new Pathway([{ mat: nerveMat, len: nerveCrv.getLength() }]); nervePath.setBand(1.6);
  const toBrain = labelSprite('→ to the brain (electrical impulses)', { color: '#ffe9b0', px: 0.03 }); toBrain.position.set(27.5, 3.2, -5.4); back.add(toBrain);
  // one extrinsic muscle (moves the eyeball; supporting detail)
  const eom = []; for (let k = 0; k <= 10; k++) { const x = -6 + k * 1.3; const r = (x < -5.2 ? 10.3 : rAt(x) / 0.926 + 0.25); const ph = -0.72 * Math.PI; eom.push(V(x, -r * Math.sin(ph), r * Math.cos(ph))); }
  const eomM = new THREE.Mesh(new THREE.TubeGeometry(curve(eom), 30, 0.55, 8), bioMat({ color: PAL.muscle, roughness: 0.6 })); eomM.scale.z = 1; back.add(eomM); reg('eye muscle', eomM);

  /* ── cornea (rebuilt when laser surgery changes its curvature) */
  const corneaMat = membraneMat(PAL.cornea, 0.3, 0.7, { roughness: 0.15 });
  let corneaCut, corneaFull;
  function buildCornea(R) {
    const prof = []; for (let i = 0; i <= 18; i++) { const r = 5.95 * i / 18; prof.push([Math.max(1e-4, r), EYE.xCornea + R - Math.sqrt(R * R - r * r)]); }
    if (corneaCut) { group.remove(corneaCut, corneaFull); corneaCut.geometry.dispose(); corneaFull.geometry.dispose(); }
    corneaCut = new THREE.Mesh(lathe(prof, CUT, SEG), corneaMat); corneaFull = new THREE.Mesh(lathe(prof, 0, SEG), corneaMat);
    group.add(corneaCut, corneaFull); parts.cornea = [corneaCut, corneaFull]; corneaCut.userData.pick = corneaFull.userData.pick = 'cornea';
  }
  buildCornea(7.8); let corneaR = 7.8;
  const aqueous = new THREE.Mesh(lathe([[1e-4, -12.9], [3, -12.5], [5.6, -10.6], [4.4, -9.8], [1e-4, -9.7]], CUT, 36), membraneMat(0xbfe6f6, 0.06, 0.1));
  group.add(aqueous); reg('aqueous humour', aqueous);

  /* ── iris: circular (sphincter) muscle ring at the pupil margin + radial (dilator) muscle zone */
  const XI = -10.25, R_IRIS = 5.95, SPH = 0.85;
  const irisTex = (circular) => canvasTexture(256, 64, (g, w, h) => {
    g.fillStyle = '#5b7fae'; g.fillRect(0, 0, w, h);
    if (circular) for (let y = 0; y < h; y += 6) { g.fillStyle = 'rgba(40,60,100,0.55)'; g.fillRect(0, y, w, 2); }
    else for (let x = 0; x < w; x += 4) { g.fillStyle = `rgba(${30 + (x * 7) % 40},${50 + (x * 3) % 30},90,0.5)`; g.fillRect(x, 0, 1.5, h); }
  });
  function ringGeo(arc0, arc1, nA) {
    const g = new THREE.BufferGeometry(), nR = 6, pos = new Float32Array((nA + 1) * (nR + 1) * 3), uv = [], idx = [];
    for (let j = 0; j <= nA; j++) for (let i = 0; i <= nR; i++) uv.push(j / nA, i / nR);
    for (let j = 0; j < nA; j++) for (let i = 0; i < nR; i++) { const a = j * (nR + 1) + i, b = a + nR + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.userData = { arc0, arc1, nA, nR }; return g;
  }
  function setRing(g, r0, r1, x0, x1) {
    const { arc0, arc1, nA, nR } = g.userData, p = g.attributes.position.array; let k = 0;
    for (let j = 0; j <= nA; j++) { const ph = arc0 + (arc1 - arc0) * j / nA; for (let i = 0; i <= nR; i++) { const t = i / nR, r = r0 + (r1 - r0) * t; p[k++] = x0 + (x1 - x0) * t; p[k++] = -r * Math.sin(ph); p[k++] = r * Math.cos(ph); } }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  }
  const sphMat = bioMat({ color: 0xffffff, map: irisTex(true), roughness: 0.6, side: THREE.DoubleSide, mottle: 0.1 });
  const dilMat = bioMat({ color: 0xffffff, map: irisTex(false), roughness: 0.6, side: THREE.DoubleSide, mottle: 0.1 });
  const irisSet = [[CUT / 2, Math.PI * 2 - CUT / 2], [0, Math.PI * 2]].map(([a0, a1]) => { const s = new THREE.Mesh(ringGeo(a0, a1, 64), sphMat), d = new THREE.Mesh(ringGeo(a0, a1, 64), dilMat); group.add(s, d); return { s, d }; });
  reg('circular muscles (iris)', irisSet[0].s, irisSet[1].s); reg('radial muscles (iris)', irisSet[0].d, irisSet[1].d);
  parts.iris = [irisSet[0].s, irisSet[1].s, irisSet[0].d, irisSet[1].d];
  function setPupil(d) { const r = d / 2; for (const { s, d: dm } of irisSet) { setRing(s.geometry, r, r + SPH, XI - 0.05, XI); setRing(dm.geometry, r + SPH, R_IRIS, XI, XI + 0.35); } }

  /* ── lens, ciliary body and suspensory ligaments */
  const NP = 15, LSEG = low ? 32 : 56;
  function lensProfile(a) { const Re = 4.6 - 0.4 * a, f = 1.5 + 0.55 * a, b = 2.25 + 0.4 * a, pts = [];
    for (let i = 0; i <= NP; i++) { const r = Re * Math.sin(i / NP * Math.PI / 2); pts.push([Math.max(1e-4, r), EYE.xLens - f * Math.pow(Math.max(0, 1 - (r / Re) ** 2), 0.55)]); }
    for (let i = NP - 1; i >= 0; i--) { const r = Re * Math.sin(i / NP * Math.PI / 2); pts.push([Math.max(1e-4, r), EYE.xLens + b * Math.pow(Math.max(0, 1 - (r / Re) ** 2), 0.55)]); }
    return { pts, Re }; }
  const lensGeo = lathe(lensProfile(0).pts, 0, LSEG);
  function setLens(a) { const { pts } = lensProfile(a), p = lensGeo.attributes.position.array; let k = 0;
    for (let j = 0; j <= LSEG; j++) { const ph = Math.PI * 2 * j / LSEG; for (const [r, x] of pts) { p[k++] = x; p[k++] = -r * Math.sin(ph); p[k++] = r * Math.cos(ph); } }
    lensGeo.attributes.position.needsUpdate = true; lensGeo.computeVertexNormals(); }
  const lensMat = new THREE.MeshStandardMaterial({ color: PAL.lens, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.55, depthWrite: false, emissive: 0x203040, emissiveIntensity: 0.4 });
  const lens = new THREE.Mesh(lensGeo, lensMat); lens.renderOrder = 2; group.add(lens); reg('lens', lens);
  const haptics = new THREE.Group(); [1, -1].forEach(sg => haptics.add(new THREE.Mesh(new THREE.TubeGeometry(curve([[EYE.xLens, sg * 4.0, 0], [EYE.xLens - 0.2, sg * 5.2, sg * 1.6], [EYE.xLens - 0.2, sg * 5.6, sg * 3.2]]), 12, 0.08, 6), new THREE.MeshStandardMaterial({ color: 0x80a0ff })))); haptics.visible = false; group.add(haptics);
  const XC = -8.7;
  const cilMat = bioMat({ color: PAL.ciliary, roughness: 0.55, rim: 0xffb0a0, rimStrength: 0.2 });
  const mkCil = (arc) => { const g = new THREE.TorusGeometry(1, 0.55, 12, 64, arc); if (arc < 6) g.rotateZ(-Math.PI / 2); g.rotateY(Math.PI / 2); const m = new THREE.Mesh(g, cilMat); m.position.x = XC; group.add(m); return m; };
  const cilCut = mkCil(Math.PI), cilFull = mkCil(Math.PI * 2); reg('ciliary muscles', cilCut, cilFull);
  const NZ = low ? 28 : 44;
  const zon = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), new THREE.MeshStandardMaterial({ color: PAL.ligament, roughness: 0.5, emissive: 0x30280a }), NZ * 2);
  zon.frustumCulled = false; group.add(zon); reg('suspensory ligaments', zon);
  const M4 = new THREE.Matrix4(), Qn = new THREE.Quaternion(), SCv = V(), Up = V(0, 1, 0);
  function seg(mesh, i, a, b, r = 1) { const d = b.clone().sub(a); const L = d.length(); Qn.setFromUnitVectors(Up, d.divideScalar(L || 1)); SCv.set(r, Math.max(1e-4, L), r); M4.compose(a.clone().add(b).multiplyScalar(0.5), Qn, SCv); mesh.setMatrixAt(i, M4); }
  function setZonules(a, cut) {
    const Re = 4.6 - 0.4 * a, Rc = 1 + 5.3 - 0.45 * a - 0.5, slack = a;
    for (let i = 0; i < NZ; i++) {
      const ph = (i + 0.5) / NZ * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph), off = (i % 2 ? 0.35 : -0.35);
      const hidden = cut && c > 0.02;
      const A = V(EYE.xLens + off * 0.6, -Re * s, Re * c), B = V(XC + off * 0.4, -(Rc) * s, (Rc) * c);
      const mid = A.clone().lerp(B, 0.5).add(V(-0.45 * slack, 0, 0)).add(V(0, -s, c).multiplyScalar(-0.12 * slack));
      if (hidden) { M4.makeScale(0, 0, 0); zon.setMatrixAt(2 * i, M4); zon.setMatrixAt(2 * i + 1, M4); }
      else { seg(zon, 2 * i, A, mid); seg(zon, 2 * i + 1, mid, B); }
    }
    zon.instanceMatrix.needsUpdate = true;
  }
  for (const m of [cilCut, cilFull]) { m.geometry.dispose(); }
  const cilGeo = (arc) => { const g = new THREE.TorusGeometry(6.3, 0.62, 12, 72, arc); if (arc < 6) g.rotateZ(-Math.PI / 2); g.rotateY(Math.PI / 2); return g; };
  cilCut.geometry = cilGeo(Math.PI); cilFull.geometry = cilGeo(Math.PI * 2);
  function setCil(a) { const k = (6.3 - 0.45 * a) / 6.3; for (const m of [cilCut, cilFull]) m.scale.set(1.5 + 0.35 * a, k, k); }

  /* ── corrective lenses */
  const specMat = new THREE.MeshStandardMaterial({ color: 0xd8ecff, roughness: 0.05, transparent: true, opacity: 0.4, depthWrite: false, emissive: 0x1a2a3a, emissiveIntensity: 0.5 });
  const specLens = new THREE.Mesh(new THREE.BufferGeometry(), specMat); group.add(specLens); reg('spectacle lens', specLens);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.25, 8, 48), new THREE.MeshStandardMaterial({ color: 0x30344a, roughness: 0.5 })); frame.rotation.y = Math.PI / 2; frame.position.x = EYE.xSpectacle; group.add(frame);
  const contact = new THREE.Mesh(new THREE.BufferGeometry(), specMat); group.add(contact); reg('contact lens', contact);
  function buildCorrective(P) {
    // concave (P < 0): thin centre, thick edge; convex (P > 0): thick centre, thin edge. Thickness exaggerated.
    const R = 8.8, edge = 0.5, k = Math.abs(P) * 0.22, pts = [];
    const front = r => P < 0 ? -(0.25 + k * (r / R) ** 2) : -(edge / 2 + k * (1 - (r / R) ** 2));
    const backf = r => -front(r);
    for (let i = 0; i <= 12; i++) { const r = R * i / 12; pts.push([Math.max(1e-4, r), front(r)]); }
    for (let i = 12; i >= 0; i--) { const r = R * i / 12; pts.push([Math.max(1e-4, r), backf(r)]); }
    specLens.geometry.dispose(); specLens.geometry = lathe(pts, 0, 48); specLens.position.x = EYE.xSpectacle;
    const cp = []; const Rc = 8.05; for (let i = 0; i <= 14; i++) { const r = 5.2 * i / 14; cp.push([Math.max(1e-4, r), EYE.xCornea - 0.18 + Rc - Math.sqrt(Rc * Rc - r * r)]); }
    contact.geometry.dispose(); contact.geometry = lathe(cp, CUT, 48);
  }

  /* ── object, rays, focus marker, blur spot */
  const objMat = new THREE.MeshStandardMaterial({ color: 0xfff0b0, emissive: 0xffe08a, emissiveIntensity: 1 });
  const obj = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), objMat); group.add(obj); obj.userData.pick = 'object (light source)';
  const objLab = labelSprite('object', { color: '#fff3c0', px: 0.028 }); group.add(objLab);
  const NR = 5, NSEG = 5;
  const rayMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 6), new THREE.MeshBasicMaterial({ color: PAL.light, transparent: true, opacity: 0.85, depthWrite: false }), NR * NSEG);
  rayMesh.frustumCulled = false; rayMesh.renderOrder = 3; group.add(rayMesh); rayMesh.userData.pick = 'light rays';
  const focusMk = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffffff })); focusMk.rotation.y = Math.PI / 2; group.add(focusMk);
  const focusLab = labelSprite('focal point', { color: '#ffffff', px: 0.026 }); group.add(focusLab);
  const blur = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: PAL.light, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })); blur.rotation.y = Math.PI / 2; group.add(blur);

  /* ── state → scene */
  let O = null, aShown = 0;
  const highlightable = () => Object.entries(parts);
  function apply(dt) {
    const C = CONDITIONS[S.condition];
    // pupil reflex: bright → small; dim → large (2–7.5 mm)
    const pupilTarget = 2 + (1 - S.light) * 5.5;
    S.pupil = dt > 0 ? approach(S.pupil, pupilTarget, dt, 2.2) : pupilTarget;
    O = eyeOptics({ condition: S.condition, correction: S.correction, distanceM: S.distanceM, pupilMm: S.pupil, accMode: S.accMode, accManual: S.accManual });
    // accommodation is a smooth muscular change (≈ 0.3 s in reality)
    S.A = dt > 0 ? approach(S.A, O.A, dt, 3) : O.A;
    const O2 = eyeOptics({ condition: S.condition, correction: S.correction, distanceM: S.distanceM, pupilMm: S.pupil, accMode: 'manual', accManual: S.A });
    O = { ...O2, need: O.need, A: S.A };
    const a = clamp(S.A / 6, 0, 1); aShown = a;
    setLens(a); setCil(a); setZonules(a, S.cutaway); setPupil(S.pupil);
    // eye length (condition): posterior group scaled about the limbus
    const k = (21.9 + C.dRetina) / 21.9; back.scale.x = k; back.position.x = -10.6 + 10.6 * k;
    // laser surgery reshapes the cornea
    const R = 7.8 * EYE.Pc0 / O.Pc; if (Math.abs(R - corneaR) > 0.01) { corneaR = R; buildCornea(R); }
    corneaCut.visible = S.cutaway; corneaFull.visible = !S.cutaway;
    scleraCut.visible = S.cutaway; scleraFull.visible = !S.cutaway; cilCut.visible = S.cutaway; cilFull.visible = !S.cutaway;
    irisSet[0].s.visible = irisSet[0].d.visible = S.cutaway; irisSet[1].s.visible = irisSet[1].d.visible = !S.cutaway;
    // closed eye seen from the front: the inside is dark, so the pupil looks black (an opening, not an object)
    retinaMat.color.set(S.cutaway ? PAL.retina : 0x140606); vesMat.color.set(S.cutaway ? 0xa8202a : 0x140606); fovea.visible = disc.visible = fovLab.visible = discLab.visible = S.cutaway;
    rayMesh.visible = S.rays && S.cutaway;
    // corrective devices
    const showSpec = O.where === 'glasses' && Math.abs(O.Ps) > 0.01, showContact = O.where === 'contact' && Math.abs(O.Ps) > 0.01;
    if (showSpec || showContact) { const key = O.Ps.toFixed(2); if (specLens.userData.key !== key) { buildCorrective(O.Ps); specLens.userData.key = key; } }
    specLens.visible = frame.visible = showSpec; contact.visible = showContact;
    haptics.visible = O.artificial; lensMat.color.set(O.artificial ? 0xd0e4ff : PAL.lens); lensMat.opacity = O.artificial ? 0.7 : 0.55;
    // object position (distance compressed on screen)
    const u = S.distanceM; const xo = u >= 50 ? -58 : -30 - 24 * Math.log10(Math.max(100, u * 1000) / 100) / Math.log10(60);
    obj.position.set(xo, 0, 0.02); objLab.position.set(xo, 2.2, 0.02);
    // rays
    let n = 0; const zR = 0.05;
    O.rays.forEach((ry, i) => {
      const pts = ry.pts.map(([x, y]) => V(x, y, zR));
      const start = isFinite(O.u) ? V(xo, 0, zR) : V(-58, pts[0].y, zR);
      const chain = [start, ...pts];
      for (let s = 0; s < NSEG; s++) { if (S.rays && s < chain.length - 1) seg(rayMesh, n, chain[s], chain[s + 1], 1); else { M4.makeScale(0, 0, 0); rayMesh.setMatrixAt(n, M4); } n++; }
    });
    rayMesh.instanceMatrix.needsUpdate = true;
    const fx = O.xFocus; const showF = S.rays && S.cutaway && isFinite(fx) && fx > EYE.xLens && fx < 24;
    focusMk.visible = focusLab.visible = showF; if (showF) { focusMk.position.set(fx, 0, zR); focusLab.position.set(fx, 1.4, zR); }
    const xr = O.xRetina; blur.position.set(xr - 0.08, 0, 0); blur.scale.setScalar(Math.max(0.12, O.blurMm / 2)); blur.visible = S.rays && S.light > 0.02;
    // highlight
    for (const [name, ms] of highlightable()) for (const m of ms) { const mt = m.material; if (!mt || !mt.emissive) continue; if (mt.userData.em0 == null) { mt.userData.em0 = mt.emissive.getHex(); mt.userData.ei0 = mt.emissiveIntensity; } }
    for (const [name, ms] of highlightable()) for (const m of ms) { const mt = m.material; if (!mt || mt.userData.em0 == null) continue; const on = S.highlight && (name === S.highlight); mt.emissive.setHex(on ? 0x6a5a20 : mt.userData.em0); mt.emissiveIntensity = on ? 0.9 : mt.userData.ei0; }
    // iris muscle activity shown by a gentle warm tint of the contracting set
    const circ = clamp((S.light - 0.45) * 3, 0, 1), rad = clamp((0.45 - S.light) * 3, 0, 1);
    if (S.highlight == null) { sphMat.emissive.setHex(0x803020); sphMat.emissiveIntensity = circ * 0.5; dilMat.emissive.setHex(0x803020); dilMat.emissiveIntensity = rad * 0.5; }
    objMat.emissiveIntensity = 0.4 + S.light;
  }
  apply(0);

  const env = {
    group, fog, background: 0x06071a, minDistance: 4, maxDistance: 140, near: 0.1, far: 600,
    legend: [
      { label: 'Light rays (calculated, inside the eye)', color: PAL.light },
      { label: 'Gold band on the optic nerve: electrical impulses to the brain (not light)', color: PAL.impulse },
      { label: 'Ciliary muscles', color: PAL.ciliary },
      { label: 'Suspensory ligaments', color: PAL.ligament },
      { label: 'Retina (contains light receptors)', color: PAL.retina }
    ],
    legendNote: 'Eye drawn to scale (about 24 mm long). The distance to the object is compressed and ray angles outside the eye are exaggerated; focusing is calculated from the real distance. Simplified optics (thin lenses; accommodation range 6 dioptres).',
    views: {
      overview: { pos: [-17, 5, 66], target: [-17, 0, 0], fov: 42 },
      section: { pos: [-1, 3, 33], target: [0, 0, 0], fov: 40 },
      front: { pos: [-42, 3, 6], target: [-12, 0, 0], fov: 24 },
      lens: { pos: [-9, 3, 15.5], target: [-8.6, 0, 0], fov: 42 },
      retina: { pos: [1, 3, 19], target: [9, 0, -1.5], fov: 44 },
      nerve: { pos: [17, 8, 20], target: [16, 0, -3], fov: 44 },
      glasses: { pos: [-20, 4, 34], target: [-15, 0, 0], fov: 44 }
    },
    anchors: anchors({ cornea: [-13.2, 2.4, 0.1], iris: [-10.3, 4.6, -0.3], pupil: [-10.3, 0, -0.2], lens: [-8.0, 2.2, 0.2], ciliary: [-8.7, 6.3, -0.4], ligaments: [-8.4, 5.2, -0.4], aqueous: [-11.8, 3.6, 0], vitreous: [2, -5, -0.5],
      retina: [8.6, -7.0, -1], fovea: [11.3, 0, 0], blindSpot: [10.86, -2.55, -1.86], opticNerve: [17.5, -3.3, -3.4], sclera: [0, 11.9, -0.4], choroid: [4.5, 10.5, -0.6], eyeMuscle: [0, 9.4, -7.3], object: [-50, 0, 0], spectacles: [EYE.xSpectacle, 9.5, 0] }),
    update(dt, elapsed) {
      apply(dt);
      // impulses along the optic nerve: frequency rises with light falling on the retina (spacing in world units)
      if (S.impulses && S.light > 0.02) { const spacing = 9 - S.light * 4, L = nervePath.total, v = 8; const fr = []; for (let i = 0; i < 4; i++) { const s = ((elapsed * v) % spacing) + i * spacing; if (s < L + 1) fr.push(s); } nervePath.setFronts(fr); }
      else nervePath.setFronts([]);
    },
    setOption(k, v) {
      if (k === 'distance') S.distanceM = v === 'inf' ? 1000 : +v;
      else if (['condition', 'correction', 'accMode', 'highlight'].includes(k)) S[k] = v || (k === 'highlight' ? null : S[k]);
      else if (k === 'acc') S.accManual = +v;
      else if (k === 'light') S.light = clamp(+v, 0, 1);
      else if (k === 'cutaway') S.cutaway = !!v;
      else if (k === 'rays') S.rays = !!v;
      else if (k === 'impulses') S.impulses = !!v;
      else if (k === 'settle') { for (let i = 0; i < 80; i++) apply(0.05); }
      apply(0.0001);
    },
    getState() {
      const a = aShown;
      return { condition: S.condition, conditionName: CONDITIONS[S.condition].name, cause: CONDITIONS[S.condition].cause, correction: S.correction, distanceM: S.distanceM,
        demandD: +O.demandD.toFixed(2), accommodationD: +O.A.toFixed(2), amplitudeD: O.amp, accMode: S.accMode,
        ciliary: a > 0.6 ? 'contracted' : a > 0.15 ? 'partly contracted' : 'relaxed', ligaments: a > 0.6 ? 'slack (loose)' : a > 0.15 ? 'partly slack' : 'pulled tight',
        lensShape: a > 0.6 ? 'thick and strongly curved' : a > 0.15 ? 'moderately curved' : 'thin and flatter', lensPowerD: +O.Pl.toFixed(1), corneaPowerD: +O.Pc.toFixed(1),
        focusRel: O.focusRel, focusOffsetMm: isFinite(O.focusOffsetMm) ? +O.focusOffsetMm.toFixed(2) : null, blurMm: +O.blurMm.toFixed(3), inFocus: O.inFocus,
        correctionD: +O.Ps.toFixed(2), correctionType: O.Ps < -0.05 ? 'concave (diverging)' : O.Ps > 0.05 ? 'convex (converging)' : 'none', prescriptionD: +O.prescriptionD.toFixed(2),
        pupilMm: +S.pupil.toFixed(1), light: S.light, circularMuscles: S.light > 0.55 ? 'contracted' : 'relaxed', radialMuscles: S.light < 0.35 ? 'contracted' : 'relaxed', cutaway: S.cutaway, artificialLens: O.artificial,
        focusOnAxisAt: 'fovea', blindSpotOffAxisMm: 3.2 };
    },
    dispose() { }
  };
  return env;
}
