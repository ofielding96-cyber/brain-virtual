/**
 * Paraxial optics of a schematic eye (pure functions; no Three.js). Units: millimetres along the optical axis (x),
 * powers in dioptres (1 D = 1 m⁻¹ = 0.001 mm⁻¹). Light travels in +x.
 *
 * Elements (thin refracting surfaces / lenses):
 *   optional spectacle lens (in air, 12 mm in front of the cornea) or contact lens (on the cornea)
 *   cornea: single refracting surface, air (n = 1) → aqueous (n = 1.336), power ≈ 43 D
 *   crystalline lens: thin lens inside the eye (n = 1.336 both sides), relaxed power chosen so that a relaxed,
 *   normal eye focuses a distant object exactly on the retina; accommodation adds power.
 * A real paraxial ray trace (y, θ) is used, so where the rays meet in the drawing is exactly what the numbers say.
 * Simplifications (stated in the app): thin elements, on-axis object, single refractive index inside the eye,
 * accommodation amplitude reduced to 6 D so that the effect of hyperopia on near vision is visible.
 */
export const N_EYE = 1.336;
export const EYE = {
  xCornea: -13.1,     // cornea apex
  xLens: -8.0,        // lens principal plane
  xRetina0: 11.3,     // retina on axis (normal eye)
  xSpectacle: -25.1,  // spectacle lens, 12 mm in front of the cornea
  xContact: -13.25,
  Pc0: 43,            // cornea power (D)
  amp: 6,             // accommodation amplitude used in the simulator (D) — simplified (teenagers ≈ 10 D)
  ampPresbyopia: 0.75
};
// conditions: change the eye's shape (axial length) or the lens's flexibility — never conflated
export const CONDITIONS = {
  normal: { name: 'Normal vision', dRetina: 0, amp: EYE.amp, cause: '' },
  myopia: { name: 'Short-sightedness (myopia)', dRetina: 1.8, amp: EYE.amp, cause: 'Eyeball slightly too long (or lens/cornea too strongly curved): light from distant objects is focused in front of the retina.' },
  hyperopia: { name: 'Long-sightedness (hyperopia)', dRetina: -1.2, amp: EYE.amp, cause: 'Eyeball slightly too short (or lens/cornea not curved enough): light from near objects would be focused behind the retina.' },
  presbyopia: { name: 'Age-related near-vision loss (presbyopia) — supporting', dRetina: 0, amp: EYE.ampPresbyopia, cause: 'With age the lens becomes less elastic, so it cannot become thick enough to focus near objects. This is a different cause from hyperopia: the eyeball shape is normal.' }
};

/** Trace one paraxial ray. Returns the list of points [x, y] at each element plus the ray state after the lens. */
export function trace({ u, h, Pc = EYE.Pc0, Pl, Ps = 0, where = 'none', xRetina }) {
  // object at distance u (mm, from the cornea; Infinity for parallel light); h = height at the first element
  const pts = []; let x0 = where === 'glasses' ? EYE.xSpectacle : EYE.xCornea;
  let y = h, th = isFinite(u) ? h / (u + (x0 === EYE.xSpectacle ? -12 : 0)) : 0; // positive θ: diverging from axis point
  pts.push([x0, y]);
  if (where === 'glasses') { th = th - y * Ps / 1000; y = y + (EYE.xCornea - EYE.xSpectacle) * th; pts.push([EYE.xCornea, y]); }
  const Pfront = Pc + (where === 'contact' ? Ps : 0);
  th = (th - y * Pfront / 1000) / N_EYE;                 // refraction into the eye (actual angle inside)
  y = y + (EYE.xLens - EYE.xCornea) * th; pts.push([EYE.xLens, y]);
  th = th - y * Pl / 1000 / N_EYE;                      // thin lens in a medium of index N_EYE
  const xr = xRetina; const yr = y + (xr - EYE.xLens) * th; pts.push([xr, yr]);
  const xf = th !== 0 ? EYE.xLens - y / th : Infinity;   // where this ray crosses the axis
  return { pts, yRetina: yr, xFocus: xf, th };
}

