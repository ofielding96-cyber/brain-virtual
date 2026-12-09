/**
 * Shared Neural Expedition scene kit: palette, materials, geometry helpers,
 * labels, arrows, particle flows and the travelling membrane-impulse shader.
 *
 * Reused / adapted from earlier Biology Expeditions (see docs/ATTRIBUTION.md):
 *  - bioMat / membraneMat (mottled tissue + soft rim shader): Cellular Expedition v1.2 src/world/materials.js
 *  - blobGeo, redBloodCellGeo, mitochondrion (cut model with cristae): Cellular Expedition v1.2 src/world/parts.js
 *  - striationTexture: Cellular Expedition v1.2 src/world/textures.js
 *  - flowAlong, labelSprite, arrow, varTubeGeo, tubeMesh, curve: Renal Expedition v1.2 src/world/renalkit.js
 *  - backdrop, rng, instanced, canvasTexture, ParticleStream-style easing: Botanical Expedition v1.1 js/scenes/common.js
 * All ported to plain ES modules against the bundled Three.js r170 (no build step).
 */
import * as THREE from '../vendor/three/three.module.js';
import { RoundedBoxGeometry } from '../vendor/three/addons/RoundedBoxGeometry.js';
import { mergeGeometries } from '../vendor/three/addons/BufferGeometryUtils.js';
export { THREE, RoundedBoxGeometry, mergeGeometries };

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const curve = (pts, closed = false) => new THREE.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? V(...p) : p), closed, 'centripetal');

/** Neural palette. Natural tissue colours; restrained signal colours. */
export const PAL = {
  neurone: 0xe9c98f, neuroneDark: 0xc9a46a, myelin: 0xf3efe2, schwann: 0xe7ddc3, node: 0xd9a65c,
  sensory: 0x4f8fd6, relay: 0x9b6fd6, motor: 0xd8574a,            // pathway colours (always paired with a label/pattern)
  impulse: 0xffd27a, impulseGlow: 0xffb347,
  transmitter: 0x46c7b8, receptor: 0xb05ad0, vesicle: 0xf2d9a0, mito: 0xd4553c, mitoInner: 0xe88860,
  muscle: 0xb8423e, muscleLight: 0xd86a5e, tendon: 0xe8e0cc, bone: 0xe8dcc0,
  grey: 0xc9a0a0, white: 0xf1e6da, csf: 0x9fd6e8,
  skin: 0xf0c8a8, epidermis: 0xe8b896, dermis: 0xf2c4b4, fat: 0xf3d98a,
  artery: 0xc22a2a, vein: 0x3a4fb0, blood: 0xb0202a, plasma: 0xf2d28a,
  glucose: 0xf2c94c, insulin: 0x3fa7e0, glucagon: 0xe8833a, glycogen: 0xf7e7b0,
  adrenaline: 0xe04848, thyroxine: 0x7ac94a, tsh: 0x9a7ad8, adh: 0x5fb0f0,
  fsh: 0x2bb5d8, lh: 0xe2468e, oestrogen: 0x8a8a8a, progesterone: 0x6a3aa8, testosterone: 0x2f8f6f,
  gland: 0xc87ab8, hypothalamus: 0x3fc0b0, pituitary: 0x8a5bd0, thyroid: 0xb2473f, adrenal: 0xe0a030, pancreas: 0xe8c070,
  ovary: 0xe8a0b0, testis: 0xe2b8a0, uterus: 0xd07a84, lining: 0xc8455a,
  sclera: 0xf4f1ea, cornea: 0xcfe8f4, iris: 0x5a7fb0, lens: 0xe6f2ff, retina: 0xd8705a, choroid: 0x6a2a2a, ciliary: 0xc8504a, ligament: 0xf0e6c0, vitreous: 0xd8ecf4, opticNerve: 0xf0d48a,
  light: 0xfff4b0, nerveSignal: 0xffcf5a
};

