/**
 * Rendering engine: renderer, camera, controls, environment lifecycle,
 * camera transitions and projection of HTML hotspots/labels.
 */
import * as THREE from '../vendor/three/three.module.js';
import { OrbitControls } from '../vendor/three/addons/OrbitControls.js';

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export class Engine {
  constructor(container, { quality = 'high', reducedMotion = false } = {}) {
    this.container = container;
    this.quality = quality;
    this.reducedMotion = reducedMotion;
    this.paused = false;
    this.timeScale = 1;
    this.renderer = new THREE.WebGLRenderer({ antialias: quality !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.renderer.setPixelRatio(quality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.localClippingEnabled = true;
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    this.renderer.domElement.className = 'gl-canvas';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.01, 500);
    this.camera.position.set(0, 2, 8);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.screenSpacePanning = true;
    this.controls.keys = { LEFT: 'ArrowLeft', UP: 'ArrowUp', RIGHT: 'ArrowRight', BOTTOM: 'ArrowDown' };

    this.env = null; this.envId = null;
    this.tween = null;
    this.listeners = new Set();
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.frameTimes = [];
    this._resize = () => this.resize();
    window.addEventListener('resize', this._resize);
    this.resize();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth, h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  onFrame(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  /**
   * Build an environment from a builder module and show it only when it is ready.
   * The new scene graph is built and its shaders compiled OFF-SCREEN (in a staging
   * scene) while the previous environment keeps rendering; the swap then happens
   * in a single step, so no half-initialised or blank frames are ever drawn.
   * `entry` is an optional camera pose to use for the first frame of the new scene.
   */
  async setEnvironment(id, builder, ctx, { entry = null } = {}) {
    if (this.envId === id && this.env) return this.env;
    const token = (this._buildToken = (this._buildToken || 0) + 1);
    const env = builder({ THREE, quality: this.quality, ...ctx });
    // compile every material (hidden objects included) before the swap
    const staging = new THREE.Scene(); staging.add(env.group);
    const hidden = []; env.group.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    try { await this.renderer.compileAsync(staging, this.camera); } catch { /* fall back to compiling on first draw */ }
    hidden.forEach(o => { o.visible = false; });
    staging.remove(env.group);
    if (token !== this._buildToken) { this._disposeGroup(env); return this.env; } // superseded by a newer request
    if (this.env) this.disposeEnv();
    this.env = env; this.envId = id;
    this.scene.add(env.group);
    this.scene.background = env.background ? new THREE.Color(env.background) : null;
    this.scene.fog = env.fog || null;
    this.controls.minDistance = env.minDistance ?? 0.2;
    this.controls.maxDistance = env.maxDistance ?? 80;
    // depth range fitted to the environment: a tight near/far ratio keeps depth-buffer
    // precision high enough that close, nearly parallel surfaces do not z-fight
    this.camera.near = env.near ?? Math.min(0.5, Math.max(0.005, (env.minDistance ?? 0.2) * 0.2));
    this.camera.far = env.far ?? (130 + (env.maxDistance ?? 80) * 1.5);
    this.camera.updateProjectionMatrix();
    if (typeof entry === 'function') entry = entry(env);
    if (entry) this.flyTo(entry, 0);
    this._resetControlMomentum();
    return env;
  }

  _resetControlMomentum() {
    const c = this.controls;
    c._sphericalDelta?.set(0, 0, 0); c._panOffset?.set(0, 0, 0); if ('_scale' in c) c._scale = 1;
  }

  _disposeGroup(env) {
    env.dispose?.();
    env.group.traverse(o => {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
      for (const m of mats) {
        if (m.userData.shared) continue;
        for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap']) m[k]?.dispose?.();
        m.dispose();
      }
    });
  }

  disposeEnv() {
    const env = this.env;
    if (!env) return;
    this.scene.remove(env.group);
    this._disposeGroup(env);
    this.env = null; this.envId = null;
  }

  /** Move camera to a pose { pos:[x,y,z], target:[x,y,z], fov } */
  flyTo(pose, duration = 1.8) {
    const toPos = new THREE.Vector3(...pose.pos), toTarget = new THREE.Vector3(...pose.target);
    const fov = pose.fov || 50;
    if (this.reducedMotion || duration <= 0) {
      this.camera.position.copy(toPos); this.controls.target.copy(toTarget);
      this.camera.fov = fov; this.camera.updateProjectionMatrix();
      this._resetControlMomentum(); this.controls.update(); this.tween = null; return Promise.resolve();
    }
    this._resetControlMomentum();
    return new Promise(resolve => {
      this.tween = {
        t: 0, duration,
        fromPos: this.camera.position.clone(), fromTarget: this.controls.target.clone(), fromFov: this.camera.fov,
        toPos, toTarget, toFov: fov, resolve
      };
    });
  }

  frame() {
    const rawDt = Math.min(0.1, this.clock.getDelta());
    this.frameTimes.push(rawDt); if (this.frameTimes.length > 120) this.frameTimes.shift();
    const dt = this.paused ? 0 : rawDt * (this.reducedMotion ? 0.35 : 1);
    this.elapsed += dt;
    if (this.tween) {
      const tw = this.tween; tw.t += rawDt / tw.duration;
      const k = ease(Math.min(1, tw.t));
      this.camera.position.lerpVectors(tw.fromPos, tw.toPos, k);
      this.controls.target.lerpVectors(tw.fromTarget, tw.toTarget, k);
      this.camera.fov = tw.fromFov + (tw.toFov - tw.fromFov) * k; this.camera.updateProjectionMatrix();
      this.camera.lookAt(this.controls.target);
      if (tw.t >= 1) { this.tween = null; this._resetControlMomentum(); this.controls.update(); tw.resolve(); }
    } else {
      // OrbitControls is not updated during a tween: its distance limits and damping
      // would otherwise fight the tween and make the camera jitter
      this.controls.update();
    }
    if (this.env?.update) this.env.update(dt, this.elapsed, this.camera);
    for (const fn of this.listeners) fn(dt, rawDt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Project a world-space anchor into container pixel coordinates. */
  project(vec) {
    const p = vec.clone().project(this.camera);
    const w = this.container.clientWidth, h = this.container.clientHeight;
    return { x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h, visible: p.z > -1 && p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05 };
  }

  fps() {
    if (!this.frameTimes.length) return 0;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    return avg > 0 ? 1 / avg : 0;
  }

  stats() {
    const i = this.renderer.info;
    return { drawCalls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, fps: Math.round(this.fps()) };
  }
}

export { THREE };
