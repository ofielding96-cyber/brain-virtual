/**
 * Contraception Laboratory (organ scale, CP9, AQA 8461 4.5.3.5).
 * Stations, shown as the chosen method needs them:
 *  - female reproductive system (the reconstructed cycle model, embedded): sperm (enlarged) swim from the vagina towards the
 *    egg in the oviduct, and each method stops them where it really acts: thick cervical mucus, a diaphragm over the cervix,
 *    spermicide, copper ions in the uterus (copper IUD), clips on the oviducts (female sterilisation). Hormonal methods that
 *    stop ovulation leave the ovary without a mature follicle or released egg; methods that thin the lining thin it.
 *  - a whole-body "route" figure: where the hormone enters (gut, arm, skin, muscle or uterus) and how it travels in the blood
 *    to the pituitary gland and ovaries.
 *  - a cut-away upper arm for the implant, injection and patch.
 *  - the male reproductive system for the external condom and vasectomy (the sperm duct is interrupted; the testes still
 *    make sperm and testosterone).
 * Options: method (a key of CONTRACEPTION), playing, labels. getState() reports what the method does in the model.
 * Not a guide to choosing contraception: no personal advice is given.
 */
import { THREE, V, bioMat, membraneMat, blobGeo, curve, backdrop, lightRig, anchors, labelSprite, setLabelText, rng, clamp } from './common.js';
import { buildReproduction } from './reproduction.js';
import { CONTRACEPTION, METHOD_VIEW } from '../data/reproduction.js';