/** Particle key shown in the HUD when an environment does not supply its own. */
export const PARTICLE_KEY = [
  { label: 'Nervous impulse: travelling change across the membrane (gold band)', color: PAL.impulse },
  { label: 'Neurotransmitter (symbolic)', color: PAL.transmitter },
  { label: 'Hormone markers (symbolic; each marker stands for many molecules)', color: PAL.gland }
];

/* ───────────────────────────── noise / random */
export function rng(seed = 1) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export function noise3(x, y, z) {
  return Math.sin(x * 1.7 + y * 3.1 + z * 2.3) * 0.5 + Math.sin(x * 4.3 - y * 1.9 + z * 3.7) * 0.3 + Math.sin(-x * 2.9 + y * 5.1 - z * 1.3) * 0.2;
}

/* ───────────────────────────── materials (per-environment cache, disposed with the environment) */
const bioUniforms = { uTime: { value: 0 } };
export const setBioTime = t => { bioUniforms.uTime.value = t; };
/**
 * Mottled living-tissue material with a soft rim (membranes catch light at grazing angles).
 * Adapted from Cellular Expedition. Low specular: wet biological material, not plastic.
 */
export function bioMat({ color = 0xcccccc, roughness = 0.68, metalness = 0, opacity = 1, side = THREE.FrontSide, mottle = 0.22, mottleScale = 1, rim = 0xffffff, rimStrength = 0.12,
  emissive = 0x000000, emissiveIntensity = 0, map = null, vertexColors = false, depthWrite, clip = null, transparent } = {}) {
  const tr = transparent ?? opacity < 1;
  const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness, transparent: tr, opacity, side, emissive, emissiveIntensity, map, vertexColors, depthWrite: depthWrite ?? !tr, clippingPlanes: clip });
  const u = { uRimColor: { value: new THREE.Color(rim) }, uRim: { value: rimStrength }, uMottle: { value: mottle }, uMScale: { value: mottleScale } };
  mat.userData.rim = u;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, bioUniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uRimColor; uniform float uRim; uniform float uMottle; uniform float uMScale; varying vec3 vWPos;
      float hsh(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
      float vnoise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(hsh(i),hsh(i+vec3(1,0,0)),f.x),mix(hsh(i+vec3(0,1,0)),hsh(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(hsh(i+vec3(0,0,1)),hsh(i+vec3(1,0,1)),f.x),mix(hsh(i+vec3(0,1,1)),hsh(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float mt = 0.6*vnoise(vWPos*0.9*uMScale) + 0.4*vnoise(vWPos*3.1*uMScale);
        diffuseColor.rgb *= (1.0 - uMottle*0.5) + uMottle*mt;`)
      .replace('#include <opaque_fragment>', `float rimF = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
        outgoingLight += uRimColor * rimF * uRim;
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'bio' + (tr ? 't' : 'o') + (vertexColors ? 'v' : '') + (map ? 'm' : '');
  return mat;
}
/** Translucent membrane: double-sided, soft rim, no depth write. */
export function membraneMat(color, opacity = 0.32, rimStrength = 0.35, extra = {}) {
  return bioMat({ color, opacity, side: THREE.DoubleSide, rim: color, rimStrength, roughness: 0.55, mottle: 0.15, ...extra });
}
/** Per-environment material cache: same arguments → same material instance. */
export function matCache() {
  const c = new Map();
  const get = (fn, key, args) => { if (!c.has(key)) c.set(key, fn(args)); return c.get(key); };
  return {
    bio: (args) => get(bioMat, 'b' + JSON.stringify(args), args),
    std: (args) => get(a => new THREE.MeshStandardMaterial({ roughness: 0.6, ...a }), 's' + JSON.stringify(args), args),
    basic: (args) => get(a => new THREE.MeshBasicMaterial(a), 'm' + JSON.stringify(args), args)
  };
}

/**
 * Travelling membrane-activity material for neurone processes.
 * A nervous impulse is shown as a smooth band where the membrane colour warms and the membrane
 * swells very slightly; the band moves along the tube (uv.x runs along every TubeGeometry/varTubeGeo).
 * There is no "object" flowing inside an empty pipe, no flashing and no whole-scene glow.
 * uniforms: uFront[4] (positions 0–1 along this segment; <-1 = inactive), uWidth (fraction of segment),
 * uSwell (world units), uSalt (0 = continuous, 1 = activity shown only at nodes of Ranvier: advanced view).
 */
export function impulseMat(color, { active = PAL.impulse, width = 0.06, swell = 0.0, opacity = 1, nodes = null, emissiveStrength = 0.55 } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  const u = { uFront: { value: [-9, -9, -9, -9] }, uWidth: { value: width }, uSwell: { value: swell }, uActive: { value: new THREE.Color(active) }, uEm: { value: emissiveStrength }, uNodes: { value: nodes || [] }, uSalt: { value: 0 } };
  mat.userData.impulse = u;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    const common = `uniform float uFront[4]; uniform float uWidth; varying float vAct; varying float vAx;
      float actAt(float x){ float a = 0.0; for (int i = 0; i < 4; i++) { float d = (x - uFront[i]) / uWidth; a = max(a, exp(-d*d) * step(-1.5, uFront[i])); } return a; }`;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSwell;\n' + common)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAx = uv.x; vAct = actAt(uv.x); transformed += normal * uSwell * vAct;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uActive; uniform float uEm;\nvarying float vAct; varying float vAx;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uActive, vAct * 0.85);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uActive * vAct * uEm;');
  };
  mat.customProgramCacheKey = () => 'impulse';
  return mat;
}

/**
 * A neural pathway made of consecutive segments (dendrite → axon → terminal …).
 * Each segment: { mat (impulseMat), len (world length) }. setFront(s) positions a single impulse
 * at arc length s (0 … total) — segments that do not contain it are cleared.
 * Several impulses can be shown with setFronts([s1, s2, …]).
 */
export class Pathway {
  constructor(segments = []) { this.segs = []; let s = 0; for (const g of segments) { this.segs.push({ ...g, s0: s, s1: s + g.len }); s += g.len; } this.total = s; }
  add(mat, len) { const s0 = this.total; this.segs.push({ mat, len, s0, s1: s0 + len }); this.total += len; return this; }
  setFronts(list) {
    for (const g of this.segs) {
      const f = g.mat.userData.impulse.uFront.value;
      for (let i = 0; i < 4; i++) {
        const s = list[i];
        f[i] = s == null || s < g.s0 - g.len * 0.3 || s > g.s1 + g.len * 0.3 ? -9 : (s - g.s0) / g.len;
      }
      // keep the visible band a constant world width whatever the segment's length
      g.mat.userData.impulse.uWidth.value = Math.min(0.5, (g.bandWorld ?? 0.35) / g.len);
    }
  }
  setBand(world) { for (const g of this.segs) g.bandWorld = world; }
}

/* ───────────────────────────── geometry */
export function tubeMesh(crv, r, mat, seg = 64, radial = 12) { return new THREE.Mesh(new THREE.TubeGeometry(crv, seg, r, radial, false), mat); }
/** Tube with radius r(u) and optional rounded caps (Renal Expedition). uv.x runs 0→1 along the tube. */
export function varTubeGeo(crv, rFn, { seg = 64, radial = 16, capStart = false, capEnd = false, sz = 1 } = {}) {
  const fr = crv.computeFrenetFrames(seg, false), pos = [], uv = [], idx = [], P = V(), T = V();
  const ring = (u, r, k) => { crv.getPointAt(u, P); for (let j = 0; j <= radial; j++) { const a = j / radial * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r * sz; pos.push(P.x + fr.normals[k].x * c + fr.binormals[k].x * s, P.y + fr.normals[k].y * c + fr.binormals[k].y * s, P.z + fr.normals[k].z * c + fr.binormals[k].z * s); uv.push(u, j / radial); } };
  const rows = [], capRows = 5;
  if (capStart) for (let c = 0; c < capRows; c++) { const ang = (1 - c / capRows) * Math.PI / 2; rows.push([0, rFn(0) * Math.cos(ang), 0, -Math.sin(ang) * rFn(0)]); }
  for (let i = 0; i <= seg; i++) rows.push([i / seg, rFn(i / seg), i, 0]);
  if (capEnd) for (let c = 1; c <= capRows; c++) { const ang = c / capRows * Math.PI / 2; rows.push([1, rFn(1) * Math.cos(ang), seg, Math.sin(ang) * rFn(1)]); }
  rows.forEach(([u, r, k, off]) => { const n0 = pos.length; ring(u, Math.max(r, 1e-4), Math.min(seg, k)); if (off) { crv.getTangentAt(u, T); for (let q = n0; q < pos.length; q += 3) { pos[q] += T.x * off; pos[q + 1] += T.y * off; pos[q + 2] += T.z * off; } } });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}
/** Sphere displaced with smooth noise (Cellular Expedition). */
export function blobGeo(r, { seg = 40, amp = 0.08, freq = 1.3, seed = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.66)));
  const p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const d = 1 + amp * noise3(n.x * freq + seed, n.y * freq + seed * 1.7, n.z * freq - seed);
    v.copy(n).multiplyScalar(r * d); p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz);
  }
  g.computeVertexNormals(); return g;
}
/** Deform a unit sphere with f(x,y,z) → [x,y,z] (Renal Expedition organ shaping). */
export function shaped(r, seg, f) {
  const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)); const pp = g.attributes.position;
  for (let i = 0; i < pp.count; i++) { const [x, y, z] = f(pp.getX(i) / r, pp.getY(i) / r, pp.getZ(i) / r); pp.setXYZ(i, x * r, y * r, z * r); }
  g.computeVertexNormals(); return g;
}
/** Biconcave red blood cell (Cellular Expedition). */
export function redBloodCellGeo(r = 1, seg = 32) {
  const pts = [];
  for (let i = 0; i <= 24; i++) { const x = i / 24; const th = 0.18 + 0.62 * x * x * (1 - x * x) ** 0.5 * 1.4; pts.push(new THREE.Vector2(Math.max(0.001, x) * r, th * r * 0.5)); }
  for (let i = 24; i >= 0; i--) { const p = pts[i]; pts.push(new THREE.Vector2(p.x, -p.y)); }
  return new THREE.LatheGeometry(pts, seg);
}
/**
 * Mitochondrion along x: translucent outer membrane and an inner membrane folded into cristae, shown cut open.
 * Simplified port of the Cellular Expedition cut model (outline swept through the height).
 */
