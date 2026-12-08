/**
 * One shared body simulation for the whole app (scenes, simulators, graphs and read-outs all read this).
 * Time is accelerated: `rate` simulated minutes pass per real second (labelled in the UI). Pure JS, no DOM.
 */
import { createBody, stepBody, bodyEvent, sample, DEFAULT_INPUTS } from './body.js';

export const PRESETS = {
  rest: { label: 'Resting, 21 °C room', inputs: { ambient: 21, exercise: 0, humidity: 0.4, clothing: 0.5 } },
  hot: { label: 'Hot day, 35 °C', inputs: { ambient: 35, exercise: 0, humidity: 0.4, clothing: 0.2 } },
  humid: { label: 'Hot and humid, 35 °C, 90% humidity', inputs: { ambient: 35, exercise: 0, humidity: 0.9, clothing: 0.2 } },
  cold: { label: 'Cold, 5 °C, light clothing', inputs: { ambient: 5, exercise: 0, humidity: 0.4, clothing: 0.3 } },
  exercise: { label: 'Running, 18 °C', inputs: { ambient: 18, exercise: 0.8, humidity: 0.4, clothing: 0.3 } }
};

export function createRunner({ rate = 10 } = {}) {
  const R = {
    s: createBody(), inputs: { ...DEFAULT_INPUTS }, playing: true, rate, subs: new Set(), lastSample: -1,
    tick(realDt) {
      if (!R.playing || realDt <= 0) return;
      const dt = Math.min(realDt, 0.25) * R.rate;
      stepBody(R.s, R.inputs, dt);
      if (R.s.t - R.lastSample >= 1 || R.lastSample < 0) { sample(R.s); R.lastSample = R.s.t; }
      R.notify();
    },
    /** Advance quickly without real time (e.g. "skip 1 hour"). */
    advance(minutes) { const n = Math.ceil(minutes); for (let i = 0; i < n; i++) { stepBody(R.s, R.inputs, 1); if (R.s.t - R.lastSample >= 1) { sample(R.s); R.lastSample = R.s.t; } } R.notify(); },
    event(type, amount) { bodyEvent(R.s, type, amount); R.notify(); },
    set(k, v) { R.inputs[k] = v; R.notify(); },
    preset(id) { const p = PRESETS[id]; if (p) Object.assign(R.inputs, p.inputs); R.notify(); },
    reset(over = {}) { R.s = createBody(over); R.lastSample = -1; sample(R.s); R.lastSample = 0; R.notify(); },
    subscribe(fn) { R.subs.add(fn); return () => R.subs.delete(fn); },
    notify() { for (const f of [...R.subs]) { try { f(R); } catch (e) { console.error(e); } } },
    /** History points for one key in the last `window` simulated minutes: [[min, value]]. */
    points(key, window = 240, max = 160) {
      const h = R.s.history; const t0 = R.s.t - window; const pts = h.filter(p => p.t >= t0).map(p => [p.t, p[key]]);
      if (pts.length <= max) return pts; const k = pts.length / max; return Array.from({ length: max }, (_, i) => pts[Math.floor(i * k)]);
    }
  };
  sample(R.s); R.lastSample = 0;
  return R;
}
