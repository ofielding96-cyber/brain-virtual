/**
 * Hormones in the bloodstream (tissue scale, CP7).
 * A capillary carries a hormone (symbolic markers) past body cells. All cells are exposed to the hormone, but only
 * TARGET cells — with receptors that match the hormone — respond (they glow gently and show the response).
 * Non-target cells have no matching receptors: the hormone passes by. Speed: slower than nerve impulses; effects last longer.
 * Options: hormone (key of HORMONES in body.js), playing.
 */
import { THREE, V, PAL, bioMat, membraneMat, blobGeo, backdrop, lightRig, anchors, labelSprite, rng, clamp, approach } from './common.js';

const H = {
  adrenaline: { name: 'Adrenaline', color: PAL.adrenaline, geo: 'tetra', target: 'heart muscle cell', response: 'beats faster and harder' },
  insulin: { name: 'Insulin', color: PAL.insulin, geo: 'octa', target: 'liver cell', response: 'takes up glucose; stores it as glycogen' },
  glucagon: { name: 'Glucagon (HT)', color: PAL.glucagon, geo: 'tetra', target: 'liver cell', response: 'converts glycogen to glucose (HT)' },
  thyroxine: { name: 'Thyroxine (HT)', color: PAL.thyroxine, geo: 'cube', target: 'most body cells', response: 'metabolic rate increases' },
  adh: { name: 'ADH', color: PAL.adh, geo: 'octa', target: 'kidney tubule cell', response: 'more water reabsorbed into the blood' },
  fsh: { name: 'FSH', color: PAL.fsh, geo: 'octa', target: 'ovary cell', response: 'an egg matures; oestrogen is made' },
  oestrogen: { name: 'Oestrogen', color: 0x9a9a9a, geo: 'ico', target: 'uterus lining cell', response: 'lining builds up' },
  testosterone: { name: 'Testosterone', color: PAL.testosterone, geo: 'ico', target: 'testis cell', response: 'sperm production stimulated' }
};