const _mito = new Map();
export function mitochondrionGeo(ratio = 2.4, n = 5) {
  const key = ratio + ':' + n; if (_mito.has(key)) return _mito.get(key);
  const A = ratio / 2, B = 0.8, a = A - B, pts = [], xs = [];
  for (let i = 0; i < n; i++) xs.push(-a + (i + 1) * (2 * a) / (n + 1));
  const wf = Math.min(0.16, (2 * a) / (n + 1) * 0.3), depth = B * 1.3;
  const finger = (x, sg) => { const zc = sg * (B - depth + wf / 2); pts.push(V(x - sg * wf / 2, 0, sg * B), V(x - sg * wf / 2, 0, zc)); for (let k = 1; k < 6; k++) { const t = Math.PI * k / 6; pts.push(V(x - sg * Math.cos(t) * wf / 2, 0, zc - sg * Math.sin(t) * wf / 2)); } pts.push(V(x + sg * wf / 2, 0, zc), V(x + sg * wf / 2, 0, sg * B)); };
  for (let i = 0; i < n; i++) if (i % 2 === 0) { pts.push(V(xs[i] - wf * 1.6, 0, B)); finger(xs[i], 1); pts.push(V(xs[i] + wf * 1.6, 0, B)); }
  for (let k = 0; k <= 8; k++) { const t = -Math.PI / 2 + Math.PI * k / 8; pts.push(V(a + Math.cos(t) * B, 0, -Math.sin(t) * B)); }
  for (let i = n - 1; i >= 0; i--) if (i % 2 === 1) { pts.push(V(xs[i] + wf * 1.6, 0, -B)); finger(xs[i], -1); pts.push(V(xs[i] - wf * 1.6, 0, -B)); }
  for (let k = 0; k <= 8; k++) { const t = Math.PI / 2 + Math.PI * k / 8; pts.push(V(-a + Math.cos(t) * B, 0, -Math.sin(t) * B)); }
  const crv = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const sweep = (c, aa, ry, th0, th1, nu, nv) => {
    const P = c.getSpacedPoints(nu), pos = [], idx = [];
    for (let j = 0; j <= nv; j++) { const th = th0 + (th1 - th0) * j / nv, s = Math.sin(th), y = ry * Math.cos(th); for (let i = 0; i < nu; i++) { const p = P[i], ax = Math.abs(p.x); pos.push(Math.sign(p.x) * (Math.min(ax, aa) + Math.max(0, ax - aa) * s), y, p.z * s); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const i2 = (i + 1) % nu, Aa = j * nu + i, Bb = j * nu + i2, C = (j + 1) * nu + i, D = (j + 1) * nu + i2; idx.push(Aa, C, Bb, Bb, C, D); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const inner = sweep(crv, a, 0.8, Math.PI / 2, Math.PI - 0.02, 60 + n * 24, 7);
  const outerPts = []; for (let k = 0; k <= 16; k++) { const t = -Math.PI / 2 + Math.PI * k / 16; outerPts.push(V(A - 1 + Math.cos(t), 0, -Math.sin(t))); } for (let k = 0; k <= 16; k++) { const t = Math.PI / 2 + Math.PI * k / 16; outerPts.push(V(-(A - 1) + Math.cos(t), 0, -Math.sin(t))); }
  const outer = sweep(new THREE.CatmullRomCurve3(outerPts, true, 'centripetal'), A - 1, 1, Math.PI / 2, Math.PI, 72, 8);
  const res = { inner, outer }; _mito.set(key, res); return res;
}
export function mitochondrion(len = 1, mats) {
  const g = new THREE.Group(), geo = mitochondrionGeo(2.4, 5);
  const o = new THREE.Mesh(geo.outer, mats.outer), i = new THREE.Mesh(geo.inner, mats.inner);
  o.geometry.userData.shared = true; i.geometry.userData.shared = true;
  g.add(o, i); g.scale.setScalar(len / 2.4); return g;
}

/* ───────────────────────────── textures */
export function canvasTexture(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
/** Skeletal muscle striations (Cellular Expedition). */
export function striationTexture(n = 8) {
  return canvasTexture(256, 32, (g, w) => {
    for (let x = 0; x < w; x++) { const u = (x / w) * n % 1; const dark = u > 0.25 && u < 0.75 ? 1 : 0, z = (u < 0.03 || u > 0.97) ? 1 : 0; const v = 225 - dark * 70 - z * 110; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 32); }
  }, { repeat: [4, 1] });
}
/** Gradient backdrop sphere (one draw call). */
export function backdrop(group, top = '#1a2350', bottom = '#05070f', radius = 120) {
  const tex = canvasTexture(4, 256, (g) => { const grd = g.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, top); grd.addColorStop(1, bottom); g.fillStyle = grd; g.fillRect(0, 0, 4, 256); });
  const s = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false }));
  s.renderOrder = -10; group.add(s); return s;
}
/** Soft lighting rig. */
export function lightRig(group, { sky = 0xeef2ff, ground = 0x2a2040, intensity = 1, key = 0xfff4e4, keyPos = [6, 10, 8] } = {}) {
  const hemi = new THREE.HemisphereLight(sky, ground, 1.15 * intensity);
  const dir = new THREE.DirectionalLight(key, 1.6 * intensity); dir.position.set(...keyPos);
  const fill = new THREE.DirectionalLight(0xc8d4ff, 0.5 * intensity); fill.position.set(-keyPos[0], keyPos[1] * 0.3, -keyPos[2]);
  group.add(hemi, dir, fill); return { hemi, dir, fill };
}