/** Relaxed lens power that makes a normal eye focus distant light on the retina. */
export function relaxedLensPower(Pc = EYE.Pc0, xRetina = EYE.xRetina0) {
  let lo = 5, hi = 40;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; const f = trace({ u: Infinity, h: 1, Pc, Pl: m, xRetina }).xFocus; if (f > xRetina) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const PL0 = relaxedLensPower();

/** Focus position for a given set-up (paraxial: independent of ray height). */
export function focusX(o) { return trace({ ...o, h: 0.01 }).xFocus; }

/** Accommodation (extra lens power, D) needed to focus on the retina, by bisection. */
export function requiredAccommodation(o) {
  let lo = -20, hi = 40;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; const f = focusX({ ...o, Pl: PL0 + m }); if (!isFinite(f) || f > o.xRetina) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/** Spectacle/contact power that lets the RELAXED eye focus distant objects (far correction). */
export function correctingPower(where, xRetina, Pc = EYE.Pc0, u = Infinity, Pl = PL0) {
  let lo = -20, hi = 20;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; const f = focusX({ u, Pc, Pl, Ps: m, where, xRetina }); if (!isFinite(f) || f > xRetina) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/** Laser-surgery cornea power that corrects a relaxed eye for distance. */
export function laserCorneaPower(xRetina) {
  let lo = 20, hi = 70;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; const f = focusX({ u: Infinity, Pc: m, Pl: PL0, xRetina }); if (f > xRetina) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/** Replacement (artificial) lens power that focuses a chosen distance; an implanted lens cannot accommodate. */
export function replacementLensPower(xRetina, uFocus = Infinity) {
  return PL0 + requiredAccommodation({ u: uFocus, Pc: EYE.Pc0, xRetina });
}

/**
 * Full state of the eye for a scene: condition, correction, object distance (m), pupil diameter (mm) and either
 * automatic accommodation (the eye does its best) or a manual ciliary setting (D).
 */
export function eyeOptics({ condition = 'normal', correction = 'none', distanceM = 6, pupilMm = 4, accMode = 'auto', accManual = 0 } = {}) {
  const C = CONDITIONS[condition] || CONDITIONS.normal;
  const xRetina = EYE.xRetina0 + C.dRetina;
  const u = distanceM >= 50 ? Infinity : distanceM * 1000;
  let Pc = EYE.Pc0, Ps = 0, where = 'none', amp = C.amp, Pbase = PL0, artificial = false;
  if (correction === 'glasses' || correction === 'contact') { where = correction; Ps = correctingPower(where, xRetina); if (Math.abs(Ps) < 0.05) Ps = 0; }
  // presbyopia: reading glasses/contacts focus a book at 25 cm with the little accommodation that is left
  if (condition === 'presbyopia' && where !== 'none') Ps = Math.round(correctingPower(where, xRetina, Pc, 250, PL0 + amp) * 4) / 4;
  if (correction === 'laser') Pc = laserCorneaPower(xRetina);
  if (correction === 'replacement') { Pbase = replacementLensPower(xRetina, 6000); amp = 0; artificial = true; }
  const opts = { u, Pc, Ps, where, xRetina };
  const need = requiredAccommodation({ ...opts }) + (PL0 - Pbase);
  const A = accMode === 'manual' ? Math.max(0, Math.min(amp, accManual)) : Math.max(0, Math.min(amp, need));
  const Pl = Pbase + A;
  const xf = focusX({ ...opts, Pl });
  const r = pupilMm / 2;
  const edge = trace({ ...opts, Pl, h: r });
  const blurMm = Math.abs(edge.yRetina) * 2;
  const rel = !isFinite(xf) || xf > xRetina + 0.02 ? 'behind' : xf < xRetina - 0.02 ? 'in front of' : 'on';
  const prescriptionD = correctingPower('glasses', xRetina); // negative = concave (myopia), positive = convex (hyperopia)
  return { u, xRetina, Pc, Ps, where, Pl, A, need, amp, artificial, xFocus: xf, focusRel: blurMm < 0.06 ? 'on' : rel, focusOffsetMm: isFinite(xf) ? xf - xRetina : Infinity,
    blurMm, inFocus: blurMm < 0.06, prescriptionD, demandD: isFinite(u) ? 1000 / u : 0,
    rays: [-1, -0.5, 0, 0.5, 1].map(k => trace({ ...opts, Pl, h: r * k })) };
}
