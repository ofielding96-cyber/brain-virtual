/**
 * Shared homeostasis model (pure JS; time in simulated MINUTES; no Three.js).
 * One coherent state drives the 3-D scenes (pancreas/liver/muscle, skin, endocrine glands), the graphs and the
 * read-outs, so they always agree. Values are illustrative and rounded; the model is qualitative, calibrated to give
 * realistic orders of magnitude (blood glucose ≈ 4–6 mmol/L fasting, peak ≈ 7–8 after a meal in a healthy person).
 *
 *  Blood glucose (mmol/L):  meal → absorption from the gut → blood glucose ↑ → pancreas releases insulin → cells
 *     (muscle, liver) take up glucose; liver and muscle store glycogen → glucose ↓.  Glucose low → pancreas releases
 *     glucagon (HT) → liver converts glycogen to glucose → glucose ↑.  Type 1: no insulin made. Type 2: cells respond
 *     less to insulin (insulin resistance).
 *  Core temperature (°C): thermoregulatory centre (hypothalamus) compares with 37 °C. Too hot: vasodilation (skin
 *     arterioles widen), sweating (evaporation). Too cold: vasoconstriction, shivering (muscle contractions release
 *     heat from respiration), less sweating.
 *  Thyroxine (HT feedback): hypothalamus TRH → pituitary TSH → thyroid thyroxine (needs iodine); thyroxine inhibits
 *     TRH and TSH (negative feedback); thyroxine raises the basal metabolic rate.
 *  Adrenaline (HT): released by the adrenal glands in fear/stress; raises heart rate, boosts oxygen and glucose
 *     delivery to muscles — it is NOT a negative-feedback loop: it falls when the stimulus stops and it is broken down.
 *  ADH (refresher; owned by the Renal Expedition): sweating loses water → blood more concentrated → pituitary
 *     releases more ADH → kidneys reabsorb more water → less, more concentrated urine.
 */
export const NORMAL = { glucose: 5.0, temp: 37.0, thyroxine: 1.0, tsh: 1.0, trh: 1.0, water: 1.0 };
export const DEFAULT_INPUTS = { ambient: 21, exercise: 0, diabetes: 'none', regulation: true, iodine: true, thyroxineDose: 0, humidity: 0.4, clothing: 0.5 };

