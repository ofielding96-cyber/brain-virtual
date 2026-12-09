/**
 * The electrical highway (tissue/cell scale): a sensory, a relay and a motor neurone in series, with synapses between
 * them, from a receptor (left) to an effector — skeletal muscle fibres (right).
 * The impulse is a travelling change across the membrane (gold band, impulseMat) — never a ball or "electrons".
 * Myelin sheath segments (Schwann cells) with gaps (nodes) insulate the long axons; the advanced view explains
 * that the impulse "jumps" between nodes and travels faster. Direction is always receptor → CNS → effector.
 * Options: playing, speed, myelin (bool), focus ('all'|'sensory'|'relay'|'motor'), replay.
 */
import { THREE, V, PAL, bioMat, membraneMat, impulseMat, Pathway, curve, blobGeo, striationTexture, backdrop, lightRig, anchors, labelSprite, rng, setOpacity, clamp, arrow } from './common.js';

export function buildNeurones({ quality = 'high' } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group(); const R = rng(23);
  backdrop(group, '#1b1f56', '#05060f');
  lightRig(group, { sky: 0xf0eeff, ground: 0x2a2040, keyPos: [6, 14, 16] });
  const fog = new THREE.FogExp2(0x070818, 0.006);
  const S = { T: 0, playing: true, speed: 1, myelin: true, focus: 'all' };

  const wig = (x0, x1, y, n, amp, seed) => { const pts = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; pts.push(V(x, y + Math.sin(i * 1.3 + seed) * amp, Math.cos(i * 0.9 + seed) * amp * 0.7)); } return pts; };
  const neur = {};
  const allSegs = [];
  function branch(parent, from, dir, len, r, depth, mat) {
    if (depth > (low ? 2 : 3) || len < 0.25) return;
    const to = from.clone().add(dir.clone().multiplyScalar(len));
    const mid = from.clone().lerp(to, 0.5).add(V((R() - 0.5) * 0.3, (R() - 0.5) * 0.3, (R() - 0.5) * 0.3));
    parent.add(new THREE.Mesh(new THREE.TubeGeometry(curve([from, mid, to]), 8, r, 6, false), mat));
    for (let k = 0; k < 2; k++) { const d2 = dir.clone().applyAxisAngle(V(0, 0, 1), (k ? 1 : -1) * (0.35 + R() * 0.35)).applyAxisAngle(V(1, 0, 0), (R() - 0.5) * 0.8).normalize(); branch(parent, to, d2, len * 0.66, r * 0.68, depth + 1, mat); }
  }
  function cellBody(parent, pos, r, color, nucleus = true) {
    const b = new THREE.Mesh(blobGeo(r, { seg: 32, amp: 0.08, seed: pos.x }), membraneMat(color, 0.6, 0.45, { roughness: 0.5 }));
    b.position.copy(pos); parent.add(b);
    if (nucleus) { const n = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 20, 14), bioMat({ color: 0x6a4a9a, roughness: 0.5 })); n.position.copy(pos); parent.add(n); const nl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.14, 12, 8), bioMat({ color: 0x3a2060 })); nl.position.copy(pos).add(V(r * 0.1, r * 0.08, r * 0.2)); parent.add(nl); }
    return b;
  }
  function myelin(parent, crv, u0, u1, r) {
    const L = crv.getLength() * (u1 - u0); const segLen = 1.15, gap = 0.18, n = Math.floor(L / (segLen + gap));
    // each Schwann-cell segment is a sleeve WRAPPED AROUND the continuous axon (rounded ends, a cut-away slot facing
    // the viewer shows the axon running through it); the axon is exposed only at the nodes between segments
    const prof = []; for (let j = 0; j <= 24; j++) { const t = j / 24, e = Math.abs(2 * t - 1); prof.push(new THREE.Vector2(e > 0.8 ? Math.max(0.2 * r, r * Math.sqrt(Math.max(0, 1 - ((e - 0.8) / 0.2) ** 2))) : r, -segLen / 2 + segLen * t)); }
    const geo = new THREE.LatheGeometry(prof, 28, Math.PI * 0.3, Math.PI * 1.4);
    const mat = bioMat({ color: PAL.myelin, roughness: 0.45, rim: 0xffffff, rimStrength: 0.25, side: THREE.DoubleSide });
    const m = new THREE.InstancedMesh(geo, mat, n); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = V();
    for (let i = 0; i < n; i++) { const u = u0 + ((i + 0.5) * (segLen + gap)) / crv.getLength(); const p = crv.getPointAt(Math.min(1, u)); crv.getTangentAt(Math.min(1, u), T); Q.setFromUnitVectors(V(0, 1, 0), T); M.compose(p, Q, V(1, 1, 1)); m.setMatrixAt(i, M); }
    m.userData.pick = 'myelin sheath (Schwann cells)'; parent.add(m); return { mesh: m, n };
  }
  const AXON = 0xb9c3dc; // pale blue-grey membrane so the gold impulse band stands out
  function terminals(parent, end, dir, color) {
    const g = new THREE.Group(); const mat = bioMat({ color, roughness: 0.5 });
    for (let k = 0; k < 4; k++) { const d = dir.clone().applyAxisAngle(V(0, 0, 1), (k - 1.5) * 0.35).applyAxisAngle(V(1, 0, 0), k * 1.3).normalize(); const to = end.clone().add(d.clone().multiplyScalar(0.9)); g.add(new THREE.Mesh(new THREE.TubeGeometry(curve([end, end.clone().lerp(to, 0.5).add(V(0, 0.05, 0)), to]), 8, 0.06, 6, false), mat)); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), mat); knob.position.copy(to); g.add(knob); }
    g.children.forEach(m => m.userData.pick = 'axon terminals (synaptic knobs)'); parent.add(g); return g;
  }

  /* ── sensory neurone: receptor endings → dendron → (cell body on a stalk) → axon → terminals */
  const sensG = new THREE.Group(); group.add(sensG);
  const sCrv = curve(wig(-30, -9.2, 0, 10, 0.25, 1));
  const sMat = impulseMat(AXON, { swell: 0.05, emissiveStrength: 0.75 });
  const sAx = new THREE.Mesh(new THREE.TubeGeometry(sCrv, 160, 0.16, 10, false), sMat); sAx.userData.pick = 'sensory neurone'; sensG.add(sAx);
  const recEnd = sCrv.getPointAt(0); const recMat = bioMat({ color: PAL.sensory, roughness: 0.5, emissive: PAL.sensory, emissiveIntensity: 0.2 });
  for (let k = 0; k < 5; k++) { const d = V(-1, (k - 2) * 0.45, (R() - 0.5) * 0.6).normalize(); branch(sensG, recEnd, d, 1.1, 0.07, 1, recMat); }
  sensG.children.slice(1).forEach(m => m.userData.pick = 'receptor endings (detect the stimulus)');
  const sBodyPos = sCrv.getPointAt(0.52).add(V(0, 1.6, 0));
  cellBody(sensG, sBodyPos, 0.75, PAL.sensory).userData.pick = 'cell body (sensory neurone)';
  sensG.add(new THREE.Mesh(new THREE.TubeGeometry(curve([sCrv.getPointAt(0.52), sCrv.getPointAt(0.52).add(V(0.1, 0.8, 0)), sBodyPos]), 8, 0.12, 8, false), bioMat({ color: PAL.neurone })));
  const sMy = myelin(sensG, sCrv, 0.04, 0.5, 0.3), sMy2 = myelin(sensG, sCrv, 0.55, 0.96, 0.3);
  terminals(sensG, sCrv.getPointAt(1), V(1, 0, 0), AXON);

  /* ── relay neurone (in the CNS): dendrites, cell body, short axon, terminals */
  const relG = new THREE.Group(); group.add(relG);
  const rBody = V(-6.6, 0, 0);
  const relDendMat = bioMat({ color: PAL.relay, roughness: 0.5 });
  for (let k = 0; k < 6; k++) { const a = Math.PI * 0.55 + k * 0.42; branch(relG, rBody, V(Math.cos(a), Math.sin(a), (R() - 0.5) * 0.5).normalize(), 1.2, 0.08, 1, relDendMat); }
  relG.children.forEach(m => m.userData.pick = 'dendrites (relay neurone)');
  cellBody(relG, rBody, 0.7, PAL.relay).userData.pick = 'cell body (relay neurone)';
  const rCrv = curve(wig(-6.0, 1.2, 0, 6, 0.18, 2));
  const rMat = impulseMat(0xc9bde6, { swell: 0.04, emissiveStrength: 0.75 });
  const rAx = new THREE.Mesh(new THREE.TubeGeometry(rCrv, 80, 0.11, 8, false), rMat); rAx.userData.pick = 'relay neurone (axon)'; relG.add(rAx);
  terminals(relG, rCrv.getPointAt(1), V(1, 0, 0), 0xdcc8f0);
  // short connection from the sensory terminals onto relay dendrites (synapse gap shown by the knobs)
  const rIn = impulseMat(0xc9bde6, { swell: 0.04, emissiveStrength: 0.75 }); const rInC = curve([V(-7.9, 0.0, 0), V(-7.4, 0, 0), rBody]);
  const rInM = new THREE.Mesh(new THREE.TubeGeometry(rInC, 16, 0.1, 8, false), rIn); relG.add(rInM);

  /* ── motor neurone: dendrites + cell body in the CNS, long myelinated axon → neuromuscular junctions on muscle fibres */
  const motG = new THREE.Group(); group.add(motG);
  const mBody = V(3.4, 0, 0);
  const motDendMat = bioMat({ color: PAL.motor, roughness: 0.5 });
  for (let k = 0; k < 7; k++) { const a = Math.PI * 0.5 + k * 0.38; branch(motG, mBody, V(Math.cos(a), Math.sin(a), (R() - 0.5) * 0.5).normalize(), 1.3, 0.09, 1, motDendMat); }
  motG.children.forEach(m => m.userData.pick = 'dendrites (motor neurone)');
  cellBody(motG, mBody, 0.95, PAL.motor).userData.pick = 'cell body (motor neurone)';
  const mCrv = curve(wig(4.2, 27, 0, 12, 0.25, 3));
  const mMat = impulseMat(AXON, { swell: 0.05, emissiveStrength: 0.75 });
  const mAx = new THREE.Mesh(new THREE.TubeGeometry(mCrv, 180, 0.17, 10, false), mMat); mAx.userData.pick = 'motor neurone (axon)'; motG.add(mAx);
  const mInC = curve([V(1.9, 0, 0), V(2.5, 0, 0), mBody]); const mIn = impulseMat(AXON, { swell: 0.04 }); motG.add(new THREE.Mesh(new THREE.TubeGeometry(mInC, 16, 0.1, 8, false), mIn));
  const mMy = myelin(motG, mCrv, 0.05, 0.92, 0.32);
  const mTerm = new THREE.Group(); { // motor end plates: branches that land on the surface of the top muscle fibre (neuromuscular junctions)
    const end = mCrv.getPointAt(1), tm = bioMat({ color: AXON, roughness: 0.5 });
    [[-0.6, 0.35], [0.5, -0.3], [1.6, 0.3], [2.7, -0.2]].forEach(([dx, dz]) => {
      const to = V(end.x + dx, -0.5 + 0.06, dz);
      mTerm.add(new THREE.Mesh(new THREE.TubeGeometry(curve([end, V((end.x + to.x) / 2, end.y - 0.15, dz * 0.6), to]), 10, 0.06, 6, false), tm));
      const plate = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 8), tm); plate.scale.set(1.3, 0.4, 1.1); plate.position.copy(to); mTerm.add(plate);
    });
    mTerm.children.forEach(m => m.userData.pick = 'axon terminals: neuromuscular junctions'); motG.add(mTerm);
  }
  // muscle fibres (effector)
  const strTex = striationTexture(14); strTex.repeat.set(10, 1);
  const fibMat = bioMat({ color: PAL.muscle, map: strTex, roughness: 0.55, rim: 0xffb0a0, rimStrength: 0.2 });
  const fibres = []; for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 9, 20), fibMat); f.rotation.z = Math.PI / 2; f.position.set(30, -1.05 - i * 1.15 + (i % 2) * 0.2, i === 0 ? 0 : (i % 2 ? -0.7 : 0.6)); f.userData.pick = 'muscle fibres (effector)'; group.add(f); fibres.push(f); }

  /* ── labels */
  const lab = (t, p) => { const s = labelSprite(t, { px: 0.03 }); s.position.copy(p); group.add(s); return s; };
  lab('Sensory neurone', V(-20, 3.6, 0)); lab('Relay neurone (in the CNS)', V(-5.5, 3.4, 0)); lab('Motor neurone', V(14, 3.2, 0)); lab('Effector: muscle', V(30, 1.2, 0)); lab('Receptor', V(-31.5, 2.0, 0));
  const dirArrow = lab('Direction of the impulse: receptor → sensory → relay → motor → effector', V(-2, -3.6, 0));
  // chevrons along every neurone, pointing the same way the gold impulse moves (always left → right, towards the effector)
  const chevG = new THREE.Group(); group.add(chevG);
  const chev = (crv, us, col, dy) => us.forEach(u => { const p = crv.getPointAt(u), t = crv.getTangentAt(u); const c = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.42, 12), new THREE.MeshBasicMaterial({ color: col })); c.position.copy(p).add(V(0, dy, 0)); c.quaternion.setFromUnitVectors(V(0, 1, 0), t); c.userData.pick = 'direction of the impulse'; c.userData.noOcclude = true; chevG.add(c); });
  chev(sCrv, [0.12, 0.3, 0.7, 0.88], PAL.sensory, 0.75); chev(rCrv, [0.3, 0.7], PAL.relay, 0.6); chev(mCrv, [0.12, 0.3, 0.5, 0.7, 0.88], PAL.motor, 0.75);
  const big = (a, b, col) => { const g = arrow(V(...a), V(...b), col, 0.06, 0.85); chevG.add(g); };
  big([-29, -2.6, 0], [-10, -2.6, 0], PAL.sensory); big([-7.6, -2.6, 0], [1, -2.6, 0], PAL.relay); big([3, -2.6, 0], [26, -2.6, 0], PAL.motor);

  /* ── impulse timeline: one continuous chain, with synaptic delays (and slower conduction without myelin) */
  const chain = new Pathway([{ mat: sMat, len: sCrv.getLength() }]); chain.setBand(1.6);
  const relP = new Pathway([{ mat: rIn, len: rInC.getLength() }, { mat: rMat, len: rCrv.getLength() }]); relP.setBand(1.2);
  const motP = new Pathway([{ mat: mIn, len: mInC.getLength() }, { mat: mMat, len: mCrv.getLength() }]); motP.setBand(1.6);
  const synMat = new THREE.MeshBasicMaterial({ color: PAL.transmitter, transparent: true, opacity: 0 });
  const syn = [V(-8.4, 0, 0), V(1.55, 0, 0), mCrv.getPointAt(1).add(V(0.6, -0.5, 0))].map(p => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), synMat.clone()); m.position.copy(p); group.add(m); return m; });
  function timeline() {
    const v = S.myelin ? 9 : 3; // world units per second (relative; myelinated faster)
    const t1 = sCrv.getLength() / v, t2 = t1 + 0.6, t3 = t2 + relP.total / v, t4 = t3 + 0.6, t5 = t4 + motP.total / v, t6 = t5 + 0.5;
    return { v, t1, t2, t3, t4, t5, t6, end: t6 + 2.5 };
  }
  let tl = timeline();
  let contract = 0;
  function render() {
    const T = S.T, { v, t1, t2, t3, t4, t5, t6 } = tl;
    chain.setFronts([T < t1 + 0.3 ? T * v : null]);
    relP.setFronts([T >= t2 && T < t3 + 0.3 ? (T - t2) * v : null]);
    motP.setFronts([T >= t4 && T < t5 + 0.3 ? (T - t4) * v : null]);
    [[t1, t2], [t3, t4], [t5, t6]].forEach(([a, b], i) => { syn[i].material.opacity = T >= a && T < b + 0.4 ? 0.55 * Math.sin(Math.PI * clamp((T - a) / (b - a + 0.4), 0, 1)) : 0; });
    contract = T >= t6 ? Math.sin(Math.PI * clamp((T - t6) / 2.2, 0, 1)) : 0;
    fibres.forEach(f => { f.scale.set(1 + contract * 0.12, 1 - contract * 0.1, 1 + contract * 0.12); });
    sMy.mesh.visible = sMy2.mesh.visible = mMy.mesh.visible = S.myelin;
  }
  function layout() {
    const f = S.focus; setOpacity(sensG, f === 'all' || f === 'sensory' ? 1 : 0.15); setOpacity(relG, f === 'all' || f === 'relay' ? 1 : 0.15); setOpacity(motG, f === 'all' || f === 'motor' ? 1 : 0.15);
    sMy.mesh.visible = sMy2.mesh.visible = mMy.mesh.visible = S.myelin;
  }
  layout(); render();
  const stageAt = T => T < tl.t1 ? 'sensory' : T < tl.t2 ? 'synapse 1' : T < tl.t3 ? 'relay' : T < tl.t4 ? 'synapse 2' : T < tl.t5 ? 'motor' : T < tl.t6 ? 'neuromuscular junction' : 'muscle contracts';
  const env = {
    group, fog, background: 0x070818, minDistance: 2, maxDistance: 90, near: 0.05, far: 400,
    legend: [
      { label: 'Gold band: the nervous impulse — an electrical change that travels along the membrane', color: PAL.impulse },
      { label: 'Myelin sheath: Schwann cells wrapped around the axon (cut away to show the axon inside)', color: PAL.myelin },
      { label: 'Arrows: direction of the impulse (receptor → effector)', color: PAL.motor },
      { label: 'Sensory neurone receptor endings', color: PAL.sensory },
      { label: 'Relay neurone', color: PAL.relay },
      { label: 'Motor neurone', color: PAL.motor }
    ],
    legendNote: 'Not to scale: a real sensory or motor neurone can be up to about 1 m long but only micrometres wide. Timing slowed greatly (impulses travel at roughly 1–100 m/s).',
    views: {
      overview: { pos: [0, 6, 52], target: [0, -0.5, 0], fov: 44 },
      sensory: { pos: [-20, 4, 18], target: [-20, 0.4, 0], fov: 44 },
      sensoryBody: { pos: [-17, 4.2, 9], target: [-18.6, 1.0, 0], fov: 42 },
      receptor: { pos: [-28, 2, 8], target: [-30.5, 0, 0], fov: 42 },
      relay: { pos: [-3, 2.5, 11], target: [-3, 0, 0], fov: 44 },
      motor: { pos: [8, 3, 12], target: [6, 0, 0], fov: 44 },
      myelin: { pos: [12, 2, 6], target: [12, 0, 0], fov: 40 },
      effector: { pos: [32, 1, 14], target: [29, -2.5, 0], fov: 44 }
    },
    anchors: anchors({ receptor: [-31.2, 0.6, 0], sensoryDendron: sCrv.getPointAt(0.3).add(V(0, 0.5, 0)), sensoryBody: sBodyPos.clone().add(V(0, 0.8, 0)), sensoryAxon: sCrv.getPointAt(0.78).add(V(0, 0.5, 0)), myelin: mCrv.getPointAt(0.35).add(V(0, 0.45, 0)), node: mCrv.getPointAt(0.41), synapse1: [-8.4, 0.6, 0],
      relayBody: rBody.clone().add(V(0, 0.8, 0)), relayDendrites: [-7.4, 1.6, 0], synapse2: [1.55, 0.6, 0], motorBody: mBody.clone().add(V(0, 1.1, 0)), motorDendrites: [2.6, 1.8, 0], motorAxon: mCrv.getPointAt(0.6).add(V(0, 0.5, 0)), terminals: mCrv.getPointAt(1).add(V(0.4, 0.4, 0)), effector: [30, -0.9, 0.6] }),
    update(dt) { if (S.playing && dt > 0) { S.T += dt * S.speed; if (S.T > tl.end) S.T = 0; } render(); },
    setOption(k, v) {
      if (k === 'myelin') { S.myelin = !!v; tl = timeline(); S.T = 0; } else if (k === 'focus') S.focus = v; else if (k === 'playing') S.playing = !!v; else if (k === 'speed') S.speed = +v; else if (k === 'replay') { S.T = 0; S.playing = true; }
      else if (k === 'seek') { S.T = +v; S.playing = false; }
      layout(); render();
    },
    getState() { return { T: +S.T.toFixed(2), stage: stageAt(S.T), myelin: S.myelin, focus: S.focus, playing: S.playing, muscleContracting: contract > 0.05, totalTime: +tl.t6.toFixed(2) }; },
    dispose() { }
  };
  return env;
}
