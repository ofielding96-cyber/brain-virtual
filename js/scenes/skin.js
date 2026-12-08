/**
 * Skin section for thermoregulation (tissue scale, CP8).
 * A block of skin: epidermis, dermis, subcutaneous fat and skeletal muscle below.
 *  • Arterioles supplying the surface capillaries WIDEN (vasodilation) or NARROW (vasoconstriction): their ring of smooth
 *    muscle relaxes or contracts. The vessels never move up or down — only their diameter changes, which changes how much
 *    blood flows close to the surface (and so how much heat energy is transferred to the surroundings).
 *  • Sweat glands secrete sweat onto the surface; EVAPORATION of the water transfers heat energy away from the skin.
 *  • Shivering: skeletal muscles contract rapidly; respiration in the muscle cells releases heat (small, slow movement — no flashing).
 *  • Thermoreceptors in the skin send impulses along a sensory neurone towards the thermoregulatory centre (brain).
 * Options (all 0–1 unless stated): dilation (0 = constricted, 0.5 = normal, 1 = dilated), sweat, shiver,
 *   preset ('hot'|'normal'|'cold'), skinTemp / coreTemp (°C, read-outs only), shunt (bool, show shunt vessel label), playing.
 */
import { THREE, V, PAL, bioMat, impulseMat, Pathway, curve, redBloodCellGeo, striationTexture, backdrop, lightRig, anchors, labelSprite, arrow, rng, approach, clamp } from './common.js';

