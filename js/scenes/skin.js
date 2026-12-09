/**
 * Skin section for thermoregulation (tissue scale, CP8) — V1.1 reconstruction.
 * A block of human skin cut open at the front, built from natural, continuous surfaces:
 *   epidermis (outer dead layer + living layer, ridged underside) · dermis (dermal papillae) · subcutaneous adipose
 *   tissue (fat lobules) · skeletal muscle below.
 *   Hairs in follicles with sebaceous glands and arrector pili muscles; coiled sweat glands with continuous ducts that
 *   open at surface pores; a connected vascular network; free-nerve-ending thermoreceptors and their sensory neurone.
 *
 * Science (AQA 4.5.2.4):
 *  • Arterioles supplying the surface capillaries WIDEN (vasodilation) or NARROW (vasoconstriction): the ring of smooth
 *    muscle in the arteriole wall relaxes or contracts. Vessels never move up or down — only the arteriole diameter
 *    changes, which changes how much blood flows through the capillary loops near the surface.
 *    Network: deep artery → arteriole → superficial arteriole → capillary loops in the dermal papillae → superficial
 *    venule → venule → deep vein. A shunt vessel (arteriovenous anastomosis) branches from the arteriole BELOW its
 *    constricting segment and joins the venule, so when the arteriole constricts blood bypasses the surface loops.
 *    Every red blood cell follows one of these routes, inside the lumen.
 *  • Sweat glands secrete sweat that travels up the duct to a pore; EVAPORATION of the water transfers thermal
 *    energy away from the skin.
 *  • Shivering: skeletal muscles contract rapidly; respiration in the muscle cells releases heat (small, slow motion).
 *  • Hair erection (SUPPORTING CONTEXT, not required by the specification): in the cold the arrector pili muscles
 *    contract and pull the hairs more upright; in the warm they relax and the hairs lie flatter. In furry mammals the
 *    raised hairs trap a thicker insulating layer of air; human body hair is too sparse for this to help much.
 *
 * All changes are driven by the shared body simulation through setOption (dilation, sweat, shiver, skinTemp, coreTemp);
 * hair erection follows the same signals (it rises as the arterioles constrict or shivering starts).
 * Options: dilation (0 constricted · 0.5 normal · 1 dilated), sweat, shiver (0–1), preset ('hot'|'normal'|'cold'),
 *   skinTemp / coreTemp (°C), shunt (bool), playing, labels, settle.
 */
import { THREE, V, PAL, bioMat, impulseMat, Pathway, curve, striationTexture, backdrop, lightRig, anchors, labelSprite, arrow, rng, approach, clamp } from './common.js';

