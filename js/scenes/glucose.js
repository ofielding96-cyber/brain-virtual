/**
 * Blood glucose control (organ/tissue diorama, CP8).
 * One blood vessel links: the gut (glucose absorbed after a meal), the pancreas (an islet magnified: β cells release
 * insulin; α cells release glucagon — HT), a liver cell (glycogen granules), skeletal muscle (glycogen) and body cells
 * (glucose used in respiration).
 * Symbolic markers — shape AND colour differ, never colour alone:
 *   glucose = yellow hexagon · insulin = blue diamond (octahedron) · glucagon = orange pyramid (tetrahedron).
 * Every quantity is driven by the shared body simulation (js/sim/body.js) through setOption:
 *   glucose (mmol/dm³), insulin, glucagon (relative, 0–~2), glycogenLiver (g, ~0–110), glycogenMuscle (g, ~0–400),
 *   gut (g carbohydrate still being absorbed), diabetes ('none'|'type1'|'type2'), playing.
 */
import { THREE, V, PAL, bioMat, membraneMat, blobGeo, curve, striationTexture, backdrop, lightRig, anchors, labelSprite, arrow, rng, approach, clamp } from './common.js';

export function buildGlucose({ quality = 'high' } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group(); const R = rng(77);
  backdrop(group, '#1c1f58', '#05060f');
  lightRig(group, { sky: 0xf2f0ff, ground: 0x2a2040, keyPos: [6, 16, 14] });
  const fog = new THREE.FogExp2(0x070818, 0.007);
  const S = { glucose: 5.0, insulin: 0.25, glucagon: 0.25, glycogenLiver: 80, glycogenMuscle: 300, gut: 0, diabetes: 'none', playing: true };
  const cur = { glucose: 5, insulin: 0.25, glucagon: 0.25, gl: 80, gm: 300, gut: 0 };

  /* ── blood vessel (cut open lengthways: back half wall + transparent front) */
  const VR = 1.4, VL = 22;
  const vesselBack = new THREE.Mesh(new THREE.CylinderGeometry(VR, VR, VL, 40, 1, true, Math.PI * 0.5, Math.PI), bioMat({ color: 0xa8303a, roughness: 0.5, side: THREE.DoubleSide }));
  vesselBack.rotation.z = Math.PI / 2; vesselBack.userData.pick = 'blood vessel (cut open)'; group.add(vesselBack);
  const vesselFront = new THREE.Mesh(new THREE.CylinderGeometry(VR, VR, VL, 40, 1, true, -Math.PI * 0.5, Math.PI), membraneMat(0xd86070, 0.12, 0.5));
  vesselFront.rotation.z = Math.PI / 2; group.add(vesselFront);
  const plasma = new THREE.Mesh(new THREE.CylinderGeometry(VR * 0.97, VR * 0.97, VL, 32, 1, true), new THREE.MeshBasicMaterial({ color: PAL.plasma, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.BackSide }));
  plasma.rotation.z = Math.PI / 2; group.add(plasma);

  // particles in the plasma
  const glucoseGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.05, 6); // hexagon
  const insulinGeo = new THREE.OctahedronGeometry(0.12, 0);
  const glucagonGeo = new THREE.TetrahedronGeometry(0.14, 0);
  const rbcGeo = new THREE.SphereGeometry(0.22, 12, 8); rbcGeo.scale(1, 0.42, 1);
  const pm = (c, e = 0.35) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e, roughness: 0.45 });
  const mkStream = (geo, mat, n, pick) => {
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.userData.pick = pick; group.add(m);
    const d = Array.from({ length: n }, () => { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * (VR - 0.3); return { x: -VL / 2 + R() * VL, y: Math.cos(a) * r, z: Math.sin(a) * r, e: new THREE.Euler(R() * 6, R() * 6, R() * 6), w: 0.6 + R() * 0.8 }; });
    return { m, d, n };
  };
  const NG = low ? 60 : 110, NI = low ? 30 : 50, NC = low ? 24 : 40, NR = low ? 18 : 30;
  const streams = {
    glucose: mkStream(glucoseGeo, pm(PAL.glucose, 0.3), NG, 'glucose (symbolic marker: hexagon)'),
    insulin: mkStream(insulinGeo, pm(PAL.insulin, 0.45), NI, 'insulin (hormone; symbolic marker: diamond)'),
    glucagon: mkStream(glucagonGeo, pm(PAL.glucagon, 0.45), NC, 'glucagon (hormone, HT; symbolic marker: pyramid)'),
    rbc: mkStream(rbcGeo, bioMat({ color: PAL.blood, roughness: 0.4 }), NR, 'red blood cells')
  };

  /* ── pancreas + islet inset (left, above) */
  const panc = new THREE.Mesh(blobGeo(1, { seg: 40, amp: 0.09, freq: 1.1, seed: 3, sx: 3.0, sy: 0.8, sz: 1.0 }), bioMat({ color: PAL.pancreas, roughness: 0.7, mottle: 0.45, mottleScale: 3 }));
  panc.position.set(-7.2, 6.3, -5); panc.rotation.z = 0.12; panc.userData.pick = 'pancreas'; group.add(panc);
  const islet = new THREE.Group(); islet.position.set(-6.6, 3.4, 1.0); group.add(islet);
  const isletShell = new THREE.Mesh(new THREE.SphereGeometry(1.25, 32, 20), membraneMat(0xf3e2c0, 0.16, 0.5)); isletShell.userData.pick = 'islet of the pancreas (magnified)'; islet.add(isletShell);
  const betaMat = bioMat({ color: 0x5fb6e8, roughness: 0.5 }), alphaMat = bioMat({ color: 0xf0a060, roughness: 0.5 }), deadMat = bioMat({ color: 0x777788, roughness: 0.8, opacity: 0.55 });
  const isletCells = [];
  for (let i = 0; i < (low ? 26 : 40); i++) {
    const v = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(Math.cbrt(R()) * 0.95); const outer = v.length() > 0.62;
    const alpha = outer && R() < 0.4; /* β cells are the majority in a human islet */ const c = new THREE.Mesh(blobGeo(0.2, { seg: 12, amp: 0.15, seed: i }), alpha ? alphaMat : betaMat); c.position.copy(v);
    c.userData.pick = alpha ? 'α (alpha) cell — releases glucagon (HT)' : 'β (beta) cell — releases insulin'; c.userData.beta = !alpha; islet.add(c); isletCells.push(c);
    if (!alpha && R() < 0.4) { const g = new THREE.Mesh(insulinGeo, pm(PAL.insulin, 0.4)); g.scale.setScalar(0.55); g.position.copy(v).add(V(0.12, 0.1, 0.1)); g.userData.beta = true; islet.add(g); }
  }
  const zoom = (a, b) => { const g = new THREE.BufferGeometry().setFromPoints([a, b]); const l = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0xbfc8ff, dashSize: 0.18, gapSize: 0.12, transparent: true, opacity: 0.6 })); l.computeLineDistances(); group.add(l); };
  zoom(V(-6.9, 5.8, -4.4), V(-6.4, 4.6, 0.6)); zoom(V(-7.5, 5.7, -4.4), V(-7.8, 3.8, 0.6));
  const insulinOut = arrow(V(-6.1, 2.4, 0.9), V(-5.8, 1.55, 0.6), PAL.insulin, 0.05, 0.9); insulinOut.userData.pick = 'insulin secreted into the blood'; group.add(insulinOut);
  const glucagonOut = arrow(V(-7.3, 2.4, 0.9), V(-7.6, 1.55, 0.6), PAL.glucagon, 0.05, 0.9); glucagonOut.userData.pick = 'glucagon secreted into the blood (HT)'; group.add(glucagonOut);

  /* ── liver + liver-cell inset (right, above) */
  const liverGeo = blobGeo(1, { seg: 40, amp: 0.12, freq: 1.4, seed: 8, sx: 3.0, sy: 1.25, sz: 1.5 });
  const liver = new THREE.Mesh(liverGeo, bioMat({ color: 0x8a3a30, roughness: 0.6, mottle: 0.3 })); liver.position.set(6.8, 6.6, -5.2); liver.rotation.z = -0.18; liver.userData.pick = 'liver'; group.add(liver);
  const hep = new THREE.Group(); hep.position.set(5.6, 3.5, 1.0); group.add(hep);
  const hepShell = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.0, 2.0, 2, 2, 2), membraneMat(0xd89a80, 0.2, 0.45)); hepShell.userData.pick = 'liver cell (magnified)'; hep.add(hepShell);
  const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12), bioMat({ color: 0x6a4a9a, roughness: 0.5 })); nuc.position.set(-0.6, 0.2, 0); nuc.userData.pick = 'nucleus'; hep.add(nuc);
  const granGeo = new THREE.DodecahedronGeometry(0.09, 0); const granMat = bioMat({ color: PAL.glycogen, roughness: 0.5, emissive: 0x504020, emissiveIntensity: 0.25 });
  const NGL = low ? 50 : 90;
  const hepGran = new THREE.InstancedMesh(granGeo, granMat, NGL); hepGran.userData.pick = 'glycogen granules (stored glucose)'; hep.add(hepGran);
  { const d = new THREE.Object3D(); for (let i = 0; i < NGL; i++) { const c = V(0.2 + (R() - 0.5) * 1.6, (R() - 0.5) * 1.4, (R() - 0.5) * 1.4); d.position.copy(c); d.scale.setScalar(0.7 + R() * 0.7); d.rotation.set(R() * 6, R() * 6, 0); d.updateMatrix(); hepGran.setMatrixAt(i, d.matrix); } }
  // insulin receptors on the liver-cell membrane (Y shapes) — fewer working ones in Type 2 (cells respond less)
  const receptors = new THREE.Group(); hep.add(receptors);
  const recMat = bioMat({ color: 0x3f7fd8, roughness: 0.5 }), recOff = bioMat({ color: 0x777788, roughness: 0.7, opacity: 0.5 });
  for (let i = 0; i < 10; i++) {
    const r = new THREE.Group(); const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), recMat); stem.position.y = 0.11; r.add(stem);
    [-1, 1].forEach(sg => { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 6), recMat); arm.position.set(sg * 0.05, 0.28, 0); arm.rotation.z = -sg * 0.5; r.add(arm); });
    const side = i % 3; const p = side === 0 ? V(-1.1 + i * 0.25, 1.0, (R() - 0.5) * 1.4) : side === 1 ? V(1.3, -0.8 + i * 0.16, (R() - 0.5) * 1.4) : V(-1.1 + i * 0.22, (R() - 0.5) * 1.6, 1.0);
    r.position.copy(p); r.quaternion.setFromUnitVectors(V(0, 1, 0), side === 0 ? V(0, 1, 0) : side === 1 ? V(1, 0, 0) : V(0, 0, 1)); r.userData.pick = 'insulin receptor (on the cell membrane)'; receptors.add(r);
  }
  zoom(V(6.4, 5.6, -4.0), V(4.8, 4.5, 0.1)); zoom(V(7.2, 5.5, -4.0), V(6.6, 4.5, 0.1));
  const toLiver = arrow(V(5.2, 1.3, 0.9), V(5.2, 2.35, 0.9), PAL.glucose, 0.07, 0.95); toLiver.userData.pick = 'glucose moves from the blood into the liver cell → stored as glycogen'; group.add(toLiver);
  const fromLiver = arrow(V(6.1, 2.35, 0.9), V(6.1, 1.3, 0.9), PAL.glucose, 0.07, 0.95); fromLiver.userData.pick = 'glycogen → glucose released into the blood (HT)'; group.add(fromLiver);

  /* ── skeletal muscle (right, below) with glycogen */
  const strTex = striationTexture(12); strTex.repeat.set(5, 1);
  const muscle = new THREE.Group(); muscle.position.set(6.0, -3.6, -0.6); group.add(muscle);
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 6, 20), bioMat({ color: PAL.muscle, map: strTex, roughness: 0.55, opacity: 0.85 })); f.rotation.z = Math.PI / 2; f.position.set(0, -i * 0.9, i % 2 ? -0.6 : 0.4); f.userData.pick = 'muscle cells (store glycogen; use glucose)'; muscle.add(f); }
  const NGM = low ? 40 : 70; const musGran = new THREE.InstancedMesh(granGeo, granMat, NGM); musGran.userData.pick = 'glycogen in muscle'; muscle.add(musGran);
  { const d = new THREE.Object3D(); for (let i = 0; i < NGM; i++) { const k = i % 3; const a = R() * Math.PI * 2; d.position.set((R() - 0.5) * 5.4, -k * 0.9 + Math.cos(a) * 0.52, (k % 2 ? -0.6 : 0.4) + Math.sin(a) * 0.52); d.scale.setScalar(0.8); d.updateMatrix(); musGran.setMatrixAt(i, d.matrix); } }
  const toMuscle = arrow(V(4.0, -1.5, 0.9), V(4.0, -2.6, 0.9), PAL.glucose, 0.06, 0.9); toMuscle.userData.pick = 'glucose moves into muscle cells'; group.add(toMuscle);

  /* ── gut (left, below): glucose absorbed from digested food */
  const gutCrv = []; for (let i = 0; i <= 80; i++) { const t = i / 80, a = t * Math.PI * 6; gutCrv.push(V(-7 + Math.cos(a) * (1.4 - t * 0.6) + t * 1.2, -3.8 - t * 1.6 + Math.sin(a * 0.5) * 0.3, -0.8 + Math.sin(a) * 0.9)); }
  const gut = new THREE.Mesh(new THREE.TubeGeometry(curve(gutCrv), 220, 0.32, 12, false), bioMat({ color: 0xe8a8a0, roughness: 0.6, mottle: 0.3 })); gut.userData.pick = 'small intestine (glucose absorbed from digested carbohydrate)'; group.add(gut);
  const fromGut = arrow(V(-6.6, -2.6, 0.9), V(-6.6, -1.5, 0.9), PAL.glucose, 0.07, 0.95); fromGut.userData.pick = 'glucose absorbed into the blood'; group.add(fromGut);

  /* ── body cells (respiration) */
  const cellsG = new THREE.Group(); cellsG.position.set(-0.5, -3.6, -0.6); group.add(cellsG);
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(blobGeo(0.55, { seg: 20, amp: 0.12, seed: 30 + i }), membraneMat(0xd8b4e0, 0.55, 0.4)); c.position.set((i % 3) * 1.25 - 1.25, -Math.floor(i / 3) * 1.1, (i % 2) * 0.4); c.userData.pick = 'body cells (use glucose in respiration)'; cellsG.add(c); const n = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), bioMat({ color: 0x6a4a9a })); n.position.copy(c.position).add(V(0.1, 0.05, 0.2)); cellsG.add(n); }
  const toCells = arrow(V(-0.5, -1.5, 0.9), V(-0.5, -2.6, 0.9), PAL.glucose, 0.06, 0.9); toCells.userData.pick = 'glucose used for respiration'; group.add(toCells);

  /* ── labels */
  const lab = (t, p, px = 0.026) => { const s = labelSprite(t, { px }); s.position.copy(p); group.add(s); return s; };
  const labels = [
    lab('Pancreas', V(-7.2, 7.6, -5)), lab('Islet (magnified)', V(-6.6, 4.95, 1.0)), lab('Liver', V(6.8, 8.4, -5.2)), lab('Liver cell (magnified)', V(5.6, 4.85, 1.0)),
    lab('Blood: glucose ⬡  insulin ◆  glucagon ▲', V(0, 2.0, 1.2)), lab('Muscle', V(6.0, -2.6, 0.9)), lab('Small intestine', V(-6.6, -6.4, 0.4)), lab('Body cells (respiration)', V(-0.5, -5.6, 0.4))
  ];
  const statusLab = lab('', V(0, -7.3, 0), 0.03); let statusText = '';

  /* ── update */
  const M4 = new THREE.Matrix4(), P = V(), Q = new THREE.Quaternion(), Sc = V(1, 1, 1);
  function stream(st, shown, dt, speed) {
    const n = Math.round(clamp(shown, 0, 1) * st.n); st.m.count = n;
    for (let i = 0; i < n; i++) {
      const p = st.d[i]; if (S.playing) { p.x += dt * speed * p.w; if (p.x > VL / 2) p.x -= VL; p.e.x += dt * p.w; p.e.y += dt * 0.7; }
      const edge = clamp(Math.min(p.x + VL / 2, VL / 2 - p.x) * 2, 0, 1);
      P.set(p.x, p.y, p.z); Q.setFromEuler(p.e); Sc.setScalar(Math.max(0.001, edge)); M4.compose(P, Q, Sc); st.m.setMatrixAt(i, M4);
    }
    st.m.instanceMatrix.needsUpdate = true;
  }
  function apply(dt) {
    cur.glucose = approach(cur.glucose, S.glucose, dt, 2); cur.insulin = approach(cur.insulin, S.insulin, dt, 2); cur.glucagon = approach(cur.glucagon, S.glucagon, dt, 2);
    cur.gl = approach(cur.gl, S.glycogenLiver, dt, 2); cur.gm = approach(cur.gm, S.glycogenMuscle, dt, 2); cur.gut = approach(cur.gut, S.gut, dt, 2);
    stream(streams.glucose, cur.glucose / 20, dt, 1.4);
    stream(streams.insulin, cur.insulin / 2.0, dt, 1.4);
    stream(streams.glucagon, cur.glucagon / 2.0, dt, 1.4);
    stream(streams.rbc, 1, dt, 1.4);
    hepGran.count = Math.round(clamp(cur.gl / 110, 0, 1) * NGL);
    musGran.count = Math.round(clamp(cur.gm / 420, 0, 1) * NGM);
    const t1 = S.diabetes === 'type1', t2 = S.diabetes === 'type2';
    isletCells.forEach(c => { if (c.userData.beta) c.material = t1 ? deadMat : betaMat; });
    islet.children.forEach(c => { if (c.userData.beta && c.geometry === insulinGeo) c.visible = !t1; });
    receptors.children.forEach((r, i) => { const working = !t2 || i % 3 === 0; r.traverse(m => { if (m.isMesh) m.material = working ? recMat : recOff; }); });
    // net glucose movement
    const store = cur.insulin * (t2 ? 0.35 : 1) * cur.glucose, release = cur.glucagon * 5;
    toLiver.visible = store > release * 1.15 && cur.insulin > 0.3; fromLiver.visible = release > store * 1.15 && cur.glucagon > 0.3;
    toMuscle.visible = cur.insulin * (t2 ? 0.35 : 1) > 0.35;
    insulinOut.visible = cur.insulin > 0.35 && !t1; glucagonOut.visible = cur.glucagon > 0.35;
    fromGut.visible = cur.gut > 2; toCells.visible = true;
    const txt = `Blood glucose ${cur.glucose.toFixed(1)} mmol/dm³ — ${cur.glucose < 3.5 ? 'LOW' : cur.glucose > 11 ? 'VERY HIGH' : cur.glucose > 8 ? 'HIGH' : 'normal range'}`;
    if (txt !== statusText) { statusText = txt; const nl = labelSprite(txt, { px: 0.03, bg: cur.glucose > 8 || cur.glucose < 3.5 ? 'rgba(90,20,30,0.88)' : 'rgba(12,16,40,0.82)' }); nl.position.set(0, -7.3, 0); statusLab.material.map?.dispose(); statusLab.material = nl.material; statusLab.scale.copy(nl.scale); }
  }
  group.add(statusLab); apply(0);

  const env = {
    group, fog, background: 0x070818, minDistance: 2, maxDistance: 70, near: 0.05, far: 300,
    legend: [
      { label: '⬡ Glucose (yellow hexagon)', color: PAL.glucose },
      { label: '◆ Insulin (blue diamond) — from β cells', color: PAL.insulin },
      { label: '▲ Glucagon (orange pyramid, HT) — from α cells', color: PAL.glucagon },
      { label: 'Glycogen granules (pale, stored in liver and muscle)', color: PAL.glycogen },
      { label: 'Yellow arrows: direction glucose moves', color: PAL.glucose }
    ],
    legendNote: 'Symbolic markers, not molecules to scale. Number of markers ∝ concentration. Organs and cells are drawn at different magnifications.',
    views: {
      overview: { pos: [0, 1.5, 24], target: [0, 0.2, 0], fov: 48 },
      vessel: { pos: [0, 0.6, 6.5], target: [0, 0, 0], fov: 46 },
      pancreas: { pos: [-5.6, 3.8, 7.2], target: [-6.8, 3.6, 0], fov: 44 },
      islet: { pos: [-6.2, 3.6, 4.2], target: [-6.6, 3.4, 1.0], fov: 42 },
      liver: { pos: [5.2, 3.8, 7.2], target: [5.8, 3.6, 0], fov: 44 },
      liverCell: { pos: [5.2, 3.7, 4.8], target: [5.6, 3.4, 1.0], fov: 42 },
      muscle: { pos: [5.6, -3.2, 7.4], target: [5.8, -3.8, 0], fov: 44 },
      gut: { pos: [-6, -3.2, 8], target: [-6.4, -3.8, 0], fov: 44 }
    },
    anchors: anchors({ pancreas: [-7.2, 7.1, -5], islet: [-6.6, 4.4, 1.0], beta: [-6.6, 3.4, 2.1], alpha: [-7.5, 3.9, 1.7], liver: [6.8, 7.8, -5.2], liverCell: [5.6, 4.4, 1.0], glycogen: [5.9, 3.3, 2.0], receptor: [5.0, 3.6, 2.2], vessel: [0, 1.3, 1.0], glucose: [-2, 0.4, 1.2], insulin: [1.2, -0.4, 1.2], glucagon: [3, 0.6, 1.0], muscle: [6.0, -3.2, 0.4], gut: [-6.6, -3.8, 0.8], bodyCells: [-0.5, -3.4, 0.4] }),
    update(dt) { apply(dt); },
    setOption(k, v) {
      if (['glucose', 'insulin', 'glucagon', 'glycogenLiver', 'glycogenMuscle', 'gut'].includes(k)) S[k] = +v;
      else if (k === 'diabetes') S.diabetes = v;
      else if (k === 'playing') S.playing = !!v;
      else if (k === 'labels') labels.forEach(l => l.visible = !!v);
      else if (k === 'settle') Object.assign(cur, { glucose: S.glucose, insulin: S.insulin, glucagon: S.glucagon, gl: S.glycogenLiver, gm: S.glycogenMuscle, gut: S.gut });
      apply(0);
    },
    getState() {
      return { glucose: +cur.glucose.toFixed(2), insulin: +cur.insulin.toFixed(2), glucagon: +cur.glucagon.toFixed(2), glycogenLiver: Math.round(cur.gl), glycogenMuscle: Math.round(cur.gm), diabetes: S.diabetes,
        markers: { glucose: streams.glucose.m.count, insulin: streams.insulin.m.count, glucagon: streams.glucagon.m.count, liverGlycogen: hepGran.count },
        liverAction: toLiver.visible ? 'storing: glucose → glycogen' : fromLiver.visible ? 'releasing: glycogen → glucose' : 'little net change', betaCells: S.diabetes === 'type1' ? 'destroyed — little or no insulin made' : 'make insulin', cellResponse: S.diabetes === 'type2' ? 'liver and muscle cells respond less to insulin' : 'normal' };
    },
    dispose() { }
  };
  return env;
}