export function createBody(over = {}) {
  return {
    t: 0,                         // minutes since start
    stomach: 0, gut: 0,           // g of carbohydrate in the stomach / small intestine (still to be absorbed)
    glucose: 5.0, insulin: 0.25, glucagon: 0.25, glycogenLiver: 80, glycogenMuscle: 300, urineGlucose: 0,
    temp: 37.0, dilation: 0, sweat: 0, shiver: 0, heatProduced: 1, heatLost: 1,
    trh: 1, tsh: 1, thyroxine: 1, metabolicRate: 1,
    adrenaline: 0.05, heartRate: 70, breathingRate: 14,
    water: 1.0, adh: 0.5, urineRate: 1.0,
    events: [], history: [], ...over
  };
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const relax = (x, target, rate, dt) => x + (target - x) * (1 - Math.exp(-rate * dt));

/** Advance the body by dt minutes (sub-stepped). Mutates and returns s. */
export function stepBody(s, inp, dt) {
  const I = { ...DEFAULT_INPUTS, ...inp };
  const n = Math.max(1, Math.ceil(dt / 0.5)), h = dt / n;
  for (let k = 0; k < n; k++) step1(s, I, h);
  return s;
}
function step1(s, I, h) {
  const reg = I.regulation !== false;
  const ex = clamp(I.exercise, 0, 1);
  /* ── glucose */
  const emptied = s.stomach * 0.035 * h; s.stomach -= emptied; s.gut += emptied;   // stomach empties gradually
  const abs = s.gut * 0.035 * h; s.gut -= abs;                          // g absorbed this step
  let G = s.glucose + abs * 0.37;                                        // 1 g in ≈ 15 L of body water ≈ 0.37 mmol/L
  const insTarget = I.diabetes === 'type1' ? 0.02 : 0.25 + Math.max(0, G - 5.0) * 0.55 * (I.diabetes === 'type2' ? 1.25 : 1);
  const gcgTarget = 0.25 + Math.max(0, 5.0 - G) * 0.9 + ex * 0.35 + s.adrenaline * 0.2;
  s.insulin = reg ? relax(s.insulin, insTarget, 0.12, h) : relax(s.insulin, 0.25, 0.12, h);
  s.glucagon = reg ? relax(s.glucagon, gcgTarget, 0.1, h) : relax(s.glucagon, 0.25, 0.1, h);
  const sensitivity = I.diabetes === 'type2' ? (I.sensitivity ?? 0.3) : 1;   // insulin resistance (optional override for more severe cases)
  const insEff = Math.max(0, s.insulin - 0.2) * sensitivity;
  const basal = 0.022 * (0.8 + 0.2 * s.metabolicRate) * (G > 2 ? 1 : G / 2);                 // brain and other tissues (mmol/L per min)
  const insUptake = insEff * Math.max(0, G - 3.2) * 0.05;               // insulin-stimulated uptake into muscle and liver
  const exUptake = ex * 0.05 * (G > 2.5 ? 1 : 0.3);                       // contracting muscle uses glucose
  const toGlycogen = insUptake * 0.7;                                     // part of insulin-driven uptake is stored as glycogen
  const gcgRelease = s.glycogenLiver > 0.5 ? Math.max(0, s.glucagon - 0.2) * 0.06 + s.adrenaline * 0.03 : 0;
  const hepatic = 0.02 * (0.8 + 0.2 * s.metabolicRate);                  // liver's steady glucose output (keeps fasting glucose ≈ 5)
  const renal = G > 10 ? (G - 10) * 0.02 : 0;                            // above the renal threshold, glucose appears in urine
  G += (hepatic + gcgRelease - basal - insUptake - exUptake - renal) * h;
  s.glycogenLiver = clamp(s.glycogenLiver + (toGlycogen * 0.6 - gcgRelease) / 0.37 * h * 1, 0, 120);
  s.glycogenMuscle = clamp(s.glycogenMuscle + (toGlycogen * 0.4 / 0.37 - ex * 0.15) * h, 0, 400);
  s.urineGlucose += renal * h / 0.37;
  s.glucose = clamp(G, 1.5, 30);
  /* ── thyroxine axis */
  const coldDrive = Math.max(0, 36.9 - s.temp) * 0.4;
  const trhT = reg ? clamp(1 + (1 - s.thyroxine) * 1.6 + coldDrive, 0.05, 6) : 1;
  s.trh = relax(s.trh, trhT, 0.05, h);
  const tshT = reg ? clamp(s.trh * (1 + (1 - s.thyroxine) * 1.2), 0.05, 8) : 1;
  s.tsh = relax(s.tsh, tshT, 0.04, h);
  const t4Prod = (I.iodine ? 1 : 0.15) * s.tsh;
  s.thyroxine = relax(s.thyroxine, t4Prod + I.thyroxineDose, 0.004, h);   // thyroxine changes slowly (days in reality; compressed here)
  s.metabolicRate = clamp(0.65 + 0.35 * s.thyroxine, 0.5, 2.2);
  /* ── adrenaline: decays (broken down) once the stimulus has passed — not feedback */
  s.adrenaline = relax(s.adrenaline, 0.05, 0.35, h);
  s.heartRate = 62 + ex * 80 + s.adrenaline * 70 + (s.metabolicRate - 1) * 25;
  s.breathingRate = 13 + ex * 22 + s.adrenaline * 10;
  /* ── temperature */
  const err = s.temp - 37.0;
  const dilT = reg ? clamp(err * 2.2, -1, 1) : 0;
  s.dilation = relax(s.dilation, dilT, 0.5, h);
  s.sweat = relax(s.sweat, reg ? clamp(err * 5, 0, 4) : 0, 0.5, h);
  s.shiver = relax(s.shiver, reg ? clamp((-err - 0.15) * 3, 0, 1.5) : 0, 0.6, h);
  const prod = s.metabolicRate * 1.0 + ex * 3.0 + s.shiver * 1.6 + s.adrenaline * 0.3;
  const k = 0.0588 * (1.15 - I.clothing * 0.5);
  const dry = k * (s.temp - I.ambient) * (0.45 + 0.55 * (s.dilation + 1) / 2) * 1.5;
  const evap = s.sweat * 1.1 * (1 - clamp(I.humidity, 0, 0.95)) + 0.08;
  s.heatProduced = prod; s.heatLost = dry + evap;
  s.temp = clamp(s.temp + (prod - dry - evap) * 0.012 * h, 33, 42.5);
  /* ── water balance and ADH (refresher) */
  s.water = clamp(s.water - (s.sweat * 0.0016 + 0.0004 + s.urineRate * 0.0006) * h, 0.8, 1.2);
  const adhT = reg ? clamp(0.5 + (1 - s.water) * 25, 0, 3) : 0.5;
  s.adh = relax(s.adh, adhT, 0.2, h);
  s.urineRate = clamp(1.6 - s.adh * 1.1, 0.15, 3);
  s.t += h;
}

/** Events applied immediately (meal, drink, fright…). */
export function bodyEvent(s, type, amount) {
  if (type === 'meal') s.stomach += amount ?? 75;                  // g carbohydrate
  else if (type === 'sugaryDrink') s.gut += amount ?? 40;   // sugar in a drink is absorbed quickly
  else if (type === 'insulinInjection') s.insulin += amount ?? 1.2;   // Type 1 treatment
  else if (type === 'fright') s.adrenaline = Math.min(3, s.adrenaline + (amount ?? 2.2));
  else if (type === 'drink') s.water = Math.min(1.2, s.water + (amount ?? 0.03));
  s.events.push({ t: s.t, type });
  return s;
}

/** Record a history sample (call every few minutes). */
export function sample(s) {
  s.history.push({ t: +s.t.toFixed(1), glucose: +s.glucose.toFixed(2), insulin: +s.insulin.toFixed(3), glucagon: +s.glucagon.toFixed(3), glycogen: +s.glycogenLiver.toFixed(1), temp: +s.temp.toFixed(2), dilation: +s.dilation.toFixed(2), sweat: +s.sweat.toFixed(2), shiver: +s.shiver.toFixed(2), tsh: +s.tsh.toFixed(2), thyroxine: +s.thyroxine.toFixed(2), adrenaline: +s.adrenaline.toFixed(2), heartRate: Math.round(s.heartRate), adh: +s.adh.toFixed(2), water: +s.water.toFixed(3) });
  if (s.history.length > 900) s.history.shift();
}

/** Plain-language description of the current state (for read-outs and screen readers). */
export function describeBody(s) {
  const g = s.glucose, T = s.temp;
  return {
    glucose: g < 3.5 ? 'low' : g > 8 ? (g > 11 ? 'very high' : 'high') : 'normal',
    temperature: T < 36.5 ? 'below normal' : T > 37.5 ? 'above normal' : 'normal',
    vessels: s.dilation > 0.2 ? 'arterioles near the skin surface dilated (wider): more blood flows near the surface, more heat lost' : s.dilation < -0.2 ? 'arterioles near the skin surface constricted (narrower): less blood flows near the surface, less heat lost' : 'arterioles near the skin surface at normal width',
    sweating: s.sweat > 0.3 ? 'sweating: water evaporates from the skin, transferring heat energy away' : 'little sweating',
    shivering: s.shiver > 0.15 ? 'shivering: rapid muscle contractions release heat from respiration' : 'no shivering'
  };
}