/* ───────────────────────────── labels, arrows, flows */
/**
 * Text label sprite with a constant on-screen size (Renal Expedition V1.1 behaviour), depth-tested so it is hidden
 * behind tissue. Used sparingly: the main labels are the accessible HTML hotspots.
 */
/**
 * Label anchor. Since V1.1 labels are not drawn in WebGL: this returns an invisible Object3D carrying the text, and
 * the app's LabelManager (js/ui/labels.js) draws every label in screen space so labels never overlap each other,
 * the markers or the interface, and get leader lines when they have to move. `px` is ignored (kept for old calls).
 * Options: bg (background colour), priority (higher = placed first), kind ('status' | 'title' | 'small').
 */
export function labelSprite(text, { bg = null, priority = 0, kind = null } = {}) {
  const o = new THREE.Object3D();
  o.userData.label = true; o.userData.labelText = text; o.userData.labelBg = bg; o.userData.labelPriority = priority + (kind === 'status' ? 20 : kind === 'title' ? 12 : 0);
  o.userData.labelKind = kind;
  return o;
}
/** Change a label's text (and optionally its background); the LabelManager notices and re-measures. */
export function setLabelText(o, text, { bg } = {}) { o.userData.labelText = text; if (bg !== undefined) o.userData.labelBg = bg; }
/** Arrow: shaft and cone. */
export function arrow(from, to, color = 0xffffff, r = 0.05, opacity = 1) {
  const g = new THREE.Group(), d = to.clone().sub(from), L = d.length();
  const m = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L * 0.78, 8), m); shaft.position.y = L * 0.39;
  const head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.8, L * 0.22, 12), m); head.position.y = L * 0.89;
  g.add(shaft, head); g.position.copy(from); g.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return g;
}
/**
 * Particles flowing along a curve inside a vessel of radius `radius` (Renal Expedition flowAlong).
 * types: [{ geo, mat, n, radius? }]. Returns { group, update(dt), speed, amount }.
 * amount (0–1) eases the fraction shown so streams fade rather than switch.
 */
