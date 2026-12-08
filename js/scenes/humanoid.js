/**
 * Shared translucent human figure (1 unit ≈ 10 cm; faces +z, so the body's RIGHT side is on the viewer's left).
 * Torso/head shell and arms ported from the Renal Expedition v1.2 body (contoured elliptical sections, superellipse
 * front/back); legs, feet and the head detail added here. Returns anchor positions for organs used by several scenes.
 */
import { THREE, V, curve, varTubeGeo, blobGeo, membraneMat, bioMat, instanced } from './common.js';

export const BODY_POS = {
  brain: V(0, 7.95, -0.05), hypothalamus: V(0, 7.45, 0.12), pituitary: V(0, 7.05, 0.28), eye: V(0.36, 7.65, 0.98), ear: V(1.12, 7.55, -0.1),
  thyroid: V(0, 5.85, 0.48), heart: V(0.35, 3.3, 0.35), lungs: V(0, 3.6, -0.1), liver: V(-0.9, 1.75, 0.3), stomach: V(0.8, 1.6, 0.35),
  pancreas: V(0.35, 1.05, -0.2), adrenalL: V(0.85, 0.95, -0.75), adrenalR: V(-0.85, 1.05, -0.75), kidneyL: V(0.95, 0.35, -0.75), kidneyR: V(-0.95, 0.55, -0.75),
  ovaryL: V(0.85, -3.55, 0.2), ovaryR: V(-0.85, -3.55, 0.2), uterus: V(0, -3.7, 0.25), testisL: V(0.32, -6.35, 0.75), testisR: V(-0.32, -6.35, 0.75),
  handR: V(-3.24, -2.15, 0.46), handL: V(3.24, -2.15, 0.46), thighR: V(-0.95, -8.2, 0.2), thighL: V(0.95, -8.2, 0.2), upperArmL: V(2.7, 3.3, 0.1)
};

export function buildHumanoid(group, { low = false, skinOpacity = 0.14, legs = true } = {}) {
  const skinMat = membraneMat(0xf0c8a8, skinOpacity, 0.55);
  const prof = [[-5.7, 1.62, 1.0], [-5.0, 1.9, 1.12], [-3.6, 1.98, 1.16], [-2.2, 1.86, 1.08], [-1.0, 1.7, 1.02], [0.4, 1.8, 1.06], [2.0, 1.98, 1.16], [3.4, 2.12, 1.24], [4.3, 2.28, 1.2], [4.9, 2.2, 1.0], [5.35, 1.45, 0.78], [5.6, 0.62, 0.6], [6.2, 0.6, 0.6], [6.55, 0.98, 1.08], [7.3, 1.16, 1.32], [8.2, 1.1, 1.26], [8.85, 0.72, 0.86], [9.15, 0.02, 0.02]];
  const pc = new THREE.CatmullRomCurve3(prof.map(([y, rx, rz]) => V(rx, y, rz)), false, 'centripetal');
  const NR = low ? 60 : 110, NA = low ? 32 : 56, sp = [], si = [];
  const rows = Array.from({ length: NR + 1 }, (_, i) => pc.getPoint(i / NR));
  rows.forEach(r => { for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); const e = 2.6, f = v => Math.sign(v) * Math.abs(v) ** (2 / e); sp.push(r.x * f(sn), r.y, r.z * f(c) - (r.y > 5.6 && r.y < 6.3 ? 0.1 : 0)); } });
  for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; si.push(a, a + 1, b, b, a + 1, b + 1); }
  const shellG = new THREE.BufferGeometry(); shellG.setIndex(si); shellG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); shellG.computeVertexNormals();
  const parts = [];
  const skin = new THREE.Mesh(shellG, skinMat); skin.userData.pick = 'skin'; skin.renderOrder = 5; group.add(skin); parts.push(skin);
  [-1, 1].forEach(sg => {
    const armC = curve([[sg * 2.05, 4.85, 0], [sg * 2.55, 4.2, 0.02], [sg * 2.85, 2.3, -0.05], [sg * 2.98, 1.2, 0.05], [sg * 3.12, -0.6, 0.3], [sg * 3.2, -1.6, 0.42]]);
    const arm = new THREE.Mesh(varTubeGeo(armC, u => 0.5 - 0.2 * u + 0.06 * Math.exp(-(((u - 0.12) / 0.08) ** 2)) - 0.05 * Math.exp(-(((u - 0.48) / 0.05) ** 2)), { seg: low ? 30 : 60, radial: low ? 12 : 18, capEnd: true, sz: 0.9 }), skinMat);
    arm.renderOrder = 5; group.add(arm); parts.push(arm);
    const hand = new THREE.Mesh(blobGeo(0.3, { seg: 20, amp: 0.05, seed: 3 + sg, sx: 0.8, sy: 1.5, sz: 0.45 }), skinMat); hand.position.set(sg * 3.24, -2.15, 0.46); hand.renderOrder = 5; group.add(hand); parts.push(hand);
    if (legs) {
      const legC = curve([[sg * 0.95, -5.4, 0.05], [sg * 1.0, -7.5, 0.15], [sg * 0.92, -9.6, 0.1], [sg * 0.85, -11.6, 0.0], [sg * 0.82, -13.6, -0.1]]);
      const leg = new THREE.Mesh(varTubeGeo(legC, u => 0.86 - 0.5 * u + 0.05 * Math.exp(-(((u - 0.52) / 0.05) ** 2)) + 0.1 * Math.exp(-(((u - 0.68) / 0.1) ** 2)), { seg: low ? 30 : 60, radial: low ? 12 : 18, capEnd: true }), skinMat);
      leg.renderOrder = 5; group.add(leg); parts.push(leg);
      const foot = new THREE.Mesh(blobGeo(0.4, { seg: 18, amp: 0.04, seed: 7 + sg, sx: 0.7, sy: 0.45, sz: 1.6 }), skinMat); foot.position.set(sg * 0.85, -13.85, 0.35); foot.renderOrder = 5; group.add(foot); parts.push(foot);
    }
  });
  return { skin, skinMat, parts };
}

/** Simple organ meshes (opaque, softly lit) used for context. */
export function organ(geo, color, opts = {}) { return new THREE.Mesh(geo, bioMat({ color, roughness: 0.55, rim: 0xffffff, rimStrength: 0.15, ...opts })); }
