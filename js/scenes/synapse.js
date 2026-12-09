/**
 * FLAGSHIP — Crossing the gap: a representative excitatory chemical synapse (cut-away).
 *
 * Model (world unit ≈ 0.1 µm; the synaptic cleft (~20–40 nm) is drawn about 1.5× wider for visibility):
 *   presynaptic axon terminal above (y > 0.22), synaptic cleft (−0.22 < y < 0.22), postsynaptic neurone below.
 * One deterministic timeline drives every visible event, so the panel read-out, step controls and animation agree:
 *   0 resting → 1 impulse arrives → 2 (Ca²⁺ enters: advanced) vesicles move to membrane → 3 vesicles fuse, release
 *   → 4 diffusion across the cleft → 5 binding to complementary receptors → 6 postsynaptic membrane stimulated,
 *   new impulse may start → 7 transmitter removed (reuptake or enzyme) and vesicles refilled → resting.
 * Transmitter particles are created only inside vesicles, leave only by vesicle fusion at the presynaptic membrane,
 * move only within the cleft, and are removed (reuptake into the terminal, or enzyme breakdown) — the pool is fixed.
 */
import { THREE, V, PAL, bioMat, membraneMat, impulseMat, latheShell, cutEdges, mitochondrion, rng, backdrop, lightRig, anchors, clamp, smooth } from './common.js';

export const PHASES = [
  { id: 'rest', t: 0, name: 'Resting: vesicles full of neurotransmitter wait in the terminal' },
  { id: 'arrive', t: 0.4, name: 'An electrical impulse arrives at the presynaptic terminal' },
  { id: 'move', t: 2.0, name: 'Vesicles move to the presynaptic membrane' },
  { id: 'release', t: 2.8, name: 'Vesicles fuse with the membrane and release neurotransmitter into the cleft' },
  { id: 'diffuse', t: 3.4, name: 'Neurotransmitter diffuses across the synaptic cleft' },
  { id: 'bind', t: 4.6, name: 'Neurotransmitter binds to complementary receptors on the postsynaptic membrane' },
  { id: 'stimulate', t: 5.6, name: 'The postsynaptic membrane is stimulated: a new electrical impulse may start in the next neurone' },
  { id: 'remove', t: 7.6, name: 'Neurotransmitter is removed and vesicles are refilled, so the signal stops' },
  { id: 'end', t: 11.0, name: 'Back to resting: ready for the next impulse' }
];
const T_END = 11.0;
const Y_PRE = 0.22, Y_POST = -0.22;

