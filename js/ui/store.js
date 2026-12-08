/** Persistent state in localStorage under the neuralExpedition.* namespace. Fails safe when storage is blocked. */
const NS = 'neuralExpedition.';
const mem = {};
function raw(key, val) {
  try {
    if (val === undefined) return localStorage.getItem(NS + key);
    if (val === null) localStorage.removeItem(NS + key); else localStorage.setItem(NS + key, val);
  } catch { if (val === undefined) return mem[key] ?? null; if (val === null) delete mem[key]; else mem[key] = val; }
  return null;
}
export function load(key, fallback) {
  try { const v = raw(key); return v == null ? structuredClone(fallback) : { ...structuredClone(fallback), ...JSON.parse(v) }; }
  catch { return structuredClone(fallback); }
}
export function save(key, obj) { raw(key, JSON.stringify(obj)); }
export function clearAll() {
  try { Object.keys(localStorage).filter(k => k.startsWith(NS)).forEach(k => localStorage.removeItem(k)); } catch { }
  for (const k of Object.keys(mem)) delete mem[k];
}
export const DEFAULT_PROGRESS = {
  version: 1, started: false, pathway: 'foundation', length: 'core', mode: 'guided', current: null,
  visited: {}, hotspots: {}, checks: {}, challenges: {}, badges: {}, labs: {}, exam: {}, er: {}, journal: [], name: ''
};
export const DEFAULT_SETTINGS = {
  reducedMotion: null, highContrast: false, largeText: false, dyslexia: false, labels: true, syllables: true, rate: 1, lowGraphics: false
};
