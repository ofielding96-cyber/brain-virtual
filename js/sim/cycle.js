/**
 * Menstrual cycle model (pure JS). Day 1 = first day of menstruation; a representative 28-day cycle
 * (real cycles vary — commonly about 21 to 35 days — and ovulation timing varies).
 * Relative hormone levels (0–1) follow the textbook pattern so that graph, anatomy and text agree:
 *  FSH (pituitary): rises early → follicle matures in the ovary and the follicle makes oestrogen.
 *  Oestrogen (ovary): rises as the follicle grows → uterus lining builds up; high oestrogen inhibits FSH and (HT)
 *     stimulates the LH surge (positive feedback around day 12–13).
 *  LH (pituitary): surge → ovulation (egg released, about day 14).
 *  Progesterone (corpus luteum in the ovary): high after ovulation → maintains the lining; inhibits FSH and LH.
 *  If the egg is not fertilised the corpus luteum breaks down → progesterone falls → lining breaks down (period).
 */
const g = (d, mu, sd) => Math.exp(-(((d - mu) / sd) ** 2) / 2);
export function hormones(day, { length = 28 } = {}) {
  const k = 28 / length; const d = ((day - 1) % length + length) % length * k + 1; // map to a 28-day template
  const fsh = 0.25 + 0.5 * g(d, 3.5, 2.6) + 0.42 * g(d, 13.6, 0.9) + 0.25 * g(d, 28.5, 1.8);
  const lh = 0.12 + 0.95 * g(d, 13.8, 0.75) + 0.05 * g(d, 21, 4);
  const oestrogen = 0.12 + 0.82 * g(d, 12.5, 2.1) + 0.32 * g(d, 21.5, 3.0);
  const progesterone = 0.05 + 0.9 * g(d, 21.5, 3.0);
  const lining = d <= 5 ? 0.55 - 0.42 * (d - 1) / 4 : d <= 14 ? 0.13 + 0.55 * (d - 5) / 9 : Math.min(1, 0.68 + 0.32 * Math.min(1, (d - 14) / 7)) - (d > 26 ? (d - 26) * 0.12 : 0);
  return { day, d, fsh: +fsh.toFixed(3), lh: +lh.toFixed(3), oestrogen: +oestrogen.toFixed(3), progesterone: +progesterone.toFixed(3), lining: +Math.max(0.1, lining).toFixed(3), phase: phase(d) };
}
export function phase(d) {
  if (d < 6) return { id: 'menstruation', name: 'Menstruation (period): the uterus lining breaks down and is lost' };
  if (d < 13) return { id: 'follicular', name: 'Follicle developing: FSH has stimulated an egg to mature; oestrogen rises and the lining rebuilds' };
  if (d < 15.5) return { id: 'ovulation', name: 'Ovulation: the LH surge triggers release of an egg from the ovary (about day 14)' };
  return { id: 'luteal', name: 'After ovulation: progesterone keeps the lining thick, ready for a fertilised egg' };
}
/** Ovary state for the 3-D scene: follicle size 0–1, ovulated (egg in oviduct), corpus luteum size. */
export function ovary(day, { length = 28 } = {}) {
  const k = 28 / length; const d = ((day - 1) % length + length) % length * k + 1;
  const follicle = d < 14 ? Math.min(1, Math.max(0.1, (d - 1) / 12.5)) : 0;
  const corpus = d >= 14.5 ? (d < 23 ? Math.min(1, (d - 14) / 5) : Math.max(0, 1 - (d - 23) / 5)) : 0;
  const egg = d >= 14 && d < 18 ? (d - 14) / 4 : null; // position along oviduct 0→1 (unfertilised egg)
  return { follicle, corpus, egg };
}
export function series(step = 0.5, length = 28) { const out = []; for (let d = 1; d <= length + 0.001; d += step) out.push(hormones(d, { length })); return out; }
