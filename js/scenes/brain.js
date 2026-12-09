/**
 * FLAGSHIP — The human brain (units ≈ 1 cm; length ≈ 16–17 cm).
 * Built procedurally: two cerebral hemispheres (longitudinal fissure between them) whose cortex is folded into
 * gyri and sulci (gradient-noise folding plus the lateral and central sulci), a cerebellum with fine parallel folia,
 * and the brain stem (midbrain → pons → medulla oblongata → spinal cord). Supporting structures: hypothalamus,
 * pituitary gland, corpus callosum and thalamus (seen in the sagittal section).
 * Views: external (lateral, top, base) and a mid-sagittal section (right hemisphere removed; medial cut face drawn
 * from the same outline as the 3-D model).
 * Methods (HT): fictional patients with damage to a region, electrical stimulation of the cortex, MRI scanning.
 * Options: section (bool), lobes (bool), highlight (region id | null), damage (region | null), electrode (region | null), mri (bool).
 */
import { THREE, V, PAL, mergeGeometries, bioMat, varTubeGeo, curve, canvasTexture, backdrop, lightRig, anchors, labelSprite, clamp, smooth, rng } from './common.js';

/* gradient noise (improved Perlin) for cortical folding */
const P = new Uint8Array(512); { const r = rng(42), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const fade = t => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a, b, t) => a + t * (b - a);
const grad = (h, x, y, z) => { const u = (h & 15) < 8 ? x : y, v = (h & 15) < 4 ? y : (h & 15) === 12 || (h & 15) === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
function perlin(x, y, z) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255; x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fade(x), v = fade(y), w = fade(z), A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
  return lerp(lerp(lerp(grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z), u), lerp(grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z), u), v),
    lerp(lerp(grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1), u), lerp(grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
}

export const BRAIN_REGIONS = {
  cortex: { name: 'Cerebral cortex', fn: 'Outer folded layer of the cerebrum: consciousness, intelligence, memory and language.' },
  frontal: { name: 'Frontal lobe (part of the cerebral cortex)', fn: 'Planning, decision-making, voluntary movement (motor areas at the back of this lobe) and speech production.' },
  parietal: { name: 'Parietal lobe', fn: 'Processes touch, temperature and pain information from the skin.' },
  temporal: { name: 'Temporal lobe', fn: 'Hearing, understanding language and some memory.' },
  occipital: { name: 'Occipital lobe', fn: 'Processes information from the eyes (vision).' },
  cerebellum: { name: 'Cerebellum', fn: 'Coordinates muscular activity: balance, posture and smooth, accurate movement.' },
  midbrain: { name: 'Midbrain (top of the brain stem)', fn: 'Relays signals between the forebrain and the rest of the brain stem; involved in eye movements and reflexes to sights and sounds.' },
  pons: { name: 'Pons (brain stem)', fn: 'Relays information between the cerebrum and the cerebellum; helps control breathing.' },
  medulla: { name: 'Medulla (medulla oblongata, lowest part of the brain stem)', fn: 'Controls unconscious activities such as heart rate and breathing rate.' },
  spinalCord: { name: 'Spinal cord', fn: 'Continues down from the medulla: carries impulses between the brain and the body and coordinates spinal reflexes.' },
  hypothalamus: { name: 'Hypothalamus', fn: 'Monitors body temperature and water content; links the nervous system to the pituitary gland.' },
  pituitary: { name: 'Pituitary gland', fn: 'The "master gland": releases hormones (e.g. FSH, LH, TSH, ADH) that act on other glands and organs.' },
  corpusCallosum: { name: 'Corpus callosum', fn: 'Bundle of nerve fibres connecting the left and right hemispheres.' },
  thalamus: { name: 'Thalamus', fn: 'Relay station passing sensory information to the cortex.' }
};