export function buildSkin({ quality = 'high' } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group(); const R = rng(41);
  backdrop(group, '#1d2156', '#05060f');
  lightRig(group, { sky: 0xf6f0ff, ground: 0x2a2040, keyPos: [5, 14, 12] });
  const fog = new THREE.FogExp2(0x070818, 0.008);
  const S = { playing: true, dilation: 0.5, sweat: 0.1, shiver: 0, preset: 'normal', skinTemp: 33, coreTemp: 37.0, shunt: true, labels: true };
  const cur = { dil: 0.5, sweat: 0.1, shiver: 0 };
  const W = 16, D = 6, x0 = -W / 2;

  /* ── layers (front half cut away so structures inside are visible) */
  const ZF = -0.45, ZB = -4.5; // cut face and back of the block
  const box = (w, h, d, y, color, op = 1, z = (ZF + ZB) / 2) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bioMat({ color, roughness: 0.7, opacity: op, mottle: 0.3 })); m.position.set(0, y, z); group.add(m); return m; };
  const epi = box(W, 0.7, ZF - ZB, -0.35, PAL.epidermis); epi.userData.pick = 'epidermis';
  const horn = box(W, 0.12, ZF - ZB, 0.04, 0xdcae8c); horn.userData.pick = 'epidermis (outer layer of dead cells)';
  const derm = box(W, 4.3, ZF - ZB, -2.85, PAL.dermis); derm.userData.pick = 'dermis';
  const fat = box(W, 2.4, ZF - ZB, -6.2, PAL.fat); fat.userData.pick = 'fat layer (insulation)';
  // the cut face behind the structures: slightly darker so the 3D structures stand out
  const musStrip = striationTexture(10); musStrip.repeat.set(6, 1);
  const muscle = new THREE.Group(); group.add(muscle);
  for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, W - 0.4, 18), bioMat({ color: PAL.muscle, map: musStrip, roughness: 0.6 })); f.rotation.z = Math.PI / 2; f.position.set(0, -7.85 - (i % 2) * 0.8, -3.6 + i * 0.85); f.userData.pick = 'skeletal muscle (shivers when cold)'; muscle.add(f); }

  /* ── blood supply: deep artery & vein, arteriole (diameter changes), surface capillary loop, shunt vessel */
  const art = bioMat({ color: PAL.artery, roughness: 0.45 }), vein = bioMat({ color: PAL.vein, roughness: 0.45 });
  const cyl = (a, b, r, mat, seg = 18) => { const d = b.clone().sub(a), L = d.length(); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg, 1), mat); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); group.add(m); return m; };
  const zV = -0.2, zA = -0.35, zW = 0.12; // structures sit on the cut face; artery slightly behind, venous side slightly in front
  const AX = -5.2, VX = -1.6, yArt = -5.5, yVein = -6.35, yShunt = -4.7, yCap = -1.75;
  cyl(V(x0, yArt, zA), V(-x0, yArt, zA), 0.34, art).userData.pick = 'artery (deep)';
  cyl(V(x0, yVein, zW), V(-x0, yVein, zW), 0.4, vein).userData.pick = 'vein (deep)';
  cyl(V(AX, yArt, zA), V(AX, yShunt, zV), 0.2, art).userData.pick = 'arteriole';
  // the arteriole that supplies the surface capillaries: radius scaled in x/z only (no movement)
  const arteriole = cyl(V(AX, yShunt, zV), V(AX, yCap, zV), 0.2, art); arteriole.userData.pick = 'arteriole supplying the skin capillaries (diameter changes)';
  const ringGeo = new THREE.TorusGeometry(0.21, 0.05, 6, 20); ringGeo.rotateX(Math.PI / 2);
  const ringMat = bioMat({ color: 0xe08a86, roughness: 0.55 });
  const rings = new THREE.InstancedMesh(ringGeo, ringMat, 9); rings.userData.pick = 'ring of smooth muscle in the arteriole wall'; group.add(rings);
  const capMat = bioMat({ color: 0xd04a52, roughness: 0.45 });
  const capCrv = curve([V(AX, yCap, zV), V(AX + 0.6, yCap + 0.4, zV), V((AX + VX) / 2, yCap + 0.55, zV + 0.1), V(VX - 0.6, yCap + 0.4, zW), V(VX, yCap, zW)]);
  const cap = new THREE.Mesh(new THREE.TubeGeometry(capCrv, 40, 0.11, 10, false), capMat); cap.userData.pick = 'capillaries near the skin surface'; group.add(cap);
  const venule = cyl(V(VX, yCap, zW), V(VX, yVein, zW), 0.17, vein); venule.userData.pick = 'venule';
  const shunt = cyl(V(AX, yShunt, zV), V(VX, yShunt, zW), 0.13, bioMat({ color: 0xb8384a, roughness: 0.5 })); shunt.userData.pick = 'shunt vessel (deep — carries blood past the surface capillaries)';
  const shuntDown = cyl(V(VX, yShunt, zV), V(VX, yShunt - 0.01, zV), 0.13, vein); shuntDown.visible = false;

  // red blood cells: surface route vs shunt route; the share using the surface route follows the arteriole diameter
  const rbcGeo = new THREE.SphereGeometry(0.1, 10, 6); rbcGeo.scale(1, 0.45, 1); // red cells are tiny at this scale: low-poly discs
  const routeSurface = curve([V(AX - 2.6, yArt, zA), V(AX, yArt, zA), V(AX, yShunt, zV), V(AX, yCap, zV), V(AX + 0.6, yCap + 0.4, zV), V((AX + VX) / 2, yCap + 0.55, zV + 0.1), V(VX - 0.6, yCap + 0.4, zW), V(VX, yCap, zW), V(VX, yVein + 0.2, zW), V(VX + 2.6, yVein, zW)]);
  const routeShunt = curve([V(AX - 2.6, yArt, zA), V(AX, yArt, zA), V(AX, yShunt, zV), V((AX + VX) / 2, yShunt, zV), V(VX, yShunt, zW), V(VX, yVein + 0.2, zW), V(VX + 2.6, yVein, zW)]);
  const N = low ? 50 : 90;
  const cells = new THREE.InstancedMesh(rbcGeo, bioMat({ color: PAL.blood, roughness: 0.4 }), N); cells.userData.pick = 'red blood cells'; cells.frustumCulled = false; group.add(cells);
  const cellData = Array.from({ length: N }, (_, i) => ({ u: R(), k: i / N, spin: new THREE.Euler(R() * 6, R() * 6, 0), off: V((R() - 0.5) * 0.1, (R() - 0.5) * 0.1, (R() - 0.5) * 0.1) }));
  const LS = routeSurface.getLength(), LH = routeShunt.getLength();

  /* ── heat transfer arrows above the capillary loop (size and opacity follow surface blood flow) */
  const heat = new THREE.Group(); group.add(heat);
  const heatArrows = [-4.6, -3.4, -2.2].map((x, i) => { const a = arrow(V(x, 0.3, -1.4), V(x + 0.2, 2.2, -1.4), 0xff9a4a, 0.06, 0.9); a.userData.pick = 'heat energy transferred from the skin to the surroundings'; heat.add(a); a.traverse(m => { if (m.material) { m.material.transparent = true; m.material.depthWrite = false; } }); return a; });

  /* ── sweat gland: coiled secretory part in the dermis, duct to a pore at the surface */
  const SX = 2.6;
  const coil = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * Math.PI * 7; coil.push(V(SX + Math.cos(a) * 0.45, -4.6 + t * 0.9, zV + Math.sin(a) * 0.45)); }
  coil.push(V(SX, -3.4, zV)); coil.push(V(SX + 0.15, -2.0, zV)); coil.push(V(SX - 0.1, -0.7, zV - 0.2)); coil.push(V(SX, 0.1, -0.9));
  const glandCrv = curve(coil);
  const gland = new THREE.Mesh(new THREE.TubeGeometry(glandCrv, low ? 140 : 240, 0.13, 10, false), bioMat({ color: 0xe8d8c8, roughness: 0.5, opacity: 0.5 })); gland.userData.pick = 'sweat gland and duct'; group.add(gland);
  const sweatInDuct = new THREE.Mesh(new THREE.TubeGeometry(curve([V(SX, -3.4, zV), V(SX + 0.15, -2.0, zV), V(SX - 0.1, -0.7, zV - 0.2), V(SX, 0.1, -0.9)]), 30, 0.07, 8, false), new THREE.MeshStandardMaterial({ color: 0x6fc4f4, emissive: 0x2a7ab0, emissiveIntensity: 0.4, transparent: true, opacity: 0.0, roughness: 0.1 }));
  group.add(sweatInDuct);
  const pore = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 16), bioMat({ color: 0xa8785a })); pore.rotation.x = Math.PI / 2; pore.position.set(SX, 0.11, -0.9); group.add(pore);
  const dropMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.05, transparent: true, opacity: 0.8 });
  const drops = [[SX, -0.9], [SX + 0.9, -1.6], [SX - 0.8, -2.2], [SX + 1.7, -2.9], [SX - 1.6, -1.3], [SX + 0.4, -3.3]].map(([x, z], i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 10), dropMat); d.scale.set(1, 0.5, 1); d.position.set(x, 0.12, z); d.userData.pick = 'sweat on the skin surface'; d.userData.k = i / 6; group.add(d); return d; });
  // evaporating water: slow rising, fading wisps
  const vapGeo = new THREE.SphereGeometry(0.08, 8, 6); const vapMat = new THREE.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.55, depthWrite: false });
  const NV = low ? 14 : 26; const vap = new THREE.InstancedMesh(vapGeo, vapMat, NV); vap.frustumCulled = false; vap.userData.pick = 'water evaporating from sweat'; group.add(vap);
  const vapData = Array.from({ length: NV }, (_, i) => ({ t: R(), x: SX + (R() - 0.5) * 3.6, z: -0.8 - R() * 3.2, k: i / NV }));

  /* ── thermoreceptor: free nerve ending in the dermis → sensory neurone (impulses towards the brain) */
  const TX = 5.6;
  const nCrv = curve([V(TX, -1.25, zV), V(TX + 0.2, -2.4, zV), V(TX + 0.6, -4.2, zV), V(TX + 1.2, -5.2, zV), V(-x0, -5.4, zV)]);
  const nMat = impulseMat(0xb9c3dc, { swell: 0.03, width: 0.07, emissiveStrength: 0.8 });
  const nerve = new THREE.Mesh(new THREE.TubeGeometry(nCrv, 60, 0.08, 8, false), nMat); nerve.userData.pick = 'sensory neurone from the thermoreceptor'; group.add(nerve);
  const endMat = bioMat({ color: PAL.sensory, emissive: PAL.sensory, emissiveIntensity: 0.25 });
  for (let k = 0; k < 6; k++) { const a = k * 1.05; const to = V(TX + Math.cos(a) * 0.55, -1.0 + Math.abs(Math.sin(a)) * 0.12 + 0.02 * k, zV + Math.sin(a) * 0.3); const e = new THREE.Mesh(new THREE.TubeGeometry(curve([V(TX, -1.25, zV), V(TX, -1.2, zV).lerp(to, 0.5).add(V(0, 0.1, 0)), to]), 6, 0.035, 5, false), endMat); e.userData.pick = 'thermoreceptor (free nerve ending)'; group.add(e); }
  const nPath = new Pathway([{ mat: nMat, len: nCrv.getLength() }]);

  /* ── labels */
  const lab = (t, p) => { const s = labelSprite(t, { px: 0.028 }); s.position.copy(p); group.add(s); return s; };
  const labels = [
    lab('Epidermis', V(-7.2, 0.7, 1.6)), lab('Dermis', V(-7.4, -2.2, 0.3)), lab('Fat', V(-7.6, -6.1, 0.3)), lab('Skeletal muscle', V(-6.2, -8.9, 1.4)),
    lab('Arteriole', V(AX - 1.3, -3.2, zV + 0.4)), lab('Capillaries', V((AX + VX) / 2, -0.25, zV + 1.0)), lab('Sweat gland', V(SX + 1.4, -4.4, zV + 0.5)), lab('Thermoreceptor', V(TX + 0.4, -0.2, zV + 1.1)),
    lab('To the thermoregulatory centre →', V(TX + 0.8, -4.7, zV + 0.6))
  ];
  const shuntLabel = lab('Shunt vessel', V((AX + VX) / 2, yShunt - 0.45, zV + 0.4));

  /* ── animation */
  let T = 0;
  const M4 = new THREE.Matrix4(), P = V(), Q = new THREE.Quaternion(), Sc = V(1, 1, 1), up = V(0, 1, 0);
  function apply(dt) {
    cur.dil = approach(cur.dil, S.dilation, dt, 1.6); cur.sweat = approach(cur.sweat, S.sweat, dt, 1.2); cur.shiver = approach(cur.shiver, S.shiver, dt, 2);
    // arteriole diameter: 0.45× (constricted) … 1.6× (dilated); x/z scale only — position never changes
    const k = 0.45 + cur.dil * 1.15; arteriole.scale.set(k, 1, k);
    const d = new THREE.Object3D(); for (let i = 0; i < 9; i++) { d.position.set(AX, yShunt + 0.25 + i * (yCap - yShunt - 0.5) / 8, zV); d.scale.set(k, 1, k); d.updateMatrix(); rings.setMatrixAt(i, d.matrix); } rings.instanceMatrix.needsUpdate = true;
    ringMat.color.set(cur.dil < 0.4 ? 0xc85a5a : 0xe8a0a0); // contracted rings shown darker AND thicker-walled vessel is narrower (shape, not colour only)
    capMat.color.setHSL(0.99, 0.62, 0.36 + cur.dil * 0.14);
    const surfShare = clamp(0.1 + cur.dil * 0.85, 0.05, 0.95);
    // red blood cells
    const flowSpeed = 0.11;
    for (let i = 0; i < N; i++) {
      const c = cellData[i]; const surf = c.k < surfShare; const crv = surf ? routeSurface : routeShunt, L = surf ? LS : LH;
      c.u = (c.u + dt * flowSpeed * (12 / L) * (S.playing ? 1 : 0)) % 1;
      crv.getPointAt(c.u, P); P.add(c.off); c.spin.x += dt * 0.8; Q.setFromEuler(c.spin);
      const edge = Math.min(1, c.u * 14, (1 - c.u) * 14); Sc.setScalar(Math.max(0.001, edge)); M4.compose(P, Q, Sc); cells.setMatrixAt(i, M4);
    }
    cells.instanceMatrix.needsUpdate = true;
    // heat arrows
    const h = clamp((cur.dil - 0.15) / 0.85, 0, 1);
    heatArrows.forEach((a, i) => { a.scale.setScalar(0.35 + h * 0.75); a.traverse(m => { if (m.material) m.material.opacity = 0.15 + h * 0.75; }); a.visible = h > 0.03 || i === 1; });
    // sweat
    sweatInDuct.material.opacity = clamp(cur.sweat * 1.4, 0, 0.85);
    drops.forEach(dr => { const on = clamp((cur.sweat - dr.userData.k * 0.8) * 3, 0, 1); dr.visible = on > 0.02; dr.scale.set(on, on * 0.5, on); });
    for (let i = 0; i < NV; i++) {
      const v = vapData[i]; if (S.playing) v.t = (v.t + dt * 0.18) % 1;
      const on = v.k < cur.sweat ? 1 : 0; const s = on * (0.6 + v.t * 0.9) * Math.sin(Math.PI * v.t);
      P.set(v.x + Math.sin(v.t * 5 + i) * 0.15, 0.2 + v.t * 2.6, v.z); Sc.setScalar(Math.max(0.001, s)); M4.compose(P, Q.identity(), Sc); vap.setMatrixAt(i, M4);
    }
    vap.instanceMatrix.needsUpdate = true;
    // shivering: small, gentle oscillation (amplitude ≤ 0.04 world units; frequency 6 Hz rendered at a calm 2 Hz equivalent)
    muscle.children.forEach((f, i) => { const a = cur.shiver * 0.035 * Math.sin(T * 12 + i * 1.7); f.position.x = a; f.scale.set(1 + cur.shiver * 0.04 * Math.abs(Math.sin(T * 12 + i)), 1, 1 + cur.shiver * 0.04 * Math.abs(Math.sin(T * 12 + i))); });
    // impulses from the thermoreceptor: frequency rises with the difference from the normal skin temperature
    const rate = 0.25 + Math.min(1.2, Math.abs(S.skinTemp - 33) * 0.12);
    const L = nPath.total, sp = 3.2, gap = L / sp / rate;
    const fronts = []; for (let k = 0; k < 3; k++) { const tt = (T + k * gap) % (gap * 3); const s = tt * sp; if (s < L + 0.3) fronts.push(s); } nPath.setFronts(fronts);
    shuntLabel.visible = S.shunt && S.labels; shunt.visible = true;
  }
  apply(0);

  function preset(p) {
    S.preset = p;
    if (p === 'hot') Object.assign(S, { dilation: 1, sweat: 1, shiver: 0, skinTemp: 35.5 });
    else if (p === 'cold') Object.assign(S, { dilation: 0, sweat: 0, shiver: 0.9, skinTemp: 28 });
    else Object.assign(S, { dilation: 0.5, sweat: 0.1, shiver: 0, skinTemp: 33 });
  }
  const words = () => ({
    vessels: cur.dil > 0.65 ? 'vasodilation — arterioles widen, more blood flows through the surface capillaries' : cur.dil < 0.35 ? 'vasoconstriction — arterioles narrow, less blood flows through the surface capillaries' : 'normal arteriole diameter',
    sweating: cur.sweat > 0.5 ? 'more sweat — evaporation transfers heat energy from the skin' : cur.sweat > 0.15 ? 'some sweat' : 'little or no sweat',
    shivering: cur.shiver > 0.3 ? 'shivering — muscles contract rapidly; respiration releases heat' : 'no shivering',
    heatLoss: cur.dil > 0.65 || cur.sweat > 0.5 ? 'increased' : cur.dil < 0.35 ? 'reduced' : 'normal'
  });

  const env = {
    group, fog, background: 0x070818, minDistance: 2, maxDistance: 60, near: 0.05, far: 300,
    legend: [
      { label: 'Arteriole: its diameter changes — it does not move', color: PAL.artery },
      { label: 'Vein / venule', color: PAL.vein },
      { label: 'Orange arrows: heat energy transferred to the surroundings', color: 0xff9a4a },
      { label: 'Pale blue: sweat (water evaporates from it)', color: 0xbfe6ff },
      { label: 'Gold band: nerve impulse from a thermoreceptor', color: PAL.impulse }
    ],
    legendNote: 'Simplified section about 1 mm deep; structures enlarged for clarity. Vessel changes are in diameter only — skin capillaries do not move towards or away from the surface.',
    views: {
      overview: { pos: [3, 3.5, 19], target: [0, -3.4, 0], fov: 46 },
      vessels: { pos: [-3.4, -1.6, 9], target: [-3.4, -3.2, 0], fov: 46 },
      arteriole: { pos: [-4.2, -2.6, 5.2], target: [-5.2, -3.0, 0], fov: 42 },
      surface: { pos: [-1, 3.6, 8], target: [-1, 0.2, 0], fov: 44 },
      sweat: { pos: [3.6, -0.8, 8], target: [2.6, -1.8, 0], fov: 46 },
      receptor: { pos: [6.4, -1.2, 5.5], target: [5.8, -1.6, 0], fov: 44 },
      muscle: { pos: [0, -6.2, 10], target: [0, -7.8, 0], fov: 44 }
    },
    anchors: anchors({ epidermis: [-6, -0.2, 1.5], dermis: [-6.5, -2.5, 0.4], fat: [-6.5, -6, 0.4], muscle: [-3, -7.9, 1.4], arteriole: [AX, -3.0, zV + 0.4], rings: [AX, -2.2, zV + 0.4], capillaries: [(AX + VX) / 2, yCap + 0.6, zV + 0.2], shunt: [(AX + VX) / 2, yShunt, zV + 0.3], artery: [-2, yArt, zV + 0.4], vein: [1, yVein, zW + 0.4],
      sweatGland: [SX, -4.2, zV + 0.5], sweatDuct: [SX, -1.8, zV + 0.2], sweat: [SX + 0.9, 0.3, 0.9], evaporation: [SX, 1.6, 0], heat: [-3.4, 1.4, 0.3], thermoreceptor: [TX, -0.9, zV + 0.3], sensoryNerve: [TX + 0.6, -4.1, zV + 0.2] }),
    update(dt, elapsed) { if (S.playing) T += dt; apply(dt); },
    setOption(k, v) {
      if (k === 'preset') preset(v);
      else if (k === 'dilation' || k === 'sweat' || k === 'shiver') { S[k] = clamp(+v, 0, 1); S.preset = 'custom'; }
      else if (k === 'skinTemp' || k === 'coreTemp') S[k] = +v;
      else if (k === 'playing') S.playing = !!v;
      else if (k === 'shunt') S.shunt = !!v;
      else if (k === 'labels') { S.labels = !!v; labels.forEach(l => l.visible = S.labels); }
      else if (k === 'settle') { cur.dil = S.dilation; cur.sweat = S.sweat; cur.shiver = S.shiver; }
      apply(0);
    },
    getState() { return { preset: S.preset, dilation: +cur.dil.toFixed(2), sweat: +cur.sweat.toFixed(2), shiver: +cur.shiver.toFixed(2), arterioleDiameterRel: +(0.45 + cur.dil * 1.15).toFixed(2), skinTemp: S.skinTemp, coreTemp: S.coreTemp, ...words() }; },
    dispose() { }
  };
  return env;
}
