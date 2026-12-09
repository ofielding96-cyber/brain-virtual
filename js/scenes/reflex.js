/**
 * FLAGSHIP — The withdrawal reflex: hand on a hot surface → receptor → sensory neurone → dorsal root (ganglion)
 * → synapse → relay neurone in the grey matter → synapse → motor neurone → ventral root → effector (biceps) contracts.
 *
 * The spinal cord section is drawn enlarged (about 8× relative to the arm) so the grey and white matter are visible.
 * World units are arbitrary; time is slowed (a real reflex takes a few tens of milliseconds).
 * Nervous impulses are shown only as a travelling change in the membrane (gold band) — never as an object or electrons.
 * The muscle visibly shortens and thickens; the forearm rotation follows from that contraction (muscles pull, never push).
 * A second branch carries impulses up the cord to the brain: awareness of pain arrives AFTER the hand has started to move.
 *
 * Options: mode ('reflex' | 'conscious'), cut ('none' | 'sensory' | 'relay' | 'motor'), stimulus ('heat' | 'none'),
 * playing, speed, replay, step, seek.
 */
import { THREE, V, PAL, bioMat, membraneMat, impulseMat, Pathway, varTubeGeo, curve, striationTexture, backdrop, lightRig, anchors, labelSprite, rng, clamp, smooth, approach } from './common.js';

const C = 1.4; // cord scale
// timeline (scene seconds) for the two routes; each entry: [id, start, name]
const ROUTES = {
  reflex: { detect: 0.6, sensory: [0.9, 3.4], syn1: [3.4, 3.8], relay: [3.8, 4.4], syn2: [4.4, 4.8], motor: [4.8, 6.8], nmj: [6.8, 7.05], contract: 7.05, asc: [3.8, 6.6], aware: 7.6, end: 11 },
  conscious: { detect: 0.6, sensory: [0.9, 3.4], syn1: [3.4, 3.8], asc: [3.8, 6.6], brain: [6.6, 8.4], desc: [8.4, 11.2], syn2: [11.2, 11.6], motor: [11.6, 13.6], nmj: [13.6, 13.85], contract: 13.85, aware: 7.6, end: 17.5 }
};
export const REFLEX_STAGES = {
  rest: 'Hand resting on a hot surface',
  detect: 'Stimulus: receptors in the skin detect the heat',
  sensory: 'Impulse travels along the sensory neurone (through the dorsal root) to the spinal cord',
  syn1: 'Synapse in the spinal cord: chemical transmission to the relay neurone',
  relay: 'Impulse travels along the relay neurone in the grey matter',
  syn2: 'Synapse: chemical transmission to the motor neurone',
  motor: 'Impulse travels along the motor neurone, out through the ventral root',
  nmj: 'Motor neurone stimulates the muscle (effector)',
  contract: 'Response: the biceps contracts and pulls the forearm — the hand moves away',
  brain: 'Conscious route: the brain processes the information and decides',
  desc: 'Conscious route: impulse travels down the spinal cord from the brain',
  blocked: 'The pathway is interrupted: impulses cannot pass the damaged point, so there is no response',
  done: 'Hand withdrawn. Impulses that also travelled up the spinal cord let the brain become aware of the pain'
};