export function buildBloodstream({ quality = 'high' } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group(); const R = rng(64);
  backdrop(group, '#1d1c55', '#05060f');
  lightRig(group, { sky: 0xf4f0ff, ground: 0x2a2040, keyPos: [6, 14, 14] });
  const fog = new THREE.FogExp2(0x070818, 0.01);
  const S = { hormone: 'adrenaline', playing: true };

  // capillary (back half wall + faint front)
  const VR = 1.1, VL = 24;
  const back = new THREE.Mesh(new THREE.CylinderGeometry(VR, VR, VL, 36, 1, true, Math.PI * 0.5, Math.PI), bioMat({ color: 0xb03440, roughness: 0.5, side: THREE.DoubleSide })); back.rotation.z = Math.PI / 2; back.position.y = 2.2; back.userData.pick = 'capillary (blood carries hormones all round the body)'; group.add(back);
  const front = new THREE.Mesh(new THREE.CylinderGeometry(VR, VR, VL, 36, 1, true, -Math.PI * 0.5, Math.PI), membraneMat(0xd86070, 0.1, 0.5)); front.rotation.z = Math.PI / 2; front.position.y = 2.2; group.add(front);

  // cells under the capillary: target cells (matching receptors) and non-target cells
  const geos = { tetra: new THREE.TetrahedronGeometry(0.16), octa: new THREE.OctahedronGeometry(0.15), cube: new THREE.BoxGeometry(0.2, 0.2, 0.2), ico: new THREE.IcosahedronGeometry(0.14, 0) };
  const cells = [];
  const xs = [-8.4, -4.2, 0, 4.2, 8.4];
  xs.forEach((x, i) => {
    const target = i % 2 === 0;
    const g = new THREE.Group(); g.position.set(x, -1.0, 0); group.add(g);
    const mat = membraneMat(target ? 0xd8b4e8 : 0xb8c4d8, 0.62, 0.45, { roughness: 0.5 });
    const body = new THREE.Mesh(blobGeo(1.4, { seg: 28, amp: 0.07, seed: i, sx: 1.1, sy: 0.85 }), mat); body.userData.pick = target ? 'target cell (has receptors that match the hormone)' : 'non-target cell (no matching receptors)'; g.add(body);
    const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), bioMat({ color: 0x6a4a9a })); nuc.position.set(0.2, -0.1, 0.4); g.add(nuc);
    const recs = new THREE.Group(); g.add(recs);
    const sites = [];
    for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45; const p = V(Math.sin(a) * 1.5, Math.cos(a) * 1.2, 0.35); sites.push(p); }
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1.7, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0, depthWrite: false })); glow.scale.set(1.1, 0.85, 1); g.add(glow);
    const lab = labelSprite(target ? 'Target cell' : 'Non-target cell', { px: 0.024 }); lab.position.set(0, -2.0, 0.4); g.add(lab);
    cells.push({ g, target, recs, sites, glow, act: 0, bound: 0, lab });
  });
  let recGeoKey = null;
  function buildReceptors() {
    const h = H[S.hormone]; recGeoKey = S.hormone;
    for (const c of cells) {
      c.recs.clear();
      c.sites.forEach((p, k) => {
        // receptor: a cup on the membrane; target cells' cups match the hormone's shape (and are its colour); others differ
        const cupGeo = c.target ? geos[h.geo] : geos[h.geo === 'cube' ? 'ico' : 'cube'];
        const cup = new THREE.Mesh(cupGeo, new THREE.MeshStandardMaterial({ color: c.target ? h.color : 0x8890a8, transparent: true, opacity: 0.45, roughness: 0.4, wireframe: true }));
        cup.position.copy(p).add(V(0, 0.12, 0)); cup.scale.setScalar(1.35); cup.userData.pick = c.target ? 'receptor matching this hormone' : 'receptor for a different chemical';
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), bioMat({ color: c.target ? h.color : 0x8890a8 })); stalk.position.copy(p).add(V(0, -0.06, 0)); c.recs.add(cup, stalk);
      });
    }
  }
  // hormone markers flowing in the capillary; some dock on target receptors
  const NM = low ? 26 : 44;
  let markers = null;
  const md = Array.from({ length: NM }, () => { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * (VR - 0.25); return { x: -VL / 2 + R() * VL, y: Math.cos(a) * r, z: Math.sin(a) * r, e: new THREE.Euler(R() * 6, R() * 6, 0), w: 0.7 + R() * 0.6 }; });
  const docked = Array.from({ length: 3 }, (_, i) => ({ cell: i, site: 1 + (i % 3), t: R() }));
  let dockMesh = null;
  function buildMarkers() {
    const h = H[S.hormone];
    if (markers) { group.remove(markers, dockMesh); markers.material.dispose(); dockMesh.material.dispose(); }
    const mat = new THREE.MeshStandardMaterial({ color: h.color, emissive: h.color, emissiveIntensity: 0.45, roughness: 0.4 });
    markers = new THREE.InstancedMesh(geos[h.geo], mat, NM); markers.frustumCulled = false; markers.userData.pick = h.name + ' (hormone; symbolic marker)'; group.add(markers);
    dockMesh = new THREE.InstancedMesh(geos[h.geo], mat, cells.length * 5); dockMesh.frustumCulled = false; dockMesh.userData.pick = h.name + ' bound to receptors on a target cell'; group.add(dockMesh);
    buildReceptors();
  }
  buildMarkers();
  const titleLab = labelSprite(' ', { px: 0.03 }); titleLab.position.set(0, 4.3, 0); group.add(titleLab); let titleTxt = '';
  const setTitle = t => { if (t === titleTxt) return; titleTxt = t; const n = labelSprite(t, { px: 0.03 }); titleLab.material.map?.dispose(); titleLab.material = n.material; titleLab.scale.copy(n.scale); };

  const M4 = new THREE.Matrix4(), P = V(), Q = new THREE.Quaternion(), Sc = V(1, 1, 1);
  let T = 0;
  function apply(dt) {
    if (S.playing) T += dt;
    if (recGeoKey !== S.hormone) buildMarkers();
    const h = H[S.hormone];
    md.forEach((m, i) => { if (S.playing) { m.x += dt * 1.2 * m.w; if (m.x > VL / 2) m.x -= VL; m.e.x += dt; m.e.y += dt * 0.6; } const edge = clamp(Math.min(m.x + VL / 2, VL / 2 - m.x) * 2, 0, 1); P.set(m.x, 2.2 + m.y, m.z); Q.setFromEuler(m.e); Sc.setScalar(Math.max(0.001, edge)); M4.compose(P, Q, Sc); markers.setMatrixAt(i, M4); });
    markers.instanceMatrix.needsUpdate = true;
    // docking: on target cells, the receptors fill up over a few seconds (bound hormone shown in the receptor)
    let n = 0;
    cells.forEach((c, ci) => {
      c.act = approach(c.act, c.target ? 1 : 0, dt, 0.5);
      const filled = c.target ? Math.round(c.act * 5) : 0;
      c.sites.forEach((p, k) => { if (k < filled) { P.copy(p).add(c.g.position).add(V(0, 0.12, 0)); Q.setFromEuler(new THREE.Euler(0, T * 0.3, 0)); Sc.setScalar(1); M4.compose(P, Q, Sc); dockMesh.setMatrixAt(n++, M4); } });
      c.glow.visible = false; // response shown by bound hormone and the caption (no halo: it read as a shadow)
      c.g.scale.setScalar(1 + (c.target && S.hormone === 'adrenaline' ? 0.03 * Math.sin(T * 6) * c.act : 0));
    });
    dockMesh.count = n; dockMesh.instanceMatrix.needsUpdate = true;
    setTitle(`${h.name} in the blood → target: ${h.target} → ${h.response}`);
  }
  apply(0);
  const env = {
    group, fog, background: 0x070818, minDistance: 2, maxDistance: 50, near: 0.05, far: 300,
    legend: [{ label: 'Hormone marker (symbolic shape)', color: H.adrenaline.color }, { label: 'Target cell: matching receptors (same shape)', color: 0xd8b4e8 }, { label: 'Non-target cell: no matching receptors (grey)', color: 0xb8c4d8 }],
    legendNote: 'Hormones reach every cell in the blood but only affect target cells with matching receptors. Shapes are symbolic, not molecular structures.',
    views: { overview: { pos: [0, 1.6, 17], target: [0, 0.6, 0], fov: 48 }, target: { pos: [-8.4, 0.8, 6.5], target: [-8.4, 0.0, 0], fov: 44 }, nonTarget: { pos: [-4.2, 0.8, 6.5], target: [-4.2, 0.0, 0], fov: 44 }, vessel: { pos: [2, 2.6, 5], target: [2, 2.2, 0], fov: 44 } },
    anchors: anchors({ capillary: [-3, 3.5, 0.6], hormone: [1, 2.4, 0.9], target: [-8.4, 0.6, 1.2], receptor: [-8.4, 0.4, 0.8], nonTarget: [-4.2, 0.6, 1.2] }),
    update(dt) { apply(dt); },
    setOption(k, v) { if (k === 'hormone' && H[v]) { S.hormone = v; cells.forEach(c => c.act = 0); } else if (k === 'playing') S.playing = !!v; else if (k === 'settle') cells.forEach(c => c.act = c.target ? 1 : 0); apply(0); },
    getState() { const h = H[S.hormone]; return { hormone: S.hormone, name: h.name, target: h.target, response: h.response, targetCellsResponding: cells.filter(c => c.target && c.act > 0.5).length, nonTargetResponding: 0 }; },
    dispose() { }
  };
  return env;
}
