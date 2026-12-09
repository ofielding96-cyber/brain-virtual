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
  const clipPlane = new THREE.Plane(V(0, 0, -1), 0.0);
  const cbMat = bioMat({ color: 0xffffff, vertexColors: true, roughness: 0.6, mottle: 0.03, rim: 0xffe0e8, rimStrength: 0.15 });
  const cerebellum = new THREE.Mesh(cbGeo, cbMat); cerebellum.userData.pick = 'cerebellum'; brain.add(cerebellum);

  /* ── brain stem (midbrain → pons → medulla → spinal cord), hypothalamus and pituitary */
  const stemCrv = curve([[-0.4, 0.2, 0], [-0.9, -1.4, 0], [-1.35, -3.0, 0], [-1.95, -5.0, 0], [-2.35, -7.2, 0], [-2.55, -9.6, 0]]);
  // the brain stem is three parts — midbrain, pons, medulla oblongata — and the spinal cord continues below it.
  // Each is its own mesh (own colour, shallow groove at each boundary) so the medulla is never the whole stem.
  const SEG = { midbrain: [0, 0.2], pons: [0.2, 0.42], medulla: [0.42, 0.68], spinalCord: [0.68, 1] };
  const rStem = u => (u < 0.42 ? 0.95 : lerp(0.95, 0.72, smooth(0.42, 0.68, u))) - 0.12 * smooth(0.68, 1, u) + 0.5 * Math.exp(-(((u - 0.31) / 0.075) ** 2)) - 0.07 * Math.exp(-(((u - 0.2) / 0.012) ** 2)) - 0.07 * Math.exp(-(((u - 0.42) / 0.012) ** 2)) - 0.05 * Math.exp(-(((u - 0.68) / 0.015) ** 2));
  const STEM_COL = { midbrain: 0xd9a892, pons: 0xead0bc, medulla: 0xe3ad9c, spinalCord: 0xf2e0c4 };
  const segMats = {}, segMeshes = {};
  for (const [k, [u0, u1]] of Object.entries(SEG)) {
    const pts = []; for (let j = 0; j <= 10; j++) pts.push(stemCrv.getPointAt(u0 + (u1 - u0) * j / 10));
    // the pons swells forwards (anterior bulge); the tube is offset forward a little where it is widest
    const c = curve(pts.map((p, j) => { const u = u0 + (u1 - u0) * j / 10; return [p.x + 0.35 * Math.exp(-(((u - 0.31) / 0.075) ** 2)), p.y, p.z]; }));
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

  /* ── mid-sagittal section: canvas drawn from the same outlines as the 3-D parts */
  const bx0 = -10, bx1 = 10, by0 = -10.5, by1 = 8.5, CW = low ? 768 : 1280, CH = Math.round(CW * (by1 - by0) / (bx1 - bx0));
  const toC = (x, y) => [(x - bx0) / (bx1 - bx0) * CW, (by1 - y) / (by1 - by0) * CH];
  // outline of the left hemisphere's medial wall: farthest medial-wall vertex in each angular bin around the centre
  const outline = (() => { const p = hemiL.geometry.attributes.position, bins = new Array(180).fill(null);
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < -(ZF + GAP) - 0.25) continue; const x = p.getX(i) - CEN.x, y = p.getY(i) - CEN.y; const a = Math.atan2(y, x); const k = Math.floor((a + Math.PI) / (Math.PI * 2) * 180) % 180; const r = Math.hypot(x, y); if (!bins[k] || r > bins[k].r) bins[k] = { r, x: p.getX(i), y: p.getY(i) }; }
    return bins.filter(Boolean); })();
  function drawSection(g, { grey = false, activity = null } = {}) {
    const col = (c, gc) => grey ? gc : c;
    g.clearRect(0, 0, CW, CH); g.lineJoin = 'round';
    const path = pts => { g.beginPath(); pts.forEach(([x, y], i) => { const [cx, cy] = toC(x, y); i ? g.lineTo(cx, cy) : g.moveTo(cx, cy); }); g.closePath(); };
    const px = CW / (bx1 - bx0);
    // brain stem section
    // the same profile as the 3-D stem, each part filled in its own colour, boundaries drawn as lines
    const edge = u => { const p = stemCrv.getPointAt(u), t = stemCrv.getTangentAt(u); const nx = -t.y, ny = t.x; const off = 0.35 * Math.exp(-(((u - 0.31) / 0.075) ** 2)); const r = rStem(u); return [[p.x + off + nx * r, p.y + ny * r], [p.x + off - nx * r, p.y - ny * r]]; };
    const SECCOL = { midbrain: ['#e2b8a4', '#a4a4a4'], pons: ['#f0dccb', '#b0b0b0'], medulla: ['#ebc0b0', '#a8a8a8'], spinalCord: ['#f6ead6', '#bcbcbc'] };
    for (const [k, [u0, u1]] of Object.entries(SEG)) { const L = [], R = []; for (let j = 0; j <= 24; j++) { const [a, b] = edge(u0 + (u1 - u0) * j / 24); L.push(a); R.push(b); } path([...L, ...R.reverse()]); g.fillStyle = col(...SECCOL[k]); g.fill(); g.strokeStyle = col('#b58c80', '#6a6a6a'); g.lineWidth = 2.5; g.stroke(); }
    // central canal of the spinal cord continuing up as the fourth ventricle behind the pons and medulla
    { const pts = []; for (let j = 0; j <= 12; j++) { const u = 0.7 + 0.3 * j / 12; const p = stemCrv.getPointAt(u); pts.push(toC(p.x, p.y)); } g.strokeStyle = col('#9fd2e4', '#5a5a5a'); g.lineWidth = 0.08 * px; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    { const a = stemCrv.getPointAt(0.24), b = stemCrv.getPointAt(0.5), m = stemCrv.getPointAt(0.36); path([[a.x - 0.75, a.y], [m.x - 1.95, m.y], [b.x - 0.6, b.y], [m.x - 0.55, m.y]]); g.fillStyle = col('#9fd2e4', '#5a5a5a'); g.fill(); }
    // cerebellum section with arbor vitae
    const [ccx, ccy] = toC(CB.x - 0.2, CB.y + 0.05);
    g.save(); g.translate(ccx, ccy);
    // outline scalloped by the folia; white matter (arbor vitae) branches out from the hilum, kept inside the grey layer
    const scal = (k) => { g.beginPath(); for (let j = 0; j <= 240; j++) { const a = j / 240 * Math.PI * 2; const w = 1 - 0.03 * (1 - Math.sqrt(Math.abs(Math.sin(a * 13)))) * (Math.cos(a) < 0.55 ? 1 : 0); const x = Math.cos(a) * 3.05 * px * k * w, y = Math.sin(a) * 1.85 * px * k * w; const xr = x * Math.cos(-0.12) - y * Math.sin(-0.12), yr = x * Math.sin(-0.12) + y * Math.cos(-0.12); j ? g.lineTo(xr, yr) : g.moveTo(xr, yr); } g.closePath(); };
    scal(1); g.fillStyle = col('#cf9c94', '#7c7c7c'); g.fill(); g.strokeStyle = col('#a77068', '#555'); g.lineWidth = 2; g.stroke();
    scal(0.9); g.clip();
    g.strokeStyle = col('#f6ece4', '#d8d8d8'); g.lineCap = 'round';
    const branch = (x, y, a, len, w, d) => { if (d > 4 || len < 4) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); branch(x2, y2, a - 0.42, len * 0.68, w * 0.7, d + 1); branch(x2, y2, a + 0.42, len * 0.68, w * 0.7, d + 1); };
    for (let k = -3; k <= 3; k++) branch(1.7 * px, 0.2 * px, Math.PI + k * 0.34, 1.2 * px, 0.2 * px, 0);
    g.restore();
    // hemisphere medial wall: grey cortex rim with medial sulci, white matter inside
    const ol = outline.map((o, i) => { // smooth the radius around the centre (removes jaggedness from the folds)
      let sx = 0, sy = 0; for (let k = -3; k <= 3; k++) { const q = outline[(i + k + outline.length) % outline.length]; sx += q.x; sy += q.y; } return [sx / 7, sy / 7]; });
    path(ol); g.fillStyle = col('#c4948e', '#8a8a8a'); g.fill();
    // white matter inside a scalloped boundary (gyri seen in section)
    const wavy = ol.map(([x, y], i) => { const k = 0.865 + 0.03 * Math.sin(i * 0.62) + 0.01 * Math.sin(i * 1.7); return [CEN.x + (x - CEN.x) * k, CEN.y + (y - CEN.y) * k]; });
    path(wavy); g.fillStyle = col('#f4ece2', '#cfcfcf'); g.fill();
    // medial sulci: cingulate (arching above the corpus callosum), parieto-occipital and calcarine
    g.strokeStyle = col('#8a5c58', '#555'); g.lineCap = 'round'; g.lineWidth = 0.16 * px;
    const curveC = pts => { g.beginPath(); pts.forEach(([x, y], i) => { const [cx, cy] = toC(x, y); i ? g.lineTo(cx, cy) : g.moveTo(cx, cy); }); g.stroke(); };
    curveC(Array.from({ length: 30 }, (_, k) => { const t = Math.PI * (0.05 + 0.9 * k / 29); return [0.4 + Math.cos(t) * 5.0, 1.5 + Math.sin(t) * 2.6]; }));
    curveC([[-4.3, 5.2], [-4.9, 3.9], [-5.4, 2.6], [-5.8, 1.6]]);
    curveC([[-5.8, 1.6], [-6.6, 1.4], [-7.2, 1.55]]);
    // midbrain joining the thalamus to the pons
    { const L = [], R = []; for (let j = 0; j <= 12; j++) { const [a, b] = edge(0.2 * j / 12); L.push(a); R.push(b); } path([...L, ...R.reverse()]); g.fillStyle = col('#e2b8a4', '#a4a4a4'); g.fill(); g.strokeStyle = col('#b58c80', '#6a6a6a'); g.lineWidth = 2.5; g.stroke(); }
    // corpus callosum (C-shaped band)
    g.beginPath(); for (let k = 0; k <= 40; k++) { const t = Math.PI * (k / 40); const [cx, cy] = toC(0.0 + Math.cos(t) * 3.6, 1.35 + Math.sin(t) * 1.25); k ? g.lineTo(cx, cy) : g.moveTo(cx, cy); }
    g.strokeStyle = col('#fffaf2', '#f0f0f0'); g.lineWidth = 0.62 * px; g.stroke(); g.strokeStyle = col('#c7b6a8', '#999'); g.lineWidth = 2; g.stroke();
    { const [x, y] = toC(3.45, 1.0); g.beginPath(); g.arc(x, y, 0.32 * px, 0, Math.PI * 2); g.fillStyle = col('#fffaf2', '#eee'); g.fill(); }
    // lateral ventricle (CSF) under the corpus callosum
    g.beginPath(); for (let k = 0; k <= 30; k++) { const t = Math.PI * (k / 30); const [cx, cy] = toC(0.1 + Math.cos(t) * 2.7, 1.0 + Math.sin(t) * 0.7); k ? g.lineTo(cx, cy) : g.moveTo(cx, cy); } g.closePath(); g.fillStyle = col('#9fd2e4', '#5a5a5a'); g.fill();
    // thalamus and hypothalamus
    const blob = (x, y, rx, ry, fill, stroke) => { const [cx, cy] = toC(x, y); g.beginPath(); g.ellipse(cx, cy, rx * px, ry * px, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); };
    blob(-0.35, 0.0, 1.45, 0.9, col('#d8aaa4', '#909090'), col('#a77870', '#555'));
    blob(1.05, -0.95, 0.75, 0.5, col('#7fd0c4', '#a0a0a0'), col('#2f8f84', '#555'));
    // pituitary on its stalk
    { const [a, b] = toC(1.05, -1.3), [c, d] = toC(1.5, -2.3); g.strokeStyle = col('#a98ad8', '#888'); g.lineWidth = 0.28 * px; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    blob(1.55, -2.55, 0.62, 0.45, col('#b08ae0', '#8a8a8a'), col('#6e4aa8', '#555'));
    if (activity) { const [x, y, r] = activity; const [cx, cy] = toC(x, y); const grd = g.createRadialGradient(cx, cy, 0, cx, cy, r * px); grd.addColorStop(0, 'rgba(255,214,64,0.95)'); grd.addColorStop(0.6, 'rgba(255,150,30,0.65)'); grd.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, r * px, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#ffffff'; g.setLineDash([8, 6]); g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r * px * 0.8, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); }
  }
  const secTex = canvasTexture(CW, CH, (g) => drawSection(g));
  const secPlane = new THREE.Mesh(new THREE.PlaneGeometry(bx1 - bx0, by1 - by0), new THREE.MeshBasicMaterial({ map: secTex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  secPlane.position.set((bx0 + bx1) / 2, (by0 + by1) / 2, 0.004); secPlane.visible = false; secPlane.userData.pick = 'sagittal section'; brain.add(secPlane);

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
    hemiR.visible = !sec; secPlane.visible = sec;
    const clip = sec ? [clipPlane] : [];
    [stemMat, ponsMat, medMat, cordMat, hypoMat, pitMat, cbMat].forEach(m => { if ((m.clippingPlanes || []).length !== clip.length) { m.clippingPlanes = clip; m.needsUpdate = true; } });
    electrode.visible = !!S.electrode && !sec;
    if (S.electrode) { const c = V(...(regionCentre[S.electrode] || regionCentre.motor)); const out = c.clone().sub(V(CEN.x, CEN.y, 0)).normalize(); electrode.position.copy(c); electrode.quaternion.setFromUnitVectors(V(0, 1, 0), out); eHalo.quaternion.setFromUnitVectors(V(0, 0, 1), V(0, -1, 0)); eHalo.position.set(0, 0.05, 0); eHalo.rotation.x = Math.PI / 2; }
    scanner.visible = S.mri; mriGroup.visible = S.mri;
    brain.position.x = S.mri ? 0 : 0; mriGroup.position.set(S.mri ? 0 : 0, 1, S.mri ? 9.5 : 0);
    if (S.mri) { const act = S.highlight && regionCentre[S.highlight] ? [regionCentre[S.highlight][0], regionCentre[S.highlight][1], 1.6] : null; const g = mriTex.image.getContext('2d'); drawSection(g, { grey: true, activity: act }); mriTex.needsUpdate = true; }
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
    anchors: anchors({ cortex: [2.4, 6.9, -4.2], frontal: [6.6, 3.8, -4.6], parietal: [-2.4, 6.5, -4.4], temporal: [1.8, -1.6, -6.0], occipital: [-7.4, 2.4, -3.4], cerebellum: [-6.0, -3.8, -4.4], pons: [0.0, -2.9, -1.2], medulla: [-1.6, -5.6, -0.9], spinalCord: [-2.5, -9.0, -0.6], midbrain: [-0.65, -0.7, -0.9], midbrainS: [-0.6, -0.6, 0.05], ponsS: [0.25, -3.0, 0.05], medullaS: [-1.55, -5.4, 0.05], fourthVentricle: [-2.2, -3.6, 0.05],
      hypothalamus: [1.05, -0.95, -1.0], pituitary: [1.6, -2.6, -0.7], fissure: [-0.5, 7.0, 0], corpusCallosum: [0, 2.6, 0.05], thalamus: [-0.35, 0, 0.05], ventricle: [0.1, 1.3, 0.05], arborVitae: [-4.6, -2.9, 0.05], centralSulcus: [0.9, 6.6, -3.9], lateralSulcus: [3.2, 0.8, -6.3] }),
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