export function buildSynapse({ quality = 'high' } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group(); const R = rng(17);
  backdrop(group, '#1b2458', '#04050c');
  lightRig(group, { sky: 0xf2eeff, ground: 0x24183a, keyPos: [6, 8, 10] });
  const fog = new THREE.FogExp2(0x06081a, 0.018);

  // ── membranes
  const OPEN = 1.85, SEG = low ? 40 : 72;
  // presynaptic: axon (r 0.75) widening into a bouton, flat at the active zone
  const preProf = [[0.75, 9], [0.75, 7.6], [0.85, 6.6], [1.7, 5.4], [2.8, 4.1], [3.15, 2.8], [3.05, 1.4], [2.6, 0.55], [2.0, Y_PRE + 0.04], [1.0, Y_PRE], [0.0001, Y_PRE]];
  const preGeo = latheShell(preProf, { seg: SEG, open: OPEN, smoothN: low ? 50 : 90 });
  const preMat = impulseMat(PAL.neurone, { width: 0.06, swell: 0.05 });
  preMat.side = THREE.FrontSide;
  const pre = new THREE.Mesh(preGeo, preMat); pre.userData.pick = 'presynaptic membrane';
  const preIn = new THREE.Mesh(preGeo, bioMat({ color: 0xf6e6c4, side: THREE.BackSide, roughness: 0.8, mottle: 0.12 }));
  const edgeMat = bioMat({ color: 0xd9b475, roughness: 0.5 });
  group.add(pre, preIn, cutEdges(preGeo, 0.05, edgeMat));
  // postsynaptic: dendrite (r 1.4) flaring into a broad region; flat postsynaptic membrane facing the cleft
  const postProf = [[0.0001, Y_POST], [1.2, Y_POST], [2.4, Y_POST - 0.03], [3.2, -0.42], [3.45, -0.95], [3.2, -1.9], [2.3, -3.2], [1.5, -4.6], [1.35, -6.4], [1.35, -9]];
  const postGeo = latheShell(postProf, { seg: SEG, open: OPEN, smoothN: low ? 50 : 90 });
  const postMat = impulseMat(0xd7c3e8, { width: 0.06, swell: 0.05 });
  const post = new THREE.Mesh(postGeo, postMat); post.userData.pick = 'postsynaptic membrane';
  const postIn = new THREE.Mesh(postGeo, bioMat({ color: 0xeee2f6, side: THREE.BackSide, roughness: 0.8, mottle: 0.12 }));
  group.add(post, postIn, cutEdges(postGeo, 0.05, bioMat({ color: 0xb79ad0, roughness: 0.5 })));
  // faint extracellular glial process behind (context; not labelled as part of the synapse)
  const glia = new THREE.Mesh(latheShell([[0.0001, 3], [1.2, 2.6], [1.6, 0], [1.2, -2.6], [0.0001, -3]], { seg: 24, smoothN: 30 }), bioMat({ color: 0x6b7aa8, opacity: 0.25, roughness: 0.9 }));
  glia.position.set(-5.4, 0, -3.5); glia.scale.set(1, 1.2, 0.8); group.add(glia);

  // ── mitochondria in the terminal (energy for vesicle recycling and transport)
  const mm = { outer: membraneMat(PAL.mito, 0.42, 0.4), inner: bioMat({ color: PAL.mitoInner, side: THREE.DoubleSide, roughness: 0.55, rim: 0xffd2a0, rimStrength: 0.3 }) };
  const mitoA = mitochondrion(2.0, mm); mitoA.position.set(-1.2, 3.9, -0.6); mitoA.rotation.set(0.2, 0.6, 0.5); group.add(mitoA);
  const mitoB = mitochondrion(1.6, mm); mitoB.position.set(1.35, 4.7, -0.9); mitoB.rotation.set(-0.3, -0.4, -0.9); group.add(mitoB);

  // ── vesicles: docked at the active zone + reserve pool; each holds a cluster of neurotransmitter
  const NV_DOCK = low ? 4 : 5, NV_RES = low ? 10 : 18, PER = low ? 10 : 14, VR = 0.24;
  const vesGeo = new THREE.SphereGeometry(VR, 18, 12);
  const vesMat = membraneMat(PAL.vesicle, 0.5, 0.5, { roughness: 0.45 });
  const vesicles = [];
  const dockSpots = []; for (let i = 0; i < NV_DOCK; i++) { const a = i / NV_DOCK * Math.PI * 2 + 0.3, r = 0.55 + (i % 2) * 0.55; dockSpots.push(V(Math.sin(a) * r, Y_PRE + VR + 0.12, Math.cos(a) * r * 0.8 - 0.2)); }
  const inside = () => { // a random point inside the terminal, away from the cut opening and the membrane
    for (;;) { const y = 0.9 + R() * 3.2, rad = 2.3 * Math.min(1, 1 - Math.abs(y - 2.6) / 3.2) * Math.sqrt(R()), a = (R() - 0.5) * (Math.PI * 2 - OPEN - 0.8) + Math.PI; const p = V(Math.sin(a) * rad, y, Math.cos(a) * rad * 0.9); if (p.distanceTo(mitoA.position) > 1.1 && p.distanceTo(mitoB.position) > 1.0) return p; }
  };
  for (let i = 0; i < NV_DOCK + NV_RES; i++) {
    const m = new THREE.Mesh(vesGeo, vesMat); m.userData.pick = 'synaptic vesicle';
    const home = i < NV_DOCK ? dockSpots[i].clone() : inside();
    m.position.copy(home); group.add(m);
    vesicles.push({ m, home, docked: i < NV_DOCK, state: 'full', k: 1, ph: R() * 6 });
  }
  // neurotransmitter: one instanced mesh holds every molecule (inside vesicles, in the cleft, bound, being removed)
  const ntGeo = new THREE.IcosahedronGeometry(0.055, 1);
  const NT = (NV_DOCK + NV_RES) * PER;
  const ntMesh = new THREE.InstancedMesh(ntGeo, new THREE.MeshStandardMaterial({ color: PAL.transmitter, emissive: PAL.transmitter, emissiveIntensity: 0.35, roughness: 0.4 }), NT);
  ntMesh.frustumCulled = false; ntMesh.userData.pick = 'neurotransmitter'; group.add(ntMesh);
  const nts = [];
  vesicles.forEach((v, vi) => { for (let k = 0; k < PER; k++) { const d = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(R() * VR * 0.62); nts.push({ v: vi, off: d, state: 'vesicle', p: V(), vel: V(), rec: -1, t: 0, s: 1 }); } });

  // ── postsynaptic receptors (complementary binding site faces the cleft), presynaptic reuptake transporters, enzymes
  const recGeo = (() => { const gs = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const c = new THREE.CylinderGeometry(0.065, 0.075, 0.34, 8); c.translate(Math.cos(a) * 0.11, 0, Math.sin(a) * 0.11); gs.push(c); } return gs; })();
  const merged = mergeGeo(recGeo);
  const NR = low ? 14 : 24;
  const recMesh = new THREE.InstancedMesh(merged, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), NR);
  recMesh.userData.pick = 'receptor'; group.add(recMesh);
  const receptors = []; const dm = new THREE.Object3D(); const col = new THREE.Color();
  for (let i = 0; i < NR; i++) {
    let p; do { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 2.2; p = V(Math.sin(a) * r, Y_POST - 0.03, Math.cos(a) * r); } while (receptors.some(q => q.p.distanceTo(p) < 0.36) || (Math.abs(Math.atan2(p.x, p.z)) < OPEN / 2 + 0.05 && Math.hypot(p.x, p.z) > 0.4));
    receptors.push({ p, site: p.clone().add(V(0, 0.18, 0)), bound: -1, act: 0 });
  }
  // receptors are proteins spanning the postsynaptic membrane: the lower half is embedded in it (a collar of membrane
  // surrounds each one) and only the binding site projects into the cleft
  const collar = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.25, 0.04, 18), bioMat({ color: 0xd7c3e8, roughness: 0.6 }), NR);
  receptors.forEach((r, i) => { dm.position.set(r.p.x, Y_POST + 0.005, r.p.z); dm.updateMatrix(); collar.setMatrixAt(i, dm.matrix); }); collar.userData.pick = 'postsynaptic membrane (receptor embedded in it)'; group.add(collar);
  const NTR = 6; const trMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x2f8f86, roughness: 0.5 }), NTR);
  trMesh.userData.pick = 'reuptake transporter'; group.add(trMesh);
  const transporters = [];
  for (let i = 0; i < NTR; i++) { const a = Math.PI + (i - (NTR - 1) / 2) * 0.62, r = 2.45; const p = V(Math.sin(a) * r, Y_PRE + 0.02, Math.cos(a) * r); transporters.push({ p }); dm.position.copy(p); dm.rotation.set(0, 0, 0); dm.updateMatrix(); trMesh.setMatrixAt(i, dm.matrix); }
  const NE = 5; const enzMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshStandardMaterial({ color: 0xc9b24a, roughness: 0.6 }), NE);
  enzMesh.userData.pick = 'enzyme'; group.add(enzMesh);
  const enzymes = []; for (let i = 0; i < NE; i++) { const a = Math.PI + (i - 2) * 0.75, r = 2.65; const p = V(Math.sin(a) * r, 0, Math.cos(a) * r); enzymes.push({ p }); dm.position.copy(p); dm.scale.set(1, 0.7, 1); dm.updateMatrix(); enzMesh.setMatrixAt(i, dm.matrix); }
  dm.scale.set(1, 1, 1);
  // calcium ions (advanced): enter through channels at the edge of the active zone
  const NCA = 18; const caMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: 0xff9a3c, emissive: 0xff7a1c, emissiveIntensity: 0.4 }), NCA);
  caMesh.frustumCulled = false; caMesh.userData.pick = 'calcium ion'; group.add(caMesh);
  const caCh = []; for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.7 + Math.PI / 4; caCh.push(V(Math.sin(a) * 1.75, Y_PRE + 0.01, Math.cos(a) * 1.75 * 0.85 - 0.2)); }
  const caChMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.26, 8), new THREE.MeshStandardMaterial({ color: 0xc8742c }), 4);
  caCh.forEach((p, i) => { dm.position.copy(p); dm.updateMatrix(); caChMesh.setMatrixAt(i, dm.matrix); }); caChMesh.userData.pick = 'calcium channel'; group.add(caChMesh);
  const cas = Array.from({ length: NCA }, (_, i) => ({ ch: i % 4, d: 0.2 + R() * 0.9, a: R() * 6.28, delay: R() * 0.5 }));
  // ions entering the postsynaptic neurone through activated receptor channels (advanced)
  const NION = 30; const ionMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: 0x6fd0ff, emissive: 0x2a90d0, emissiveIntensity: 0.4 }), NION);
  ionMesh.frustumCulled = false; ionMesh.userData.pick = 'positive ions entering'; group.add(ionMesh);
  const ions = Array.from({ length: NION }, (_, i) => ({ rec: i % NR, ph: R(), on: false }));

  // ── state
  const S = { T: 0, playing: true, speed: 1, step: false, stopAt: null, loop: true, advanced: false, removal: 'reuptake', inhibitory: false,
    released: 0, bound: 0, removed: 0, broken: 0, postStim: 0, postFront: null, preFront: null, cycles: 0 };
  const phaseAt = T => { let k = 0; for (let i = 0; i < PHASES.length; i++) if (T >= PHASES[i].t) k = i; return k; };
  const reset = () => {
    S.T = 0; S.released = S.bound = S.removed = S.broken = 0; S.postStim = 0;
    vesicles.forEach(v => { v.state = 'full'; v.k = 1; v.m.position.copy(v.home); v.m.scale.setScalar(1); v.m.visible = true; });
    nts.forEach(n => { n.state = 'vesicle'; n.rec = -1; n.s = 1; });
    receptors.forEach(r => { r.bound = -1; r.act = 0; });
  };
  reset();

  const P = V(), Q = new THREE.Quaternion(), SC = V(1, 1, 1), M4 = new THREE.Matrix4(), ZERO = V(0, 0, 0);
  const releasing = () => vesicles.filter(v => v.docked);

  function advance(dt) {
    const T0 = S.T; S.T += dt;
    const k = phaseAt(S.T);
    // presynaptic impulse: travels along the axon membrane into the terminal (arc length 0 → 1 of the profile)
    S.preFront = S.T >= 0.4 && S.T < 2.6 ? (S.T - 0.4) / 1.9 : null;
    // vesicle movement and fusion
    for (const v of releasing()) {
      if (S.T >= 2.0 && S.T < 2.8 && v.state === 'full') { v.m.position.lerpVectors(v.home, V(v.home.x, Y_PRE + VR * 0.6, v.home.z), smooth(2.0, 2.8, S.T)); }
      if (S.T >= 2.8 && v.state === 'full') { v.state = 'fused'; }
      if (v.state === 'fused') { const f = smooth(2.8, 3.3, S.T); v.k = 1 - f; v.m.scale.set(1 + f * 0.6, Math.max(0.001, 1 - f), 1 + f * 0.6); v.m.position.y = Y_PRE + VR * 0.6 * (1 - f); if (f >= 1) { v.state = 'empty'; v.m.visible = false; } }
    }
    // neurotransmitter
    const vi = new Set(releasing().map(v => vesicles.indexOf(v)));
    for (let i = 0; i < nts.length; i++) {
      const n = nts[i];
      if (n.state === 'vesicle') {
        const v = vesicles[n.v];
        if (vi.has(n.v) && (v.state === 'fused' || v.state === 'empty') && S.T >= 2.85) {
          // exocytosis: leaves at the fusion pore into the cleft — never through intact membrane
          n.state = 'cleft'; n.p.set(v.home.x + n.off.x * 0.6, Y_PRE - 0.06, v.home.z + n.off.z * 0.6);
          n.vel.set((R() - 0.5) * 0.4, -0.55 - R() * 0.3, (R() - 0.5) * 0.4); n.t = 0; S.released++;
        }
      } else if (n.state === 'cleft') {
        n.t += dt;
        // diffusion: random walk with net movement away from the high concentration at the release site, confined to the cleft
        n.vel.x += (R() - 0.5) * 3.2 * dt; n.vel.z += (R() - 0.5) * 3.2 * dt; n.vel.y += (R() - 0.5) * 2.4 * dt;
        n.vel.multiplyScalar(1 - 0.4 * dt);
        n.p.addScaledVector(n.vel, dt);
        if (n.p.y > Y_PRE - 0.06) { n.p.y = Y_PRE - 0.06; n.vel.y = -Math.abs(n.vel.y); }
        if (n.p.y < Y_POST + 0.25 - 0.02) {
          // reached the postsynaptic membrane: bind to a free complementary receptor nearby, else bounce
          let best = -1, bd = 0.32;
          if (S.T < 7.6) receptors.forEach((r, ri) => { if (r.bound < 0) { const d = Math.hypot(r.site.x - n.p.x, r.site.z - n.p.z); if (d < bd) { bd = d; best = ri; } } });
          if (best >= 0) { n.state = 'bound'; n.rec = best; receptors[best].bound = i; n.t = 0; S.bound++; }
          else { n.p.y = Y_POST + 0.23; n.vel.y = Math.abs(n.vel.y) * 0.8; }
        }
        // removal phase: free molecules are taken back up or broken down
        if (S.T >= 7.6) {
          if (S.removal === 'reuptake') { const tr = transporters[i % transporters.length]; n.state = 'reuptake'; n.from = n.p.clone(); n.to = tr.p.clone(); n.t = 0; }
          else { const e = enzymes[i % enzymes.length]; n.state = 'toEnzyme'; n.from = n.p.clone(); n.to = e.p.clone(); n.t = 0; }
        }
        const rr = Math.hypot(n.p.x, n.p.z); if (rr > 3.0) { n.p.x *= 3.0 / rr; n.p.z *= 3.0 / rr; n.vel.x *= -0.5; n.vel.z *= -0.5; }
      } else if (n.state === 'bound') {
        n.t += dt; const r = receptors[n.rec]; n.p.copy(r.site);
        // unbinding: molecules leave receptors once release has stopped
        if (S.T >= 7.6 + (i % 7) * 0.12) { r.bound = -1; n.state = 'cleft'; n.vel.set((R() - 0.5) * 0.3, 0.5, (R() - 0.5) * 0.3); }
      } else if (n.state === 'reuptake') {
        n.t += dt; const f = clamp(n.t / 1.3, 0, 1); n.p.lerpVectors(n.from, n.to, smooth(0, 1, f));
        if (f >= 1) { n.state = 'stored'; S.removed++; }
      } else if (n.state === 'toEnzyme') {
        n.t += dt; const f = clamp(n.t / 1.1, 0, 1); n.p.lerpVectors(n.from, n.to, smooth(0, 1, f));
        if (f >= 1) { n.state = 'broken'; n.t = 0; S.removed++; S.broken++; }
      } else if (n.state === 'broken') { n.t += dt; n.s = Math.max(0, 1 - n.t / 0.8); }
    }
    // receptor activation follows binding (smoothly)
    let act = 0;
    receptors.forEach(r => { r.act += ((r.bound >= 0 ? 1 : 0) - r.act) * Math.min(1, dt * 6); act += r.act; });
    S.postStim = act / receptors.length;
    // postsynaptic impulse: starts once enough receptors are activated (excitatory only)
    if (!S.inhibitory && S.T >= 5.6 && S.T < 8.2) S.postFront = (S.T - 5.6) / 2.4; else S.postFront = null;
    // recycling: emptied docked vesicles are replaced from the reserve pool and refilled (shown as the vesicle re-forming)
    if (S.T >= 8.4) for (const v of releasing()) {
      if (v.state === 'empty') { v.state = 'refill'; v.m.visible = true; v.m.position.copy(v.home).add(V(0, 0.9, 0)); }
      if (v.state === 'refill') { const f = smooth(8.4, 10.2, S.T); v.m.scale.setScalar(Math.max(0.001, f)); v.m.position.lerpVectors(v.home.clone().add(V(0, 0.9, 0)), v.home, f); v.k = f; if (f >= 1) v.state = 'full'; }
    }
    if (S.T >= 10.2) for (const n of nts) if (n.state === 'stored' || n.state === 'broken') { n.state = 'vesicle'; n.s = 1; }
    if (S.T >= T_END) { S.cycles++; if (S.loop) reset(); else { S.T = T_END; S.playing = false; } }
    return T0 !== S.T;
  }

  function render(time) {
    // vesicles drift very slightly (cytoplasm is not still)
    for (const v of vesicles) if (!v.docked && v.state === 'full') { v.m.position.set(v.home.x + Math.sin(time * 0.7 + v.ph) * 0.03, v.home.y + Math.cos(time * 0.5 + v.ph) * 0.03, v.home.z); }
    for (let i = 0; i < nts.length; i++) {
      const n = nts[i]; let s = 1;
      if (n.state === 'vesicle') { const v = vesicles[n.v]; P.copy(v.m.position).addScaledVector(n.off, v.m.scale.y); s = v.m.visible ? Math.min(v.m.scale.x, v.m.scale.y) : 0; if (v.state === 'refill') s *= smooth(0.5, 1, v.k); }
      else if (n.state === 'stored') { s = 0; P.copy(ZERO); }
      else { P.copy(n.p); s = n.s; if (n.state === 'broken') { P.y += (i % 2 ? 0.05 : -0.05) * (1 - n.s); } }
      SC.setScalar(Math.max(0.0001, s)); M4.compose(P, Q, s > 0 ? SC : ZERO); ntMesh.setMatrixAt(i, M4);
    }
    ntMesh.instanceMatrix.needsUpdate = true;
    receptors.forEach((r, i) => { dm.position.copy(r.p); dm.scale.set(1 + r.act * 0.22, 1, 1 + r.act * 0.22); dm.rotation.set(0, i, 0); dm.updateMatrix(); recMesh.setMatrixAt(i, dm.matrix); recMesh.setColorAt(i, col.set(PAL.receptor).lerp(new THREE.Color(0xff8ae0), r.act)); });
    recMesh.instanceMatrix.needsUpdate = true; recMesh.instanceColor.needsUpdate = true;
    // calcium (advanced only), during the move/release phases
    const caOn = S.advanced && S.T > 1.7 && S.T < 3.6;
    cas.forEach((c, i) => { const f = clamp((S.T - 1.75 - c.delay) / 0.8, 0, 1); const ch = caCh[c.ch]; P.set(ch.x + Math.cos(c.a) * 0.4 * f, ch.y - 0.35 + f * (c.d + 0.35), ch.z + Math.sin(c.a) * 0.4 * f); const s2 = caOn && f > 0 && f < 1 ? 1 : 0; SC.setScalar(Math.max(0.0001, s2)); M4.compose(P, Q, s2 ? SC : ZERO); caMesh.setMatrixAt(i, M4); });
    caMesh.instanceMatrix.needsUpdate = true; caChMesh.visible = S.advanced;
    // ion entry through activated receptor channels (advanced): positive ions for excitatory; chloride shown for inhibitory
    ions.forEach((io, i) => { const r = receptors[io.rec]; io.ph = (io.ph + 0.016 * 1.2) % 1; const on = S.advanced && r.act > 0.5; P.set(r.p.x, r.p.y + 0.35 - io.ph * 0.9, r.p.z); const s2 = on ? Math.sin(io.ph * Math.PI) : 0; SC.setScalar(Math.max(0.0001, s2)); M4.compose(P, Q, s2 > 0.01 ? SC : ZERO); ionMesh.setMatrixAt(i, M4); });
    ionMesh.instanceMatrix.needsUpdate = true; ionMesh.material.color.set(S.inhibitory ? 0x9fe870 : 0x6fd0ff);
    trMesh.visible = S.removal === 'reuptake'; enzMesh.visible = S.removal === 'enzyme';
    // travelling membrane activity
    setFront(preMat, S.preFront, 0.08); setFront(postMat, S.postFront, 0.07);
  }
  function setFront(mat, f, w) { const u = mat.userData.impulse; u.uFront.value[0] = f == null ? -9 : f; u.uWidth.value = w; }

  const env = {
    group, fog, background: 0x06081a, minDistance: 1.2, maxDistance: 30, near: 0.05, far: 300,
    legend: [
      { label: 'Neurotransmitter molecules (symbolic; each dot stands for many)', color: PAL.transmitter },
      { label: 'Receptor proteins: purple, turning pink when activated', color: PAL.receptor },
      { label: 'Gold band: electrical impulse (change across the membrane)', color: PAL.impulse },
      { label: 'Synaptic vesicle', color: PAL.vesicle },
      { label: 'Calcium ions (advanced view)', color: 0xff9a3c }
    ],
    legendNote: 'Slowed about 20 000×: real transmission across a synapse takes roughly half a millisecond. The cleft (about 20–40 nm) is drawn slightly wider so you can see into it.',
    views: {
      overview: { pos: [2.2, 1.4, 13.5], target: [0, 0.4, 0], fov: 45 },
      terminal: { pos: [1.6, 3.6, 8.5], target: [0, 2.4, 0], fov: 45 },
      cleft: { pos: [1.9, 0.35, 5.2], target: [0.2, 0, 0], fov: 42 },
      receptors: { pos: [2.0, 0.12, 3.3], target: [0, -0.2, 0], fov: 42 },
      post: { pos: [2.6, -2.8, 11], target: [0, -2.6, 0], fov: 45 },
      removal: { pos: [-4.6, 1.2, 4.6], target: [-2.2, 0, 0.8], fov: 44 }
    },
    anchors: anchors({ axon: [0.8, 7.6, 0.3], terminal: [2.9, 3.0, 0.9], vesicle: [dockSpots[0].x, dockSpots[0].y + 0.1, dockSpots[0].z], reserve: [-0.9, 2.2, 0.6], mitochondrion: [-1.2, 4.3, -0.4],
      preMembrane: [1.6, Y_PRE + 0.05, 1.1], cleft: [2.6, 0, 1.25], postMembrane: [1.8, Y_POST - 0.1, 1.2], receptor: [receptors[0].site.x, receptors[0].site.y, receptors[0].site.z],
      postNeurone: [1.45, -5.5, 0.4], transporter: [transporters[2].p.x, transporters[2].p.y + 0.1, transporters[2].p.z], enzyme: [enzymes[2].p.x, enzymes[2].p.y + 0.1, enzymes[2].p.z], calcium: [caCh[0].x, caCh[0].y + 0.2, caCh[0].z] }),
    update(dt, elapsed) {
      if (S.playing && dt > 0) {
        let d = dt * S.speed;
        if (S.stopAt != null && S.T + d >= S.stopAt) { d = Math.max(0, S.stopAt - S.T); S.playing = false; S.stopAt = null; }
        // sub-step for stable diffusion
        const n = Math.ceil(d / 0.02); for (let i = 0; i < n; i++) advance(d / n);
      }
      render(elapsed);
    },
    setOption(k, v) {
      if (k === 'playing') S.playing = !!v;
      else if (k === 'speed') S.speed = +v;
      else if (k === 'loop') S.loop = !!v;
      else if (k === 'advanced') S.advanced = !!v;
      else if (k === 'removal') S.removal = v;
      else if (k === 'inhibitory') S.inhibitory = !!v;
      else if (k === 'replay') { reset(); S.playing = true; S.stopAt = null; }
      else if (k === 'step') { // run to the start of the next phase, then pause
        const cur = phaseAt(S.T); const next = PHASES[Math.min(PHASES.length - 1, cur + 1)];
        if (cur >= PHASES.length - 2) { reset(); S.stopAt = PHASES[1].t; } else S.stopAt = next.t + 0.001;
        S.playing = true;
      }
      else if (k === 'seek') { reset(); const target = +v; const n = Math.ceil(target / 0.02); for (let i = 0; i < n; i++) advance(target / n); S.playing = false; }
    },
    getState() {
      const k = phaseAt(S.T); const count = st => nts.filter(n => n.state === st).length;
      return { T: +S.T.toFixed(2), phase: k, phaseId: PHASES[k].id, phaseName: PHASES[k].name, playing: S.playing, speed: S.speed,
        inVesicles: count('vesicle'), inCleft: count('cleft'), bound: count('bound'), beingRemoved: count('reuptake') + count('toEnzyme'), removed: count('stored') + count('broken'),
        receptorsActive: receptors.filter(r => r.act > 0.5).length, receptors: receptors.length, preImpulse: S.preFront != null, postImpulse: S.postFront != null, postStim: +S.postStim.toFixed(2),
        advanced: S.advanced, removal: S.removal, inhibitory: S.inhibitory,
        // safety checks used by tests: free molecules must stay between the two membranes and inside the cleft's radius
        cleftOk: nts.filter(n => n.state === 'cleft').every(n => n.p.y <= Y_PRE - 0.05 && n.p.y >= Y_POST + 0.2 && Math.hypot(n.p.x, n.p.z) <= 3.01) };
    },
    dispose() { }
  };
  return env;
}

function mergeGeo(list) {
  // small local merge (positions + normals) to avoid importing addons here
  let n = 0, idx = 0; for (const g of list) { n += g.attributes.position.count; idx += g.index.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), ind = []; let o = 0;
  for (const g of list) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); for (const i of g.index.array) ind.push(i + o); o += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ind); return g;
}