function mergeVerts(g) { // weld duplicate vertices so normals are smooth (icosphere is non-indexed)
  const p = g.attributes.position, map = new Map(), pos = [], idx = [];
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`; let j = map.get(k); if (j === undefined) { j = pos.length / 3; map.set(k, j); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(j); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); return o;
}

export function buildBrain({ quality = 'high' } = {}) {
  const low = quality === 'low';
  const group = new THREE.Group();
  backdrop(group, '#1d1c4e', '#05050f');
  lightRig(group, { sky: 0xf6f0ff, ground: 0x302040, keyPos: [-6, 12, -12] });
  const fill2 = new THREE.DirectionalLight(0xe8e0ff, 0.6); fill2.position.set(8, 6, 12); group.add(fill2);
  const fog = new THREE.FogExp2(0x070718, 0.006);
  const S = { section: false, lobes: false, highlight: null, damage: null, electrode: null, mri: false };
  const brain = new THREE.Group(); group.add(brain);
  const CEN = V(0.2, 1.6, 0), A = 8.1, B = 5.5, Cz = 4.2, ZF = 0.52 * Cz, GAP = 0.09;

  /* ── cerebral hemispheres */
  const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };
  function region(X, Y, side) { // X, Y normalised (−1…1) lateral surface coordinates
    const centralX = 0.02 + 0.28 * (0.6 - Y) * 0.55; // central sulcus: higher → further back
    if (Y < -0.18 + 0.22 * X && X > -0.6 && X < 0.72 && side > 0.35) return 'temporal';
    if (X < -0.66 + 0.08 * Y) return 'occipital';
    if (X > centralX) return 'frontal';
    return 'parietal';
  }
  function hemisphere(sign) { // sign = −1 left (z < 0), +1 right
    const ico = new THREE.IcosahedronGeometry(1, low ? 34 : 56); ico.deleteAttribute('normal'); ico.deleteAttribute('uv');
    const g = mergeVerts(ico); const p = g.attributes.position; const n = p.count;
    const reg = new Array(n), depth = new Float32Array(n), cols = new Float32Array(n * 3);
    const v = V(), dir = V();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(p, i); dir.copy(v);
      let x = v.x * A, y = v.y * B, z = v.z * Cz; // local: +z lateral for the right hemisphere after mirroring
      const X = v.x, Y = v.y, lat = v.z;
      // temporal lobe: lower and lateral; frontal base (orbital surface) flatter; occipital pole slightly pointed
      const temp = Math.exp(-(((X - 0.12) / 0.38) ** 2)) * smooth(-0.1, 0.6, lat);
      if (Y < 0) y *= 0.55 + 0.5 * temp - 0.08 * smooth(0.3, 0.9, X);
      if (X < -0.6) { y *= 1 - 0.12 * (X + 0.6) * -1; z *= 1 - 0.25 * (-0.6 - X); }
      if (Y > 0) x *= 1 - 0.05 * Y;
      // flatten the medial surface (towards the midline) into a gently curved wall
      z = -smin(-z, ZF, 0.9) * 1; z = Math.max(z, -ZF) ;
      // folding: sulci where |noise| is small (meandering grooves), deeper lateral and central sulci
      const s = 0.6, wq = perlin(x * 0.2 + 3, y * 0.2, z * 0.2) * 1.5;
      const nv = Math.abs(perlin(x * s + wq, y * s * 1.08 + 7.1, z * s + wq * 0.5));
      // narrow, deep sulci between rounded gyri
      let d = -0.42 * Math.exp(-((nv / 0.075) ** 2)) + 0.12 * Math.sqrt(smooth(0.04, 0.42, nv)) - 0.06;
      const rg = region(X, Y, lat); reg[i] = rg;
      // lateral sulcus (between temporal and frontal/parietal) and central sulcus grooves
      const latS = Math.abs(Y - (-0.18 + 0.22 * X)); if (X > -0.6 && X < 0.72 && lat > 0.25) d -= 0.5 * (1 - smooth(0, 0.07, latS));
      const cX = 0.02 + 0.28 * (0.6 - Y) * 0.55; if (Y > -0.1 && lat > -0.6) d -= 0.38 * (1 - smooth(0, 0.035, Math.abs(X - cX)));
      if (z < -ZF + 0.05) d *= 0.35; // medial wall: shallower folds
      depth[i] = d;
      const nn = V(x / (A * A), y / (B * B), z / (Cz * Cz)).normalize();
      x += nn.x * d; y += nn.y * d; z += nn.z * d;
      p.setXYZ(i, CEN.x + x, CEN.y + y, sign * (z + ZF + GAP));
    }
    if (sign < 0) { const idx = g.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }
    g.computeVertexNormals();
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.userData = { reg, depth };
    return g;
  }
  const cortexMat = bioMat({ color: 0xffffff, vertexColors: true, roughness: 0.62, mottle: 0.12, mottleScale: 2.5, rim: 0xffe8f0, rimStrength: 0.18 });
  const hemiL = new THREE.Mesh(hemisphere(-1), cortexMat), hemiR = new THREE.Mesh(hemisphere(1), cortexMat);
  hemiL.userData.pick = hemiR.userData.pick = 'cerebral cortex'; brain.add(hemiL, hemiR);

  /* ── cerebellum with folia */
  const CB = V(-4.85, -2.75, 0);
  const cbGeo = (() => { const g = new THREE.SphereGeometry(1, low ? 96 : 180, low ? 80 : 150); const p = g.attributes.position; const n = p.count; const cols = new Float32Array(n * 3); const dep = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let X = x * 3.0, Y = y * 1.95, Z = z * 4.6;
      Y -= 0.55 * Math.exp(-(z * z) / 0.02) * smooth(0, 0.8, y + 0.3) * 0; // (vermis kept smooth here)
      if (y > 0) Y *= 0.75; X -= 0.35 * y;
      Z *= 1 - 0.12 * Math.exp(-(y * y) / 0.2);
      // folia: thin parallel folds that arch concentrically around the hilum (where the cerebellum joins the brain
      // stem, at the front), with a few deeper fissures (primary and horizontal) every few folia
      // (seen from outside they run as long, gently curved, nearly horizontal grooves across both hemispheres)
      const rr = Math.asin(clamp(y, -1, 1)) / Math.PI * 2 + 0.16 * x * x - 0.06 * z * z + 0.02 * perlin(z * 2.2, x * 1.7, 0.5);
      const fol = Math.abs(Math.sin(rr * Math.PI * 9)), deepF = Math.abs(Math.sin(rr * Math.PI * 9 / 4 + 0.6));
      const d = (-0.17 * (1 - smooth(0, 0.38, fol)) - 0.2 * (1 - smooth(0, 0.1, deepF))) * (1 - smooth(0.9, 0.995, Math.abs(y))) - 0.18 * Math.exp(-(z * z) / 0.006) * smooth(-0.2, 0.4, -x); dep[i] = d;
      const len = Math.hypot(X, Y, Z) || 1; p.setXYZ(i, CB.x + X + X / len * d, CB.y + Y + Y / len * d, CB.z + Z + Z / len * d);
      const c = new THREE.Color(0xd6a29a).multiplyScalar(0.58 + 0.42 * clamp(1 + d / 0.22, 0, 1)); cols.set([c.r, c.g, c.b], i * 3); }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.userData = { dep }; return g; })();
  const clipPlane = new THREE.Plane(V(0, 0, -1), -0.04); // keeps z ≤ −0.04: the cut edges of the 3-D parts sit just behind the section, so they never flicker through it
  const cbMat = bioMat({ color: 0xffffff, vertexColors: true, roughness: 0.6, mottle: 0.03, rim: 0xffe0e8, rimStrength: 0.15 });
  const cerebellum = new THREE.Mesh(cbGeo, cbMat); cerebellum.userData.pick = 'cerebellum'; brain.add(cerebellum);

  /* ── brain stem (midbrain → pons → medulla → spinal cord), hypothalamus and pituitary */
  const stemCrv = curve([[-0.4, 0.2, 0], [-0.9, -1.4, 0], [-1.35, -3.0, 0], [-1.95, -5.0, 0], [-2.35, -7.2, 0], [-2.55, -9.6, 0]]);
  // the brain stem is three parts — midbrain, pons, medulla oblongata — and the spinal cord continues below it.
  // Each is its own mesh (own colour, shallow groove at each boundary) so the medulla is never the whole stem.
  const SEG = { midbrain: [0, 0.2], pons: [0.2, 0.42], medulla: [0.42, 0.68], spinalCord: [0.68, 1] };
  const ponsG = u => Math.exp(-(((u - 0.31) / 0.095) ** 2));
  const stemOff = u => 0.55 * ponsG(u); // the pons bulges forwards only: centre moves forward by as much as the radius grows, so the back (floor of the 4th ventricle) stays smooth
  const rStem = u => (u < 0.42 ? 0.95 : lerp(0.95, 0.72, smooth(0.42, 0.68, u))) - 0.12 * smooth(0.62, 0.95, u) + 0.55 * ponsG(u) - 0.05 * Math.exp(-(((u - 0.2) / 0.015) ** 2)) - 0.05 * Math.exp(-(((u - 0.42) / 0.015) ** 2));
  const STEM_COL = { midbrain: 0xd9a892, pons: 0xead0bc, medulla: 0xe3ad9c, spinalCord: 0xf2e0c4 };
  const segMats = {}, segMeshes = {};
  for (const [k, [u0, u1]] of Object.entries(SEG)) {
    const pts = []; for (let j = 0; j <= 10; j++) pts.push(stemCrv.getPointAt(u0 + (u1 - u0) * j / 10));
    // the pons swells forwards (anterior bulge); the tube is offset forward a little where it is widest
    const c = curve(pts.map((p, j) => { const u = u0 + (u1 - u0) * j / 10; return [p.x + stemOff(u), p.y, p.z]; }));
    segMats[k] = bioMat({ color: STEM_COL[k], roughness: 0.58, mottle: 0.12, rim: 0xffe0e0, rimStrength: 0.15 });
    segMeshes[k] = new THREE.Mesh(varTubeGeo(c, t => rStem(u0 + (u1 - u0) * t), { seg: 30, radial: 28, capStart: k === 'midbrain', capEnd: k === 'spinalCord' }), segMats[k]);
    segMeshes[k].userData.pick = BRAIN_REGIONS[k].name; brain.add(segMeshes[k]);
  }
  segMeshes.pons.scale.set(1, 1, 1.18); // the pons is wider from side to side than the parts above and below
  const stemMat = segMats.midbrain, ponsMat = segMats.pons, medMat = segMats.medulla, cordMat = segMats.spinalCord;
  const hypoMat = bioMat({ color: 0x7cc4b4, roughness: 0.5, rim: 0xffffff, rimStrength: 0.2 });
  const hypo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 14), hypoMat); hypo.scale.set(0.75, 0.42, 0.8); hypo.position.set(1.05, -1.05, 0); hypo.userData.pick = 'hypothalamus'; brain.add(hypo);
  const pitMat = bioMat({ color: PAL.pituitary, roughness: 0.5, rim: 0xffffff, rimStrength: 0.2 });
  const pit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), pitMat); pit.scale.set(1.25, 0.9, 1.3); pit.position.set(1.55, -2.55, 0); pit.userData.pick = 'pituitary gland';
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.2, 10), pitMat); stalk.position.set(1.3, -1.85, 0); stalk.rotation.z = 0.35;
  brain.add(pit, stalk);
  [stemMat, ponsMat, medMat, cordMat, hypoMat, pitMat, cbMat].forEach(m => { m.clippingPlanes = []; m.clipShadows = false; });

  /* ── mid-sagittal section (V1.1.1): drawn as smooth anatomical paths in world units, following a standard
   *    midsagittal reference (gyri and sulci of the medial surface with grey cortex over white matter, C-shaped
   *    corpus callosum, fornix and lateral ventricle, thalamus, hypothalamus → infundibulum → pituitary, midbrain
   *    with tectum and aqueduct, pons with its rounded anterior bulge, fourth ventricle, medulla tapering into the
   *    spinal cord, cerebellum with lobules, folia and the arbor vitae). The outer contour of the cerebrum is taken
   *    from the 3-D hemisphere, the brain stem from the same profile as the 3-D stem and the cerebellum from the
   *    same equation as the 3-D cerebellum, so the section and the model line up. */
  const bx0 = -10, bx1 = 10, by0 = -10.5, by1 = 8.5, CW = low ? 1024 : 2048, CH = Math.round(CW * (by1 - by0) / (bx1 - bx0));
  const toC = (x, y) => [(x - bx0) / (bx1 - bx0) * CW, (by1 - y) / (by1 - by0) * CH];
  // outline of the left hemisphere's medial wall: farthest medial-wall vertex in each angular bin around the centre
  const outline = (() => { const p = hemiL.geometry.attributes.position, bins = new Array(180).fill(null);
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < -(ZF + GAP) - 0.25) continue; const x = p.getX(i) - CEN.x, y = p.getY(i) - CEN.y; const a = Math.atan2(y, x); const k = Math.floor((a + Math.PI) / (Math.PI * 2) * 180) % 180; const r = Math.hypot(x, y); if (!bins[k] || r > bins[k].r) bins[k] = { r, x: p.getX(i), y: p.getY(i) }; }
    const b = bins.filter(Boolean);
    return b.map((o, i) => { let sx = 0, sy = 0; for (let k = -4; k <= 4; k++) { const q = b[(i + k + b.length) % b.length]; sx += q.x; sy += q.y; } return [sx / 9, sy / 9]; }); })();
  // Catmull–Rom through control points (world units) → dense polyline
  const cr = (P, closed = false, n = 10) => { const out = [], L = P.length, at = i => closed ? P[(i + L) % L] : P[clamp(i, 0, L - 1)];
    const last = closed ? L : L - 1;
    for (let i = 0; i < last; i++) { const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(k => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3))); } }
    if (!closed) out.push(P[L - 1]); return out; };
  // offset a polyline sideways by w(t) (t = 0…1 along it): gives a band of varying thickness
  const band = (pts, w) => { const A = [], Bk = []; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const r = w(i / (pts.length - 1)); A.push([pts[i][0] - ty * r, pts[i][1] + tx * r]); Bk.push([pts[i][0] + ty * r, pts[i][1] - tx * r]); } return [...A, ...Bk.reverse()]; };
  // brain stem profile, shared with the 3-D stem
  const stemEdge = u => { const p = stemCrv.getPointAt(u), t = stemCrv.getTangentAt(u); const nx = -t.y, ny = t.x; const off = stemOff(u), r = rStem(u); return [[p.x + off + nx * r, p.y + ny * r], [p.x + off - nx * r, p.y - ny * r]]; };
  // cerebellum outline at the midline (z = 0), from the same mapping as the 3-D cerebellum
  const cbAt = th => { const x = Math.cos(th), y = Math.sin(th); let X = x * 3.0, Y = y * 1.95; if (y > 0) Y *= 0.75; X -= 0.35 * y; return [CB.x + X, CB.y + Y]; };
  // midline cut through the vermis: rounder than the whole cerebellum, so the cerebellar hemisphere (3-D, beyond the
  // cut) shows around it. The 4th ventricle indents its front as a tent whose apex (the fastigium) points backwards.
  const FAST = [-3.2, -2.78], CBH = [-3.85, -2.9];
  const VERMIS = [[-2.12, -1.55], [-2.7, -1.36], [-3.6, -1.3], [-4.7, -1.38], [-5.6, -1.6], [-6.3, -2.2], [-6.62, -2.95], [-6.4, -3.7], [-5.8, -4.3], [-4.95, -4.62], [-4.0, -4.6], [-3.3, -4.3], [-2.95, -4.05], [-2.82, -3.7], FAST, [-2.4, -1.95]];
  const cbOutline = (k = 1) => { const base = cr(VERMIS, true, 24), n = base.length; return base.map(([x, y], j) => {
      const dx = x - CBH[0], dy = y - CBH[1], l = Math.hypot(dx, dy) || 1; const a = Math.atan2(dy, dx);
      // folia: fine scallops on the outer surface (none on the ventricular surface, which faces forwards)
      const front = Math.exp(-((a / 0.75) ** 2)); const sc = (1 - front) * 0.06 * (1 - Math.abs(Math.sin(j / n * Math.PI * 44)));
      return [CBH[0] + dx * k - dx / l * sc, CBH[1] + dy * k - dy / l * sc]; }); };
  // anatomical control points (world units; +x = anterior)
  const CC = [[2.25, 0.05], [2.95, 0.45], [3.45, 1.35], [3.25, 2.35], [2.3, 2.95], [0.6, 3.22], [-1.1, 3.18], [-2.5, 2.85], [-3.35, 2.25], [-3.62, 1.45]];
  const ccW = t => 0.1 + 0.2 * Math.exp(-(((t - 0.22) / 0.08) ** 2)) + 0.2 * smooth(0.08, 0.22, t) - 0.03 * smooth(0.3, 0.5, t) + 0.33 * smooth(0.8, 1, t); // half-thickness: thin rostrum, thick genu, body, bulbous splenium
  const FORNIX = [[-3.15, 1.3], [-2.3, 1.95], [-0.8, 2.25], [0.6, 2.2], [1.55, 1.8], [2.05, 1.0], [2.12, 0.1]];
  const AC = [2.2, -0.12]; // anterior commissure
  const THAL = { x: -0.7, y: 0.8, rx: 1.8, ry: 0.88 };
  const HYPO = [[2.05, -0.2], [2.12, -0.75], [1.85, -1.15], [1.45, -1.38], [0.95, -1.42], [0.5, -1.3], [0.2, -0.95], [0.25, -0.45], [0.75, -0.2], [1.45, -0.08]];
  const CHIASM = [2.3, -1.28];
  const INF = [[1.45, -1.35], [1.5, -1.75], [1.58, -2.15]];
  const PIT_A = { x: 1.88, y: -2.55, rx: 0.52, ry: 0.4 }, PIT_P = { x: 1.25, y: -2.5, rx: 0.36, ry: 0.33 };
  const MAMM = [0.45, -1.48];
  const PINEAL = [-2.55, 0.42];
  // sulci of the medial surface (each runs from the surface or from another sulcus into the hemisphere)
  const SULCI = [
    { p: [[3.75, 0.05], [4.35, 0.85], [4.55, 1.95], [4.0, 3.25], [2.7, 4.05], [1.0, 4.35], [-0.6, 4.35], [-1.6, 4.25], [-2.25, 5.2], [-2.55, 6.4], [-2.65, 7.4]], w: 1 },   // cingulate sulcus + marginal ramus
    { p: [[0.95, 4.35], [1.2, 5.4], [1.05, 6.3]], w: 0.8 },                                     // paracentral sulcus
    { p: [[0.15, 7.5], [0.05, 6.75], [-0.25, 6.35]], w: 0.9 },                                    // central sulcus (notch at the top)
    { p: [[-1.6, 4.25], [-2.5, 3.75], [-3.4, 3.95]], w: 0.75 },                                   // subparietal sulcus
    { p: [[-4.0, 1.05], [-4.6, 2.4], [-5.3, 3.9], [-5.85, 5.0], [-6.2, 5.6]], w: 1.1 },           // parieto-occipital sulcus
    { p: [[-3.95, 0.75], [-5.0, 0.85], [-6.2, 1.25], [-7.4, 1.55], [-8.3, 1.6]], w: 1.1 },        // calcarine sulcus
    { p: [[-6.85, 3.6], [-6.1, 2.85], [-5.6, 2.55]], w: 0.7 },                                    // cuneal sulcus
    { p: [[-6.9, -0.1], [-6.0, 0.2], [-5.1, 0.1]], w: 0.7 },                                      // lingual sulcus
    { p: [[-3.3, 6.9], [-3.4, 5.9], [-3.2, 5.0]], w: 0.7 },                                       // precuneal sulcus
    { p: [[4.6, 6.4], [4.05, 5.5], [3.5, 4.8]], w: 0.75 },                                         // medial frontal sulci
    { p: [[6.6, 4.9], [5.85, 4.1], [5.3, 3.7]], w: 0.75 },
    { p: [[8.0, 2.85], [7.0, 2.55], [6.05, 2.4]], w: 0.75 },
    { p: [[7.6, 0.35], [6.5, 0.75], [5.3, 0.7]], w: 0.7 },                                         // rostral sulcus
    { p: [[2.6, -1.9], [2.75, -1.0], [2.95, -0.45]], w: 0.55 }                                      // paraolfactory sulcus
  ];
  const BACKING = [outline, [[3.4, -1.2], [3.3, -4.0], [1.5, -5.3], [-0.6, -5.7], [-1.6, -4.5], [-2.75, -1.15], [-1.0, -1.2]]];
  function drawSection(g, { grey = false, activity = null, highlight = null } = {}) {
    const col = (c, gc) => grey ? gc : c;
    const px = CW / (bx1 - bx0);
    g.clearRect(0, 0, CW, CH); g.lineJoin = 'round'; g.lineCap = 'round';
    const trace = (pts, close = true) => { g.beginPath(); pts.forEach(([x, y], i) => { const [cx, cy] = toC(x, y); i ? g.lineTo(cx, cy) : g.moveTo(cx, cy); }); if (close) g.closePath(); };
    const fill = (pts, f, s, lw = 0.04) => { trace(pts); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.lineWidth = lw * px; g.stroke(); } };
    const ell = (e, n = 48) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [e.x + Math.cos(a) * e.rx, e.y + Math.sin(a) * e.ry]; });
    const hl = id => highlight === id || (highlight === 'cortex' && id === 'cerebrum');
    const tintHL = (id, pts) => { if (!hl(id)) return; trace(pts); g.fillStyle = 'rgba(255,214,90,0.42)'; g.fill(); };
    const GREY = col('#c78d86', '#8a8a8a'), WHITE = col('#f4eadf', '#d6d6d6'), CLEFT = col('#7c4b47', '#3c3c3c'), EDGE = col('#9c6660', '#505050');
    const CSF = col('#8fcbe2', '#2e2e2e'), CSF_E = col('#4f97b4', '#222');
    const STEMC = { midbrain: col('#e4bba6', '#a8a8a8'), pons: col('#f1dcc6', '#b4b4b4'), medulla: col('#ecc4b0', '#aaaaaa'), spinalCord: col('#f6e9d4', '#bdbdbd') };

    // backing: spaces between the cut structures (cisterns) are shown as empty space, as in a midsagittal reference
    if (grey) { g.fillStyle = '#050508'; for (const P of BACKING) { trace(P); g.fill(); } } // (colour section: a depth-only backing mesh sits just behind the canvas)
    /* cerebellum: grey cortex, lobules separated by fissures, branching white matter (arbor vitae) inside */
    const cbo = cbOutline(1), cbIn = cbOutline(0.9);
    // the cerebellar hemisphere lies beyond the cut and shows around the vermis: its surface, with folia, in shade
    { const hemi = Array.from({ length: 120 }, (_, j) => cbAt(j / 120 * Math.PI * 2)); fill(hemi, col('#b07a74', '#6e6e6e'), EDGE, 0.03);
      g.save(); trace(hemi); g.clip(); g.strokeStyle = col('#8a5853', '#4e4e4e');
      for (let v = -0.96; v < 0.97; v += 0.075) { const P = []; const w = Math.sqrt(1 - v * v); for (let j = 0; j <= 30; j++) { const x = -w + 2 * w * j / 30, y = clamp(v + 0.16 * x * x - 0.08, -1, 1); let X = x * 3.0, Y = y * 1.95; if (y > 0) Y *= 0.75; X -= 0.35 * y; P.push([CB.x + X, CB.y + Y]); } trace(P, false); g.lineWidth = 0.03 * px; g.stroke(); }
      g.restore(); }
    fill(cbo, GREY, EDGE, 0.035);
    g.save(); trace(cbIn); g.clip();
    const H = [FAST[0] - 0.55, FAST[1] - 0.08]; // hilum: the white core just behind the fastigium
    const rayHit = (a) => { let r = 0.2; for (; r < 6; r += 0.02) { const x = H[0] + Math.cos(a) * r, y = H[1] + Math.sin(a) * r; if (!inside(cbo, x, y)) break; } return r; };
    const lobAng = [1.2, 1.55, 1.92, 2.3, 2.68, 3.05, 3.42, 3.8, 4.18, 4.55, 4.9];
    g.strokeStyle = WHITE;
    const seg = (a, b, w) => { const [x1, y1] = toC(...a), [x2, y2] = toC(...b); g.lineWidth = w * px; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    // corpus medullare (central white body)
    trace(ell({ x: H[0] - 0.1, y: H[1], rx: 0.42, ry: 0.3 })); g.fillStyle = WHITE; g.fill();
    lobAng.forEach((a, i) => { const R = rayHit(a), L = R - 0.32; const m = [H[0] + Math.cos(a) * L * 0.5, H[1] + Math.sin(a) * L * 0.5];
      seg(H, m, 0.13);
      [-0.16, 0, 0.16].forEach((da, j) => { const aa = a + da * (j === 1 ? 0.2 : 1); const R2 = rayHit(aa); const e = [H[0] + Math.cos(aa) * (R2 - 0.3), H[1] + Math.sin(aa) * (R2 - 0.3)]; seg(m, e, j === 1 ? 0.075 : 0.055);
        // folium twigs
        for (const tt of [0.55, 0.8]) { const b = [m[0] + (e[0] - m[0]) * tt, m[1] + (e[1] - m[1]) * tt]; for (const s of [-1, 1]) { const ta = aa + s * 0.55; seg(b, [b[0] + Math.cos(ta) * 0.26, b[1] + Math.sin(ta) * 0.26], 0.032); } } }); });
    g.restore();
    // fissures between lobules (deep) and between folia (shallow), drawn from the surface inwards
    g.strokeStyle = CLEFT;
    lobAng.forEach((a, i) => { if (i === lobAng.length - 1) return; const am = (a + lobAng[i + 1]) / 2, R = rayHit(am); const deep = i === 2 || i === 6 ? 0.5 : 0.32;
      seg([H[0] + Math.cos(am) * R, H[1] + Math.sin(am) * R], [H[0] + Math.cos(am) * R * (1 - deep), H[1] + Math.sin(am) * R * (1 - deep)], 0.03);
      for (const f of [0.33, 0.66]) { const af = a + (lobAng[i + 1] - a) * f, Rf = rayHit(af); seg([H[0] + Math.cos(af) * Rf, H[1] + Math.sin(af) * Rf], [H[0] + Math.cos(af) * (Rf - 0.32), H[1] + Math.sin(af) * (Rf - 0.32)], 0.025); } });
    tintHL('cerebellum', cbo);

    /* fourth ventricle: between the back of the pons/upper medulla and the cerebellum, continuing as the central canal */
    { const P = []; for (let j = 0; j <= 20; j++) { const u = 0.21 + 0.29 * j / 20; P.push(stemEdge(u)[1]); } fill(cr([...P.filter((_, j) => j % 4 === 0), FAST], true, 6), CSF, CSF_E, 0.03); }

    /* cerebrum: medial surface cut just off the midline — grey cortex over white matter, gyri and sulci */
    const iF = outline.findIndex(([x, y]) => y < 1 && x > 2.75), iO = outline.findIndex(([x, y]) => y < 1 && x > -3.3) - 1;
    // the outer contour dips where each sulcus reaches the surface, with low gyral bulges between (as in the reference)
    const mouths = SULCI.map(q => q.p[0]).filter(([x, y]) => { const d = Math.min(...outline.map(([ox, oy]) => Math.hypot(ox - x, oy - y))); return d < 0.6; });
    let acc = 0;
    const arc = [...outline.slice(iF), ...outline.slice(0, iO + 1)].map(([x, y], i, A) => { if (i) acc += Math.hypot(x - A[i - 1][0], y - A[i - 1][1]);
      const dx = x - CEN.x, dy = y - CEN.y, l = Math.hypot(dx, dy); const dm = Math.min(...mouths.map(([mx, my]) => Math.hypot(mx - x, my - y)));
      const k = -0.2 * Math.exp(-((dm / 0.22) ** 2)) + 0.04 * Math.sin(acc * 2.1) * (1 - Math.exp(-((dm / 0.5) ** 2)));
      return [x + dx / l * k, y + dy / l * k]; });
    const inner = cr([arc[arc.length - 1], [-2.6, -1.26], [-2.28, -1.05], [-2.08, -0.45], [-2.25, 0.1], [-2.75, 0.4], [-3.1, 0.8], [-3.55, 1.0], [-1.5, 1.4], [1.5, 0.9], [2.22, 0.0], [2.25, -0.8], [2.6, -1.2], arc[0]], false, 8);
    const cereb = [...arc, ...inner];
    trace(cereb); g.fillStyle = WHITE; g.fill();
    g.save(); trace(cereb); g.clip();
    // cortex: a grey layer along the outer surface and lining both banks of every sulcus
    const CX = 0.36;
    trace(cereb); g.strokeStyle = GREY; g.lineWidth = 2 * CX * px; g.stroke();
    for (const s of SULCI) { trace(cr(s.p, false, 8), false); g.strokeStyle = GREY; g.lineWidth = 2 * CX * px * (0.85 + 0.15 * s.w); g.stroke(); }
    // cingulate gyrus cortex facing the corpus callosum (callosal sulcus)
    { const top = cr(CC, false, 10); trace(band(top, t => ccW(t) + 0.18), false); g.strokeStyle = GREY; g.lineWidth = 2 * CX * px; g.stroke(); }
    // clefts (the sulci themselves)
    for (const s of SULCI) { trace(cr(s.p, false, 8), false); g.strokeStyle = CLEFT; g.lineWidth = 0.075 * px * s.w; g.stroke(); }
    tintHL('cerebrum', cereb);
    g.restore();
    trace(cereb); g.strokeStyle = EDGE; g.lineWidth = 0.035 * px; g.stroke();

    /* brain stem: one continuous outline, divided into midbrain, pons and medulla; the cord continues below */
    const stemSide = (u0, u1, n = 30) => { const L = [], R = []; for (let j = 0; j <= n; j++) { const [a, b] = stemEdge(u0 + (u1 - u0) * j / n); L.push(a); R.push(b); } return [...L, ...R.reverse()]; };
    // tectum: superior and inferior colliculi on the back of the midbrain
    for (const u of [0.06, 0.15]) { const [, b] = stemEdge(u); const p = stemCrv.getPointAt(u); const d = [b[0] - p.x, b[1] - p.y], l = Math.hypot(...d); fill(ell({ x: b[0] - d[0] / l * 0.08, y: b[1] - d[1] / l * 0.08, rx: 0.24, ry: 0.24 }), STEMC.midbrain); }
    for (const [k, [u0, u1]] of Object.entries(SEG)) { const pts = stemSide(u0, u1); fill(pts, STEMC[k]); tintHL(k, pts); }
    { g.strokeStyle = EDGE; g.lineWidth = 0.035 * px; for (const side of [0, 1]) { const P = []; for (let j = 0; j <= 120; j++) P.push(stemEdge(0.05 + 0.95 * j / 120)[side]); trace(P, false); g.stroke(); } } // sides only: the midbrain continues up into the diencephalon
    g.setLineDash([0.12 * px, 0.1 * px]); g.strokeStyle = col('#b48a7c', '#666'); for (const u of [0.2, 0.42, 0.68]) { const [a, b] = stemEdge(u); seg(a, b, 0.025); } g.setLineDash([]);
    // pons: transverse fibres in the anterior bulge
    g.strokeStyle = col('rgba(190,150,125,0.55)', 'rgba(90,90,90,0.5)');
    for (let j = 1; j <= 6; j++) { const u = 0.235 + j * 0.026; const p = stemCrv.getPointAt(u), [a] = stemEdge(u); const c = [p.x + stemOff(u) * 0.4, p.y]; trace([c, [(c[0] + a[0]) / 2 + 0.05, (c[1] + a[1]) / 2 + 0.06], [a[0] - 0.08, a[1] + 0.02]], false); g.lineWidth = 0.03 * px; g.stroke(); }
    // cerebral aqueduct → fourth ventricle → central canal of the cord
    { const Q = []; for (let j = 0; j <= 16; j++) { const u = 0.02 + 0.19 * j / 16; const p = stemCrv.getPointAt(u), t = stemCrv.getTangentAt(u); Q.push([p.x + t.y * 0.45, p.y - t.x * 0.45]); } trace(Q, false); g.strokeStyle = CSF; g.lineWidth = 0.1 * px; g.stroke();
      const C = []; for (let j = 0; j <= 30; j++) { const u = 0.55 + 0.45 * j / 30; const p = stemCrv.getPointAt(u), t = stemCrv.getTangentAt(u); C.push([p.x + t.y * 0.12, p.y - t.x * 0.12]); } trace(C, false); g.lineWidth = 0.06 * px; g.stroke(); }

    /* diencephalon (wall of the third ventricle), thalamus, hypothalamus */
    const DI = cr([[2.15, 0.5], [1.4, 1.75], [-0.6, 2.05], [-2.45, 1.65], [-2.95, 0.75], [-2.45, 0.05], [-1.6, -0.3], [-0.5, -0.5], [0.15, -1.0], [1.0, -1.25], [2.15, -0.6]], true, 8);
    fill(DI, STEMC.midbrain);
    const thal = cr([[1.0, 0.8], [0.55, 1.5], [-0.6, 1.75], [-1.85, 1.6], [-2.5, 1.1], [-2.35, 0.4], [-1.5, 0.05], [-0.3, 0.0], [0.6, 0.25]], true, 8);
    fill(thal, col('#d9a596', '#a2a2a2'), col('#b8887c', '#666'), 0.025);
    trace(cr([[1.95, 0.62], [1.0, 0.1], [0.0, -0.18], [-1.0, -0.22], [-1.55, -0.3]], false, 8), false); g.strokeStyle = col('#b38578', '#666'); g.lineWidth = 0.03 * px; g.stroke(); // hypothalamic sulcus
    const hyp = cr(HYPO, true, 8); fill(hyp, col('#8fd3c6', '#b8b8b8'), col('#4fa396', '#555'), 0.025); tintHL('hypothalamus', hyp);
    fill(ell({ x: MAMM[0], y: MAMM[1], rx: 0.22, ry: 0.2 }), col('#8fd3c6', '#b8b8b8'), col('#4fa396', '#555'), 0.025);  // mammillary body
    fill(ell({ x: CHIASM[0], y: CHIASM[1], rx: 0.34, ry: 0.2 }), WHITE, EDGE, 0.03);                                   // optic chiasm
    fill(ell({ x: AC[0], y: AC[1], rx: 0.16, ry: 0.14 }), WHITE, EDGE, 0.025);                                          // anterior commissure
    fill(cr([[PINEAL[0] + 0.25, PINEAL[1] + 0.18], [PINEAL[0] - 0.35, PINEAL[1] + 0.05], [PINEAL[0] - 0.6, PINEAL[1] - 0.05], [PINEAL[0] - 0.3, PINEAL[1] - 0.2], [PINEAL[0] + 0.25, PINEAL[1] - 0.12]], true, 6), col('#d6a0a8', '#999'), EDGE, 0.03); // pineal gland
    // infundibulum (pituitary stalk) and the two lobes of the pituitary gland
    { const st = cr(INF, false, 8); const sb = band(st, t => 0.16 - 0.05 * t); fill(sb, col('#a98ad8', '#9a9a9a')); }
    const pitO = cr([[2.35, -2.3], [2.3, -2.8], [1.75, -3.0], [1.1, -2.88], [0.9, -2.5], [1.2, -2.2], [1.6, -2.15], [2.0, -2.15]], true, 8);
    fill(pitO, col('#a985e0', '#909090'));
    g.save(); trace(pitO); g.clip(); fill(ell({ x: PIT_P.x - 0.05, y: PIT_P.y, rx: PIT_P.rx, ry: PIT_P.ry + 0.1 }), col('#c7aef0', '#a6a6a6')); g.restore(); // posterior lobe (paler), anterior lobe in front
    trace(pitO); g.strokeStyle = col('#6e4aa8', '#555'); g.lineWidth = 0.03 * px; g.stroke();
    tintHL('pituitary', pitO);

    /* lateral ventricle under the corpus callosum, fornix below it, then the corpus callosum itself */
    const ccP = cr(CC, false, 10), ccB = band(ccP, ccW);
    const ccIn = ccB.slice(ccP.length).reverse(); // inner (lower) edge, front → back
    const fxP = cr(FORNIX, false, 10);
    fill([...ccIn, ...fxP], CSF, CSF_E, 0.03);
    fill(band(fxP, t => 0.13 + 0.06 * Math.sin(Math.PI * t)), WHITE, EDGE, 0.025);
    fill(ccB, col('#fbf4ea', '#e6e6e6'), col('#b9a08e', '#777'), 0.035);
    // fibre texture along the corpus callosum
    g.strokeStyle = col('rgba(200,180,160,0.5)', 'rgba(150,150,150,0.5)');
    for (let j = 6; j < ccP.length - 4; j += 4) { const a = ccP[j - 1], b = ccP[j + 1]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l; const w = ccW(j / (ccP.length - 1)) * 0.7; seg([ccP[j][0] - ty * w, ccP[j][1] + tx * w], [ccP[j][0] + ty * w, ccP[j][1] - tx * w], 0.018); }

    if (globalThis.__secGrid) { g.strokeStyle = 'rgba(0,255,0,0.9)'; g.lineWidth = 2; g.font = 'bold 28px sans-serif'; g.fillStyle = '#0f0'; for (let x = -10; x <= 10; x++) { const [a] = toC(x, 0); g.beginPath(); g.moveTo(a, 0); g.lineTo(a, CH); g.stroke(); g.fillText(x, a + 2, 14); } for (let y = -10; y <= 8; y++) { const [, b] = toC(0, y); g.beginPath(); g.moveTo(0, b); g.lineTo(CW, b); g.stroke(); g.fillText(y, 2, b - 2); } }
    if (activity) { const [x, y, r] = activity; const [cx, cy] = toC(x, y); const grd = g.createRadialGradient(cx, cy, 0, cx, cy, r * px); grd.addColorStop(0, 'rgba(255,214,64,0.95)'); grd.addColorStop(0.6, 'rgba(255,150,30,0.65)'); grd.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, r * px, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#ffffff'; g.setLineDash([8, 6]); g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r * px * 0.8, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); }
  }
  // point-in-polygon (world units)
  function inside(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  const secTex = canvasTexture(CW, CH, (g) => drawSection(g)); let secHL;
  // names of the parts seen only in the section (the hotspots name the pituitary, hypothalamus, brain stem and cerebellum)
  const secLabels = new THREE.Group(); brain.add(secLabels);
  [['Thalamus', [-1.1, 1.05]], ['Corpus callosum', [-1.6, 3.15]], ['Lateral ventricle', [1.2, 2.55]], ['Midbrain', [-0.55, -0.9]], ['Pons', [0.3, -3.05]], ['Medulla oblongata', [-1.6, -5.3]], ['Spinal cord', [-2.2, -8.0]], ['Fourth ventricle', [-2.6, -3.0]], ['Cerebral cortex (grey matter)', [5.9, 5.3]], ['White matter', [4.9, 3.0]]]
    .forEach(([t, [x, y]], i) => { const l = labelSprite(t, { priority: i < 7 ? 2 : 1 }); l.position.set(x, y, 0.1); secLabels.add(l); });
  const secPlane = new THREE.Mesh(new THREE.PlaneGeometry(bx1 - bx0, by1 - by0), new THREE.MeshBasicMaterial({ map: secTex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  secPlane.position.set((bx0 + bx1) / 2, (by0 + by1) / 2, 0.004); secPlane.visible = false; secPlane.userData.pick = 'sagittal section'; brain.add(secPlane);
  // backing: spaces between the cut structures read as empty space, as in the reference, rather than showing the
  // hollow insides of the clipped 3-D parts
  const backing = new THREE.Mesh(mergeGeometries(BACKING.map(P => new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y)))))), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }));
  backing.renderOrder = -5; backing.raycast = () => {}; // depth-only occluder, drawn after the backdrop: the backdrop shows through, the 3-D parts behind do not
  secPlane.add(backing); backing.position.set(-(bx0 + bx1) / 2, -(by0 + by1) / 2, -0.0025);

  /* ── methods (HT): electrode, MRI scanner + scan image */
  const electrode = new THREE.Group(); const eRod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5, 10), new THREE.MeshStandardMaterial({ color: 0xc8d0dc, metalness: 0.8, roughness: 0.25 })); eRod.position.y = 2.5;
  const eTip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffe38a, emissive: 0xffc040, emissiveIntensity: 0.8 })); electrode.add(eRod, eTip);
  const eHalo = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.9, 32), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); electrode.add(eHalo);
  electrode.visible = false; group.add(electrode); eRod.userData.pick = 'stimulating electrode';
  const scanner = new THREE.Mesh(new THREE.TorusGeometry(13.5, 2.2, 16, 64), new THREE.MeshStandardMaterial({ color: 0xe8ecf4, roughness: 0.4, transparent: true, opacity: 0.22, depthWrite: false }));
  scanner.rotation.y = Math.PI / 2; scanner.visible = false; group.add(scanner); scanner.userData.pick = 'MRI scanner';
  const mriTex = canvasTexture(CW, CH, (g) => drawSection(g, { grey: true }));
  const mriPanel = new THREE.Mesh(new THREE.PlaneGeometry((bx1 - bx0) * 0.75, (by1 - by0) * 0.75), new THREE.MeshBasicMaterial({ map: mriTex, transparent: true }));
  const mriBack = new THREE.Mesh(new THREE.PlaneGeometry((bx1 - bx0) * 0.8, (by1 - by0) * 0.8), new THREE.MeshBasicMaterial({ color: 0x050508 }));
  const mriGroup = new THREE.Group(); mriBack.position.z = -0.02; mriGroup.add(mriBack, mriPanel); mriGroup.position.set(0, 1, 0); mriGroup.rotation.y = 0; mriGroup.visible = false; group.add(mriGroup);
  const mriLab = labelSprite('MRI scan image (fMRI: active area shown in yellow/orange, outlined)', { color: '#ffffff', px: 0.026 }); mriLab.position.set(0, 9.2, 0); mriGroup.add(mriLab);

  /* ── colouring: natural / lobes / highlight / damage */
  const LOBE = { frontal: 0x5b8fd8, parietal: 0xe0b040, temporal: 0x4fb07a, occipital: 0xd8607a };
  const regionCentre = { frontal: [5.3, 4.4, -5.0], parietal: [-2.2, 6.4, -4.4], temporal: [1.6, -1.2, -6.1], occipital: [-7.2, 2.6, -3.4], cerebellum: [-5.6, -3.6, -4.4], medulla: [-1.95, -5.6, -1.0], pons: [-0.25, -2.8, -1.2], midbrain: [-0.6, -0.6, -1.0], spinalCord: [-2.45, -8.4, -0.7], hypothalamus: [1.05, -0.95, -0.95], pituitary: [1.55, -2.55, -0.7], cortex: [2.4, 6.6, -4.0], motor: [0.6, 7.0, -3.8] };
  function colour() {
    for (const h of [hemiL, hemiR]) {
      const { reg, depth } = h.geometry.userData, c = h.geometry.attributes.color.array, base = new THREE.Color(0xdcaaa2), t = new THREE.Color();
      for (let i = 0; i < reg.length; i++) {
        const shade = 0.62 + 0.38 * clamp(1 + depth[i] / 0.45, 0, 1);
        t.copy(base); if (S.lobes) t.lerp(new THREE.Color(LOBE[reg[i]]), 0.62);
        const hl = S.highlight && (S.highlight === reg[i] || S.highlight === 'cortex');
        if (hl) t.lerp(new THREE.Color(0xffd27a), 0.5);
        if (S.damage === reg[i]) t.lerp(new THREE.Color(0x3a3440), 0.75);
        t.multiplyScalar(shade); c.set([t.r, t.g, t.b], i * 3);
      }
      h.geometry.attributes.color.needsUpdate = true;
    }
    const tint = (mat, base, id) => { mat.emissive.setHex(S.highlight === id ? 0x5a4a10 : 0); mat.emissiveIntensity = S.highlight === id ? 0.9 : 0; mat.color.setHex(S.damage === id ? 0x55505a : base); };
    tint(cbMat, 0xffffff, 'cerebellum'); tint(medMat, STEM_COL.medulla, 'medulla'); tint(ponsMat, STEM_COL.pons, 'pons'); tint(stemMat, STEM_COL.midbrain, 'midbrain'); tint(cordMat, STEM_COL.spinalCord, 'spinalCord'); tint(hypoMat, 0x7cc4b4, 'hypothalamus'); tint(pitMat, PAL.pituitary, 'pituitary');
  }
  function layout() {
    const sec = S.section;
    hemiR.visible = !sec; secPlane.visible = sec; secLabels.visible = sec; hypo.visible = pit.visible = stalk.visible = !sec; // drawn in the section instead
    if (sec && secHL !== S.highlight) { secHL = S.highlight; drawSection(secTex.image.getContext('2d'), { highlight: S.highlight }); secTex.needsUpdate = true; }
    const clip = sec ? [clipPlane] : [];
    [stemMat, ponsMat, medMat, cordMat, hypoMat, pitMat, cbMat].forEach(m => { if ((m.clippingPlanes || []).length !== clip.length) { m.clippingPlanes = clip; m.needsUpdate = true; } });
    electrode.visible = !!S.electrode && !sec;
    if (S.electrode) { const c = V(...(regionCentre[S.electrode] || regionCentre.motor)); const out = c.clone().sub(V(CEN.x, CEN.y, 0)).normalize(); electrode.position.copy(c); electrode.quaternion.setFromUnitVectors(V(0, 1, 0), out); eHalo.quaternion.setFromUnitVectors(V(0, 0, 1), V(0, -1, 0)); eHalo.position.set(0, 0.05, 0); eHalo.rotation.x = Math.PI / 2; }
    scanner.visible = S.mri; mriGroup.visible = S.mri;
    brain.position.x = S.mri ? 0 : 0; mriGroup.position.set(S.mri ? 0 : 0, 1, S.mri ? 9.5 : 0);
    if (S.mri) { const act = S.highlight && regionCentre[S.highlight] ? [regionCentre[S.highlight][0], regionCentre[S.highlight][1], 1.6] : null; const g = mriTex.image.getContext('2d'); drawSection(g, { grey: true, activity: act, highlight: S.highlight }); mriTex.needsUpdate = true; }
    colour();
  }
  layout();

  const env = {
    group, fog, background: 0x070718, minDistance: 6, maxDistance: 80, near: 0.1, far: 500,
    legend: [
      { label: 'Cerebral cortex (folded outer layer of the cerebrum)', color: 0xdcaaa2 },
      { label: 'Cerebellum (fine parallel folds)', color: 0xd6a29a },
      { label: 'Brain stem: midbrain', color: STEM_COL.midbrain },
      { label: 'Brain stem: pons', color: STEM_COL.pons },
      { label: 'Brain stem: medulla oblongata', color: STEM_COL.medulla },
      { label: 'Spinal cord (continues from the medulla)', color: STEM_COL.spinalCord },
      { label: 'Hypothalamus', color: PAL.hypothalamus },
      { label: 'Pituitary gland', color: PAL.pituitary }
    ],
    legendNote: 'Life-size brain is about 16–17 cm long. Colours are for teaching: a real brain is pinkish-grey. The lobe colours (optional) are not visible in a real brain.',
    views: {
      overview: { pos: [-6, 5, -26], target: [-0.5, -0.5, 0], fov: 44 },
      lateral: { pos: [0, 1.5, -27], target: [0, -0.5, 0], fov: 42 },
      top: { pos: [-1, 28, -3], target: [0, 0, 0], fov: 42 },
      base: { pos: [6, -22, -10], target: [0, -2, 0], fov: 42 },
      section: { pos: [0, 0, 27], target: [0, -0.8, 0], fov: 44 },
      cerebellum: { pos: [-16, -4, -12], target: [-5, -3.5, 0], fov: 40 },
      stem: { pos: [8, -6, -14], target: [-1.5, -4.5, 0], fov: 40 },
      mri: { pos: [0, 2, 40], target: [0, 1, 6], fov: 46 }
    },
    anchors: anchors({ cortex: [2.4, 6.9, -4.2], frontal: [6.6, 3.8, -4.6], parietal: [-2.4, 6.5, -4.4], temporal: [1.8, -1.6, -6.0], occipital: [-7.4, 2.4, -3.4], cerebellum: [-6.0, -3.8, -4.4], pons: [0.0, -2.9, -1.2], medulla: [-1.6, -5.6, -0.9], spinalCord: [-2.5, -9.0, -0.6], midbrain: [-0.65, -0.7, -0.9], midbrainS: [-0.7, -0.75, 0.1], ponsS: [-0.25, -3.0, 0.1], medullaS: [-1.9, -5.2, 0.1], fourthVentricle: [-2.65, -2.9, 0.1],
      hypothalamus: [1.05, -0.95, -1.0], pituitary: [1.6, -2.6, -0.7], fissure: [-0.5, 7.0, 0], corpusCallosum: [0.6, 3.2, 0.1], thalamus: [-0.8, 0.9, 0.1], ventricle: [-0.5, 2.65, 0.1], arborVitae: [-4.5, -2.9, 0.1], centralSulcus: [0.9, 6.6, -3.9], lateralSulcus: [3.2, 0.8, -6.3] }),
    update(dt, elapsed) {
      if (electrode.visible) { eHalo.material.opacity = 0.3 + 0.12 * Math.sin(elapsed * 1.6); } // slow, gentle (no flashing)
    },
    setOption(k, v) {
      if (k === 'section') S.section = !!v; else if (k === 'lobes') S.lobes = !!v; else if (k === 'mri') S.mri = !!v;
      else if (['highlight', 'damage', 'electrode'].includes(k)) S[k] = v && v !== 'none' ? v : null;
      layout();
    },
    getState() { return { ...S, highlightName: S.highlight ? BRAIN_REGIONS[S.highlight]?.name : null, damageName: S.damage ? BRAIN_REGIONS[S.damage]?.name : null }; },
    dispose() { }
  };
  return env;
}