export function buildContraception({ quality = 'high' } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group(); const R = rng(57);
  backdrop(group, '#1c2050', '#05060f');
  lightRig(group, { sky: 0xfff4f8, ground: 0x2a2040, keyPos: [4, 12, 14] });
  const fog = new THREE.FogExp2(0x080716, 0.005);
  const S = { method: 'none', playing: true };
  const FX = 2.5, MX = -7.5, SX = -15;
  const lab = (t, p, parent, o = {}) => { const s = labelSprite(t, o); s.position.copy(p); parent.add(s); return s; };

  /* ── female station: the reconstructed reproductive system with the egg in the oviduct (day 15 of a representative cycle) */
  const fEnv = buildReproduction({ quality, embedded: true });
  for (const [k, v] of [['sex', 'female'], ['day', 15.4], ['playing', false], ['status', false], ['ovary', 'right']]) fEnv.setOption(k, v);
  const F = new THREE.Group(); F.position.x = FX; F.add(fEnv.group); group.add(F);
  /* ── male station */
  const mEnv = buildReproduction({ quality, embedded: true });
  for (const [k, v] of [['sex', 'male'], ['status', false]]) mEnv.setOption(k, v);
  const Mst = new THREE.Group(); Mst.position.set(MX, 0, 0); Mst.scale.setScalar(1.2); Mst.add(mEnv.group); group.add(Mst);

  /* ── sperm (shown much enlarged) */
  const spermGeo = new THREE.LatheGeometry([[0, 0.13], [0.03, 0.12], [0.046, 0.08], [0.04, 0.035], [0.02, 0.005], [0.014, -0.04], [0.008, -0.3], [0, -0.33]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
  const spermMat = bioMat({ color: 0xe8f0ff, roughness: 0.4, emissive: 0x405070, emissiveIntensity: 0.25 });
  const deadCol = new THREE.Color(0x8a8f99), liveCol = new THREE.Color(0xffffff);
  const paramAt = (c, p) => { let best = 0, bd = 1e9; const q = V(); for (let i = 0; i <= 400; i++) { c.getPointAt(i / 400, q); const d = q.distanceToSquared(p); if (d < bd) { bd = d; best = i / 400; } } return best; };
  const ovC = sg => curve([V(sg * 1.86, 2.86, 0), V(sg * 2.45, 3.12, -0.05), V(sg * 3.1, 3.3, -0.08), V(sg * 3.8, 3.24, -0.02), V(sg * 4.32, 2.9, 0.1), V(sg * 4.55, 2.4, 0.25), V(sg * 4.42, 2.0, 0.35)]);
  const fPaths = [-1, 1].map(sg => { const c = ovC(sg);
    const path = curve([V(0, -4.4, 0.03), V(0.06, -3.2, 0.03), V(0, -2.1, 0.03), V(0, -1.6, 0.015), V(0, -0.8, 0.01), V(0, 0.2, 0.0), V(sg * 0.2, 1.2, -0.03), V(sg * 0.7, 2.2, -0.04), V(sg * 1.2, 2.66, -0.02), V(sg * 1.6, 2.8, 0), ...[0.06, 0.2, 0.35, 0.5, 0.65, 0.8].map(u => c.getPointAt(u))]);
    return { sg, path, os: paramAt(path, V(0, -1.72, 0)), cavity: paramAt(path, V(0, 0.45, 0)), cornu: paramAt(path, V(sg * 1.6, 2.8, 0)), clip: paramAt(path, c.getPointAt(0.3)) }; });
  const NS = low ? 26 : 48;
  const fSperm = new THREE.InstancedMesh(spermGeo, spermMat, NS); fSperm.frustumCulled = false; fSperm.userData.pick = 'sperm (shown much enlarged)'; F.add(fSperm);
  fSperm.setColorAt(0, liveCol);
  const sp = Array.from({ length: NS }, (_, i) => ({ u: R() * 0.6, side: i % 2, stop: 1, dead: 0, wig: R() * 6, speed: 0.75 + R() * 0.5 }));
  // male: testis → epididymis → sperm duct → urethra → tip of the penis
  const ducts = []; mEnv.group.traverse(o => { if (o.userData.curve) ducts.push(o.userData.curve);
    if (o.isMesh && /sperm duct|urethra|epididymis/.test(o.userData.pick || '')) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.45; o.material.depthWrite = false; } });
  const mPaths = ducts.map(dc => { const z = dc.getPointAt(0).z; const path = curve([V(-0.15, -1.95, z), V(-0.55, -2.1, z), ...dc.getSpacedPoints(26).slice(1), V(0.18, 1.0, 0), V(0.25, 0.3, 0), V(0.9, -0.4, 0), V(1.7, -1.4, 0), V(2.1, -2.25, 0), V(2.2, -2.5, 0)]);
    return { path, cut: paramAt(path, V(-0.55, -0.55, z * 1.15)) }; });
  const NM = low ? 16 : 30;
  const mSperm = new THREE.InstancedMesh(spermGeo, spermMat, NM); mSperm.frustumCulled = false; mSperm.userData.pick = 'sperm (shown much enlarged)'; mEnv.group.add(mSperm); mSperm.setColorAt(0, liveCol);
  const ms = Array.from({ length: NM }, (_, i) => ({ u: R(), side: i % Math.max(1, mPaths.length), stop: 1, dead: 0, wig: R() * 6, speed: 0.8 + R() * 0.4 }));

  /* ── female overlays */
  const OV = new THREE.Group(); F.add(OV);
  const plastic = bioMat({ color: 0xf4f4f0, roughness: 0.35 }), copper = bioMat({ color: 0xc87533, roughness: 0.3, metalness: 0.7 });
  const thread = new THREE.MeshStandardMaterial({ color: 0x404858, roughness: 0.6 });
  const tFrame = (withCopper) => { const g = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.75, 10), plastic); stem.position.y = 1.55; g.add(stem);
    const arms = new THREE.Mesh(new THREE.TubeGeometry(curve([V(-0.82, 2.22, 0), V(-0.45, 2.42, 0), V(0, 2.44, 0), V(0.45, 2.42, 0), V(0.82, 2.22, 0)]), 20, 0.045, 8, false), plastic); g.add(arms);
    for (const sx of [-0.82, 0.82]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), plastic); b.position.set(sx, 2.22, 0); g.add(b); }
    if (withCopper) { const coil = new THREE.Mesh(new THREE.TubeGeometry(curve(Array.from({ length: 60 }, (_, i) => V(0.062 * Math.cos(i * 1.2), 0.95 + i * 0.016, 0.062 * Math.sin(i * 1.2)))), 240, 0.016, 5, false), copper); g.add(coil);
      for (const sx of [-0.55, 0.55]) { const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.32, 10), copper); sl.rotation.z = Math.PI / 2 + Math.sign(sx) * 0.25; sl.position.set(sx, 2.36, 0); g.add(sl); } }
    else { const res = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.05, 14), bioMat({ color: 0xd8d0e8, roughness: 0.4 })); res.position.y = 1.6; g.add(res); }
    const th = new THREE.Mesh(new THREE.TubeGeometry(curve([V(0, 0.68, 0), V(0.02, 0.1, 0.01), V(-0.03, -0.9, 0.01), V(0.02, -1.6, 0.02), V(0.1, -2.1, 0.03)]), 30, 0.012, 4, false), thread); g.add(th);
    g.scale.set(0.74, 1, 1); g.position.set(0, 0.32, -0.02); return g; };
  const iud = tFrame(true); iud.traverse(m => m.userData.pick = 'copper IUD: a small T-shaped device in the uterus; copper is toxic to sperm and eggs'); OV.add(iud);
  const ius = tFrame(false); ius.traverse(m => m.userData.pick = 'hormonal IUS: releases progestogen into the uterus'); OV.add(ius);
  const NI = low ? 30 : 60; const ions = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 6, 5), new THREE.MeshBasicMaterial({ color: 0x40d0c0, transparent: true, opacity: 0.85 }), NI); ions.frustumCulled = false; OV.add(ions);
  const ionP = Array.from({ length: NI }, () => ({ a: R() * 6.28, r: R(), y: R(), ph: R() * 6.28 }));
  const mucus = new THREE.Group(); { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.8, 14), new THREE.MeshStandardMaterial({ color: 0xf2ecc8, transparent: true, opacity: 0.78, roughness: 0.2, depthWrite: false })); m.position.y = -0.72; mucus.add(m);
    for (let k = 0; k < 7; k++) { const x = (R() - 0.5) * 0.18; const s = new THREE.Mesh(new THREE.TubeGeometry(curve(Array.from({ length: 8 }, (_, i) => V(x + Math.sin(i * 1.7 + k) * 0.05, -1.6 + i * 0.25, 0.02))), 20, 0.012, 4, false), bioMat({ color: 0xd8d0a0 })); mucus.add(s); }
    mucus.traverse(o => o.userData.pick = 'thick cervical mucus: sperm cannot swim through it'); mucus.position.z = 0.0; } OV.add(mucus);
  const diaphragm = new THREE.Group(); { const d = new THREE.Mesh(new THREE.SphereGeometry(0.86, 32, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), new THREE.MeshStandardMaterial({ color: 0xc9b8f0, transparent: true, opacity: 0.6, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false })); d.position.y = -1.28; d.scale.set(1, 0.75, 0.6);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.045, 8, 40), bioMat({ color: 0xa898e0 })); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 0.6, 1); rim.position.y = -1.33; diaphragm.add(d, rim); diaphragm.traverse(o => o.userData.pick = 'diaphragm: a soft dome covering the cervix'); } OV.add(diaphragm);
  const gelMat = new THREE.MeshStandardMaterial({ color: 0xd8ffe0, transparent: true, opacity: 0.65, roughness: 0.1, depthWrite: false });
  const gel = new THREE.Group(); for (let k = 0; k < 16; k++) { const b = new THREE.Mesh(blobGeo(0.08 + R() * 0.07, { seg: 10, amp: 0.3, seed: k }), gelMat); b.position.set((R() - 0.5) * 1.0, -1.85 - R() * 1.3, 0.02 + R() * 0.05); b.userData.pick = 'spermicide: kills or disables sperm'; gel.add(b); } OV.add(gel);
  const clips = new THREE.Group(); for (const fp of fPaths) { const c = ovC(fp.sg); const p = c.getPointAt(0.3), t = c.getTangentAt(0.3);
    for (const dz of [-1, 1]) { const j = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.1), bioMat({ color: 0xc8ccd8, metalness: 0.7, roughness: 0.3 })); j.position.copy(p).add(V(0, 0, dz * 0.07)); j.quaternion.setFromUnitVectors(V(0, 1, 0), V(-t.y, t.x, 0).normalize()); j.userData.pick = 'female sterilisation: the oviduct is closed with a clip (or cut and tied)'; clips.add(j); } }
  OV.add(clips);
  // fertility awareness: cycle strip (illustrative 28-day cycle; real cycles vary)
  const strip = new THREE.Group(); strip.position.set(0, 5.6, 0); OV.add(strip);
  for (let d = 1; d <= 28; d++) { const fert = d >= 9 && d <= 15, ov = d === 14; const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.05), new THREE.MeshBasicMaterial({ color: ov ? 0xffd040 : fert ? 0xe08840 : d <= 5 ? 0x9a2034 : 0x5868a0 })); b.position.x = (d - 14.5) * 0.32; b.userData.pick = fert ? `day ${d}: possibly fertile in this illustrative cycle` : `day ${d}`; strip.add(b); }
  const NH = low ? 26 : 50; const iusH = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 5), new THREE.MeshBasicMaterial({ color: 0xb070ff }), NH); iusH.frustumCulled = false; OV.add(iusH);
  const iusP = Array.from({ length: NH }, () => ({ t: R(), a: R() * 6.28, y: 1.1 + R() * 1.2 }));
  const fl = {
    iud: lab('Copper IUD (inside the uterus)', V(0.5, 1.4, 0.05), OV, { priority: 12 }), ions: lab('Copper ions: harmful to sperm and eggs', V(-0.6, 1.9, 0.0), OV, { priority: 10 }),
    ius: lab('Hormonal IUS: releases progestogen', V(0.45, 1.5, 0.05), OV, { priority: 12 }), threads: lab('Threads (for checking and removal)', V(0.06, -2.05, 0.05), OV, { priority: 4 }),
    mucus: lab('Thick cervical mucus: sperm cannot pass', V(0.14, -0.7, 0.06), OV, { priority: 11 }), lining: lab('Thinner lining', V(-0.95, 1.7, 0.04), OV, { priority: 9 }),
    diaphragm: lab('Diaphragm covering the cervix', V(0.8, -1.4, 0.1), OV, { priority: 12 }), gel: lab('Spermicide', V(-0.4, -2.4, 0.08), OV, { priority: 10 }),
    clips: lab('Oviduct closed (clip)', ovC(1).getPointAt(0.3).add(V(0, 0.35, 0)), OV, { priority: 12 }), clipsL: lab('Oviduct closed (clip)', ovC(-1).getPointAt(0.3).add(V(0, 0.35, 0)), OV, { priority: 8 }),
    strip: lab('Possibly fertile days in ONE illustrative 28-day cycle. Cycles vary: this is not a contraceptive tool', V(0, 6.15, 0), OV, { priority: 14, kind: 'title' }),
    noEgg: lab('No egg released', V(-3.5, 0.3, 0.6), OV, { priority: 11 }), sperm: lab('Sperm (enlarged)', V(0.2, -3.4, 0.05), OV, { priority: 7 }),
    none: lab('No sperm: no intercourse at this time', V(0, -3.6, 0.1), OV, { priority: 11 })
  };

  /* ── route station: where the hormone enters and how it reaches the pituitary gland and ovaries */
  const RB = new THREE.Group(); RB.position.set(MX, 0.2, 0); group.add(RB);
  const skinM = membraneMat(0xe8c4b0, 0.2, 0.5, { roughness: 0.5 }); skinM.depthWrite = false;
  const cap = (a, b, r, sx = 1) => { const d = b.clone().sub(a); const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 6, 16), skinM); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); m.scale.x = sx; m.userData.noOcclude = true; m.userData.pick = 'body outline'; RB.add(m); return m; };
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 16), skinM); head.position.set(0, 4.0, 0); head.userData.noOcclude = true; RB.add(head);
  cap(V(0, 3.4, 0), V(0, 3.05, 0), 0.24); cap(V(0, 2.35, 0), V(0, 0.35, 0), 0.92); cap(V(-0.45, -0.15, 0), V(0.45, -0.15, 0), 0.62);
  for (const sx of [-1, 1]) { cap(V(sx * 1.18, 2.7, 0), V(sx * 1.5, 0.95, 0), 0.27); cap(V(sx * 1.5, 0.95, 0), V(sx * 1.66, -0.7, 0), 0.23); cap(V(sx * 0.48, -0.6, 0), V(sx * 0.55, -2.75, 0), 0.36); cap(V(sx * 0.55, -2.75, 0), V(sx * 0.58, -4.55, 0), 0.28); }
  const org = (pos, r, col, pick, o = {}) => { const m = new THREE.Mesh(blobGeo(r, { seg: 16, amp: 0.12, ...o }), bioMat({ color: col, roughness: 0.5 })); m.position.copy(pos); m.userData.pick = pick; RB.add(m); return m; };
  const pit = org(V(0, 3.86, 0.05), 0.08, 0xb060e0, 'pituitary gland: releases FSH and LH');
  const heart = org(V(0.22, 1.95, 0.2), 0.27, 0xc03040, 'heart: pumps the blood that carries hormones', { sx: 0.9, sy: 1.1 });
  const stomach = org(V(0.4, 1.15, 0.25), 0.26, 0xd8a878, 'stomach and gut: a swallowed pill is absorbed into the blood', { sx: 1.3, sy: 0.8 });
  const uterusB = org(V(0, -0.05, 0.12), 0.2, 0xd07a84, 'uterus', { sy: 1.2 });
  const ovB = [-1, 1].map(sx => org(V(sx * 0.48, 0.02, 0.1), 0.1, 0xe8a0b0, 'ovary', { sx: 1.4 }));
  const vesselMat = new THREE.MeshStandardMaterial({ color: 0xd04050, transparent: true, opacity: 0.55, roughness: 0.4, depthWrite: false });
  const vessel = pts => { const c = curve(pts); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.035, 6, false), vesselMat); m.userData.pick = 'blood vessel: hormones travel in the blood plasma'; m.userData.noOcclude = true; RB.add(m); return c; };
  const toPit = vessel([heart.position, V(0.12, 2.7, 0.15), V(0.05, 3.4, 0.1), pit.position]);
  const toOv = [-1, 1].map(sx => vessel([heart.position, V(0.1, 1.2, 0.12), V(0.05, 0.4, 0.12), V(sx * 0.3, 0.1, 0.1), ovB[sx < 0 ? 0 : 1].position]));
  const ENTRY = {
    combinedPill: [V(0, 3.68, 0.55), V(0.02, 3.1, 0.25), V(0.3, 1.45, 0.3), stomach.position, V(0.1, 0.7, 0.3), V(0.05, 1.3, 0.25), heart.position],
    implant: [V(1.36, 1.7, 0.2), V(1.25, 2.4, 0.15), V(0.75, 2.4, 0.15), heart.position],
    injection: [V(-1.32, 2.3, 0.32), V(-1.0, 2.55, 0.2), V(-0.4, 2.3, 0.2), heart.position],
    patch: [V(-0.55, 0.55, 0.72), V(-0.35, 1.1, 0.4), V(0, 1.6, 0.25), heart.position],
    ius: [uterusB.position, V(0.1, 0.5, 0.15), V(0.12, 1.3, 0.2), heart.position]
  }; ENTRY.pop = ENTRY.combinedPill;
  const entryC = {}; for (const [k, pts] of Object.entries(ENTRY)) entryC[k] = curve(pts);
  const entryTube = new THREE.Mesh(new THREE.BufferGeometry(), vesselMat); RB.add(entryTube); let entryFor = null;
  const tablet = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16), bioMat({ color: 0xf8f8ff })); tablet.rotation.x = Math.PI / 2; tablet.position.set(0.25, 3.7, 0.6); tablet.userData.pick = 'pill (taken by mouth)'; RB.add(tablet);
  const rod = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.36, 4, 8), bioMat({ color: 0xffffff })); rod.position.set(1.36, 1.7, 0.27); rod.rotation.z = -0.18; rod.userData.pick = 'implant under the skin of the upper arm'; RB.add(rod);
  const patchB = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.03), bioMat({ color: 0xe8d0b0, roughness: 0.8 })); patchB.position.set(-0.55, 0.55, 0.74); patchB.userData.pick = 'patch on the skin'; RB.add(patchB);
  const syringe = new THREE.Group(); { const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.6 })); barrel.position.y = 0.45; const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 4), bioMat({ color: 0xc0c8d0, metalness: 0.8 })); syringe.add(barrel, needle); syringe.position.set(-1.62, 2.45, 0.4); syringe.rotation.z = 0.9; syringe.traverse(o => o.userData.pick = 'injection into a muscle'); } RB.add(syringe);
  const NHB = low ? 40 : 80; const hb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshBasicMaterial({ color: 0xb070ff }), NHB); hb.frustumCulled = false; hb.userData.pick = 'hormone molecules (shown as dots)'; RB.add(hb);
  const hbP = Array.from({ length: NHB }, (_, i) => ({ t: R(), leg: i % 3, local: R() }));
  const rl = {
    title: lab('Route of the hormone', V(0, 5.0, 0), RB, { priority: 13, kind: 'title' }), pit: lab('Pituitary: less FSH and LH released', V(0.1, 3.86, 0.2), RB, { priority: 12 }),
    ovary: lab('Ovaries: no egg matures or is released', V(0.6, -0.2, 0.3), RB, { priority: 11 }), ovaryOn: lab('Ovaries: ovulation may continue', V(0.6, -0.2, 0.3), RB, { priority: 11 }),
    entry: lab('', V(), RB, { priority: 13 }), blood: lab('Carried in the blood', V(-0.4, 1.5, 0.3), RB, { priority: 6 }), local: lab('Acts mainly inside the uterus', V(0.3, -0.5, 0.3), RB, { priority: 10 })
  };

  /* ── cut-away upper arm: implant (in the fat under the skin), injection depot (in muscle), patch (on the skin) */
  const SA = new THREE.Group(); SA.position.set(SX, 0.8, 0); group.add(SA);
  const layer = (y0, y1, col, pick, o = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(4.4, y1 - y0, 2.2), bioMat({ color: col, roughness: 0.6, ...o })); m.position.set(0, (y0 + y1) / 2, -1.1); m.userData.pick = pick; SA.add(m); return m; };
  layer(1.0, 1.2, 0xe8b8a0, 'skin'); layer(0.0, 1.0, 0xf2d890, 'fat under the skin', { mottle: 0.35 }); layer(-1.7, 0.0, 0xb84850, 'muscle', { mottle: 0.4 });
  const caps = [curve([V(-2.2, 0.35, 0.02), V(-0.8, 0.25, 0.02), V(0.6, 0.45, 0.02), V(2.2, 0.3, 0.02)]), curve([V(-2.2, -0.75, 0.02), V(-0.6, -0.95, 0.02), V(0.8, -0.7, 0.02), V(2.2, -0.85, 0.02)])];
  caps.forEach(c => { const m = new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.05, 6, false), bioMat({ color: 0xc02838 })); m.userData.pick = 'capillary: the hormone diffuses into the blood here'; SA.add(m); });
  const implantRod = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 1.9, 6, 12), bioMat({ color: 0xffffff, roughness: 0.4 })); implantRod.rotation.z = Math.PI / 2; implantRod.position.set(-0.2, 0.72, 0.0); implantRod.userData.pick = 'implant: a flexible rod (about 4 cm long) that slowly releases progestogen'; SA.add(implantRod);
  const depot = new THREE.Mesh(blobGeo(0.32, { seg: 16, amp: 0.2, seed: 4 }), new THREE.MeshStandardMaterial({ color: 0xf8f0ff, transparent: true, opacity: 0.75 })); depot.position.set(0.5, -1.05, 0.0); depot.userData.pick = 'injected hormone: released slowly from the muscle'; SA.add(depot);
  const sSyr = syringe.clone(); sSyr.scale.setScalar(2.4); sSyr.position.set(1.4, 0.4, 0.15); sSyr.rotation.z = 0.7; SA.add(sSyr);
  const sPatch = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 1.2), bioMat({ color: 0xe8d0b0, roughness: 0.85 })); sPatch.position.set(-0.6, 1.23, -0.7); sPatch.userData.pick = 'patch: hormones pass through the skin into the blood'; SA.add(sPatch);
  const NSA = low ? 24 : 48; const sh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 6, 5), new THREE.MeshBasicMaterial({ color: 0xb070ff }), NSA); sh.frustumCulled = false; SA.add(sh);
  const shP = Array.from({ length: NSA }, () => ({ t: R(), cap: R() < 0.5 ? 0 : 1, off: V((R() - 0.5) * 1.6, 0, (R() - 0.5) * 0.1) }));
  const sl = { title: lab('Upper arm, cut away', V(0, 1.9, 0), SA, { priority: 13, kind: 'title' }), skin: lab('Skin', V(-1.9, 1.1, 0.05), SA, { priority: 5 }), fat: lab('Fat under the skin', V(-1.75, 0.6, 0.05), SA, { priority: 5 }), muscle: lab('Muscle', V(-1.85, -1.2, 0.05), SA, { priority: 5 }),
    implant: lab('Implant (4 cm rod)', V(-0.2, 0.72, 0.1), SA, { priority: 12 }), depot: lab('Injected hormone', V(0.5, -1.05, 0.2), SA, { priority: 12 }), patch: lab('Patch', V(-0.6, 1.27, -0.2), SA, { priority: 12 }), cap: lab('Into the blood →', V(1.9, 0.3, 0.1), SA, { priority: 9 }) };

  /* ── male labels */
  const mlab = { condom: lab('Condom: sperm are collected inside it', V(2.4, -2.2, 0.4), mEnv.group, { priority: 12 }), cut: lab('Sperm duct cut and sealed', V(-0.6, -0.5, 0.8), mEnv.group, { priority: 12 }),
    testes: lab('Testes still make sperm and testosterone', V(-0.1, -2.75, 0.9), mEnv.group, { priority: 11 }) };
  const headline = lab(' ', V(FX, 6.6, 0), group, { kind: 'status' });

  /* ── behaviour */
  const M4 = new THREE.Matrix4(), P = V(), T = V(), Q = new THREE.Quaternion(), Sc = V(1, 1, 1), Y = V(0, 1, 0), TMP = V();
  let state = {}, behaviour = 'free', maleMode = null, headTxt = '';
  const fateF = s => { const fp = fPaths[s.side]; const r = R();
    switch (behaviour) {
      case 'dome': return fp.os - 0.02 - r * 0.025;
      case 'spermicide': return r < 0.75 ? 0.04 + r * 0.25 : 0.4 + R() * 0.6;
      case 'mucus': return r < 0.9 ? fp.os + r * 0.03 : fp.cavity + R() * 0.12;
      case 'copper': return fp.cavity + R() * (fp.cornu - fp.cavity) * 1.08;
      case 'clip': return r < 0.6 ? fp.clip - 0.008 : fp.cavity + R() * (fp.clip - fp.cavity);
      default: return r < 0.35 ? 1 : 0.1 + R() * 0.85;   // no method: many sperm are lost on the way; some reach the egg
    } };
  function setMethod(m) {
    S.method = CONTRACEPTION[m] ? m : 'none'; const c = CONTRACEPTION[S.method], e = c.effects || {};
    fEnv.setOption('contraception', S.method);
    behaviour = ['condom', 'vasectomy', 'fertilityAwareness', 'abstinence'].includes(S.method) ? 'none' : S.method === 'diaphragm' ? 'dome' : S.method === 'spermicide' ? 'spermicide' : S.method === 'copperIud' ? 'copper' : S.method === 'femaleSterilisation' ? 'clip' : e.mucus ? 'mucus' : 'free';
    maleMode = S.method === 'condom' ? 'condom' : S.method === 'vasectomy' ? 'vasectomy' : null;
    mEnv.setOption('contraception', maleMode || 'none');
    sp.forEach(s => { s.stop = fateF(s); s.dead = 0; }); ms.forEach(s => { s.dead = 0; });
    const hormonalRoute = !!ENTRY[S.method]; RB.visible = hormonalRoute; Mst.visible = !!maleMode; SA.visible = ['implant', 'injection', 'patch'].includes(S.method);
    if (hormonalRoute && entryFor !== S.method) { entryFor = S.method; entryTube.geometry.dispose(); entryTube.geometry = new THREE.TubeGeometry(entryC[S.method], 40, 0.035, 6, false); }
    tablet.visible = S.method === 'combinedPill' || S.method === 'pop'; rod.visible = S.method === 'implant'; patchB.visible = S.method === 'patch'; syringe.visible = S.method === 'injection';
    implantRod.visible = sl.implant.visible = S.method === 'implant'; depot.visible = sSyr.visible = sl.depot.visible = S.method === 'injection'; sPatch.visible = sl.patch.visible = S.method === 'patch';
    const ENTRY_TXT = { combinedPill: 'Swallowed: absorbed from the gut', pop: 'Swallowed: absorbed from the gut', implant: 'Implant in the upper arm', injection: 'Injected into a muscle', patch: 'Patch: through the skin', ius: 'Released inside the uterus' };
    setLabelText(rl.entry, ENTRY_TXT[S.method] || ''); if (ENTRY[S.method]) rl.entry.position.copy(ENTRY[S.method][0]).add(V(0, 0.25, 0.1));
    const stops = e.ovulation === 'stops'; rl.pit.visible = stops; rl.ovary.visible = stops; rl.ovaryOn.visible = hormonalRoute && !stops; rl.local.visible = S.method === 'ius';
    iud.visible = fl.iud.visible = ions.visible = fl.ions.visible = S.method === 'copperIud'; ius.visible = fl.ius.visible = iusH.visible = S.method === 'ius'; fl.threads.visible = iud.visible || ius.visible;
    mucus.visible = fl.mucus.visible = !!e.mucus; fl.lining.visible = !!e.lining; diaphragm.visible = fl.diaphragm.visible = S.method === 'diaphragm';
    gel.visible = fl.gel.visible = S.method === 'diaphragm' || S.method === 'spermicide'; clips.visible = fl.clips.visible = fl.clipsL.visible = S.method === 'femaleSterilisation';
    strip.visible = fl.strip.visible = S.method === 'fertilityAwareness'; fl.noEgg.visible = stops; fSperm.visible = fl.sperm.visible = behaviour !== 'none'; fl.none.visible = S.method === 'fertilityAwareness' || S.method === 'abstinence';
    mSperm.visible = !!maleMode; mlab.condom.visible = maleMode === 'condom'; mlab.cut.visible = mlab.testes.visible = maleMode === 'vasectomy';
    const t = S.method === 'none' ? 'No contraception: sperm can reach the egg in the oviduct' : `${c.short}: ${c.sti ? 'also reduces the risk of STIs' : 'does NOT protect against STIs'}`;
    if (t !== headTxt) { headTxt = t; setLabelText(headline, t, { bg: S.method === 'none' ? null : c.sti ? 'rgba(10,60,40,0.9)' : 'rgba(80,20,40,0.9)' }); }
  }
  function moveSperm(mesh, arr, pathOf, dt, maleStop) {
    for (let i = 0; i < arr.length; i++) { const s = arr[i]; const path = pathOf(s);
      if (S.playing) { if (s.u < s.stop) { const slow = behaviour === 'copper' && mesh === fSperm && s.u > fPaths[s.side].cavity ? 0.45 : behaviour === 'spermicide' && s.u < 0.3 && s.stop < 0.3 ? 0.6 : 1; s.u = Math.min(s.stop, s.u + dt * 0.055 * s.speed * slow); }
        else { s.dead += dt; if (s.dead > (maleStop === 'condom' ? 6 : 3)) { s.u = 0; s.dead = 0; s.stop = mesh === fSperm ? fateF(s) : s.stop; } }
        s.wig += dt * (s.u < s.stop ? 14 : 0); }
      path.getPointAt(Math.min(1, s.u), P); path.getTangentAt(Math.min(1, s.u), T);
      P.x += Math.sin(s.wig + i) * 0.03; P.z += Math.cos(s.wig * 0.7 + i) * 0.02;
      Q.setFromUnitVectors(Y, T); const k = s.u >= s.stop ? Math.max(0.2, 1 - s.dead / 3) : 1; Sc.setScalar(k * (mesh === mSperm ? 0.75 : 1));
      M4.compose(P, Q, Sc); mesh.setMatrixAt(i, M4); mesh.setColorAt(i, s.u >= s.stop && s.stop < 0.99 ? deadCol : liveCol); }
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  let clock = 0;
  function animate(dt) {
    if (S.playing) clock += dt;
    if (fSperm.visible) moveSperm(fSperm, sp, s => fPaths[s.side].path, dt, null);
    if (mSperm.visible && mPaths.length) { ms.forEach(s => { s.stop = maleMode === 'vasectomy' ? mPaths[s.side].cut - 0.01 : 0.985 + (s.side * 0.004); }); moveSperm(mSperm, ms, s => mPaths[s.side].path, dt, maleMode); }
    if (ions.visible) { for (let i = 0; i < NI; i++) { const p = ionP[i]; const y = 1.2 + p.y * 1.3; const w = 0.1 + p.r * (y - 0.9) * 0.38; P.set(Math.sin(p.a + clock * 0.4 + p.ph) * w, y + Math.sin(clock + p.ph) * 0.05, -0.02 - p.r * 0.05); M4.makeTranslation(P.x, P.y, P.z); ions.setMatrixAt(i, M4); } ions.instanceMatrix.needsUpdate = true; }
    if (iusH.visible) { for (let i = 0; i < NH; i++) { const p = iusP[i]; p.t = (p.t + dt * 0.12) % 1; const r = 0.12 + p.t * 0.75; P.set(Math.cos(p.a) * r, p.y + Math.sin(p.a) * r * 0.3, -0.03); if (i % 5 === 0) P.set(Math.sin(p.a) * 0.08, 0.9 - p.t * 2.5, 0.0); M4.makeTranslation(P.x, P.y, P.z); iusH.setMatrixAt(i, M4); } iusH.instanceMatrix.needsUpdate = true; }
    if (RB.visible) { const ec = entryC[S.method]; for (let i = 0; i < NHB; i++) { const p = hbP[i]; p.t = (p.t + dt * 0.09) % 1;
      if (S.method === 'ius' && p.local < 0.8) { const a = p.t * 6.28 + i; P.set(uterusB.position.x + Math.cos(a) * 0.3, uterusB.position.y + Math.sin(a * 1.3) * 0.32, 0.25); }
      else if (p.t < 0.5) ec.getPointAt(p.t * 2, P); else (p.leg === 0 ? toPit : toOv[p.leg - 1]).getPointAt((p.t - 0.5) * 2, P);
      M4.makeTranslation(P.x, P.y, P.z); hb.setMatrixAt(i, M4); } hb.instanceMatrix.needsUpdate = true; }
    if (SA.visible) { const src = S.method === 'implant' ? implantRod.position : S.method === 'injection' ? depot.position : sPatch.position; for (let i = 0; i < NSA; i++) { const p = shP[i]; p.t = (p.t + dt * 0.1) % 1; const c = caps[S.method === 'injection' ? 1 : p.cap === 1 && S.method !== 'implant' ? 0 : 0];
      if (p.t < 0.45) { const u = p.t / 0.45; c.getPointAt(0.45, TMP); P.copy(src).add(p.off).lerp(TMP.add(p.off.clone().setY(0)), u); } else c.getPointAt(0.45 + (p.t - 0.45) / 0.55 * 0.55, P);
      M4.makeTranslation(P.x, P.y, P.z + 0.06); sh.setMatrixAt(i, M4); } sh.instanceMatrix.needsUpdate = true; }
  }
  setMethod('none'); fEnv.update(0); mEnv.update(0); animate(0);

  const W = (p, o) => V(...p).add(o);
  const env = {
    group, fog, background: 0x080716, minDistance: 2, maxDistance: 60, near: 0.05, far: 300,
    legend: [{ label: 'Sperm (enlarged): grey = stopped or disabled', color: 0xe8f0ff }, { label: 'Hormone (shown as dots)', color: 0xb070ff }, { label: 'Thick cervical mucus', color: 0xf2ecc8 }, { label: 'Copper ions', color: 0x40d0c0 }, { label: 'Fertile days (illustrative only)', color: 0xe08840 }],
    legendNote: 'A model to compare how methods work; it is not a guide to choosing contraception. Sperm and eggs are shown much enlarged. Effectiveness figures (in the comparison tool) are NHS population figures for typical and perfect use. For personal advice, speak to a doctor, nurse or sexual health service.',
    views: {
      overview: { pos: [-5.5, 1.2, 27], target: [-5.5, 0.6, 0], fov: 46 },
      female: { pos: [FX, 0.9, 12.5], target: [FX, 0.8, 0], fov: 44 },
      uterus: { pos: [FX, 1.0, 7.6], target: [FX, 0.8, 0], fov: 42 },
      cervix: { pos: [FX, -1.4, 7.2], target: [FX, -1.5, 0], fov: 42 },
      route: { pos: [-2.6, 0.9, 19], target: [-2.6, 0.6, 0], fov: 44 },
      site: { pos: [SX + 1.5, 2.6, 8.5], target: [SX + 1.4, 0.6, -0.4], fov: 44 },
      male: { pos: [MX + 1.5, 0.5, 12], target: [MX + 1.2, 0.3, 0], fov: 44 },
      lab: { pos: [-5.5, 1.2, 27], target: [-5.5, 0.6, 0], fov: 46 }
    },
    anchors: anchors({ uterus: W([0, 1.6, 0.05], F.position), cervix: W([0, -1.1, 0.06], F.position), oviduct: W([-3.1, 3.4, 0.1], F.position), ovary: W([-3.5, 1.6, 0.6], F.position), vagina: W([0.6, -3.0, 0.05], F.position),
      iud: W([0, 1.8, 0.05], F.position), mucus: W([0, -0.6, 0.06], F.position), pituitary: W([0, 3.86, 0.2], RB.position), implantSite: W([1.36, 1.7, 0.3], RB.position),
      testis: V(MX - 0.18, -2.3, 0.8), spermDuct: V(MX - 0.6, -0.5, 0.9) }),
    anchorHidden: name => ({ pituitary: !RB.visible, implantSite: !RB.visible, testis: !Mst.visible, spermDuct: !Mst.visible, iud: !(iud.visible || ius.visible), mucus: !mucus.visible })[name] || false,
    update(dt) { fEnv.update(0); if (Mst.visible) mEnv.update(0); animate(dt); },
    setOption(k, v) {
      if (k === 'method') setMethod(v); else if (k === 'playing') S.playing = !!v;
      else if (k === 'labels') { fEnv.setOption('labels', v); mEnv.setOption('labels', v); }
    },
    getState() {
      const c = CONTRACEPTION[S.method], e = c.effects || {}, fs = fEnv.getState();
      const reach = behaviour === 'free' || behaviour === 'spermicide';
      return { method: S.method, name: c.name, short: c.short, view: METHOD_VIEW[S.method] || 'female', hormonal: !!c.hormonal, sti: !!c.sti, group: c.group,
        ovulation: fs.eggReleased ? 'egg released' : 'no egg released', liningThin: !!e.lining, mucusThick: !!e.mucus,
        spermReachOviduct: reach || behaviour === 'clip' || behaviour === 'copper', spermReachEgg: reach && fs.eggReleased, ductsInterrupted: e.blocksDuct || null, testesStillWork: S.method === 'vasectomy' ? true : undefined };
    },
    dispose() { }
  };
  return env;
}
