/**
 * Label manager: one screen-space layout for every label in the 3-D view.
 *
 * Two kinds of label are placed together, each frame, so they can never overlap one another:
 *  - scene labels: the invisible anchors that scenes create with labelSprite() (js/scenes/common.js);
 *  - hotspot labels: the text beside each numbered hotspot marker (the marker dot itself stays on its anchor).
 *
 * Placement is greedy in priority order (selected hotspot → hotspots → scene labels, then by nearness to the camera
 * and to the centre of the view). Each label tries its previous slot first (so labels do not jump while the camera
 * moves), then a ring of candidate slots around its anchor. Slots must stay inside the view, clear of the HUD
 * (title, scale menu, scale bar, key, buttons) and clear of every label and marker dot already placed. A label that
 * moves away from its anchor gets a leader line. A label with no free slot is hidden (hotspot text only — its dot and
 * its entry in the accessible hotspot list remain). Scene labels hidden behind opaque geometry are dropped
 * (a few occlusion rays per frame, so the cost stays small). No positions are hard-coded per screenshot.
 */
import * as THREE from '../vendor/three/three.module.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const GAP = 4;

export class LabelManager {
  constructor(layer, { getHudRects = () => [], maxScene = 14 } = {}) {
    this.layer = layer; this.getHudRects = getHudRects; this.maxScene = maxScene;
    this.svg = document.createElementNS(SVGNS, 'svg'); this.svg.setAttribute('class', 'leaders'); this.svg.setAttribute('aria-hidden', 'true');
    layer.prepend(this.svg);
    this.items = new Map(); // id → item
    this.scene = null; this.sceneItems = []; this.enabled = true; this.frame = 0; this.hud = []; this.occlCursor = 0;
    this.ray = new THREE.Raycaster(); this.tmp = new THREE.Vector3(); this.tmp2 = new THREE.Vector3();
  }
  /** Attach to a scene group. Label anchors are found by sync(), which also runs every few frames. */
  setScene(group) {
    for (const it of this.sceneItems) { it.el.remove(); this.items.delete(it.id); }
    this.sceneItems = []; this.known = new Map(); this.scene = group; this.occluders = null; this.seq = 0;
    if (group) this.sync();
  }
  /** Add items for new label anchors and drop items whose anchor left the scene. */
  sync() {
    if (!this.scene) return;
    const found = new Set();
    this.scene.traverse(o => { if (o.userData?.labelText !== undefined && o.userData.label) found.add(o); });
    let changed = false;
    for (const it of [...this.sceneItems]) if (!found.has(it.obj)) { it.el.remove(); this.items.delete(it.id); this.known.delete(it.obj); changed = true; }
    if (changed) this.sceneItems = this.sceneItems.filter(it => this.known.has(it.obj));
    for (const o of found) {
      if (this.known.has(o)) continue;
      const id = 'scene:' + (this.seq++);
      const el = document.createElement('span'); el.className = 'slabel' + (o.userData.labelKind ? ' ' + o.userData.labelKind : ''); el.setAttribute('aria-hidden', 'true');
      el.style.display = 'none'; this.layer.append(el);
      const it = { id, el, obj: o, kind: 'scene', base: 10 + (o.userData.labelPriority || 0), text: null, w: 0, h: 0, slot: null, occluded: false, shown: false };
      this.items.set(id, it); this.sceneItems.push(it); this.known.set(o, it); changed = true;
    }
    if (changed) this.measure();
  }
  /** Hotspot labels: [{ id, anchor: Vector3, el (label element), dot (dot element), selected }]. */
  setHotspots(list) {
    for (const [id, it] of this.items) if (it.kind === 'hotspot') { this.items.delete(id); }
    for (const h of list) this.items.set('hs:' + h.id, { id: 'hs:' + h.id, el: h.el, dot: h.dot, anchor: h.anchor, kind: 'hotspot', base: 50, selected: !!h.selected, w: 0, h: 0, slot: null });
    this.measure();
  }
  select(hsId) { for (const it of this.items.values()) if (it.kind === 'hotspot') it.selected = it.id === 'hs:' + hsId; }
  setEnabled(on) { this.enabled = !!on; this.layer.classList.toggle('labels-off', !this.enabled); }
  /** Re-measure label sizes (after a font, text-size or text change). */
  measure() {
    for (const it of this.items.values()) {
      if (it.kind === 'scene' && it.obj.userData.labelText !== it.text) { it.text = it.obj.userData.labelText; it.el.textContent = it.text; it.el.style.background = it.obj.userData.labelBg || ''; }
      if (it.kind === 'scene' && !String(it.text).trim()) { it.w = it.h = 0; it.blank = true; continue; } else it.blank = false;
      const d = it.el.style.display; it.el.style.display = ''; it.el.style.visibility = 'hidden';
      it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; it.el.style.visibility = ''; it.el.style.display = d;
    }
    this.hudT = 0;
  }
  /** Called every frame by the app. engine: { camera, container, project(vec) }. */
  update(engine) {
    if (!engine) return;
    this.frame++;
    const W = engine.container.clientWidth, H = engine.container.clientHeight; if (!W || !H) return;
    const sized = W !== this.lastW || H !== this.lastH; this.lastW = W; this.lastH = H;
    if (sized || this.frame - (this.hudT || 0) > 12 || !this.hudT) { this.hud = this.getHudRects(); this.hudT = this.frame; }
    if (this.frame % 20 === 0) this.sync();
    // text changed in a scene label? (cheap check)
    for (const it of this.sceneItems) if (it.obj.userData.labelText !== it.text) { this.measure(); break; }
    const cam = engine.camera, camPos = cam.position;
    const placed = [...this.hud]; const lines = [];
    const all = [...this.items.values()];
    // project anchors
    for (const it of all) {
      if (it.kind === 'scene') {
        const o = it.obj; let vis = o.visible; for (let p = o.parent; vis && p; p = p.parent) vis = p.visible;
        it.live = vis && !!this.scene;
        if (!it.live) continue;
        o.getWorldPosition(this.tmp); it.world = it.world || new THREE.Vector3(); it.world.copy(this.tmp);
      } else { it.world = it.anchor; it.live = !it.dot || it.dot.style.display !== 'none'; if (!it.live) continue; }
      const p = engine.project(it.world); it.ax = p.x; it.ay = p.y;
      it.inView = p.visible && p.x > -10 && p.x < W + 10 && p.y > -10 && p.y < H + 10;
      it.dist = camPos.distanceTo(it.world);
    }
    // occlusion for scene labels: a few rays per frame, round-robin
    if (this.scene && this.sceneItems.length) {
      const meshes = this.occluders || (this.occluders = this.collectOccluders());
      for (let k = 0; k < 3; k++) {
        const it = this.sceneItems[this.occlCursor++ % this.sceneItems.length];
        if (!it.live || !it.inView) continue;
        const dir = this.tmp2.copy(it.world).sub(camPos); const d = dir.length(); dir.divideScalar(d);
        this.ray.set(camPos, dir); this.ray.far = d * 0.97;
        const hit = this.ray.intersectObjects(meshes.filter(m => m.visible && m.parent?.visible !== false), false)[0];
        it.occluded = !!hit;
      }
    }
    // dots of hotspot markers are obstacles too
    for (const it of all) if (it.kind === 'hotspot' && it.inView) placed.push({ x: it.ax - 15, y: it.ay - 15, w: 30, h: 30, dot: true });
    const maxD = Math.max(...all.filter(i => i.inView).map(i => i.dist), 1);
    const score = it => (it.selected ? 1000 : 0) + it.base + 6 * (1 - it.dist / maxD) + 3 * (1 - Math.hypot(it.ax - W / 2, it.ay - H / 2) / Math.hypot(W / 2, H / 2));
    // a scene label that repeats a nearby hotspot's title is redundant
    const norm = t => String(t).toLowerCase().replace(/\(.*?\)|[^a-z ]/g, '').replace(/\b(gland|glands|the)\b/g, '').trim();
    const hsT = all.filter(i => i.kind === 'hotspot' && i.inView).map(i => ({ t: norm(i.el.textContent), x: i.ax, y: i.ay }));
    for (const it of this.sceneItems) {
      if (!it.inView || it.blank) { it.dup = false; continue; }
      const t = norm(it.text); it.dup = !!t && hsT.some(h => h.t && (h.t === t || h.t.startsWith(t + ' ') || t.startsWith(h.t + ' ')) && Math.hypot(h.x - it.ax, h.y - it.ay) < 160);
    }
    const order = all.filter(it => it.live && it.inView && !it.blank && !it.dup && !(it.kind === 'scene' && it.occluded)).sort((a, b) => score(b) - score(a));
    let sceneShown = 0;
    const shown = new Set();
    for (const it of order) {
      if (!this.enabled && !it.selected) continue;
      if (it.kind === 'scene' && sceneShown >= this.maxScene) continue;
      const slot = this.place(it, placed, W, H);
      if (!slot) continue;
      placed.push(slot); shown.add(it); if (it.kind === 'scene') sceneShown++;
      it.slot = slot.key;
      it.el.style.transform = `translate(${Math.round(slot.x)}px, ${Math.round(slot.y)}px)`;
      if (slot.leader) {
        // from anchor (or dot edge) to the nearest point of the label box
        const cx = Math.max(slot.x, Math.min(it.ax, slot.x + slot.w)), cy = Math.max(slot.y, Math.min(it.ay, slot.y + slot.h));
        const r = it.kind === 'hotspot' ? 14 : 3; const dx = cx - it.ax, dy = cy - it.ay, L = Math.hypot(dx, dy) || 1;
        lines.push([it.ax + dx / L * r, it.ay + dy / L * r, cx, cy, it.kind]);
      }
    }
    for (const it of all) { const on = shown.has(it); if (it.shown !== on) { it.el.style.display = on ? '' : 'none'; it.shown = on; } if (!on) it.slot = null; }
    this.drawLines(lines, W, H);
  }
  collectOccluders() {
    const m = []; this.scene?.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.material && !(Array.isArray(o.material)) && !o.material.transparent && o.material.depthWrite !== false && !o.userData.noOcclude) m.push(o); });
    return m;
  }
  invalidateOccluders() { this.occluders = null; }
  candidates(it) {
    const { ax, ay, w, h } = it; const c = [];
    if (it.kind === 'hotspot') {
      c.push(['r', ax + 18, ay - h / 2, false], ['l', ax - 18 - w, ay - h / 2, false], ['a', ax - w / 2, ay - 18 - h, false], ['b', ax - w / 2, ay + 18, false]);
    } else {
      c.push(['c', ax - w / 2, ay - h / 2, false], ['ca', ax - w / 2, ay - h - 6, false], ['cb', ax - w / 2, ay + 6, false]);
    }
    for (const R of [46, 78, 116]) for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 - Math.PI / 2; const x = ax + Math.cos(a) * R, y = ay + Math.sin(a) * R * 0.75;
      c.push(['o' + R + k, Math.cos(a) > 0.3 ? x : Math.cos(a) < -0.3 ? x - w : x - w / 2, Math.sin(a) > 0.3 ? y : Math.sin(a) < -0.3 ? y - h : y - h / 2, true]);
    }
    return c;
  }
  place(it, placed, W, H) {
    const cands = this.candidates(it);
    if (it.slot) { const i = cands.findIndex(c => c[0] === it.slot); if (i > 0) cands.unshift(cands.splice(i, 1)[0]); }
    const fits = (x, y) => x >= 4 && y >= 4 && x + it.w <= W - 4 && y + it.h <= H - 4 && !placed.some(r => x < r.x + r.w + GAP && x + it.w + GAP > r.x && y < r.y + r.h + GAP && y + it.h + GAP > r.y);
    for (const [key, x, y, leader] of cands) if (fits(x, y)) return { key, x, y, w: it.w, h: it.h, leader };
    if (it.selected) { // the chosen hotspot is always labelled: clamp into the view even if it overlaps
      const x = Math.max(4, Math.min(W - it.w - 4, it.ax + 18)), y = Math.max(4, Math.min(H - it.h - 4, it.ay - it.h / 2));
      return { key: 'forced', x, y, w: it.w, h: it.h, leader: Math.abs(x - it.ax - 18) > 2 || Math.abs(y - it.ay + it.h / 2) > 2 };
    }
    return null;
  }
  drawLines(lines, W, H) {
    const svg = this.svg; svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    while (svg.childNodes.length > lines.length) svg.lastChild.remove();
    lines.forEach(([x1, y1, x2, y2, kind], i) => {
      let l = svg.childNodes[i]; if (!l) { l = document.createElementNS(SVGNS, 'line'); svg.append(l); }
      l.setAttribute('x1', x1.toFixed(1)); l.setAttribute('y1', y1.toFixed(1)); l.setAttribute('x2', x2.toFixed(1)); l.setAttribute('y2', y2.toFixed(1));
      l.setAttribute('class', kind);
    });
  }
  /** For tests: rectangles of the labels currently shown. */
  report() {
    return [...this.items.values()].filter(i => i.shown).map(i => { const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(i.el.style.transform) || [0, 0, 0]; return { id: i.id, text: i.el.textContent, x: +m[1], y: +m[2], w: i.w, h: i.h, ax: i.ax, ay: i.ay }; });
  }
}
/** Axis-aligned overlap count between rectangles (used by the label regression test). */
export function overlaps(rects, gap = 0) {
  let n = 0; for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i], b = rects[j]; if (a.x < b.x + b.w - gap && a.x + a.w - gap > b.x && a.y < b.y + b.h - gap && a.y + a.h - gap > b.y) n++; }
  return n;
}
