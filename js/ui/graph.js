/**
 * Canvas graph library with text alternatives. Series are distinguished by
 * colour AND marker shape AND line dash so graphs never rely on colour alone.
 */
const MARKERS = ['circle', 'square', 'triangle', 'diamond', 'cross'];
const DASHES = [[], [7, 4], [2, 3], [10, 3, 2, 3], [4, 4]];
export const SERIES_COLOURS = ['#8fb0ff', '#ffb36b', '#5fe0c2', '#e59cff', '#f2d45c'];

function niceStep(range, target = 5) {
  const raw = range / target, mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const n = raw / mag;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
}
function marker(ctx, type, x, y, r) {
  ctx.beginPath();
  if (type === 'circle') ctx.arc(x, y, r, 0, Math.PI * 2);
  else if (type === 'square') ctx.rect(x - r, y - r, 2 * r, 2 * r);
  else if (type === 'triangle') { ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r * 1.1, y + r); ctx.lineTo(x - r * 1.1, y + r); ctx.closePath(); }
  else if (type === 'diamond') { ctx.moveTo(x, y - r * 1.3); ctx.lineTo(x + r * 1.2, y); ctx.lineTo(x, y + r * 1.3); ctx.lineTo(x - r * 1.2, y); ctx.closePath(); }
  else { ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); }
}
/**
 * opts: { title, xLabel, yLabel, series:[{name, points:[[x,y]], line:true|false|'smooth', markers:true, errors?:[[lo,hi]]}],
 *         xMin, xMax, yMin, yMax, bars?:[{label, value, color}], fit?: 'line', width, height, annotations?:[{x,y,text}] }
 */