/** A closed slab between two height fields over a rectangle (natural layer shapes instead of boxes). */
function slabGeo(fTop, fBot, { x0, x1, z0, z1, nx = 64, nz = 12 }) {
  const pos = [], idx = [];
  const add = (x, y, z) => { pos.push(x, y, z); return pos.length / 3 - 1; };
  const X = i => x0 + (x1 - x0) * i / nx, Z = k => z0 + (z1 - z0) * k / nz;
  const grid = (f, flip) => { const base = pos.length / 3; for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) add(X(i), f(X(i), Z(k)), Z(k));
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const a = base + k * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); } };
  grid(fTop, false); grid(fBot, true);
  const wall = (pts, flip) => { const base = pos.length / 3; pts.forEach(([x, z]) => { add(x, fTop(x, z), z); add(x, fBot(x, z), z); });
    for (let i = 0; i < pts.length - 1; i++) { const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); } };
  wall(Array.from({ length: nx + 1 }, (_, i) => [X(i), z1]), false);  // front (cut face), normal +z
  wall(Array.from({ length: nx + 1 }, (_, i) => [X(i), z0]), true);   // back, normal −z
  wall(Array.from({ length: nz + 1 }, (_, k) => [x0, Z(k)]), false);  // left, normal −x
  wall(Array.from({ length: nz + 1 }, (_, k) => [x1, Z(k)]), true);   // right, normal +x
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function buildSkin({ quality = 'high' } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group(); const R = rng(41);
  backdrop(group, '#1d2156', '#05060f');
  lightRig(group, { sky: 0xf6f0ff, ground: 0x2a2040, keyPos: [5, 14, 12] });
  const fog = new THREE.FogExp2(0x070818, 0.008);
  const S = { playing: true, dilation: 0.5, sweat: 0.1, shiver: 0, preset: 'normal', skinTemp: 33, coreTemp: 37.0, shunt: true, labels: true };
  const cur = { dil: 0.5, sweat: 0.1, shiver: 0, hair: 0 };
  const W = 16, x0 = -W / 2, x1 = W / 2;
  const ZF = -0.45, ZB = -4.5; // cut face (front) and back of the block
  const ZC = ZF + 0.06;        // structures shown in section sit on the cut face

  /* ── layer surfaces */
  const AX = -5.4, VX = -2.2;            // arteriole and venule of the detailed vascular unit
  const LOOPS = [AX + 0.75, AX + 1.6];   // capillary loops (in dermal papillae)
  const PAP = 0.85;                      // papilla spacing
  const surf = (x, z) => 0.05 * Math.sin(x * 1.3 + z * 0.7) + 0.035 * Math.sin(x * 2.9 - z * 1.7);
  const papilla = x => Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * (x - LOOPS[0]) / PAP), 1.6);
  const epiBot = (x, z) => surf(x, z) - 0.74 + 0.3 * papilla(x);
  const cornBot = (x, z) => surf(x, z) - 0.11;
  const dermBot = (x, z) => -4.55 + 0.12 * Math.sin(x * 0.8 + z) + 0.06 * Math.sin(x * 2.1);
  const fatBot = (x, z) => -7.25 + 0.1 * Math.sin(x * 0.6 - z * 0.5);
  const box = { x0, x1, z0: ZB, z1: ZF, nx: low ? 200 : 340, nz: low ? 6 : 10 };
  const layer = (fT, fB, color, pick, extra = {}) => { const m = new THREE.Mesh(slabGeo(fT, fB, box), bioMat({ color, roughness: 0.72, mottle: 0.3, ...extra })); m.userData.pick = pick; group.add(m); return m; };
  layer(surf, cornBot, 0xe2b896, 'epidermis: outer layer of dead, flattened cells');
  layer(cornBot, epiBot, PAL.epidermis, 'epidermis (living layer)');
  layer(epiBot, dermBot, PAL.dermis, 'dermis (connective tissue with blood vessels, nerves, glands and hair follicles)', { mottle: 0.2 });
  layer(dermBot, fatBot, 0xf3d79a, 'subcutaneous fat (adipose tissue): insulation and an energy store', { mottle: 0.15 });
  // fat lobules on the cut face (rounded clusters of fat cells, as in a real section)
  const lobGeo = new THREE.IcosahedronGeometry(1, low ? 1 : 2); lobGeo.scale(1, 0.8, 0.3);
  const lobList = []; for (let x = x0 + 0.5; x < x1 - 0.4; x += 0.95) for (let y = -5.0; y > -7.0; y -= 0.85) { const r = 0.34 + R() * 0.16; lobList.push({ p: [x + (R() - 0.5) * 0.3, y + (R() - 0.5) * 0.2, ZF - 0.02], s: r, c: R() < 0.5 ? 0xf6dfa8 : 0xeccb82 }); }
  const lobes = new THREE.InstancedMesh(lobGeo, bioMat({ color: 0xffffff, roughness: 0.5, mottle: 0.1 }), lobList.length);
  const d0 = new THREE.Object3D(), col = new THREE.Color();
  lobList.forEach((l, i) => { d0.position.set(...l.p); d0.scale.setScalar(l.s); d0.updateMatrix(); lobes.setMatrixAt(i, d0.matrix); lobes.setColorAt(i, col.set(l.c)); });
  lobes.userData.pick = 'fat (adipose) tissue: lobules of fat cells'; lobes.userData.noOcclude = true; group.add(lobes);
  // skeletal muscle below the fat
  const musStrip = striationTexture(10); musStrip.repeat.set(6, 1);
  const muscle = new THREE.Group(); group.add(muscle);
  for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, W - 0.4, 18), bioMat({ color: PAL.muscle, map: musStrip, roughness: 0.6 })); f.rotation.z = Math.PI / 2; f.position.set(0, -7.85 - (i % 2) * 0.8, -3.6 + i * 0.85); f.userData.pick = 'skeletal muscle (shivers when cold)'; muscle.add(f); }

  /* ── blood vessels: one connected network */
  const art = bioMat({ color: PAL.artery, roughness: 0.42 }), vein = bioMat({ color: PAL.vein, roughness: 0.42 });
  const capMat = bioMat({ color: 0xd04a52, roughness: 0.45 });
  const tube = (pts, r, mat, pick, seg = 64) => { const m = new THREE.Mesh(new THREE.TubeGeometry(curve(pts), seg, r, 12, false), mat); m.userData.pick = pick; group.add(m); return m; };
  const yArt = -4.95, yVein = -5.55, ySh = -3.75, yLow = -3.3;  // deep vessels, shunt level, start of the constricting segment
  const ySup = -1.55, yVen = -1.7;                               // superficial arteriole and venule (just below the papillae)
  const zA = ZC - 0.02, zVn = ZC + 0.22;                         // arterial side slightly behind the venous side
  const artPts = [V(x0, yArt + 0.05, zA), V(-4, yArt, zA), V(0, yArt + 0.08, zA), V(x1, yArt, zA)];
  const veinPts = [V(x0, yVein, zVn), V(-4, yVein - 0.05, zVn), V(0, yVein, zVn), V(x1, yVein + 0.05, zVn)];
  tube(artPts, 0.3, art, 'small artery (deep vascular plexus)', 80);
  tube(veinPts, 0.36, vein, 'small vein (deep vascular plexus)', 80);
  // arteriole: lower part (fixed), then the constricting segment (diameter changes) up to the superficial arteriole
  const cyl = (a, b, r, mat) => { const d = b.clone().sub(a), L = d.length(); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 18, 1), mat); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); group.add(m); return m; };
  cyl(V(AX, yArt, zA), V(AX, yLow - 0.02, zA), 0.2, art).userData.pick = 'arteriole (from the deep artery)';
  const RA = 0.19; // arteriole radius when normal (scale 1)
  const arteriole = cyl(V(AX, yLow, zA), V(AX, ySup, zA), RA, art); arteriole.userData.pick = 'arteriole supplying the skin capillaries: its diameter changes';
  const ringGeo = new THREE.TorusGeometry(RA + 0.015, 0.045, 6, 20); ringGeo.rotateX(Math.PI / 2);
  const ringMat = bioMat({ color: 0xe08a86, roughness: 0.55 });
  const NR = 7; const rings = new THREE.InstancedMesh(ringGeo, ringMat, NR); rings.userData.pick = 'ring of smooth muscle in the arteriole wall'; group.add(rings);
  // superficial arteriole and capillary loops into the papillae, superficial venule, venule down to the vein
  const supArt = [V(AX, ySup, zA), V(AX + 0.35, ySup + 0.05, zA), V(LOOPS[1] + 0.25, ySup + 0.02, zA)];
  tube(supArt, 0.1, art, 'small arteriole under the epidermis', 20);
  const supVen = [V(LOOPS[0] - 0.25, yVen, zVn), V(VX - 0.4, yVen - 0.02, zVn), V(VX, yVen - 0.1, zVn)];
  tube(supVen, 0.11, vein, 'small venule under the epidermis', 20);
  const loopTop = x => epiBot(x, ZF) - 0.12;
  const loopPts = x => [V(x - 0.13, ySup, zA), V(x - 0.13, (ySup + loopTop(x)) / 2, zA + 0.05), V(x - 0.09, loopTop(x) - 0.05, zA + 0.1), V(x, loopTop(x), zA + 0.12), V(x + 0.09, loopTop(x) - 0.05, zA + 0.14), V(x + 0.13, (yVen + loopTop(x)) / 2, zVn - 0.05), V(x + 0.13, yVen, zVn)];
  const capCrvs = LOOPS.map(x => { const pts = loopPts(x); const m = tube(pts, 0.085, capMat, 'capillary loop near the skin surface (heat is transferred from the blood here)', 40); return curve(pts); });
  tube([V(VX, yVen - 0.1, zVn), V(VX, (yVen + yVein) / 2, zVn), V(VX, yVein, zVn)], 0.17, vein, 'venule (to the deep vein)', 20);
  // shunt vessel: from the arteriole BELOW its constricting segment to the venule
  const shuntPts = [V(AX, ySh, zA), V(AX + 0.8, ySh - 0.1, (zA + zVn) / 2), V(VX - 0.8, ySh - 0.1, (zA + zVn) / 2), V(VX, ySh, zVn)];
  const shunt = tube(shuntPts, 0.12, bioMat({ color: 0xb8384a, roughness: 0.5 }), 'shunt vessel: lets blood bypass the surface capillaries', 30);

  // red blood cells: every route stays inside the lumen (offsets are smaller than the narrowest vessel on the route)
  const rbcGeo = new THREE.SphereGeometry(0.065, 10, 6); rbcGeo.scale(1, 0.45, 1);
  const pathPts = (...segs) => segs.flat();
  const inArt = [V(AX - 2.6, yArt + 0.04, zA), V(AX - 0.4, yArt, zA), V(AX, yArt + 0.2, zA)];
  const outVein = [V(VX, yVein + 0.2, zVn), V(VX + 0.4, yVein, zVn), V(VX + 2.6, yVein, zVn)];
  const surfRoutes = LOOPS.map(x => curve(pathPts(inArt, [V(AX, ySh, zA), V(AX, ySup - 0.05, zA), V(AX + 0.3, ySup, zA)], loopPts(x), [V(VX - 0.3, yVen - 0.03, zVn), V(VX, yVen - 0.25, zVn)], outVein)));
  const shuntRoute = curve(pathPts(inArt, [V(AX, ySh + 0.12, zA)], shuntPts.slice(1, 3), [V(VX, ySh - 0.12, zVn)], outVein));
  const routes = [...surfRoutes, shuntRoute]; const lens = routes.map(r => r.getLength());
  const N = low ? 60 : 110;
  const cells = new THREE.InstancedMesh(rbcGeo, bioMat({ color: PAL.blood, roughness: 0.4 }), N); cells.userData.pick = 'red blood cells'; cells.frustumCulled = false; group.add(cells);
  const cellData = Array.from({ length: N }, (_, i) => ({ u: R(), k: i / N, loop: i % LOOPS.length, spin: new THREE.Euler(R() * 6, R() * 6, 0), off: V((R() - 0.5) * 0.03, (R() - 0.5) * 0.03, (R() - 0.5) * 0.03) }));

  /* ── heat transfer arrows above the capillary loops (size and opacity follow surface blood flow) */
  const heat = new THREE.Group(); group.add(heat);
  const heatArrows = [-5.4, -4.2, -3.0].map(x => { const a = arrow(V(x, 0.3, -1.2), V(x + 0.2, 2.2, -1.2), 0xff9a4a, 0.06, 0.9); a.userData.pick = 'thermal energy transferred from the skin to the surroundings'; heat.add(a); a.traverse(m => { if (m.material) { m.material.transparent = true; m.material.depthWrite = false; } }); return a; });

  /* ── hairs: follicle, hair shaft, bulb, sebaceous gland and arrector pili muscle */
  const hairMat = bioMat({ color: 0x4a3020, roughness: 0.55, mottle: 0.05 });
  const follMat = bioMat({ color: 0xf0d2bc, roughness: 0.6 });
  const pilMat = bioMat({ color: 0xc8605e, roughness: 0.55 });
  const sebMat = bioMat({ color: 0xf2df9a, roughness: 0.5 });
  const spindle = new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return new THREE.Vector2(Math.max(0.004, 0.12 * Math.pow(Math.sin(Math.PI * t), 0.8)), t - 0.5); }), 12);
  const FL = 2.6;                          // follicle length below the surface
  const TILT_FLAT = 0.95, TILT_UP = 0.42;  // angle of the hair from the vertical (radians): relaxed (flat) → raised
  const hairUnits = [];
  const makeHair = (hx, hz, sectioned) => {
    const top = V(hx, surf(hx, hz) - 0.02, hz);
    const pivot = new THREE.Group(); pivot.position.copy(top); group.add(pivot);
    const shaftPts = [V(0, -FL + 0.25, 0), V(0, -1.2, 0), V(0, 0, 0), V(0.02, 1.1, 0), V(0.12, 2.1, -0.04), V(0.3, 2.9, -0.1)];
    const shaft = new THREE.Mesh(new THREE.TubeGeometry(curve(shaftPts), 40, 0.05, 8, false), hairMat); shaft.userData.pick = 'hair shaft (dead cells containing keratin)'; pivot.add(shaft);
    if (sectioned) {
      const foll = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, FL, 16, 1, true), follMat); foll.position.y = -FL / 2; foll.userData.pick = 'hair follicle'; pivot.add(foll);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 12), follMat); bulb.scale.set(1, 1.25, 1); bulb.position.y = -FL; bulb.userData.pick = 'hair bulb (where the hair grows)'; pivot.add(bulb);
      const pap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), bioMat({ color: 0xc0505a })); pap.position.y = -FL - 0.08; pivot.add(pap);
      const seb = new THREE.Group(); [[0, 0, 0.17], [-0.12, 0.16, 0.13], [-0.06, -0.15, 0.13]].forEach(([dx, dy, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), sebMat); m.position.set(-0.26 + dx, dy, 0.05); seb.add(m); });
      seb.position.y = -0.95; seb.children.forEach(m => m.userData.pick = 'sebaceous (oil) gland'); pivot.add(seb);
      const pili = new THREE.Mesh(spindle, pilMat); pili.userData.pick = 'arrector pili muscle: contracts in the cold to raise the hair'; group.add(pili);
      const fixB = V(hx + 1.05, epiBot(hx + 1.05, hz) - 0.12, hz + 0.02); // fixed end: just under the epidermis, on the side the hair slopes towards
      hairUnits.push({ pivot, pili, fixB, attachLocal: V(0.14, -1.75, 0), L0: 0 });
    } else hairUnits.push({ pivot });
    pivot.rotation.z = -TILT_FLAT;
    return pivot;
  };
  const sectioned = low ? [0.9] : [0.9, 7.2];
  sectioned.forEach(x => makeHair(x, ZC + 0.02, true));
  const extraHairs = low ? 6 : 14; for (let i = 0; i < extraHairs; i++) makeHair(x0 + 0.8 + R() * (W - 1.6), -1.2 - R() * 3.0, false);

  /* ── sweat glands: coiled secretory part, continuous duct, pore at the surface */
  const sweatMatGl = bioMat({ color: 0xe8d8c8, roughness: 0.5, opacity: 0.55 });
  const sweatGlands = [];
  const makeGland = (SX, sz) => {
    const c = V(SX, -4.25, sz), pts = [];
    for (let i = 0; i <= 90; i++) { const t = i / 90 * Math.PI * 2; const p = 3, q = 7; const r = 0.32 + 0.12 * Math.cos(q * t); pts.push(V(c.x + r * Math.cos(p * t), c.y + 0.14 * Math.sin(q * t), c.z + r * Math.sin(p * t) * 0.6)); }
    const yE = epiBot(SX + 0.05, ZF), ySurf = surf(SX + 0.1, ZF - 0.12);
    const duct = [V(SX + 0.32, -4.1, sz), V(SX + 0.2, -3.3, sz), V(SX - 0.05, -2.3, sz), V(SX + 0.1, -1.2, sz), V(SX, yE + 0.02, sz)];
    for (let k = 1; k <= 4; k++) { const t = k / 4; duct.push(V(SX + 0.1 * Math.sin(t * Math.PI * 3), yE + (ySurf - yE) * t, sz + (ZF - 0.12 - sz) * t)); } // corkscrew through the epidermis
    const all = [...pts, ...duct];
    const crv = curve(all);
    const m = new THREE.Mesh(new THREE.TubeGeometry(crv, low ? 220 : 380, 0.085, 8, false), sweatMatGl); m.userData.pick = 'sweat gland (coiled) and its duct'; group.add(m);
    const ductCrv = curve(duct);
    const pore = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 6, 16), bioMat({ color: 0x9c6c50 })); pore.rotation.x = Math.PI / 2; pore.position.set(SX + 0.1, ySurf + 0.01, ZF - 0.12); pore.userData.pick = 'sweat pore'; group.add(pore);
    sweatGlands.push({ SX, ductCrv, ductLen: ductCrv.getLength(), pore: pore.position.clone() });
  };
  makeGland(2.6, ZC + 0.02); if (!low) makeGland(-7.0, ZC + 0.02);
  // sweat moving up the ducts (instanced droplets) and sweat on the surface
  const NS = low ? 24 : 44;
  const sweatDrops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8fd3ff, emissive: 0x2a7ab0, emissiveIntensity: 0.5, roughness: 0.1 }), NS);
  sweatDrops.frustumCulled = false; sweatDrops.userData.pick = 'sweat moving up the duct'; group.add(sweatDrops);
  const sdData = Array.from({ length: NS }, (_, i) => ({ u: R(), k: i / NS, g: i % sweatGlands.length }));
  const dropMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.05, transparent: true, opacity: 0.8 });
  const drops = [];
  sweatGlands.forEach((g, gi) => [[0, 0], [0.5, -0.5], [-0.45, -0.8], [0.9, -1.4], [-0.9, -1.9], [0.3, -2.4]].forEach(([dx, dz], i) => {
    const x = g.pore.x + dx, z = ZF - 0.15 + dz; const d = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10), dropMat); d.position.set(x, surf(x, z) + 0.06, z); d.userData.pick = 'sweat on the skin surface'; d.userData.k = i / 6; group.add(d); drops.push(d);
  }));
  // evaporation: water vapour rising and fading
  const vapGeo = new THREE.SphereGeometry(0.08, 8, 6); const vapMat = new THREE.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.55, depthWrite: false });
  const NV = low ? 14 : 28; const vap = new THREE.InstancedMesh(vapGeo, vapMat, NV); vap.frustumCulled = false; vap.userData.pick = 'water evaporating from the sweat (transfers thermal energy away)'; group.add(vap);
  const vapData = Array.from({ length: NV }, (_, i) => { const g = sweatGlands[i % sweatGlands.length]; return { t: R(), x: g.pore.x + (R() - 0.5) * 2.4, z: -0.7 - R() * 2.6, k: i / NV }; });

  /* ── thermoreceptors: free nerve endings below the epidermis → sensory neurone towards the thermoregulatory centre */
  const TX = 4.3;
  const nCrv = curve([V(TX, epiBot(TX, ZF) - 0.22, ZC), V(TX + 0.25, -2.2, ZC), V(TX + 0.4, -3.6, ZC + 0.05), V(TX + 1.3, -4.75, ZC + 0.1), V(x1, -4.85, ZC + 0.1)]);
  const nMat = impulseMat(0xb9c3dc, { swell: 0.03, width: 0.07, emissiveStrength: 0.8 });
  const nerve = new THREE.Mesh(new THREE.TubeGeometry(nCrv, 60, 0.07, 8, false), nMat); nerve.userData.pick = 'sensory neurone from the thermoreceptors'; group.add(nerve);
  const endMat = bioMat({ color: PAL.sensory, emissive: PAL.sensory, emissiveIntensity: 0.25 });
  const nTop = nCrv.getPointAt(0);
  for (let k = 0; k < 6; k++) { const a = -0.5 + k * 0.6; const to = V(TX + Math.sin(a) * 0.55, epiBot(TX + Math.sin(a) * 0.55, ZF) - 0.05, ZC + 0.05 * Math.cos(a)); const e = new THREE.Mesh(new THREE.TubeGeometry(curve([nTop, nTop.clone().lerp(to, 0.5).add(V(0, 0.06, 0)), to]), 6, 0.03, 5, false), endMat); e.userData.pick = 'thermoreceptor (free nerve ending): detects temperature change'; group.add(e); }
  const nPath = new Pathway([{ mat: nMat, len: nCrv.getLength() }]);

  /* ── labels (core GCSE structures first) */
  const lab = (t, p, priority = 0) => { const s = labelSprite(t, { priority }); s.position.copy(p); group.add(s); return s; };
  const g0 = sweatGlands[0];
  const labels = [
    lab('Epidermis', V(x0 + 0.9, -0.3, ZF + 0.1), 4), lab('Dermis', V(x0 + 0.9, -2.8, ZF + 0.1), 4), lab('Subcutaneous fat', V(x0 + 1.3, -6.1, ZF + 0.2), 3), lab('Skeletal muscle', V(x0 + 1.6, -8.3, 1.2), 3),
    lab('Arteriole', V(AX - 0.6, -2.5, zA + 0.3), 6), lab('Capillaries', V(LOOPS[0], ySup + 0.15, zA + 0.4), 6), lab('Venule', V(VX + 0.4, -2.5, zVn + 0.2), 2), lab('Shunt vessel', V((AX + VX) / 2, ySh - 0.35, zVn + 0.2), 3),
    lab('Sweat gland', V(g0.SX, -4.75, ZC + 0.4), 6), lab('Sweat duct', V(g0.SX - 0.1, -2.6, ZC + 0.3), 2), lab('Sweat pore', g0.pore.clone().add(V(0, 0.3, 0)), 1),
    lab('Hair', V(sectioned[0] + 1.6, 1.3, ZC), 2), lab('Hair follicle', V(sectioned[0] - 0.9, -1.9, ZC + 0.3), 2), lab('Arrector pili muscle', V(sectioned[0] + 0.4, -1.55, ZC + 0.3), 2), lab('Sebaceous gland', V(sectioned[0] - 0.5, -0.45, ZC + 0.3), 0),
    lab('Thermoreceptors', V(TX, epiBot(TX, ZF) - 0.3, ZC + 0.3), 5), lab('To the thermoregulatory centre →', V(TX + 2.8, -4.4, ZC + 0.4), 3)
  ];

  /* ── animation */
  let T = 0;
  const M4 = new THREE.Matrix4(), P = V(), Q = new THREE.Quaternion(), Sc = V(1, 1, 1), A = V(), up = V(0, 1, 0), dir = V();
  function apply(dt) {
    cur.dil = approach(cur.dil, S.dilation, dt, 1.6); cur.sweat = approach(cur.sweat, S.sweat, dt, 1.2); cur.shiver = approach(cur.shiver, S.shiver, dt, 2);
    // hair erection follows the same cold signals as vasoconstriction and shivering
    const hairTarget = clamp(Math.max((0.5 - S.dilation) / 0.3, S.shiver * 1.2), 0, 1);
    cur.hair = approach(cur.hair, hairTarget, dt, 1.4);
    // arteriole diameter: 0.45× (constricted) … 1.6× (dilated); x/z scale only — position never changes
    const k = 0.45 + cur.dil * 1.15; arteriole.scale.set(k, 1, k);
    const dd = new THREE.Object3D(); for (let i = 0; i < NR; i++) { dd.position.set(AX, yLow + 0.12 + i * (ySup - yLow - 0.24) / (NR - 1), zA); dd.scale.set(k, 1 + (1 - k) * 0.4, k); dd.updateMatrix(); rings.setMatrixAt(i, dd.matrix); } rings.instanceMatrix.needsUpdate = true;
    ringMat.color.set(cur.dil < 0.4 ? 0xc85a5a : 0xe8a0a0); // contracted rings: darker AND the vessel is visibly narrower (shape, not colour only)
    capMat.color.setHSL(0.99, 0.62, 0.32 + cur.dil * 0.16);
    const surfShare = clamp(0.08 + cur.dil * 0.84, 0.05, 0.95);
    for (let i = 0; i < N; i++) {
      const c = cellData[i]; const surf_ = c.k < surfShare; const ri = surf_ ? c.loop : routes.length - 1; const crv = routes[ri], L = lens[ri];
      c.u = (c.u + dt * 0.11 * (12 / L) * (S.playing ? 1 : 0)) % 1;
      crv.getPointAt(c.u, P); P.add(c.off); c.spin.x += dt * 0.8; Q.setFromEuler(c.spin);
      const edge = Math.min(1, c.u * 14, (1 - c.u) * 14); Sc.setScalar(Math.max(0.001, edge)); M4.compose(P, Q, Sc); cells.setMatrixAt(i, M4);
    }
    cells.instanceMatrix.needsUpdate = true;
    const h = clamp((cur.dil - 0.15) / 0.85, 0, 1);
    heatArrows.forEach((a, i) => { a.scale.setScalar(0.35 + h * 0.75); a.traverse(m => { if (m.material) m.material.opacity = 0.15 + h * 0.75; }); a.visible = h > 0.03 || i === 1; });
    // hairs and arrector pili
    const tilt = TILT_FLAT + (TILT_UP - TILT_FLAT) * cur.hair;
    for (const u of hairUnits) {
      u.pivot.rotation.z = -tilt; u.pivot.updateMatrixWorld();
      if (!u.pili) continue;
      A.copy(u.attachLocal).applyMatrix4(u.pivot.matrixWorld);
      dir.copy(u.fixB).sub(A); const L = dir.length(); if (!u.L0) u.L0 = L;
      u.pili.position.copy(A).lerp(u.fixB, 0.5); u.pili.quaternion.setFromUnitVectors(up, dir.normalize());
      const thick = Math.sqrt(u.L0 / L) * (1 + 0.25 * cur.hair); u.pili.scale.set(thick, L, thick);
    }
    // sweat
    for (let i = 0; i < NS; i++) {
      const s = sdData[i], g = sweatGlands[s.g]; const on = s.k < cur.sweat;
      if (S.playing) s.u = (s.u + dt * 0.35 * (0.3 + cur.sweat) * (3 / g.ductLen)) % 1;
      g.ductCrv.getPointAt(s.u, P); Sc.setScalar(on ? Math.min(1, s.u * 10, (1 - s.u) * 10) : 0.001); M4.compose(P, Q.identity(), Sc); sweatDrops.setMatrixAt(i, M4);
    }
    sweatDrops.instanceMatrix.needsUpdate = true;
    drops.forEach(dr => { const on = clamp((cur.sweat - dr.userData.k * 0.8) * 3, 0, 1); dr.visible = on > 0.02; dr.scale.set(on, on * 0.45, on); });
    for (let i = 0; i < NV; i++) {
      const v = vapData[i]; if (S.playing) v.t = (v.t + dt * 0.18) % 1;
      const on = v.k < cur.sweat ? 1 : 0; const s = on * (0.6 + v.t * 0.9) * Math.sin(Math.PI * v.t);
      P.set(v.x + Math.sin(v.t * 5 + i) * 0.15, 0.25 + v.t * 2.6, v.z); Sc.setScalar(Math.max(0.001, s)); M4.compose(P, Q.identity(), Sc); vap.setMatrixAt(i, M4);
    }
    vap.instanceMatrix.needsUpdate = true;
    // shivering: small, gentle oscillation
    muscle.children.forEach((f, i) => { const a = cur.shiver * 0.035 * Math.sin(T * 12 + i * 1.7); f.position.x = a; f.scale.set(1 + cur.shiver * 0.04 * Math.abs(Math.sin(T * 12 + i)), 1, 1 + cur.shiver * 0.04 * Math.abs(Math.sin(T * 12 + i))); });
    // impulses from the thermoreceptors: frequency rises with the difference from the normal skin temperature
    const rate = 0.25 + Math.min(1.2, Math.abs(S.skinTemp - 33) * 0.12);
    const Ln = nPath.total, sp = 3.2, gap = Ln / sp / rate;
    const fronts = []; for (let k2 = 0; k2 < 3; k2++) { const tt = (T + k2 * gap) % (gap * 3); const s = tt * sp; if (s < Ln + 0.3) fronts.push(s); } nPath.setFronts(fronts);
    shunt.visible = true;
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
    sweating: cur.sweat > 0.5 ? 'more sweat — evaporation transfers thermal energy from the skin' : cur.sweat > 0.15 ? 'some sweat' : 'little or no sweat',
    shivering: cur.shiver > 0.3 ? 'shivering — muscles contract rapidly; respiration releases heat' : 'no shivering',
    hairs: cur.hair > 0.5 ? 'arrector pili muscles contracted — hairs raised (little effect in humans)' : 'arrector pili muscles relaxed — hairs lie flat',
    heatLoss: cur.dil > 0.65 || cur.sweat > 0.5 ? 'increased' : cur.dil < 0.35 ? 'reduced' : 'normal'
  });

  const env = {
    group, fog, background: 0x070818, minDistance: 2, maxDistance: 60, near: 0.05, far: 300,
    legend: [
      { label: 'Arteriole: its diameter changes — it does not move', color: PAL.artery },
      { label: 'Vein / venule', color: PAL.vein },
      { label: 'Orange arrows: thermal energy transferred to the surroundings', color: 0xff9a4a },
      { label: 'Pale blue: sweat (water evaporates from it)', color: 0xbfe6ff },
      { label: 'Arrector pili muscle (raises the hair)', color: 0xc8605e },
      { label: 'Gold band: nerve impulse from a thermoreceptor', color: PAL.impulse }
    ],
    legendNote: 'Section of skin about 4 mm deep; structures simplified and enlarged for clarity. Vessel changes are in diameter only — skin capillaries do not move towards or away from the surface.',
    views: {
      overview: { pos: [1.5, 2.6, 21], target: [0, -3.3, 0], fov: 46 },
      vessels: { pos: [-2.9, -0.7, 12.2], target: [-2.9, -2.5, 0], fov: 46 },
      arteriole: { pos: [-4.6, -2.3, 5.2], target: [-5.2, -2.6, 0], fov: 42 },
      surface: { pos: [0, 3.8, 9], target: [0, 0.0, -1], fov: 44 },
      hair: { pos: [1.4, -0.2, 7], target: [0.6, -1.0, 0], fov: 44 },
      sweat: { pos: [3.0, -1.0, 8.5], target: [2.6, -2.0, 0], fov: 46 },
      receptor: { pos: [4.8, -1.2, 5.5], target: [4.4, -1.6, 0], fov: 44 },
      muscle: { pos: [0, -6.2, 10], target: [0, -7.8, 0], fov: 44 }
    },
    anchors: anchors({ epidermis: [x0 + 2, -0.35, ZF + 0.1], dermis: [x0 + 2.2, -2.6, ZF + 0.1], fat: [x0 + 2.4, -6.0, ZF + 0.2], muscle: [-3, -7.9, 1.4], arteriole: [AX, -2.9, zA + 0.25], rings: [AX, -2.2, zA + 0.3],
      capillaries: [LOOPS[1], loopTop(LOOPS[1]) - 0.1, zA + 0.2], shunt: [(AX + VX) / 2, ySh, zVn + 0.1], artery: [-2, yArt, zA + 0.3], vein: [1, yVein, zVn + 0.3], venule: [VX, -2.8, zVn + 0.1],
      sweatGland: [g0.SX, -4.25, ZC + 0.3], sweatDuct: [g0.SX - 0.05, -2.3, ZC + 0.15], sweat: [g0.pore.x + 0.5, 0.3, -0.8], pore: g0.pore, evaporation: [g0.pore.x, 1.6, -0.6], heat: [-4.2, 1.4, -1.0],
      hair: [sectioned[0] + 1.2, 0.9, ZC], follicle: [sectioned[0] - 0.7, -1.6, ZC + 0.2], arrectorPili: [sectioned[0] + 0.5, -1.15, ZC + 0.2],
      thermoreceptor: [TX, epiBot(TX, ZF) - 0.25, ZC + 0.2], sensoryNerve: [TX + 0.5, -3.9, ZC + 0.2] }),
    update(dt) { if (S.playing) T += dt; apply(dt); },
    setOption(k, v) {
      if (k === 'preset') preset(v);
      else if (k === 'dilation' || k === 'sweat' || k === 'shiver') { S[k] = clamp(+v, 0, 1); S.preset = 'custom'; }
      else if (k === 'skinTemp' || k === 'coreTemp') S[k] = +v;
      else if (k === 'playing') S.playing = !!v;
      else if (k === 'shunt') S.shunt = !!v;
      else if (k === 'labels') { S.labels = !!v; labels.forEach(l => l.visible = S.labels); }
      else if (k === 'settle') { cur.dil = S.dilation; cur.sweat = S.sweat; cur.shiver = S.shiver; cur.hair = clamp(Math.max((0.5 - S.dilation) / 0.3, S.shiver * 1.2), 0, 1); }
      apply(0);
    },
    getState() { return { preset: S.preset, dilation: +cur.dil.toFixed(2), sweat: +cur.sweat.toFixed(2), shiver: +cur.shiver.toFixed(2), hairRaised: +cur.hair.toFixed(2), arterioleDiameterRel: +(0.45 + cur.dil * 1.15).toFixed(2), skinTemp: S.skinTemp, coreTemp: S.coreTemp, ...words() }; },
    dispose() { }
  };
  return env;
}
