/**
 * In vitro fertilisation — IVF (HT, CP9). Five stations along x, each a stage of the treatment:
 *  0 hormones: the mother is given FSH and LH → several eggs mature in the ovary
 *  1 collection: eggs are collected from the ovary
 *  2 fertilisation: eggs fertilised by sperm from the father in the laboratory (in a dish)
 *  3 embryos: fertilised eggs develop into embryos (cells divide by mitosis)
 *  4 transfer: when the embryos are tiny balls of cells, one or two are inserted into the mother's uterus
 * Options: stage (0–4; the camera is moved by the app), playing.
 */
import { THREE, V, PAL, bioMat, membraneMat, blobGeo, curve, backdrop, lightRig, anchors, labelSprite, rng, clamp, arrow } from './common.js';

import { IVF_STAGES } from '../data/reproduction.js';
export { IVF_STAGES };

export function buildIVF({ quality = 'high' } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group(); const R = rng(57);
  backdrop(group, '#1f1a52', '#05060f');
  lightRig(group, { sky: 0xf8f4ff, ground: 0x2a2040, keyPos: [4, 14, 12] });
  const fog = new THREE.FogExp2(0x080716, 0.006);
  const S = { stage: 0, playing: true, T: 0, detail: false };
  const detailLabs = []; // magnifications, cell counts and the transfer/implantation notes: shown in the stage close-ups
  const X = [-18, -9, 0, 9, 18];
  const eggMat = bioMat({ color: 0xfff1e0, roughness: 0.45, emissive: 0xffe8c8, emissiveIntensity: 0.15 });
  const zonaMat = new THREE.MeshStandardMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.28, roughness: 0.2, depthWrite: false });
  const lab = (t, p, px = 0.026) => { const s = labelSprite(t, { px }); s.position.copy(p); group.add(s); if (px < 0.026) detailLabs.push(s); else s.userData.labelPriority = 3; return s; };
  const station = i => { const g = new THREE.Group(); g.position.x = X[i]; group.add(g); return g; };
  const dish = (g, y = -1.2) => {
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xdfefff, transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
    const d = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.5, 48, 1, true), glass); d.position.y = y; g.add(d);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.04, 48), glass); base.position.y = y - 0.25; g.add(base);
    const medium = new THREE.Mesh(new THREE.CylinderGeometry(2.36, 2.36, 0.3, 48), new THREE.MeshStandardMaterial({ color: 0xf2b8c8, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false })); medium.position.y = y - 0.08; g.add(medium);
    [d, base, medium].forEach(m => m.userData.pick = 'dish of nutrient solution (in the laboratory)');
  };

  /* 0 — ovary with several maturing follicles (FSH and LH given) */
  const s0 = station(0);
  const ov = new THREE.Mesh(blobGeo(1, { seg: 40, amp: 0.07, sx: 2.2, sy: 1.4, sz: 1.5 }), membraneMat(PAL.ovary, 0.5, 0.4, { roughness: 0.6 })); ov.userData.pick = 'ovary (mother)'; s0.add(ov);
  const folls = []; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const f = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: 0xfff2d8, transparent: true, opacity: 0.6, roughness: 0.2, depthWrite: false })); f.position.set(Math.cos(a) * 1.25, Math.sin(a) * 0.7, 0.75 + (i % 2) * 0.2); f.userData.pick = 'follicles: several eggs maturing at once'; const e = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), eggMat); e.position.set(0.3, 0.2, 0.3); f.add(e); s0.add(f); folls.push(f); }
  const hormoneGeo = new THREE.OctahedronGeometry(0.11, 0);
  const hFsh = new THREE.InstancedMesh(hormoneGeo, new THREE.MeshStandardMaterial({ color: PAL.fsh, emissive: PAL.fsh, emissiveIntensity: 0.45 }), 16), hLh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.13), new THREE.MeshStandardMaterial({ color: PAL.lh, emissive: PAL.lh, emissiveIntensity: 0.45 }), 12);
  hFsh.userData.pick = 'FSH given as a drug (symbolic marker)'; hLh.userData.pick = 'LH given as a drug (symbolic marker)'; s0.add(hFsh, hLh); [hFsh, hLh].forEach(m => m.frustumCulled = false);
  const hData = Array.from({ length: 28 }, () => ({ a: R() * Math.PI * 2, r: 2.8 + R() * 0.8, y: (R() - 0.5) * 2.4, w: 0.2 + R() * 0.3 }));
  lab('1 Stimulation: FSH ◆ + LH ▲ → several eggs mature', V(X[0] + 1, 3.0, 0)); lab('ovary: life size about 3–4 cm', V(X[0], -2.2, 0), 0.02);

  /* 1 — egg collection: fine needle into a follicle; eggs into a dish */
  const s1 = station(1);
  const ov1 = new THREE.Mesh(blobGeo(1, { seg: 32, amp: 0.07, sx: 1.6, sy: 1.0, sz: 1.1 }), membraneMat(PAL.ovary, 0.5, 0.4)); ov1.position.set(-0.8, 1.2, 0); ov1.userData.pick = 'ovary'; s1.add(ov1);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10), new THREE.MeshStandardMaterial({ color: 0xfff2d8, transparent: true, opacity: 0.55, depthWrite: false })); f.position.set(-1.4 + i * 0.55, 1.2 + (i % 2 ? 0.35 : -0.3), 0.7); s1.add(f); }
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 4.2, 8), bioMat({ color: 0xd8dde8, metalness: 0.8, roughness: 0.25 })); needle.position.set(1.0, 0.35, 0.7); needle.rotation.z = 1.05; needle.userData.pick = 'fine needle: eggs collected'; s1.add(needle);
  dish(s1, -1.4); const collected = []; for (let i = 0; i < 5; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), eggMat); e.position.set(-1.6 + i * 0.8, -1.2, (i % 2) * 0.5 - 0.2); e.userData.pick = 'collected eggs'; s1.add(e); collected.push(e); }
  lab('2 Egg collection: eggs removed with a fine needle', V(X[1], 4.4, 0)); lab('eggs enlarged (real egg about 0.1 mm)', V(X[1], -2.4, 0), 0.02);

  /* 2 — fertilisation in a dish (magnified: an egg surrounded by sperm) */
  const s2 = station(2);
  dish(s2, -2.4);
  const bigEgg = new THREE.Mesh(new THREE.SphereGeometry(1.05, 32, 22), eggMat); bigEgg.position.y = 0.6; bigEgg.userData.pick = 'egg cell (magnified)'; s2.add(bigEgg);
  const zona = new THREE.Mesh(new THREE.SphereGeometry(1.3, 32, 22), zonaMat); zona.position.y = 0.6; zona.userData.pick = 'jelly coat around the egg'; s2.add(zona);
  const nucE = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), bioMat({ color: 0x8a5ab0 })); nucE.position.set(0.2, 0.75, 0.85); s2.add(nucE);
  const NS = low ? 18 : 30;
  const headGeo = new THREE.SphereGeometry(0.1, 10, 8); headGeo.scale(1, 0.7, 1.6);
  const tailGeo = new THREE.CylinderGeometry(0.015, 0.008, 0.9, 5); tailGeo.translate(0, -0.45, 0); tailGeo.rotateX(Math.PI / 2);
  const heads = new THREE.InstancedMesh(headGeo, bioMat({ color: 0xdfe8ff, roughness: 0.4 }), NS), tails = new THREE.InstancedMesh(tailGeo, bioMat({ color: 0xdfe8ff }), NS);
  heads.userData.pick = tails.userData.pick = 'sperm from the father'; heads.frustumCulled = tails.frustumCulled = false; s2.add(heads, tails);
  const sp = Array.from({ length: NS }, (_, i) => { const d = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); return { d, r: 2.2 + R() * 1.2, ph: R() * 6, w: 0.5 + R(), win: i === 0 }; });
  lab('3 Fertilisation outside the body (in a dish in the lab)', V(X[2], 3.0, 0)); lab('magnified about ×300', V(X[2], -3.1, 0), 0.02);

  /* 3 — embryo development: 2 → 4 → 8 cells → ball of cells */
  const s3 = station(3);
  dish(s3, -2.4);
  const embryos = [2, 4, 8, 16].map((n, k) => {
    const g = new THREE.Group(); g.position.set(-3.45 + k * 2.3, 0.4, 0); g.scale.setScalar(1.45); s3.add(g);
    const z = new THREE.Mesh(new THREE.SphereGeometry(0.66, 24, 16), zonaMat); g.add(z);
    const r = n <= 2 ? 0.34 : n <= 4 ? 0.28 : n <= 8 ? 0.22 : 0.17;
    const pts = n === 2 ? [V(-0.25, 0, 0), V(0.25, 0, 0)] : n === 4 ? [V(-0.22, -0.18, -0.1), V(0.22, -0.18, 0.1), V(-0.2, 0.2, 0.12), V(0.2, 0.2, -0.12)] : Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - y * y), a = i * 2.39996; return V(Math.cos(a) * rr, y, Math.sin(a) * rr).multiplyScalar(n === 8 ? 0.27 : 0.36); });
    pts.forEach(p => { const c = new THREE.Mesh(blobGeo(r, { seg: 14, amp: 0.06, seed: p.x * 9 }), eggMat); c.position.copy(p); c.userData.pick = 'embryo cells (dividing)'; g.add(c); });
    const l = labelSprite(n === 16 ? 'ball of cells' : `${n} cells`, { px: 0.02 }); l.position.set(0, k % 2 ? -1.35 : -0.95, 0); g.add(l); detailLabs.push(l); return g;
  });
  lab('4 Early embryo: cells divide (mitosis)', V(X[3], 4.4, 0)); lab('magnified about ×300 · days 1 → 5', V(X[3], -3.1, 0), 0.02);

  /* 4 — transfer into the uterus */
  const s4 = station(4);
  const ut = new THREE.Mesh(blobGeo(1, { seg: 36, amp: 0.05, sx: 1.6, sy: 2.0, sz: 1.0 }), membraneMat(PAL.uterus, 0.45, 0.4)); ut.position.y = 0.8; ut.userData.pick = 'uterus (womb) of the mother'; s4.add(ut);
  const lin = new THREE.Mesh(blobGeo(1, { seg: 30, amp: 0.08, sx: 0.85, sy: 1.25, sz: 0.5, seed: 3 }), bioMat({ color: PAL.lining, roughness: 0.7, opacity: 0.5, depthWrite: false })); lin.position.y = 1.0; lin.userData.pick = 'thick uterus lining'; s4.add(lin);
  const cath = new THREE.Mesh(new THREE.TubeGeometry(curve([V(0, -3.4, 0.4), V(0, -1.6, 0.35), V(0, -0.4, 0.3), V(0.1, 0.6, 0.3)]), 30, 0.07, 8, false), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.6, roughness: 0.2 })); cath.userData.pick = 'thin tube: embryo inserted into the uterus'; s4.add(cath);
  const emb4 = new THREE.Group(); { const z = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), zonaMat); emb4.add(z); for (let i = 0; i < 12; i++) { const y = 1 - 2 * (i + 0.5) / 12, rr = Math.sqrt(1 - y * y), a = i * 2.39996; const c = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), eggMat); c.position.set(Math.cos(a) * rr * 0.16, y * 0.16, Math.sin(a) * rr * 0.16); emb4.add(c); } } emb4.userData.pick = 'embryo (tiny ball of cells)'; s4.add(emb4);
  lab('5 Transfer: an embryo is placed in the uterus', V(X[4] - 0.5, 3.6, 0)); lab('uterus: life size about 7 cm; embryo enlarged', V(X[4], -3.9, 0), 0.02);
  // transfer is not implantation: the embryo is placed in the cavity; implantation in the lining may follow, days later
  const implSite = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); implSite.position.set(0.55, 1.75, 0.55); implSite.userData.noOcclude = true; s4.add(implSite);
  const implLab = labelSprite('Implantation (later, if successful): embryo embeds in the lining', { px: 0.02 }); implLab.position.set(0.55, 1.75, 0.6); s4.add(implLab); detailLabs.push(implLab, implSite);
  const placedLab = labelSprite('Transferred embryo: placed in the uterus, not yet implanted', { px: 0.02 }); placedLab.position.set(0, 0.25, 0.1); emb4.add(placedLab); detailLabs.push(placedLab);
  // the order of the stages: numbered arrows between stations
  for (let i = 0; i < 4; i++) group.add(arrow(V(X[i] + 3.2, -3.6, 0), V(X[i + 1] - 3.2, -3.6, 0), 0xc8b8ff, 0.06, 0.8));

  /* animation */
  const M4 = new THREE.Matrix4(), P = V(), Q = new THREE.Quaternion(), Sc = V(1, 1, 1), up = V(0, 0, 1);
  function apply(dt) {
    if (S.playing) S.T += dt; const T = S.T;
    folls.forEach((f, i) => f.scale.setScalar(0.36 + 0.12 * Math.sin(T * 0.6 + i) * 0 + 0.1));
    hData.forEach((h, i) => { const a = h.a + T * h.w * 0.4; P.set(Math.cos(a) * h.r, h.y, Math.sin(a) * h.r * 0.7); Q.setFromEuler(new THREE.Euler(T + i, T * 0.7, 0)); Sc.setScalar(1); M4.compose(P, Q, Sc); if (i < 16) hFsh.setMatrixAt(i, M4); else hLh.setMatrixAt(i - 16, M4); });
    hFsh.instanceMatrix.needsUpdate = hLh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NS; i++) {
      const s = sp[i]; const reach = s.win ? 1.25 + 0.25 * Math.max(0, Math.sin(T * 0.4)) : s.r + 0.25 * Math.sin(T * s.w + s.ph);
      P.copy(s.d).multiplyScalar(reach).add(V(0, 0.6, 0)); const dir = s.d.clone().negate();
      const wob = Math.sin(T * 9 * s.w + s.ph) * 0.25; Q.setFromUnitVectors(up, dir); Q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), wob));
      Sc.setScalar(1); M4.compose(P, Q, Sc); heads.setMatrixAt(i, M4); tails.setMatrixAt(i, M4);
    }
    heads.instanceMatrix.needsUpdate = tails.instanceMatrix.needsUpdate = true;
    const u = Math.min(1, (T * 0.15) % 1.7); emb4.position.set(0.1 * u, -3.2 + u * 3.9, 0.32); emb4.scale.setScalar(1.6); // rests in the cavity after transfer
    detailLabs.forEach(l => { l.visible = S.detail; });
  }
  apply(0);
  const env = {
    group, fog, background: 0x080716, minDistance: 2, maxDistance: 60, near: 0.05, far: 300,
    legend: [{ label: '◆ FSH  ▲ LH (given as drugs; symbolic)', color: PAL.fsh }, { label: 'Egg / embryo cells', color: 0xfff1e0 }, { label: 'Sperm', color: 0xdfe8ff }],
    legendNote: 'Stations are drawn at different magnifications. IVF is Higher Tier content.',
    views: {
      overview: { pos: [0, 2.2, 41], target: [0, 0.4, 0], fov: 48 },
      hormones: { pos: [X[0], 0.8, 9], target: [X[0], 0.2, 0], fov: 46 },
      collect: { pos: [X[1], 0.6, 9], target: [X[1], 0, 0], fov: 46 },
      fertilise: { pos: [X[2], 1.2, 8], target: [X[2], 0.4, 0], fov: 46 },
      embryo: { pos: [X[3], 1.4, 10.5], target: [X[3], 0.2, 0], fov: 46 },
      transfer: { pos: [X[4], 0.6, 9], target: [X[4], 0.2, 0], fov: 46 }
    },
    anchors: anchors({ follicles: [X[0] + 1.2, 0.8, 1.2], hormones: [X[0] - 2.8, 1.0, 0.5], needle: [X[1] + 1.0, 0.6, 0.8], eggsDish: [X[1], -1.0, 0.6], egg: [X[2], 1.7, 0.6], sperm: [X[2] + 2.0, 0.6, 1.0], embryo2: [X[3] - 3.45, 1.4, 0.2], ball: [X[3] + 3.45, 1.4, 0.2], implant: [X[4] + 0.55, 1.75, 0.6], uterus: [X[4] + 1.2, 2.2, 0.4], catheter: [X[4], -1.6, 0.6] }),
    update(dt) { apply(dt); },
    setOption(k, v) { if (k === 'stage') S.stage = clamp(+v | 0, 0, 4); else if (k === 'playing') S.playing = !!v; else if (k === 'detail') S.detail = !!v; apply(0); },
    getState() { const st = IVF_STAGES[S.stage]; return { stage: S.stage, stageId: st.id, stageName: st.name, text: st.text, view: st.id, detail: S.detail, transferIsNotImplantation: true, embryosTransferredUsual: 1 }; },
    dispose() { }
  };
  return env;
}
