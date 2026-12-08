/** Tiny DOM helpers, accessible dialogs and live announcements. */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

let liveEl;
export function announce(msg) {
  liveEl ||= document.getElementById('live');
  if (!liveEl) return;
  liveEl.textContent = '';
  setTimeout(() => { liveEl.textContent = msg; }, 30);
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const stack = [];
/**
 * Open a modal dialog. content: Node. Returns { close, body }.
 * Focus is trapped inside and restored on close; Esc closes.
 */
export function dialog({ title, content, wide = false, onClose, label }) {
  const prev = document.activeElement;
  const id = 'dlg' + Math.random().toString(36).slice(2, 8);
  const closeBtn = h('button', { class: 'icon-btn dlg-close', 'aria-label': 'Close ' + title, title: 'Close (Esc)' }, '✕');
  const body = h('div', { class: 'dlg-body' }, content);
  const box = h('div', { class: 'dlg' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id + 't' },
    h('header', { class: 'dlg-head' }, h('h2', { id: id + 't', tabindex: '-1' }, title), label ? h('span', { class: 'tag' }, label) : null, closeBtn), body);
  const back = h('div', { class: 'dlg-back' }, box);
  document.body.append(back);
  document.body.classList.add('modal-open');
  const api = { body, box, close };
  function key(e) {
    if (stack[stack.length - 1] !== api) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    if (e.key === 'Tab') {
      const f = [...box.querySelectorAll(FOCUSABLE)].filter(x => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  }
  let closed = false;
  function close() {
    if (closed) return; closed = true;
    document.removeEventListener('keydown', key, true);
    back.remove(); stack.splice(stack.indexOf(api), 1);
    if (!stack.length) document.body.classList.remove('modal-open');
    onClose?.();
    if (prev && prev.focus) prev.focus();
  }
  closeBtn.addEventListener('click', close);
  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  document.addEventListener('keydown', key, true);
  stack.push(api);
  setTimeout(() => box.querySelector('h2').focus(), 0);
  return api;
}
export function topDialog() { return stack[stack.length - 1]; }

/** Labelled range slider row. */
export function slider({ label, min, max, step = 1, value, unit = '', onInput, format, id, describe }) {
  id ||= 'r' + Math.random().toString(36).slice(2, 8);
  const out = h('output', { for: id, class: 'val' });
  const fmt = v => (format ? format(+v) : (+v).toString()) + (unit ? ' ' + unit : '');
  const input = h('input', { type: 'range', id, min, max, step, value, 'aria-describedby': describe || null });
  const set = v => { out.textContent = fmt(v); input.setAttribute('aria-valuetext', fmt(v)); };
  set(value);
  input.addEventListener('input', () => { set(input.value); onInput?.(+input.value); });
  const row = h('div', { class: 'ctrl' }, h('label', { for: id }, label), input, out);
  row.input = input; row.setValue = v => { input.value = v; set(v); };
  return row;
}
export function select({ label, options, value, onChange, id }) {
  id ||= 's' + Math.random().toString(36).slice(2, 8);
  const s = h('select', { id }, options.map(([v, l]) => h('option', { value: v, selected: String(v) === String(value) }, l)));
  s.addEventListener('change', () => onChange?.(s.value));
  const row = h('div', { class: 'ctrl' }, h('label', { for: id }, label), s);
  row.input = s; return row;
}
export function checkbox({ label, checked, onChange, id }) {
  id ||= 'c' + Math.random().toString(36).slice(2, 8);
  const c = h('input', { type: 'checkbox', id, checked: !!checked });
  c.addEventListener('change', () => onChange?.(c.checked));
  const row = h('div', { class: 'ctrl ctrl-check' }, c, h('label', { for: id }, label));
  row.input = c; return row;
}
/** Simple data table with caption. rows: array of arrays. */
export function table(caption, head, rows, cls = '') {
  return h('table', { class: 'data ' + cls }, h('caption', {}, caption),
    h('thead', {}, h('tr', {}, head.map(c => h('th', { scope: 'col' }, c)))),
    h('tbody', {}, rows.map(r => h('tr', {}, r.map((c, i) => i === 0 ? h('th', { scope: 'row' }, c) : h('td', {}, c))))));
}
export function fmt(x, dp = 1) { return Number.isFinite(x) ? (+x).toFixed(dp) : '—'; }
export function sigfig(x, n = 2) { if (!x) return '0'; return (+x).toPrecision(n).replace(/\.?0+e/, 'e').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); }

/* Native replaceChildren()/append() stringify null to "null". Content builders here use
   `cond ? node : null` freely, so skip null/undefined/false children everywhere. */
if (typeof Element !== 'undefined' && !Element.prototype.__nullSafe) {
  for (const m of ['replaceChildren', 'append']) {
    const orig = Element.prototype[m];
    Element.prototype[m] = function (...kids) { return orig.apply(this, kids.filter(k => k != null && k !== false)); };
  }
  Element.prototype.__nullSafe = true;
}
