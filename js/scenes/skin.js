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
 *    Every red blood cell follows one of these routes, inside the lumen. V1.1.1: the network is built from shared centre
 *    lines (each branch starts on its parent's centre line; the terminal arteriole runs on into the last capillary loop
 *    and the first loop into the venule), the cells move along the same centre lines, colour changes gradually from
 *    oxygenated to deoxygenated, and env.selfCheck() verifies lumens, junctions and the arrector pili (tests/continuity.e2e.mjs).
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
  const LOOPS = [AX + 0.75, AX + 1.6, AX + 2.45]; // capillary loops (in dermal papillae)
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

  /* ── blood vessels: ONE connected network (V1.1.1)
   * Each vessel is a tube built around a centre line. A branch's centre line starts ON its parent's centre line (and the
   * branch flares slightly where it leaves, like a real junction), bends are part of the same tube, and the terminal
   * arteriole runs on into the last capillary loop while the first loop runs on into the venule, so every lumen is
   * continuous. Colour changes gradually from oxygenated (red) through the capillary loops (purple) to deoxygenated
   * (blue). The red blood cells follow exactly these centre lines. Vasodilation/constriction changes only the RADIUS of
   * the arteriole's muscular segment: no centre line ever moves, so the vessel depth never changes. */
  const yArt = -4.95, yVein = -5.5, ySh = -3.75, yLow = -3.35;   // deep vessels, shunt level, start of the constricting segment
  const ySup = -1.55, yVen = -1.72;                              // superficial arteriole and venule (just below the papillae)
  const zA = ZF + 0.2, zVn = ZF + 0.44;                           // on the cut face; arterial side slightly behind the venous side
  const zDA = ZF + 0.02, zDV = ZF + 0.28;                         // deep plexus: half set into the cut face
  const yBend = ySup - 0.45;                                      // top of the constricting segment (start of the bend)
  const RED = new THREE.Color(0xc4283a), PURP = new THREE.Color(0x8c3672), BLUE = new THREE.Color(0x33479c), tmpC = new THREE.Color();
  const mix3 = (t) => t < 0.5 ? tmpC.copy(RED).lerp(PURP, t * 2) : tmpC.copy(PURP).lerp(BLUE, t * 2 - 1);
  const vesMat = bioMat({ color: 0xffffff, vertexColors: true, roughness: 0.35, side: THREE.DoubleSide, transparent: true, opacity: 0.62 }); vesMat.depthWrite = false; // translucent walls: the blood cells can be seen inside the lumen
  const vessels = [];
  function vessel(pts, rFn, colFn, pick, seg = 80, radial = 14) {
    const crv = curve(pts), fr = crv.computeFrenetFrames(seg, false), RN = radial + 1;
    const C = [], N = [], pos = new Float32Array((seg + 1) * RN * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length), idx = [];
    for (let i = 0; i <= seg; i++) { C.push(crv.getPointAt(i / seg)); for (let j = 0; j <= radial; j++) { const a = j / radial * Math.PI * 2; const d = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)); N.push(d); nor.set([d.x, d.y, d.z], (i * RN + j) * 3); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < radial; j++) { const a = i * RN + j, b = a + RN; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, vesMat); m.userData.pick = pick; m.frustumCulled = false; group.add(m);
    const v = { crv, C, seg, mesh: m, rFn, colFn, len: crv.getLength(),
      shape(dil) { for (let i = 0; i <= seg; i++) { const r = rFn(C[i], i / seg, dil); for (let j = 0; j < RN; j++) { const d = N[i * RN + j], o = (i * RN + j) * 3; pos[o] = C[i].x + d.x * r; pos[o + 1] = C[i].y + d.y * r; pos[o + 2] = C[i].z + d.z * r; } } g.attributes.position.needsUpdate = true; g.computeBoundingSphere(); },
      colour(dil) { for (let i = 0; i <= seg; i++) { const c = colFn(i / seg, C[i], dil); for (let j = 0; j < RN; j++) col.set([c.r, c.g, c.b], (i * RN + j) * 3); } g.attributes.color.needsUpdate = true; },
      // parameter (0…1) of the centre-line sample nearest a point: used to join paths and to route blood cells
      uAt(p) { let best = 0, bd = 1e9; for (let i = 0; i <= 400; i++) { const d = crv.getPointAt(i / 400).distanceToSquared(p); if (d < bd) { bd = d; best = i / 400; } } return best; } };
    vessels.push(v); return v;
  }
  const lerp = (a, b, t) => a + (b - a) * t, smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const flare = (p, q, r, w = 0.12) => 1 + 0.45 * Math.exp(-((p.distanceTo(q) / w) ** 2)); // widening where a branch leaves its parent
  const CAP = 0.08;                                                                          // capillary radius
  const loopUp = (x, z0) => { const top = loopTop(x); return [V(x - 0.13, ySup + 0.25, z0), V(x - 0.13, (ySup + top) / 2, z0 + 0.04), V(x - 0.1, top - 0.08, zA + 0.1), V(x, top, zA + 0.12), V(x + 0.1, top - 0.08, zA + 0.14), V(x + 0.13, (yVen + top) / 2, zVn - 0.04), V(x + 0.13, yVen + 0.25, zVn)]; };
  const loopTop = x => epiBot(x, ZF) - 0.14;
  // deep (subcutaneous) plexus: small artery and its companion vein
  const deepMat = bioMat({ color: 0xffffff, vertexColors: true, roughness: 0.35, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }); deepMat.depthWrite = false;
  const deepArt = vessel([V(x0, yArt + 0.05, zDA), V(-4, yArt, zDA), V(0, yArt + 0.08, zDA), V(x1, yArt, zDA)], () => 0.19, () => RED, 'small artery (deep vascular plexus)', 120); deepArt.mesh.material = deepMat;
  const deepVein = vessel([V(x0, yVein, zDV), V(-4, yVein - 0.05, zDV), V(0, yVein, zDV), V(x1, yVein + 0.05, zDV)], () => 0.23, () => BLUE, 'small vein (deep vascular plexus)', 120); deepVein.mesh.material = deepMat;
  // arteriole: rises from the deep artery, its muscular segment (yLow → yBend) changes diameter, bends into the
  // superficial (sub-papillary) arteriole, which runs on as the terminal arteriole into the last capillary loop
  const AJ = deepArt.crv.getPointAt(deepArt.uAt(V(AX, yArt, zDA))), xLast = LOOPS[LOOPS.length - 1], xFirst = LOOPS[0];
  const artPts = [AJ, V(AX, yArt + 0.6, zA), V(AX, ySh, zA), V(AX, yLow, zA), V(AX, -2.4, zA), V(AX, yBend, zA), V(AX + 0.12, ySup - 0.12, zA), V(AX + 0.45, ySup, zA), V(xFirst, ySup + 0.01, zA), V((xFirst + xLast) / 2, ySup, zA), V(xLast - 0.45, ySup, zA), V(xLast - 0.22, ySup + 0.06, zA), ...loopUp(xLast, zA), V(xLast + 0.13, yVen + 0.05, zVn), V(xLast + 0.13, yVen, zVn)];
  const kDil = dil => 0.45 + dil * 1.15;                                                     // arteriole diameter: 0.45× … 1.6× normal
  const RA = 0.19, RS = 0.11;
  const loopT = (x, p) => p.x < x ? 0.08 + 0.42 * smoothstep(ySup, loopTop(x), p.y) : 0.5 + 0.45 * smoothstep(loopTop(x), yVen, p.y); // red → purple → blue round a loop
  const arteriole = vessel(artPts, (p, u, dil) => {
    const k = kDil(dil), rTop = RA * k, rSup = RS * (0.75 + 0.25 * k);
    let r;
    if (p.y < yBend && Math.abs(p.x - AX) < 0.06) r = RA * lerp(1, k, smoothstep(yLow - 0.2, yLow + 0.1, p.y)); // vertical: fixed part, then the muscular segment
    else if (p.x < xLast - 0.45) r = lerp(rTop, rSup, smoothstep(AX, AX + 0.6, p.x));                           // bend → superficial arteriole
    else r = p.x > xLast - 0.15 ? CAP : lerp(rSup, CAP, smoothstep(xLast - 0.45, xLast - 0.15, p.x));            // terminal arteriole → capillary loop
    return r * flare(p, AJ, r);
  }, (u, p) => mix3(p.x < xLast - 0.2 ? 0 : loopT(xLast, p)), 'arteriole: its muscular segment changes diameter', 220);
  // superficial venule: begins as the first capillary loop, collects the other loops, then descends to the deep vein
  const VJ = deepVein.crv.getPointAt(deepVein.uAt(V(VX, yVein, zDV))); // venule ends exactly on the vein's centre line
  const venPts = [...loopUp(xFirst, zA), V(xFirst + 0.13, yVen + 0.05, zVn), V(xFirst + 0.35, yVen, zVn), V((xFirst + VX) / 2, yVen - 0.02, zVn), V(VX - 0.45, yVen - 0.02, zVn), V(VX - 0.1, yVen - 0.15, zVn), V(VX, yVen - 0.5, zVn), V(VX, -2.6, zVn), V(VX, ySh, zVn), V(VX, yVein + 0.6, zVn), VJ];
  // the first point of venPts is ON the superficial arteriole's centre line (xFirst − 0.13, ySup)
  venPts[0] = V(xFirst - 0.13, ySup, zA);
  const venule = vessel(venPts, (p) => {
    let r;
    if (p.x < xFirst + 0.2 && p.y > yVen + 0.03) r = CAP;                                        // the first capillary loop
    else if (p.y > yVen - 0.12) r = lerp(CAP, 0.12, smoothstep(xFirst + 0.1, xFirst + 0.6, p.x));  // superficial venule
    else r = lerp(0.12, 0.17, smoothstep(yVen - 0.1, yVen - 0.8, p.y));                            // descending venule
    return r * flare(p, venPts[0], r, 0.1) * flare(p, VJ, r);
  }, (u, p) => mix3(p.x < xFirst + 0.2 && p.y > yVen + 0.03 ? loopT(xFirst, p) : lerp(0.95, 1, smoothstep(xFirst + 0.2, VX, p.x))), 'venule: collects blood from the capillary loops', 220);
  // the other capillary loops: each from the superficial arteriole to the superficial venule
  const midLoops = LOOPS.slice(1, -1).map(x => { const pts = [V(x - 0.13, ySup, zA), ...loopUp(x, zA), V(x + 0.13, yVen, zVn)];
    return vessel(pts, (p) => CAP * flare(p, pts[0], CAP, 0.09) * flare(p, pts[pts.length - 1], CAP, 0.09), (u, p) => mix3(loopT(x, p)), 'capillary loop near the skin surface (heat is transferred from the blood here)', 60); });
  // shunt vessel (arteriovenous anastomosis): leaves the arteriole BELOW its muscular segment and joins the descending venule
  const SA = V(AX, ySh, zA), SV = V(VX, ySh, zVn);
  const shuntPts = [SA, V(AX + 0.45, ySh - 0.22, zA + 0.05), V((AX + VX) / 2, ySh - 0.3, (zA + zVn) / 2), V(VX - 0.45, ySh - 0.22, zVn - 0.05), SV];
  const shunt = vessel(shuntPts, (p) => 0.11 * flare(p, SA, 0.11) * flare(p, SV, 0.11), (u) => mix3(0.15 + 0.7 * smoothstep(0.55, 1, u)), 'shunt vessel: an alternative route from the arteriole to the venule, bypassing the surface capillaries', 60);
  vessels.forEach(v => { v.shape(0.5); v.colour(0.5); });
  // smooth-muscle rings on the arteriole's muscular segment
  const ringGeo = new THREE.TorusGeometry(1, 0.22, 6, 20); ringGeo.rotateX(Math.PI / 2);
  const ringMat = bioMat({ color: 0xe08a86, roughness: 0.55 });
  const NR = 6; const rings = new THREE.InstancedMesh(ringGeo, ringMat, NR); rings.userData.pick = 'ring of smooth muscle in the arteriole wall'; group.add(rings);
  const ringY = i => yLow + 0.15 + i * (yBend - yLow - 0.35) / (NR - 1);

  // red blood cells: routes are made of the vessels' own centre lines, so cells are always inside a lumen
  const rbcGeo = new THREE.SphereGeometry(0.055, 10, 6); rbcGeo.scale(1, 0.45, 1);
  const piece = (v, ua, ub) => { const out = [], n = Math.max(2, Math.ceil(Math.abs(ub - ua) * v.len / 0.04)); for (let i = 0; i <= n; i++) out.push(v.crv.getPointAt(ua + (ub - ua) * i / n)); return out; };
  class Route { constructor(pts) { this.p = pts; this.c = [0]; for (let i = 1; i < pts.length; i++) this.c.push(this.c[i - 1] + pts[i].distanceTo(pts[i - 1])); this.L = this.c[this.c.length - 1]; }
    at(u, out) { const s = u * this.L; let lo = 0, hi = this.c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.c[m] <= s) lo = m; else hi = m; } const t = (s - this.c[lo]) / Math.max(1e-6, this.c[hi] - this.c[lo]); return out.copy(this.p[lo]).lerp(this.p[hi], t); } }
  const uArtIn = deepArt.uAt(AJ), uVeinOut = deepVein.uAt(VJ);
  const inA = piece(deepArt, Math.max(0, uArtIn - 0.16), uArtIn), outV = piece(deepVein, uVeinOut, Math.min(1, uVeinOut + 0.16));
  const surfRoutes = [
    new Route([...inA, ...piece(arteriole, 0, arteriole.uAt(venPts[0])), ...piece(venule, 0, 1), ...outV]),
    ...midLoops.map(l => new Route([...inA, ...piece(arteriole, 0, arteriole.uAt(l.C[0])), ...piece(l, 0, 1), ...piece(venule, venule.uAt(l.C[l.C.length - 1]), 1), ...outV])),
    new Route([...inA, ...piece(arteriole, 0, 1), ...piece(venule, venule.uAt(arteriole.C[arteriole.C.length - 1]), 1), ...outV])
  ];
  const shuntRoute = new Route([...inA, ...piece(arteriole, 0, arteriole.uAt(SA)), ...piece(shunt, 0, 1), ...piece(venule, venule.uAt(SV), 1), ...outV]);
  const routes = [...surfRoutes, shuntRoute];
  const N = low ? 70 : 130;
  const cells = new THREE.InstancedMesh(rbcGeo, bioMat({ color: PAL.blood, roughness: 0.4 }), N); cells.userData.pick = 'red blood cells'; cells.frustumCulled = false; group.add(cells);
  const cellData = Array.from({ length: N }, (_, i) => ({ u: R(), k: i / N, loop: i % surfRoutes.length, spin: new THREE.Euler(R() * 6, R() * 6, 0), off: V((R() - 0.5) * 0.02, (R() - 0.5) * 0.02, (R() - 0.5) * 0.02) }));
  let shapedDil = -1;

  /* ── heat transfer arrows above the capillary loops (size and opacity follow surface blood flow) */
  const heat = new THREE.Group(); group.add(heat);
  const heatArrows = [-5.4, -4.2, -3.0].map(x => { const a = arrow(V(x, 0.3, -1.2), V(x + 0.2, 2.2, -1.2), 0xff9a4a, 0.06, 0.9); a.userData.pick = 'thermal energy transferred from the skin to the surroundings'; heat.add(a); a.traverse(m => { if (m.material) { m.material.transparent = true; m.material.depthWrite = false; } }); return a; });

  /* ── hairs: follicle, hair shaft, bulb, sebaceous gland and arrector pili muscle */
  const hairMat = bioMat({ color: 0x4a3020, roughness: 0.55, mottle: 0.05 });
  const follMat = bioMat({ color: 0xf0d2bc, roughness: 0.6 });
  const pilMat = bioMat({ color: 0xc8605e, roughness: 0.55 });
  const sebMat = bioMat({ color: 0xf2df9a, roughness: 0.5 });
  const spindle = new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return new THREE.Vector2(Math.max(0.004, 0.12 * Math.pow(Math.sin(Math.PI * t), 0.8)), t - 0.5); }), 12);
  const FL = 3.2;                          // follicle length below the surface (reaches the deep dermis)
  const TILT_FLAT = 0.6, TILT_UP = 0.22;  // angle of the hair from the vertical (radians): relaxed (flat) → raised
  const hairUnits = [];
  const makeHair = (hx, hz, sectioned) => {
    const top = V(hx, surf(hx, hz) - 0.02, hz);
    const pivot = new THREE.Group(); pivot.position.copy(top); group.add(pivot);
    const shaftPts = [V(0, -FL + 0.25, 0), V(0, -1.2, 0), V(0, 0, 0), V(0.05, 0.9, 0), V(0.3, 1.8, -0.04), V(0.75, 2.55, -0.1)]; // the shaft curves over as it grows out
    const shaft = new THREE.Mesh(new THREE.TubeGeometry(curve(shaftPts), 40, 0.05, 8, false), hairMat); shaft.userData.pick = 'hair shaft (dead cells containing keratin)'; pivot.add(shaft);
    if (sectioned) {
      const foll = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, FL - 0.1, 16, 1, true), follMat); foll.position.y = -0.1 - (FL - 0.1) / 2; foll.userData.pick = 'hair follicle'; pivot.add(foll); // opens just below the surface: the shaft emerges through the epidermis
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 12), follMat); bulb.scale.set(1, 1.25, 1); bulb.position.y = -FL; bulb.userData.pick = 'hair bulb (where the hair grows)'; pivot.add(bulb);
      const pap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), bioMat({ color: 0xc0505a })); pap.position.y = -FL - 0.08; pivot.add(pap);
      const seb = new THREE.Group(); [[0, 0, 0.17], [-0.12, 0.16, 0.13], [-0.06, -0.15, 0.13]].forEach(([dx, dy, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), sebMat); m.position.set(0.27 - dx, dy, 0.05); seb.add(m); }); // on the same side as the arrector pili, above its attachment
      seb.position.y = -0.85; seb.children.forEach(m => m.userData.pick = 'sebaceous (oil) gland'); pivot.add(seb);
      const pili = new THREE.Mesh(spindle, pilMat); pili.userData.pick = 'arrector pili muscle: contracts in the cold to raise the hair'; group.add(pili);
      // arrector pili: from the follicle (at the bulge, below the sebaceous gland) obliquely up to the papillary dermis just
      // under the epidermis, on the side the hair slopes towards; both ends stay in the tissue and in the follicle's plane
      const fixB = V(hx + 0.55, epiBot(hx + 0.55, hz) - 0.14, hz);
      hairUnits.push({ pivot, pili, fixB, attachLocal: V(0.17, -2.0, 0), L0: 0 });
    } else hairUnits.push({ pivot });
    pivot.rotation.z = -TILT_FLAT;
    return pivot;
  };
  const sectioned = low ? [1.2] : [1.2, 7.2];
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
    lab('Hair', V(sectioned[0] + 1.6, 1.3, ZC), 2), lab('Hair follicle', V(sectioned[0] - 1.3, -2.0, ZC + 0.3), 2), lab('Arrector pili muscle', V(sectioned[0] + 0.85, -1.35, ZC + 0.3), 2), lab('Sebaceous gland', V(sectioned[0] - 0.05, -0.7, ZC + 0.3), 0),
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
    if (Math.abs(cur.dil - shapedDil) > 0.003) { shapedDil = cur.dil; arteriole.shape(cur.dil); } // radius only: centre lines (and depth) never move
    const kk = RA * kDil(cur.dil) + 0.02; const dd = new THREE.Object3D(); for (let i = 0; i < NR; i++) { dd.position.set(AX, ringY(i), zA); dd.scale.set(kk, kk * (1 + (1 - kDil(cur.dil)) * 0.3), kk); dd.updateMatrix(); rings.setMatrixAt(i, dd.matrix); } rings.instanceMatrix.needsUpdate = true;
    ringMat.color.set(cur.dil < 0.4 ? 0xc85a5a : 0xe8a0a0); // contracted rings: darker AND the vessel is visibly narrower (shape, not colour only)
    const surfShare = clamp(0.08 + cur.dil * 0.84, 0.05, 0.95);
    for (let i = 0; i < N; i++) {
      const c = cellData[i]; const surf_ = c.k < surfShare; const ri = surf_ ? c.loop : routes.length - 1; const rt = routes[ri], L = rt.L;
      c.u = (c.u + dt * 0.11 * (12 / L) * (S.playing ? 1 : 0)) % 1;
      rt.at(c.u, P); P.add(c.off); c.spin.x += dt * 0.8; Q.setFromEuler(c.spin);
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
      { label: 'Blood colour changes gradually: red (oxygenated) → purple (capillaries) → blue (deoxygenated)', color: 0x8c3672 },
      { label: 'Orange arrows: thermal energy transferred to the surroundings', color: 0xff9a4a },
      { label: 'Pale blue: sweat (water evaporates from it)', color: 0xbfe6ff },
      { label: 'Arrector pili muscle (raises the hair)', color: 0xc8605e },
      { label: 'Gold band: nerve impulse from a thermoreceptor', color: PAL.impulse }
    ],
    legendNote: 'Section of skin about 4 mm deep; structures simplified and enlarged for clarity. Vessel changes are in diameter only — skin capillaries do not move towards or away from the surface. The shunt vessel shows an alternative route from arteriole to venule that bypasses the surface capillaries; real skin has many capillary beds and they are not all identical. Vessel walls are drawn see-through so the blood cells can be seen.',
    views: {
      overview: { pos: [1.5, 2.6, 21], target: [0, -3.3, 0], fov: 46 },
      vessels: { pos: [-2.9, -0.7, 12.2], target: [-2.9, -2.5, 0], fov: 46 },
      arteriole: { pos: [-4.6, -2.3, 5.2], target: [-5.2, -2.6, 0], fov: 42 },
      surface: { pos: [0, 3.8, 9], target: [0, 0.0, -1], fov: 44 },
      hair: { pos: [1.4, -0.2, 7], target: [0.6, -1.0, 0], fov: 44 },
      sweat: { pos: [3.0, -1.0, 8.5], target: [2.6, -2.0, 0], fov: 46 },
      receptor: { pos: [4.8, -1.2, 5.5], target: [4.4, -1.6, 0], fov: 44 },
      muscle: { pos: [0, -6.2, 10], target: [0, -7.8, 0], fov: 44 },
      junction: { pos: [AX + 1.3, ySh + 0.9, 4.0], target: [AX + 0.6, ySh - 0.15, zA], fov: 44 },   // close-up: arteriole → shunt junction
      deepJunction: { pos: [AX + 1.2, yArt + 1.1, 4.4], target: [AX + 0.5, yArt + 0.1, zA], fov: 44 }, // close-up: deep artery → arteriole
      venousJunction: { pos: [VX - 1.0, ySh - 0.4, 4.4], target: [VX - 0.3, ySh - 0.7, zVn], fov: 46 }, // close-up: shunt → venule → deep vein
      capillaryClose: { pos: [-3.85, -0.75, 4.6], target: [-3.85, -1.3, zA], fov: 44 }                 // close-up: capillary loops joining arteriole and venule
    },
    anchors: anchors({ epidermis: [x0 + 2, -0.35, ZF + 0.1], dermis: [x0 + 2.2, -2.6, ZF + 0.1], fat: [x0 + 2.4, -6.0, ZF + 0.2], muscle: [-3, -7.9, 1.4], arteriole: [AX, -2.9, zA + 0.25], rings: [AX, -2.2, zA + 0.3],
      capillaries: [LOOPS[1], loopTop(LOOPS[1]) - 0.1, zA + 0.2], shunt: [(AX + VX) / 2, ySh, zVn + 0.1], artery: [-2, yArt, zA + 0.3], vein: [1, yVein, zVn + 0.3], venule: [VX, -2.8, zVn + 0.1],
      sweatGland: [g0.SX, -4.25, ZC + 0.3], sweatDuct: [g0.SX - 0.05, -2.3, ZC + 0.15], sweat: [g0.pore.x + 0.5, 0.3, -0.8], pore: g0.pore, evaporation: [g0.pore.x, 1.6, -0.6], heat: [-4.2, 1.4, -1.0],
      hair: [sectioned[0] + 1.2, 0.9, ZC], follicle: [sectioned[0] - 1.0, -1.9, ZC + 0.2], arrectorPili: [sectioned[0] + 0.8, -1.3, ZC + 0.2],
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
    // geometry self-check (used by the regression tests): every red blood cell inside a lumen, every branch starting and
    // ending on its parent's centre line, centre lines unchanged by dilation, arrector pili ends inside the dermis
    selfCheck() {
      const samples = vessels.map(v => v.C.map((c, i) => ({ c, r: v.rFn(c, i / v.seg, cur.dil) })));
      let worst = -1;
      for (let i = 0; i < N; i++) { cells.getMatrixAt(i, M4); P.setFromMatrixPosition(M4); if (M4.elements[0] ** 2 + M4.elements[1] ** 2 + M4.elements[2] ** 2 < 1e-4) continue; // hidden (scale 0)
        let best = 1e9; for (const sm of samples) for (let k = 0; k < sm.length - 1; k++) { const a = sm[k], b = sm[k + 1]; const ab = b.c.clone().sub(a.c), t = clamp(P.clone().sub(a.c).dot(ab) / ab.lengthSq(), 0, 1); const q = a.c.clone().addScaledVector(ab, t); const r = a.r + (b.r - a.r) * t; best = Math.min(best, P.distanceTo(q) + 0.055 * 0.45 - r); }
        worst = Math.max(worst, best); }
      const near = (v, p) => { let d = 1e9; for (let k = 0; k < v.C.length - 1; k++) { const a = v.C[k], ab = v.C[k + 1].clone().sub(a); const t = clamp(p.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1); d = Math.min(d, p.distanceTo(a.clone().addScaledVector(ab, t))); } return d; };
      const gaps = { arterioleOnArtery: near(deepArt, arteriole.C[0]), venuleOnVein: near(deepVein, venule.C[venule.seg]), firstLoopOnArteriole: near(arteriole, venule.C[0]), lastLoopOnVenule: near(venule, arteriole.C[arteriole.seg]),
        shuntOnArteriole: near(arteriole, shunt.C[0]), shuntOnVenule: near(venule, shunt.C[shunt.seg]), ...Object.fromEntries(midLoops.flatMap((l, i) => [[`loop${i + 2}OnArteriole`, near(arteriole, l.C[0])], [`loop${i + 2}OnVenule`, near(venule, l.C[l.seg])]])) };
      const u = hairUnits.find(h => h.pili); u.pivot.updateMatrixWorld(); const att = u.attachLocal.clone().applyMatrix4(u.pivot.matrixWorld);
      const inDermis = p => p.y < epiBot(p.x, p.z) - 0.05 && p.y > dermBot(p.x, p.z);
      // no unintended intersections: walls of different vessels never overlap away from their junctions
      const joints = [arteriole.C[0], venule.C[0], venule.C[venule.seg], arteriole.C[arteriole.seg], shunt.C[0], shunt.C[shunt.seg], ...midLoops.flatMap(l => [l.C[0], l.C[l.seg]])];
      let minClear = 1e9, where = '';
      for (let i = 0; i < samples.length; i++) for (let j = i + 1; j < samples.length; j++) for (const a of samples[i]) { if (joints.some(q => q.distanceTo(a.c) < 0.45)) continue;
        for (const b of samples[j]) { if (joints.some(q => q.distanceTo(b.c) < 0.45)) continue; const c = a.c.distanceTo(b.c) - a.r - b.r; if (c < minClear) { minClear = c; where = `${vessels[i].mesh.userData.pick.split(':')[0]} / ${vessels[j].mesh.userData.pick.split(':')[0]}`; } } }
      return { wallClearance: +minClear.toFixed(4), closestPair: where, cellMaxOutside: +worst.toFixed(4), junctionGaps: Object.fromEntries(Object.entries(gaps).map(([k, v]) => [k, +v.toFixed(4)])), arterioleCentre: arteriole.C.map(c => [+c.x.toFixed(4), +c.y.toFixed(4)]).filter((_, i) => i % 20 === 0),
        pili: { attachInDermis: inDermis(att), fixedEndInDermis: inDermis(u.fixB), attachOnFollicle: Math.abs(u.attachLocal.x - (0.15 + 0.04 * (-u.attachLocal.y - 0.1) / (FL - 0.1))) < 0.03, length: +att.distanceTo(u.fixB).toFixed(3) },
        hairTilt: +(-u.pivot.rotation.z).toFixed(3) };
    },
    dispose() { }
  };
  return env;
}
