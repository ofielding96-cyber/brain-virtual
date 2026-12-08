/**
 * Required practical 7 — reaction time: the ruler-drop test (bench scale; 1 unit = 1 cm).
 * The ruler's zero mark starts level with the top of the catcher's thumb. When it is released it falls freely:
 * distance d = ½ g t²  →  reaction time t = √(2d / g), with g = 9.81 m/s².
 * The animation uses the same equation so the catch point, the read-out and any calculation agree.
 * Options: drop (reaction time in ms → releases and catches after that time), reset, slow (time scale, e.g. 0.25),
 *   hand ('dominant'|'non-dominant', label only), distraction (bool, label only).
 */
import { THREE, V, bioMat, canvasTexture, backdrop, lightRig, anchors, labelSprite, clamp, RoundedBoxGeometry } from './common.js';

export const G = 9.81;
export const distanceFromTime = tSec => 0.5 * G * tSec * tSec * 100;          // cm
export const timeFromDistance = dCm => Math.sqrt((2 * dCm / 100) / G);        // s

export function buildReaction({ quality = 'high' } = {}) {
  const group = new THREE.Group();
  backdrop(group, '#1c1e52', '#05060f');
  lightRig(group, { sky: 0xf4f2ff, ground: 0x2a2040, keyPos: [20, 40, 50] });
  const fog = new THREE.FogExp2(0x070818, 0.002);
  const S = { phase: 'ready', t: 0, target: 0.2, slow: 1, hand: 'dominant', distraction: false };

  // bench
  const bench = new THREE.Mesh(new THREE.BoxGeometry(44, 2, 40), bioMat({ color: 0x5a4a6a, roughness: 0.8, mottle: 0.1 })); bench.position.set(-24, -8.6, -6); bench.userData.pick = 'bench'; group.add(bench);
  // forearm resting on the bench edge, hand over the edge (stylised)
  const skin = bioMat({ color: 0xe0b090, roughness: 0.6 });
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(3.2, 22, 6, 16), skin); arm.rotation.z = Math.PI / 2; arm.position.set(-17, -4.4, -1.5); arm.userData.pick = 'forearm resting on the bench (keeps the start position the same)'; group.add(arm);
  const palm = new THREE.Mesh(new RoundedBoxGeometry(7, 6, 5, 3, 1.6), skin); palm.position.set(-3.6, -4.2, -0.4); group.add(palm);
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(1.0, 4.2, 4, 10), skin); thumb.userData.pick = 'thumb'; group.add(thumb);
  const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 5.2, 4, 10), skin); finger.userData.pick = 'index finger'; group.add(finger);
  // ruler: 30 cm, zero at the bottom
  const tex = canvasTexture(128, 1280, (g, w, h) => {
    g.fillStyle = '#f4e6a8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#222'; g.font = 'bold 26px system-ui'; g.textAlign = 'left';
    for (let mm = 0; mm <= 300; mm++) { const y = h - (mm / 300) * h; const L = mm % 10 === 0 ? 46 : mm % 5 === 0 ? 30 : 18; g.fillRect(0, y - 1, L, 2); if (mm % 10 === 0 && mm > 0 && mm < 300) g.fillText(String(mm / 10), 54, y + 9); }
    g.fillText('cm', 60, 30); g.fillText('0', 54, h - 8);
  });
  const ruler = new THREE.Group(); group.add(ruler);
  const rMesh = new THREE.Mesh(new THREE.BoxGeometry(3, 30, 0.3), [bioMat({ color: 0xe8d898 }), bioMat({ color: 0xe8d898 }), bioMat({ color: 0xe8d898 }), bioMat({ color: 0xe8d898 }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), bioMat({ color: 0xe8d898 })]);
  rMesh.position.y = 15; rMesh.userData.pick = '30 cm ruler (zero at the bottom)'; ruler.add(rMesh);
  // dropper's fingers at the top
  const dropHand = new THREE.Group(); dropHand.position.set(0, 31, 0); group.add(dropHand);
  const dPalm = new THREE.Mesh(new RoundedBoxGeometry(6, 5, 4.5, 3, 1.5), bioMat({ color: 0xc89070, roughness: 0.6 })); dPalm.position.set(4.5, 2.2, -1); dropHand.add(dPalm);
  const dT = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 3.4, 4, 10), dPalm.material), dF = dT.clone(); dropHand.add(dT, dF);
  dropHand.userData.pick = 'partner releases the ruler without warning';
  // catch marker
  const marker = new THREE.Mesh(new THREE.BoxGeometry(5, 0.12, 0.6), new THREE.MeshBasicMaterial({ color: 0xff5a7a })); marker.visible = false; group.add(marker);
  const resLab = labelSprite(' ', { px: 0.03 }); resLab.position.set(14, 24, 0); group.add(resLab); let resTxt = '';
  const setText = t => { if (t === resTxt) return; resTxt = t; const n = labelSprite(t, { px: 0.03 }); resLab.material.map?.dispose(); resLab.material = n.material; resLab.scale.copy(n.scale); };
  const hint = labelSprite('Thumb and finger open, level with the zero mark', { px: 0.024 }); hint.position.set(-12, 4, 4); group.add(hint);

  function fingers(open) {
    const gap = open ? 2.6 : 0.95; // half-gap either side of the ruler
    thumb.position.set(0, -3.1, gap + 0.15); thumb.rotation.set(Math.PI / 2 * 0.15, 0, 0);
    finger.position.set(0, -3.7, -gap - 0.15); finger.rotation.set(-Math.PI / 2 * 0.15, 0, 0);
  }
  function dropFingers(open) { dT.position.set(0, 0.4, open ? 1.6 : 0.9); dF.position.set(0, 0.4, open ? -1.6 : -0.9); }
  function apply() {
    const fall = S.phase === 'ready' ? 0 : distanceFromTime(Math.min(S.t, S.target));
    ruler.position.y = -fall;
    fingers(S.phase !== 'caught'); dropFingers(S.phase !== 'ready');
    marker.visible = S.phase === 'caught'; marker.position.set(0, 0, 0.6);
    if (S.phase === 'caught') setText(`Caught at ${fall.toFixed(1)} cm  →  t = √(2 × ${(fall / 100).toFixed(3)} / 9.81) = ${S.target.toFixed(3)} s`);
    else if (S.phase === 'falling') setText(`Falling… ${fall.toFixed(1)} cm`);
    else setText('Ready: ruler zero level with the thumb');
  }
  apply();
  const env = {
    group, fog, background: 0x070818, minDistance: 8, maxDistance: 160, near: 0.1, far: 900,
    legend: [{ label: 'Ruler: distance fallen read at the top of the thumb', color: 0xf4e6a8 }, { label: 'Pink mark: catch point', color: 0xff5a7a }],
    legendNote: 'Free fall: d = ½gt², so t = √(2d/g) with g = 9.81 m/s² (d in metres). Air resistance is negligible here. Slow motion is labelled.',
    views: { overview: { pos: [30, 16, 72], target: [-2, 10, 0], fov: 44 }, hand: { pos: [14, 2, 24], target: [-1, -2, 0], fov: 44 }, ruler: { pos: [4, 14, 30], target: [0, 12, 0], fov: 44 } },
    anchors: anchors({ ruler: [1.8, 20, 0.4], zero: [2.2, 0.6, 0.4], thumb: [0, -1.5, 3.2], dropper: [4.5, 35, 0], arm: [-17, -1.4, 0], bench: [-14, -7.4, 8] }),
    update(dt) { if (S.phase === 'falling') { S.t += dt * S.slow; if (S.t >= S.target) { S.t = S.target; S.phase = 'caught'; } } apply(); },
    setOption(k, v) {
      if (k === 'drop') { S.target = clamp(+v / 1000, 0.05, 0.35); S.t = 0; S.phase = 'falling'; }
      else if (k === 'reset') { S.phase = 'ready'; S.t = 0; }
      else if (k === 'slow') S.slow = clamp(+v, 0.05, 1);
      else if (k === 'catchAt') { S.target = timeFromDistance(+v); S.t = S.target; S.phase = 'caught'; }
      else if (k === 'hand') S.hand = v; else if (k === 'distraction') S.distraction = !!v;
      apply();
    },
    getState() { const d = S.phase === 'ready' ? 0 : distanceFromTime(Math.min(S.t, S.target)); return { phase: S.phase, distanceCm: +d.toFixed(1), reactionTimeS: S.phase === 'caught' ? +S.target.toFixed(3) : null, slow: S.slow, hand: S.hand }; },
    dispose() { }
  };
  return env;
}