export function buildReflex({ quality = 'high' } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group(); const R = rng(5);
  backdrop(group, '#1c2150', '#05060f');
  lightRig(group, { sky: 0xeef0ff, ground: 0x2a2038, keyPos: [8, 12, 10] });
  const fog = new THREE.FogExp2(0x070818, 0.012);
  const S = { T: 0, playing: true, speed: 1, mode: 'reflex', cut: 'none', stimulus: 'heat', stopAt: null, loop: false };

  /* ── spinal cord: grey-matter butterfly inside white matter, cut across at y = 0, ghost continuation upwards */
  const gpts = [[0.1, 0.16], [0.26, 0.42], [0.42, 0.64], [0.52, 0.62], [0.36, 0.3], [0.33, 0.12], [0.42, 0.02], [0.5, -0.16], [0.6, -0.36], [0.52, -0.52], [0.3, -0.5], [0.16, -0.3], [0.05, -0.2]];
  const grey = new THREE.Shape(); const ring = [...gpts.map(([u, v]) => [u * C, v * C]), ...gpts.slice().reverse().map(([u, v]) => [-u * C, v * C])];
  ring.forEach(([u, v], i) => i ? grey.lineTo(u, v) : grey.moveTo(u, v)); grey.closePath();
  const greyS = new THREE.Shape(new THREE.SplineCurve(ring.concat([ring[0]]).map(([u, v]) => new THREE.Vector2(u, v))).getPoints(120));
  const canal = new THREE.Path(); canal.absarc(0, -0.02 * C, 0.05 * C, 0, Math.PI * 2, true); greyS.holes.push(canal);
  const white = new THREE.Shape(); const wp = [];
  for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; let rx = 1.0 * C, rz = 0.78 * C; const notch = Math.exp(-((a - Math.PI * 1.5) ** 2) / 0.004) * 0.16 * C; wp.push(new THREE.Vector2(Math.cos(a) * rx, Math.sin(a) * rz + notch)); }
  white.setFromPoints(wp); white.holes.push(new THREE.Path(greyS.getPoints(120).reverse()));
  const DEPTH = 6;
  const ex = (shape, mat) => { const g = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false, curveSegments: 24 }); g.rotateX(-Math.PI / 2); g.translate(0, -DEPTH, 0); return new THREE.Mesh(g, mat); };
  // rotateX(-90°): shape v → world −z, so +v (drawn "up" in the shape) is DORSAL (towards the back, −z)
  const greyM = ex(greyS, bioMat({ color: 0xb98a8e, roughness: 0.8, mottle: 0.3, mottleScale: 3 })); greyM.userData.pick = 'grey matter';
  const whiteM = ex(white, bioMat({ color: PAL.white, roughness: 0.75, mottle: 0.12, mottleScale: 3 })); whiteM.userData.pick = 'white matter';
  group.add(greyM, whiteM);
  // ghost continuation of the cord upwards (towards the brain) and the meninges / vertebra hint below
  const ghostG = new THREE.CylinderGeometry(1, 1, 8, 40, 1, true); ghostG.scale(1.0 * C, 1, 0.8 * C); ghostG.translate(0, 4, 0);
  const ghost = new THREE.Mesh(ghostG, membraneMat(0xe8dcff, 0.12, 0.4)); group.add(ghost);
  const cordLab = labelSprite('Spinal cord section (enlarged)', { color: '#e8e2ff', px: 0.03 }); cordLab.position.set(-0.4, -1.2, 1.4); group.add(cordLab);

  /* ── arm: upper arm hangs from the shoulder, forearm forward over the hot plate */
  const SH = V(4.2, 2.3, 0), EL = V(4.2, -1.6, 0);
  const skinMat = bioMat({ color: PAL.skin, opacity: 0.38, roughness: 0.6, rim: 0xffe0d0, rimStrength: 0.25, side: THREE.DoubleSide });
  const boneMat = bioMat({ color: PAL.bone, roughness: 0.6 });
  const upper = new THREE.Mesh(varTubeGeo(curve([SH.clone().add(V(0, 0.4, 0)), V(4.25, 0.4, 0), EL.clone().add(V(0, -0.1, 0))]), u => 0.56 - 0.1 * u, { seg: 32, radial: 24, capStart: true }), skinMat);
  const humerus = new THREE.Mesh(varTubeGeo(curve([SH.clone().add(V(-0.05, 0.1, -0.05)), EL.clone().add(V(0, 0.08, -0.05))]), u => 0.11 + 0.05 * (Math.abs(u - 0.5) * 2) ** 3, { seg: 20, radial: 12, capStart: true, capEnd: true }), boneMat);
  group.add(upper, humerus);
  // forearm group pivots at the elbow (z axis)
  const fore = new THREE.Group(); fore.position.copy(EL); group.add(fore);
  const foreSkin = new THREE.Mesh(varTubeGeo(curve([[-0.15, 0, 0], [1.8, 0, 0], [3.6, 0, 0]]), u => 0.42 - 0.13 * u, { seg: 24, radial: 24, capStart: true }), skinMat);
  const radius = new THREE.Mesh(varTubeGeo(curve([[0.05, 0.05, -0.12], [3.5, 0.02, -0.12]]), () => 0.065, { seg: 12, radial: 10, capStart: true, capEnd: true }), boneMat);
  const ulna = new THREE.Mesh(varTubeGeo(curve([[-0.12, -0.05, 0.08], [3.5, -0.04, 0.12]]), u => 0.07 - 0.02 * u, { seg: 12, radial: 10, capStart: true, capEnd: true }), boneMat);
  const handMat = bioMat({ color: PAL.skin, roughness: 0.55, rim: 0xffd9c0, rimStrength: 0.2, opacity: 0.9 });
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.75, 6, 16), handMat); palm.rotation.z = Math.PI / 2; palm.scale.set(1, 1, 2.6); palm.position.set(4.15, -0.04, 0);
  fore.add(foreSkin, radius, ulna, palm);
  radius.userData.pick = 'radius (forearm bone, thumb side)'; ulna.userData.pick = 'ulna (forearm bone)'; humerus.userData.pick = 'humerus (upper arm bone)';
  // elbow joint: the lower end of the humerus widens (condyles); the ulna's hook (olecranon) wraps behind it
  const condyle = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), boneMat); condyle.scale.set(1, 1, 1.8); condyle.position.copy(EL).add(V(0, 0.05, -0.02)); condyle.userData.pick = 'elbow joint (lower end of the humerus)'; group.add(condyle);
  const olec = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.16, 4, 10), boneMat); olec.position.set(-0.2, 0.02, 0.1); olec.rotation.z = 0.9; olec.userData.pick = 'ulna: olecranon (point of the elbow)'; fore.add(olec);
  const boneLab = (t, p, parent = group, pr = -1) => { const l = labelSprite(t, { px: 0.024 }); l.position.copy(p); l.userData.labelPriority = pr; parent.add(l); return l; };
  boneLab('Humerus', SH.clone().lerp(EL, 0.3).add(V(-0.05, 0, 0.1)));
  boneLab('Radius', V(2.2, 0.05, -0.12), fore); boneLab('Ulna', V(1.6, -0.06, 0.12), fore);
  boneLab('Elbow joint', EL.clone().add(V(0, 0, 0.25)));
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.6 - Math.abs(i - 1.5) * 0.12, 4, 10), handMat); f.rotation.z = Math.PI / 2 + 0.12; f.position.set(4.95 - Math.abs(i - 1.5) * 0.06, -0.1, -0.33 + i * 0.22); fore.add(f); }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 4, 10), handMat); thumb.position.set(4.2, -0.02, 0.5); thumb.rotation.set(0, 0.7, Math.PI / 2); fore.add(thumb);
  palm.userData.pick = 'hand';
  // pain/temperature receptors: free nerve endings in the skin of the palm
  const recep = new THREE.Group(); recep.position.set(4.35, -0.2, 0.05); fore.add(recep);
  const recMat = new THREE.MeshStandardMaterial({ color: PAL.sensory, emissive: PAL.impulse, emissiveIntensity: 0, roughness: 0.5 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const tip = V(Math.cos(a) * 0.18, -0.02 - R() * 0.03, Math.sin(a) * 0.18); recep.add(new THREE.Mesh(new THREE.TubeGeometry(curve([[0, 0.04, 0], tip.clone().multiplyScalar(0.5).add(V(0, 0.03, 0)), tip]), 8, 0.014, 5), recMat)); }
  recep.children.forEach(m => { m.userData.pick = 'receptor'; });

  // biceps (front of upper arm) and triceps (back). Origin fixed near shoulder; insertion on the forearm.
  const ORIG = V(4.62, 1.75, 0.02), INS_L = V(0.55, 0.16, 0);
  const strTex = striationTexture(10); strTex.repeat.set(1, 6);
  const muscleMat = bioMat({ color: PAL.muscle, roughness: 0.55, map: strTex, rim: 0xffb0a0, rimStrength: 0.18 });
  const biceps = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), muscleMat); biceps.userData.pick = 'biceps (effector)'; group.add(biceps);
  const tendonMat = bioMat({ color: PAL.tendon, roughness: 0.5 });
  const tendon = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1, 8), tendonMat); group.add(tendon);
  const triceps = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), bioMat({ color: 0x9e3a36, roughness: 0.6, opacity: 0.7 }));
  triceps.position.set(3.85, 0.4, -0.02); triceps.scale.set(0.2, 1.4, 0.3); triceps.userData.pick = 'triceps (antagonist: relaxes while the biceps contracts)'; group.add(triceps);
  // triceps tendon: from the lower end of the triceps to the olecranon of the ulna (moves with the forearm)
  const triTendon = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1, 8), tendonMat); triTendon.userData.pick = 'triceps tendon'; group.add(triTendon);
  tendon.userData.pick = 'biceps tendon (attaches the biceps to the radius)';
  const lBiTendon = boneLab('Biceps tendon', V(4.6, -1.2, 0.2), group, 0), lTri = boneLab('Triceps (relaxes)', V(3.75, 0.9, -0.1), group, -1);
  // the spinal cord section is enlarged: its parts are labelled where they are drawn
  [['Grey matter', [0.5, 0.06, -0.1]], ['White matter', [-1.0, 0.04, 0.2]], ['Dorsal root', [1.15, 0.2, -1.05]], ['Dorsal root ganglion (sensory cell bodies)', [1.72, 0.3, -1.0]], ['Ventral root', [1.4, 0.2, 0.92]], ['Central canal', [0, 0.06, 0.03]]].forEach(([t, p]) => boneLab(t, V(...p), group, 0));

  /* ── hot plate on a bench */
  const bench = new THREE.Mesh(new THREE.BoxGeometry(7, 0.3, 4), bioMat({ color: 0x3a3f58, roughness: 0.85, mottle: 0.1 })); bench.position.set(9, -2.85, 0); group.add(bench);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.35, 0.42, 40), new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.4, metalness: 0.5 }));
  plate.position.set(8.7, -2.49, 0); plate.userData.pick = 'hot surface'; group.add(plate);
  const coilMat = new THREE.MeshStandardMaterial({ color: 0x5a2a1a, emissive: 0xff5a1a, emissiveIntensity: 0.9, roughness: 0.6 });
  for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.4 + i * 0.3, 0.05, 8, 48), coilMat); t.rotation.x = Math.PI / 2; t.position.set(8.7, -2.27, 0); group.add(t); }
  // heat: soft translucent rising puffs (no flashing)
  const NH = low ? 14 : 28;
  const heat = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0.1, depthWrite: false }), NH);
  heat.frustumCulled = false; group.add(heat);
  const puffs = Array.from({ length: NH }, () => ({ x: 8.7 + (R() - 0.5) * 2, z: (R() - 0.5) * 1.8, ph: R() }));

  /* ── neurones (tubes carrying the travelling-impulse material) */
  const tube = (pts, r, color, parent = group) => { const crv = curve(pts); const mat = impulseMat(color, { swell: 0.025, emissiveStrength: 0.7 }); const m = new THREE.Mesh(new THREE.TubeGeometry(crv, Math.max(24, pts.length * 14), r, 8, false), mat); parent.add(m); return { m, mat, crv, len: crv.getLength() }; };
  const Y = 0.07;
  // sensory neurone: receptor → forearm (child of the forearm, ends on the elbow pivot) → arm → spinal nerve → DRG → dorsal root → dorsal horn
  const sA = tube([[4.35, -0.17, 0.05], [3.4, -0.12, 0.2], [1.6, -0.05, 0.26], [0, 0, 0.27]], 0.05, PAL.sensory, fore);
  const sB = tube([[4.2, -1.6, 0.27], [4.05, -0.6, 0.29], [3.98, 1.0, 0.24], [3.85, 2.0, 0.12], [3.3, 1.2, -0.06], [2.8, Y, -0.16], [2.3, Y, -0.62], [1.9, Y, -0.9], [1.35, Y, -1.02], [0.9 , Y + 0.01, -0.98], [0.62, Y + 0.02, -0.78], [0.46, Y + 0.02, -0.55]], 0.05, PAL.sensory);
  sA.m.userData.pick = sB.m.userData.pick = 'sensory neurone';
  const sensory = new Pathway([{ mat: sA.mat, len: sA.len }, { mat: sB.mat, len: sB.len }]); sensory.setBand(0.6);
  const relayT = tube([[0.44, Y + 0.03, -0.5], [0.32, Y + 0.03, -0.24], [0.4, Y + 0.03, 0.12], [0.62, Y + 0.03, 0.42]], 0.035, PAL.relay); relayT.m.userData.pick = 'relay neurone';
  const relay = new Pathway([{ mat: relayT.mat, len: relayT.len }]); relay.setBand(0.35);
  const motorT = tube([[0.72, Y + 0.05, 0.6], [1.05, Y, 0.86], [1.35, Y, 0.92], [1.95, Y, 0.66], [2.65, Y, 0.0], [3.35, 1.2, 0.1], [3.85, 2.0, 0.22], [4.12, 1.5, 0.2], [4.4, 0.85, 0.16], [4.58, 0.5, 0.12]], 0.055, PAL.motor); motorT.m.userData.pick = 'motor neurone';
  const motor = new Pathway([{ mat: motorT.mat, len: motorT.len }]); motor.setBand(0.6);
  const ascT = tube([[0.44, Y + 0.03, -0.52], [0.28, Y + 0.05, -0.7], [0.22, 0.6, -0.78], [0.22, 3, -0.8], [0.22, 7.6, -0.8]], 0.035, 0x6aa8e8); ascT.m.userData.pick = 'neurone to the brain';
  const asc = new Pathway([{ mat: ascT.mat, len: ascT.len }]); asc.setBand(0.6);
  const descT = tube([[0.95, 7.6, 0.25], [0.95, 3, 0.25], [0.95, 0.6, 0.3], [0.82, Y + 0.06, 0.55]], 0.035, 0xe0857a); descT.m.userData.pick = 'neurone from the brain';
  const desc = new Pathway([{ mat: descT.mat, len: descT.len }]); desc.setBand(0.6);
  // cell bodies
  const bodyMat = c => bioMat({ color: c, roughness: 0.5, rim: 0xffffff, rimStrength: 0.2 });
  const sensBody = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), bodyMat(PAL.sensory)); sensBody.position.set(1.72, Y + 0.02, -1.1); group.add(sensBody);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve([[1.72, Y + 0.02, -1.1], [1.66, Y, -0.98]]), 4, 0.03, 6), bodyMat(PAL.sensory)));
  const motorBody = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 2), bodyMat(PAL.motor)); motorBody.scale.set(1.2, 0.7, 1.2); motorBody.position.set(0.72, Y + 0.06, 0.6); group.add(motorBody);
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4; group.add(new THREE.Mesh(new THREE.TubeGeometry(curve([[0.72, Y + 0.06, 0.6], [0.72 + Math.cos(a) * 0.16, Y + 0.05, 0.6 + Math.sin(a) * 0.14], [0.72 + Math.cos(a + 0.4) * 0.27, Y + 0.04, 0.6 + Math.sin(a + 0.4) * 0.22]]), 6, 0.018, 5), bodyMat(PAL.motor))); }
  const relayBody = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), bodyMat(PAL.relay)); relayBody.position.set(0.33, Y + 0.03, -0.18); group.add(relayBody);
  // dorsal root ganglion (swelling of the dorsal root) and the spinal nerve sheath (mixed nerve: sensory + motor)
  const drg = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), membraneMat(0xf0d6a0, 0.38, 0.5)); drg.scale.set(1.25, 0.65, 0.8); drg.position.set(1.72, Y, -0.98); drg.rotation.y = 0.3; drg.userData.pick = 'dorsal root ganglion'; group.add(drg);
  const sheathMat = membraneMat(0xf3e3b0, 0.2, 0.5);
  const nerve = new THREE.Mesh(new THREE.TubeGeometry(curve([[2.55, Y, -0.2], [2.8, Y, -0.08], [3.32, 1.2, 0.02], [3.88, 2.0, 0.17], [4.02, 1.2, 0.22]]), 40, 0.17, 12, false), sheathMat); nerve.userData.pick = 'spinal nerve'; group.add(nerve);
  // synapses (small knobs) and transmitter puffs
  const synMat = new THREE.MeshStandardMaterial({ color: 0xf2e2b0, emissive: PAL.transmitter, emissiveIntensity: 0, roughness: 0.4 });
  const syn1 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), synMat); syn1.position.set(0.46, Y + 0.03, -0.55);
  const syn2Mat = synMat.clone(); const syn2 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), syn2Mat); syn2.position.set(0.64, Y + 0.04, 0.46);
  syn1.userData.pick = syn2.userData.pick = 'synapse'; group.add(syn1, syn2);
  // neuromuscular junction: motor end plates on the biceps
  const nmjMat = new THREE.MeshStandardMaterial({ color: PAL.motor, emissive: PAL.impulse, emissiveIntensity: 0, roughness: 0.5 });
  const nmj = new THREE.Group(); nmj.position.set(4.58, 0.5, 0.12); group.add(nmj);
  for (let i = 0; i < 3; i++) { const d = V(0.12, (i - 1) * 0.18, 0.05 * (i - 1)); nmj.add(new THREE.Mesh(new THREE.TubeGeometry(curve([[0, 0, 0], d.clone().multiplyScalar(0.5), d]), 6, 0.022, 5), nmjMat)); const p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), nmjMat); p.position.copy(d); p.scale.set(1, 0.6, 1); nmj.add(p); }
  nmj.children.forEach(m => { m.userData.pick = 'neuromuscular junction'; });
  // cut markers
  const cutMat = new THREE.MeshBasicMaterial({ color: 0xff4a4a });
  const cuts = { sensory: { s: 0, crv: sB.crv, u: 0.36 }, relay: { crv: relayT.crv, u: 0.5 }, motor: { crv: motorT.crv, u: 0.62 } };
  for (const [k, c] of Object.entries(cuts)) {
    const g = new THREE.Group(); const p = c.crv.getPointAt(c.u); const t = c.crv.getTangentAt(c.u);
    const ringM = new THREE.Mesh(new THREE.TorusGeometry(k === 'relay' ? 0.08 : 0.12, 0.018, 6, 24), cutMat); ringM.quaternion.setFromUnitVectors(V(0, 0, 1), t); g.add(ringM);
    const lab = labelSprite('✂ cut', { color: '#ffd0d0', bg: 'rgba(80,10,20,0.85)', px: 0.03 }); lab.position.copy(V(0, 0.32, 0)); g.add(lab);
    g.position.copy(p); g.visible = false; group.add(g); c.g = g;
  }
  // brain direction labels
  const up = labelSprite('↑ to the brain (awareness)', { color: '#cfe4ff', px: 0.032 }); up.position.set(0.22, 7.9, -0.8); group.add(up);
  const down = labelSprite('↓ from the brain (voluntary)', { color: '#ffd8d0', px: 0.032 }); down.position.set(1.2, 7.3, 0.3); down.visible = false; group.add(down);

  /* ── simulation */
  const route = () => ROUTES[S.mode];
  const frac = (T, [a, b]) => clamp((T - a) / (b - a), 0, 1);
  // how far each impulse may travel when a pathway is cut (fraction of its path)
  const cutLimit = { sensory: 1, relay: 1, motor: 1 };
  function limits() {
    cutLimit.sensory = S.cut === 'sensory' ? (sA.len + sB.len * cuts.sensory.u) / (sA.len + sB.len) : 1;
    cutLimit.relay = S.cut === 'relay' ? 0.5 : 1; cutLimit.motor = S.cut === 'motor' ? 0.62 : 1;
  }
  function state(T) {
    const r = route(); limits();
    const stim = S.stimulus === 'heat';
    const st = { sensF: null, relayF: null, motorF: null, ascF: null, descF: null, syn1: 0, syn2: 0, nmj: 0, contract: 0, stage: 'rest', aware: false, blocked: false };
    if (!stim) return st;
    if (T >= r.detect) st.stage = 'detect';
    const sF = frac(T, r.sensory);
    if (T >= r.sensory[0]) { st.stage = 'sensory'; if (sF <= cutLimit.sensory) st.sensF = sF; else if (T < r.sensory[0] + (r.sensory[1] - r.sensory[0]) * cutLimit.sensory + 0.5) st.sensF = cutLimit.sensory; else st.blocked = true; }
    if (cutLimit.sensory < 1) { if (st.blocked) st.stage = 'blocked'; return st; }
    if (T >= r.sensory[1]) { st.sensF = T < r.sensory[1] + 0.35 ? 1 : null; }
    if (T >= r.syn1[0]) { st.stage = 'syn1'; st.syn1 = Math.sin(Math.PI * frac(T, [r.syn1[0], r.syn1[1] + 0.5])); }
    // branch up to the brain (both routes)
    if (T >= r.asc[0] && T < r.asc[1] + 0.4) st.ascF = frac(T, r.asc);
    st.aware = T >= r.aware;
    if (S.mode === 'reflex') {
      if (T >= r.relay[0]) { st.stage = 'relay'; const f = frac(T, r.relay); if (f <= cutLimit.relay) st.relayF = f; else if (f < cutLimit.relay + 0.4) st.relayF = cutLimit.relay; else { st.blocked = true; st.stage = 'blocked'; return st; } }
      if (T >= r.relay[1]) st.relayF = T < r.relay[1] + 0.3 ? 1 : null;
    } else {
      if (T >= r.brain[0]) st.stage = 'brain';
      if (T >= r.desc[0]) { st.stage = 'desc'; st.descF = T < r.desc[1] + 0.3 ? frac(T, r.desc) : null; }
    }
    if (T >= r.syn2[0]) { st.stage = 'syn2'; st.syn2 = Math.sin(Math.PI * frac(T, [r.syn2[0], r.syn2[1] + 0.5])); }
    if (T >= r.motor[0]) { st.stage = 'motor'; const f = frac(T, r.motor); if (f <= cutLimit.motor) st.motorF = f; else if (f < cutLimit.motor + 0.25) st.motorF = cutLimit.motor; else { st.blocked = true; st.stage = 'blocked'; return st; } }
    if (T >= r.motor[1]) st.motorF = T < r.motor[1] + 0.3 ? 1 : null;
    if (T >= r.nmj[0]) { st.stage = 'nmj'; st.nmj = Math.sin(Math.PI * frac(T, [r.nmj[0], r.nmj[1] + 0.6])); }
    if (T >= r.contract) { st.stage = 'contract'; st.contract = smooth(r.contract, r.contract + 0.9, T); }
    if (T >= r.contract + 1.6) st.stage = 'done';
    return st;
  }

  let cur = state(0), angle = -0.1, muscleAct = 0;
  const P = V(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = V();
  function render(dt, elapsed) {
    const st = cur;
    sensory.setFronts([st.sensF == null ? null : st.sensF * sensory.total]);
    relay.setFronts([st.relayF == null ? null : st.relayF * relay.total]);
    motor.setFronts([st.motorF == null ? null : st.motorF * motor.total]);
    asc.setFronts([st.ascF == null ? null : st.ascF * asc.total]);
    desc.setFronts([st.descF == null ? null : st.descF * desc.total]);
    recMat.emissiveIntensity = S.stimulus === 'heat' && S.T >= route().detect && S.T < route().sensory[0] + 0.8 ? 0.9 : 0.05;
    synMat.emissiveIntensity = st.syn1 * 0.9; syn2Mat.emissiveIntensity = st.syn2 * 0.9; nmjMat.emissiveIntensity = st.nmj * 0.9;
    // muscle: activation → shortening → forearm flexion (dt-smoothed so the motion is continuous)
    muscleAct = dt > 0 ? approach(muscleAct, st.contract, dt, 6) : st.contract;
    const target = -0.1 + muscleAct * 0.95;
    angle = dt > 0 ? approach(angle, target, dt, 3.5) : target;
    fore.rotation.z = angle;
    const ins = INS_L.clone().applyAxisAngle(V(0, 0, 1), angle).add(EL);
    const belly0 = ORIG.clone().lerp(ins, 0.42), len = ORIG.distanceTo(ins);
    const thick = 0.28 * Math.sqrt(3.6 / len) * (1 + muscleAct * 0.18);
    biceps.position.copy(belly0); biceps.quaternion.setFromUnitVectors(V(0, 1, 0), ins.clone().sub(ORIG).normalize());
    biceps.scale.set(thick, len * 0.4, thick * 0.95);
    const tEnd = ORIG.clone().lerp(ins, 0.8); tendon.position.copy(tEnd.clone().add(ins).multiplyScalar(0.5)); tendon.quaternion.copy(biceps.quaternion); tendon.scale.set(1, tEnd.distanceTo(ins) + 0.05, 1);
    { const tTop = V(3.85, -0.75, -0.04), tBot = V(-0.2, 0.08, 0.1).applyAxisAngle(V(0, 0, 1), angle).add(EL); triTendon.position.copy(tTop).lerp(tBot, 0.5); triTendon.quaternion.setFromUnitVectors(V(0, 1, 0), tBot.clone().sub(tTop).normalize()); triTendon.scale.set(1, tTop.distanceTo(tBot), 1); }
    lBiTendon.position.copy(tEnd).lerp(ins, 0.5);
    muscleMat.emissive.set(0x40100c); muscleMat.emissiveIntensity = muscleAct * 0.6;
    // heat puffs
    const hot = S.stimulus === 'heat';
    puffs.forEach((p, i) => { const ph = (p.ph + elapsed * 0.18) % 1; P.set(p.x + Math.sin(ph * 6 + i) * 0.08, -2.2 + ph * 1.6, p.z); SC.setScalar(hot ? Math.sin(ph * Math.PI) * 1.4 + 0.001 : 0.0001); M4.compose(P, Q, SC); heat.setMatrixAt(i, M4); });
    heat.instanceMatrix.needsUpdate = true; coilMat.emissiveIntensity = hot ? 0.9 : 0.05;
    for (const [k, c] of Object.entries(cuts)) c.g.visible = S.cut === k;
    descT.m.visible = S.mode === 'conscious'; down.visible = S.mode === 'conscious';
    relayT.m.material.opacity = 1; relayT.m.visible = true;
  }
  function advance(d) { S.T += d; const end = route().end; if (S.T > end) { if (S.loop) S.T = 0; else { S.T = end; } } cur = state(S.T); }
  function reset() { S.T = 0; cur = state(0); angle = -0.1; muscleAct = 0; }
  const stageKeys = () => S.mode === 'reflex' ? ['rest', 'detect', 'sensory', 'syn1', 'relay', 'syn2', 'motor', 'nmj', 'contract', 'done'] : ['rest', 'detect', 'sensory', 'syn1', 'brain', 'desc', 'syn2', 'motor', 'nmj', 'contract', 'done'];
  function stageStart(id) { const r = route(); const v = { rest: 0, detect: r.detect, done: r.contract + 1.6, contract: r.contract }[id] ?? r[id]; return Array.isArray(v) ? v[0] : v; }

  const env = {
    group, fog, background: 0x070818, minDistance: 1.5, maxDistance: 40, near: 0.05, far: 300,
    legend: [
      { label: 'Sensory neurone (blue)', color: PAL.sensory },
      { label: 'Relay neurone (purple, inside the spinal cord)', color: PAL.relay },
      { label: 'Motor neurone (red)', color: PAL.motor },
      { label: 'Gold band: the electrical impulse travelling along the membrane', color: PAL.impulse },
      { label: 'Grey matter (cell bodies, synapses) and white matter (axons)', color: 0xb98a8e }
    ],
    legendNote: 'Spinal cord section enlarged about 8× relative to the arm. Slowed down: a real withdrawal reflex takes a few tens of milliseconds.',
    views: {
      overview: { pos: [4.6, 3.4, 12.8], target: [4.6, 0.2, 0], fov: 44 },
      hand: { pos: [9.6, -0.4, 5.2], target: [8.3, -1.9, 0], fov: 40 },
      cord: { pos: [1.6, 4.6, 4.4], target: [0.9, 0, -0.1], fov: 40 },
      roots: { pos: [3.4, 2.6, -4.2], target: [1.4, 0, -0.5], fov: 42 },
      muscle: { pos: [7.4, 1.2, 5.4], target: [4.4, 0.3, 0], fov: 40 },
      brainPath: { pos: [4.6, 4.8, 9.5], target: [0.4, 3.2, 0], fov: 44 }
    },
    anchors: anchors({ receptor: [8.6, -1.95, 0.35], hand: [9.2, -1.7, -0.4], hotSurface: [10.0, -2.3, 0.6], sensory: sA.crv.getPointAt(0.4).clone().add(EL), sensoryArm: sB.crv.getPointAt(0.12),
      spinalNerve: [3.1, 0.75, 0.0], drg: [1.72, 0.3, -1.0], dorsalRoot: [1.15, 0.2, -1.05], greyMatter: [0.5, 0.06, -0.1], whiteMatter: [-1.0, 0.04, 0.2], relay: [0.34, 0.2, -0.1], synapse1: [0.46, 0.2, -0.55], synapse2: [0.64, 0.2, 0.46],
      motorBody: [0.72, 0.3, 0.6], ventralRoot: [1.4, 0.2, 0.92], motor: [3.36, 1.4, 0.12], nmj: [4.72, 0.5, 0.16], biceps: [4.72, 0.9, 0.18], triceps: [3.7, 0.6, -0.2], toBrain: [0.22, 4.5, -0.8], centralCanal: [0, 0.08, 0.03] }),
    update(dt, elapsed) {
      if (S.playing && dt > 0) {
        let d = dt * S.speed;
        if (S.stopAt != null && S.T + d >= S.stopAt) { d = Math.max(0, S.stopAt - S.T); S.playing = false; S.stopAt = null; }
        advance(d);
      }
      render(dt, elapsed);
    },
    setOption(k, v) {
      if (k === 'playing') S.playing = !!v;
      else if (k === 'speed') S.speed = +v;
      else if (k === 'loop') S.loop = !!v;
      else if (k === 'mode') { S.mode = v === 'conscious' ? 'conscious' : 'reflex'; reset(); }
      else if (k === 'cut') { S.cut = ['sensory', 'relay', 'motor'].includes(v) ? v : 'none'; reset(); }
      else if (k === 'stimulus') { S.stimulus = v === 'none' ? 'none' : 'heat'; reset(); }
      else if (k === 'replay') { reset(); S.playing = true; S.stopAt = null; }
      else if (k === 'step') {
        const keys = stageKeys(); const i = keys.indexOf(cur.stage); const next = keys[i + 1];
        if (!next || cur.stage === 'blocked') { reset(); S.stopAt = stageStart('detect') + 0.01; } else S.stopAt = stageStart(next) + 0.01;
        S.playing = true;
      }
      else if (k === 'seek') { reset(); const t = +v; const n = Math.ceil(t / 0.05); for (let i = 0; i < n; i++) { advance(t / n); render(t / n, S.T); } S.playing = false; }
    },
    getState() {
      const r = route();
      return { T: +S.T.toFixed(2), stage: cur.stage, stageName: REFLEX_STAGES[cur.stage], mode: S.mode, cut: S.cut, stimulus: S.stimulus, playing: S.playing,
        sensoryActive: cur.sensF != null, relayActive: cur.relayF != null, motorActive: cur.motorF != null, ascendingActive: cur.ascF != null,
        muscleContracting: muscleAct > 0.05, forearmAngleDeg: Math.round(angle * 180 / Math.PI), withdrawn: angle > 0.4, painFelt: cur.aware,
        responseTime: r.contract, awarenessTime: r.aware, blocked: cur.blocked };
    },
    dispose() { }
  };
  env.setOption('seek', 0); S.playing = true;
  return env;
}