export function flowAlong(crv, { types, radius = 0.1, speed = 0.05, rand = Math.random, spin = true } = {}) {
  const group = new THREE.Group(), parts = [];
  const frames = crv.computeFrenetFrames(200, false);
  types.forEach(({ geo, mat, n, radius: tr, pick }) => {
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; if (pick) m.userData.pick = pick; group.add(m);
    for (let i = 0; i < n; i++) { const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * (tr ?? radius); parts.push({ m, i, u: rand(), ox: Math.cos(a) * rr, oy: Math.sin(a) * rr, sp: 0.75 + rand() * 0.5, r: new THREE.Euler(rand() * 6, rand() * 6, rand() * 6), w: (rand() - 0.5) * 2, idx: i / n }); }
  });
  const M = new THREE.Matrix4(), P = V(), Q = new THREE.Quaternion(), S = V(1, 1, 1);
  const api = {
    group, speed, amount: 1, level: 1,
    update(dt) {
      api.level += (api.amount - api.level) * Math.min(1, Math.abs(dt) * 2.5 + (dt === 0 ? 1 : 0));
      for (const p of parts) {
        p.u = (p.u + dt * api.speed * p.sp) % 1; if (p.u < 0) p.u += 1;
        const k = Math.min(199, Math.floor(p.u * 200));
        crv.getPointAt(p.u, P); P.addScaledVector(frames.normals[k], p.ox).addScaledVector(frames.binormals[k], p.oy);
        if (spin) { p.r.x += dt * p.w; p.r.y += dt * p.w * 0.7; }
        Q.setFromEuler(p.r);
        const edge = Math.min(1, p.u * 12, (1 - p.u) * 12);
        const shown = Math.max(0, Math.min(1, (api.level - p.idx) * 6));
        S.setScalar(Math.max(0.0001, edge * shown)); M.compose(P, Q, S); p.m.setMatrixAt(p.i, M);
      }
      group.children.forEach(m => { m.instanceMatrix.needsUpdate = true; });
    }
  };
  api.update(0);
  return api;
}
/** Instanced mesh from transforms {p, r, s, c}. */
export function instanced(geo, mat, list) {
  const m = new THREE.InstancedMesh(geo, mat, list.length); const d = new THREE.Object3D(); const col = new THREE.Color();
  list.forEach((it, i) => { d.position.set(...it.p); d.rotation.set(...(it.r || [0, 0, 0])); if (typeof it.s === 'number') d.scale.setScalar(it.s); else d.scale.set(...(it.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (it.c !== undefined) m.setColorAt(i, col.set(it.c)); });
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; return m;
}
export function anchors(map) { const out = {}; for (const [k, v] of Object.entries(map)) out[k] = v.isVector3 ? v : V(...v); return out; }
/** Fade an object's materials (organ isolation). Stores the original opacity on first use. */
export function setOpacity(obj, f) {
  obj.traverse(m => {
    if (!m.material || m.userData.label) return;
    for (const mt of Array.isArray(m.material) ? m.material : [m.material]) {
      if (mt.userData.op0 == null) { mt.userData.op0 = mt.opacity; mt.userData.tr0 = mt.transparent; mt.userData.dw0 = mt.depthWrite; }
      const tr = f < 0.999 || mt.userData.tr0;
      if (mt.transparent !== tr) mt.needsUpdate = true;
      mt.opacity = mt.userData.op0 * f; mt.transparent = tr; mt.depthWrite = f < 0.999 ? false : mt.userData.dw0;
    }
    m.visible = f > 0.01;
  });
}
/** Smoothly approach a target (frame-rate independent). */
export const approach = (cur, target, dt, rate = 3) => cur + (target - cur) * (1 - Math.exp(-rate * Math.max(0, dt)));
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/**
 * Surface of revolution about +y from a profile [[r, y], …] with an optional open wedge (cut-away) facing +z.
 * uv.x = arc-length fraction ALONG THE PROFILE (so impulseMat bands travel along it), uv.y = angle fraction.
 * open: angle (radians) of the removed wedge centred on +z (0 = closed surface).
 */
export function latheShell(profile, { seg = 64, open = 0, smoothN = 0 } = {}) {
  let pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  if (smoothN) { const c = new THREE.SplineCurve(pts); pts = c.getSpacedPoints(smoothN); }
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const tot = L[L.length - 1] || 1;
  const phi0 = open / 2, phiL = Math.PI * 2 - open;
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= seg; j++) {
    const ph = phi0 + phiL * j / seg, s = Math.sin(ph), c = Math.cos(ph);
    for (let i = 0; i < pts.length; i++) { pos.push(pts[i].x * s, pts[i].y, pts[i].x * c); uv.push(L[i] / tot, j / seg); }
  }
  const n = pts.length;
  for (let j = 0; j < seg; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = (j + 1) * n + i; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  g.userData.length = tot; g.userData.points = pts; g.userData.phi = [phi0, phi0 + phiL];
  return g;
}
/** Thin tubes along the two cut edges of a latheShell (shows the membrane's thickness). */
export function cutEdges(shellGeo, r, mat) {
  const g = new THREE.Group(); const pts = shellGeo.userData.points;
  for (const ph of shellGeo.userData.phi) { const s = Math.sin(ph), c = Math.cos(ph); const crv = new THREE.CatmullRomCurve3(pts.map(p => V(p.x * s, p.y, p.x * c))); g.add(new THREE.Mesh(new THREE.TubeGeometry(crv, pts.length * 2, r, 6, false), mat)); }
  return g;
}