export function drawGraph(canvas, opts) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = opts.width || canvas.clientWidth || 520, H = opts.height || canvas.clientHeight || 300;
  canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const css = getComputedStyle(document.body);
  const fg = css.getPropertyValue('--graph-fg').trim() || '#1d2a1f', grid = css.getPropertyValue('--graph-grid').trim() || '#d9e3d4', bg = css.getPropertyValue('--graph-bg').trim() || '#fff';
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const L = 62, R = 14, T = opts.title ? 30 : 14, B = 48;
  const pw = W - L - R, ph = H - T - B;
  ctx.font = '12px var(--font, sans-serif)'; ctx.fillStyle = fg; ctx.strokeStyle = fg;
  if (opts.title) { ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(opts.title, L + pw / 2, 18); ctx.font = '12px sans-serif'; }
  if (opts.bars) return drawBars(ctx, opts, { L, T, pw, ph, fg, grid, W, H });
  const all = opts.series.flatMap(s => s.points);
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]).concat((opts.series.flatMap(s => s.errors || [])).flat());
  const xMin = opts.xMin ?? Math.min(0, ...xs), xMax = opts.xMax ?? Math.max(...xs, 1);
  const yMin = opts.yMin ?? Math.min(0, ...ys), yMax = opts.yMax ?? (Math.max(...ys, 1) * 1.1);
  const X = x => L + (x - xMin) / (xMax - xMin || 1) * pw, Y = y => T + ph - (y - yMin) / (yMax - yMin || 1) * ph;
  // grid + ticks
  ctx.lineWidth = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const xs_ = niceStep(xMax - xMin), ys_ = niceStep(yMax - yMin);
  for (let x = Math.ceil(xMin / xs_) * xs_; x <= xMax + 1e-9; x += xs_) {
    ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(X(x), T); ctx.lineTo(X(x), T + ph); ctx.stroke();
    ctx.fillStyle = fg; ctx.fillText(+x.toFixed(6) + '', X(x), T + ph + 5);
  }
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let y = Math.ceil(yMin / ys_) * ys_; y <= yMax + 1e-9; y += ys_) {
    ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(L, Y(y)); ctx.lineTo(L + pw, Y(y)); ctx.stroke();
    ctx.fillStyle = fg; ctx.fillText(+y.toFixed(6) + '', L - 6, Y(y));
  }
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, T + ph); ctx.lineTo(L + pw, T + ph); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(opts.xLabel || '', L + pw / 2, H - 8);
  ctx.save(); ctx.translate(14, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(opts.yLabel || '', 0, 0); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(L, T - 2, pw + 2, ph + 4); ctx.clip();
  opts.series.forEach((s, i) => {
    const col = s.color || SERIES_COLOURS[i % SERIES_COLOURS.length];
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.2;
    const pts = [...s.points].sort((a, b) => a[0] - b[0]);
    if (s.line !== false && pts.length > 1) {
      ctx.setLineDash(DASHES[i % DASHES.length]); ctx.beginPath();
      pts.forEach((p, k) => k ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1]))); ctx.stroke(); ctx.setLineDash([]);
    }
    if (s.errors) { ctx.lineWidth = 1.2; s.points.forEach((p, k) => { const e = s.errors[k]; if (!e) return; ctx.beginPath(); ctx.moveTo(X(p[0]), Y(e[0])); ctx.lineTo(X(p[0]), Y(e[1])); ctx.moveTo(X(p[0]) - 4, Y(e[0])); ctx.lineTo(X(p[0]) + 4, Y(e[0])); ctx.moveTo(X(p[0]) - 4, Y(e[1])); ctx.lineTo(X(p[0]) + 4, Y(e[1])); ctx.stroke(); }); }
    if (s.markers !== false) { ctx.lineWidth = 2; const m = s.marker || MARKERS[i % MARKERS.length]; s.points.forEach((p, k) => { if (s.markEvery && k % s.markEvery) return; marker(ctx, m, X(p[0]), Y(p[1]), 4); m === 'cross' ? ctx.stroke() : ctx.fill(); }); }
  });
  for (const v of opts.vlines || []) { ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(v.x), T); ctx.lineTo(X(v.x), T + ph); ctx.stroke(); ctx.setLineDash([]); if (v.text) { ctx.fillStyle = fg; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(v.text, X(v.x) + 4, T + ph - 8); } }
  for (const a of opts.annotations || []) { ctx.fillStyle = fg; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(a.text, X(a.x) + 5, Y(a.y) - 6); marker(ctx, 'circle', X(a.x), Y(a.y), 3); ctx.fill(); }
  ctx.restore();
  // legend (shape + dash + name)
  if (opts.series.length > 1 || opts.legend) {
    let lx = L + 8, ly = T + 8; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    opts.series.forEach((s, i) => {
      const col = s.color || SERIES_COLOURS[i % SERIES_COLOURS.length];
      const wTxt = ctx.measureText(s.name).width + 40;
      if (lx + wTxt > L + pw) { lx = L + 8; ly += 16; }
      ctx.fillStyle = bg; ctx.globalAlpha = 0.85; ctx.fillRect(lx - 3, ly - 7, wTxt, 14); ctx.globalAlpha = 1;
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.setLineDash(DASHES[i % DASHES.length]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 22, ly); ctx.stroke(); ctx.setLineDash([]);
      marker(ctx, s.marker || MARKERS[i % MARKERS.length], lx + 11, ly, 3.5); (s.marker || MARKERS[i % MARKERS.length]) === 'cross' ? ctx.stroke() : ctx.fill();
      ctx.fillStyle = fg; ctx.fillText(s.name, lx + 27, ly); lx += wTxt + 8;
    });
  }
  return { X, Y };
}
function drawBars(ctx, opts, { L, T, pw, ph, fg, grid, H }) {
  const bars = opts.bars; const yMax = opts.yMax ?? Math.max(...bars.map(b => b.value), 1) * 1.15; const yMin = Math.min(0, ...bars.map(b => b.value));
  const Y = y => T + ph - (y - yMin) / (yMax - yMin) * ph;
  const st = niceStep(yMax - yMin);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let y = Math.ceil(yMin / st) * st; y <= yMax; y += st) { ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(L, Y(y)); ctx.lineTo(L + pw, Y(y)); ctx.stroke(); ctx.fillStyle = fg; ctx.fillText(+y.toFixed(4) + '', L - 6, Y(y)); }
  const bw = pw / bars.length;
  const patterns = ['solid', 'hatch', 'dots', 'cross'];
  bars.forEach((b, i) => {
    const x = L + i * bw + bw * 0.15, w = bw * 0.7, y0 = Y(0), y1 = Y(b.value);
    ctx.fillStyle = b.color || SERIES_COLOURS[i % SERIES_COLOURS.length]; ctx.fillRect(x, Math.min(y0, y1), w, Math.abs(y1 - y0));
    const pat = patterns[i % patterns.length];
    ctx.save(); ctx.beginPath(); ctx.rect(x, Math.min(y0, y1), w, Math.abs(y1 - y0)); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5;
    if (pat === 'hatch') for (let k = -200; k < 200; k += 7) { ctx.beginPath(); ctx.moveTo(x + k, Math.min(y0, y1)); ctx.lineTo(x + k + 200, Math.min(y0, y1) + 200); ctx.stroke(); }
    if (pat === 'dots') { ctx.fillStyle = 'rgba(255,255,255,.75)'; for (let xx = x + 3; xx < x + w; xx += 7) for (let yy = Math.min(y0, y1) + 3; yy < Math.max(y0, y1); yy += 7) ctx.fillRect(xx, yy, 2, 2); }
    if (pat === 'cross') for (let k = -200; k < 200; k += 9) { ctx.beginPath(); ctx.moveTo(x + k, Math.min(y0, y1)); ctx.lineTo(x + k + 200, Math.min(y0, y1) + 200); ctx.moveTo(x + k + 200, Math.min(y0, y1)); ctx.lineTo(x + k, Math.min(y0, y1) + 200); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.font = '11px sans-serif';
    wrap(ctx, b.label, x + w / 2, T + ph + 4, bw - 4);
    ctx.textBaseline = 'bottom'; ctx.fillText(opts.format ? opts.format(b.value) : (+b.value.toFixed(1)) + '', x + w / 2, Math.min(y0, y1) - 2);
  });
  ctx.strokeStyle = fg; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, T + ph); ctx.moveTo(L, Y(0)); ctx.lineTo(L + pw, Y(0)); ctx.stroke();
  ctx.save(); ctx.translate(14, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(opts.yLabel || '', 0, 0); ctx.restore();
}
function wrap(ctx, text, x, y, w) {
  const words = String(text).split(' '); let line = ''; let yy = y;
  for (const wd of words) { const tst = line ? line + ' ' + wd : wd; if (ctx.measureText(tst).width > w && line) { ctx.fillText(line, x, yy); line = wd; yy += 13; } else line = tst; }
  ctx.fillText(line, x, yy);
}
/** Plain-language text alternative describing a line graph's data and trend. */
export function describeGraph(opts) {
  if (opts.bars) return `${opts.title || 'Bar chart'}: ` + opts.bars.map(b => `${b.label} ${(+b.value.toFixed(2))}`).join('; ') + (opts.yLabel ? ` (${opts.yLabel}).` : '.');
  const parts = [`${opts.title || 'Graph'}: ${opts.yLabel} against ${opts.xLabel}.`];
  for (const s of opts.series) {
    const p = [...s.points].sort((a, b) => a[0] - b[0]);
    if (!p.length) continue;
    const ys = p.map(q => q[1]); const maxI = ys.indexOf(Math.max(...ys));
    let trend;
    const first = ys[0], last = ys[ys.length - 1];
    if (maxI > 0 && maxI < ys.length - 1 && ys[maxI] > last * 1.1) trend = `rises to a maximum of ${+ys[maxI].toFixed(2)} at ${+p[maxI][0].toFixed(2)}, then falls`;
    else if (last > first * 1.05) {
      const half = ys.slice(Math.floor(ys.length / 2)); const flat = Math.max(...half) - Math.min(...half) < 0.12 * Math.max(...ys);
      trend = flat && ys.length > 4 ? `increases, then levels off at about ${+last.toFixed(2)}` : 'increases';
    } else if (last < first * 0.95) trend = 'decreases'; else trend = 'stays roughly constant';
    const shown = p.length > 24 ? p.filter((_, i) => i % Math.ceil(p.length / 12) === 0 || i === p.length - 1) : p;
    parts.push(`${s.name ? s.name + ': ' : ''}${trend}. ${shown.length < p.length ? 'Sample values' : 'Values'}: ${shown.map(q => `(${+q[0].toFixed(2)}, ${+q[1].toFixed(2)})`).join(', ')}.`);
  }
  return parts.join(' ');
}
/** Canvas + accessible description + optional data table toggle. */
export function graphFigure(opts, h) {
  const canvas = h('canvas', { role: 'img', 'aria-label': describeGraph(opts), class: 'graph' });
  const desc = h('p', { class: 'graph-alt' }, describeGraph(opts));
  const fig = h('figure', { class: 'graph-fig' }, canvas, h('details', {}, h('summary', {}, 'Text description of graph'), desc));
  fig.redraw = o => { opts = o || opts; drawGraph(canvas, opts); const d = describeGraph(opts); canvas.setAttribute('aria-label', d); desc.textContent = d; };
  requestAnimationFrame(() => fig.redraw());
  return fig;
}
/** Least-squares straight line. */
export function linearFit(points) {
  const n = points.length; if (n < 2) return null;
  const sx = points.reduce((a, p) => a + p[0], 0), sy = points.reduce((a, p) => a + p[1], 0);
  const sxx = points.reduce((a, p) => a + p[0] * p[0], 0), sxy = points.reduce((a, p) => a + p[0] * p[1], 0);
  const m = (n * sxy - sx * sy) / (n * sxx - sx * sx); const c = (sy - m * sx) / n;
  return { m, c };
}
