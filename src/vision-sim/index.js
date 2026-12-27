// Vision simulator — public entry point (lazy-loaded chunk).
// API: mount(host, { lang, theme, reducedMotion, debug, lens, lensB, compare, distanceM, lighting, refraction,
//                     scenario, ui: 'full' | 'viewer', review, motion, sceneTime, onChange }) → controller
//   { destroy, setLang, setTheme, getState, setLens, setToric, setBeforeSurgery, setDistance, setLighting, setCompare,
//     setRefraction, setSplit, setScenario, reset, tour, motion, setSceneTime, on }
// motion: true / false starts the ambient scene motion playing / paused (reduced motion always starts paused); by default it plays, except with reduced
// motion or in an automated browser (navigator.webdriver: tests and evidence get a still, deterministic picture unless
// they ask for motion). sceneTime: the scene clock at the start (seconds). See scene/motion.js.
// ui 'viewer' renders only the picture (+ disclaimer and comparison divider) for hosts with their own controls.
// review: true adds the clinical review panel (internal harness only: vision-sim-preview.html?review=1). It is a
// separate lazy chunk and is never shown on public pages.
// Educational illustration — not a prediction of anyone's vision. See
// docs/implementation/clinical-visual-reconstruction/VISION_SIMULATOR_REBUILD.md
import './styles.css';
import { computeView, clamp, normalizeRefraction, scenarioFor } from './optics/model.js';
import { DISTANCES, LENS_IDS, LIGHTING_IDS, SCENARIOS, SCENARIO_IDS, isLensId, isToric, withToric, baseLens, TORIC_BASES } from './optics/params.js';
import { createUI } from './ui.js';
import { PRESET_KEYS, PRESET_DISTANCES } from './presets.js';
import { STRINGS, formatDistance } from './i18n.js';
import { withTimeout, loadChunk, recoverStaleBuild } from '../chunk-recovery.js';
import { loadSceneFonts } from './scene/fonts.js';
import { MOTION_FPS, MAX_STEP_S } from './scene/motion.js';

export * as optics from './optics/index.js';

// Global debug counters (exposed on window only in debug mode) used by tests to prove clean teardown.
export const counters = { mounts: 0, destroys: 0, live: 0, listeners: 0, observers: 0, rafLoops: 0, renderers: 0, renderTargets: 0 };
const instances = new WeakMap();
/** Longest wait for the lettering fonts before the first picture (they are local files; normally a few ms). */
const FONT_WAIT_MS = 1500;
const QUALITY = [{ scale: 1, taps: 12 }, { scale: 0.75, taps: 10 }, { scale: 0.55, taps: 8 }];
/**
 * Failure states that a retry cannot fix on this device (no WebGL 2, a shader the GPU driver rejects): they keep the
 * static comparison without a retry button. Every other failure (download, stalled download, initialisation, a lost
 * GPU context that did not come back) offers one. See 06_LENS_LAB_FINAL_RECOVERY.md.
 */
const FINAL_FAILURES = ['no-webgl', 'shader-error'];
const LOAD_TIMEOUT_MS = 20000;   // picture code that has not arrived by then: static comparison + retry
const RESTORE_TIMEOUT_MS = 10000; // a lost WebGL context not restored by then: static comparison + retry
/** Short cross-fade between two views (lens, distance, lighting). Off with reduced motion. */
const FADE_MS = 220;
/**
 * Guided tour near → far (2026-11-30): 40 cm → 50 cm → 65 cm → far. The camera glides to each object (presentation
 * only: the optics of every layer come from the model, exactly as when the visitor picks that distance), then rests.
 * Reduced motion: no glide, a longer rest. While two lenses are compared the camera never moves (whole scene).
 * The tour advances with drawn frames only, so it pauses by itself when the picture is off screen or the tab hidden.
 */
const TOUR = { glideMs: 1400, dwellMs: 2600, reducedDwellMs: 3600 };
/**
 * Ambient scene motion (Lens Lab V3, 2026-12-07): one scene clock poses everything that moves (scene/motion.js). It
 * advances only with drawn frames (so it stops by itself off screen or in a hidden tab), at most MAX_STEP_S per frame,
 * at MOTION_FPS. Both halves of a comparison are cut from the same posed layers, so they always show the same moment.
 * A device that cannot keep up gets fewer motion frames, then a paused scene, never a lower picture quality.
 */
const MOTION_SLOW_MS = 55; // average frame interval (ms) over MOTION_WINDOW motion frames that counts as "cannot keep up"
const MOTION_WINDOW = 24;
const MOTION_HITCH_MS = 250; // a single frame longer than this is a hitch, not a sign of a slow device
/** Median of a list of numbers (sorted in a reused scratch array). */
const medianOf = (list, scratch) => {
  scratch.length = 0;
  for (let i = 0; i < list.length; i++) scratch.push(list[i]);
  scratch.sort((a, b) => a - b);
  const n = scratch.length;
  return n % 2 ? scratch[(n - 1) / 2] : (scratch[n / 2 - 1] + scratch[n / 2]) / 2;
};
const automated = () => typeof navigator !== 'undefined' && navigator.webdriver === true;
/** Give the page a turn between slices of the first build (PF-01): input and painting are never held for long. */
const pause = () => (globalThis.scheduler && typeof globalThis.scheduler.yield === 'function' ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));

/** Resolves once the browser had a chance to paint what the last tap changed (also in a hidden tab, which never paints). */
const painted = () => new Promise((r) => { const t = setTimeout(r, 100); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); }, 0)); });

export async function mount(host, options = {}) {
  if (!host || host.nodeType !== 1) throw new TypeError('vision-sim mount(host): host must be an element');
  const prev = instances.get(host);
  if (prev) prev.destroy();
  const sim = new VisionSimulator(host, options);
  instances.set(host, sim.controller);
  // onChange listens from the start: the controls answer taps while the 3D view is still being built (PF-01), and a
  // host that saves choices (main.js: URL and storage) must not wait for init() — on a slow device that is seconds,
  // and choices made meanwhile, or in the static fallback, are heard only here (nothing is announced twice).
  if (typeof options.onChange === 'function') sim.on('change', options.onChange);
  await sim.init();
  return sim.controller;
}

class VisionSimulator {
  constructor(host, o) {
    this.host = host;
    this.lang = o.lang === 'en' ? 'en' : 'ar';
    this.theme = o.theme === 'dark' ? 'dark' : 'light';
    this.debug = !!o.debug;
    this.mode = o.ui === 'viewer' ? 'viewer' : 'full';
    this.reviewMode = o.review === true;
    this.loadTimeoutMs = Number(o.loadTimeoutMs) > 0 ? Number(o.loadTimeoutMs) : LOAD_TIMEOUT_MS;
    this.restoreTimeoutMs = Number(o.restoreTimeoutMs) > 0 ? Number(o.restoreTimeoutMs) : RESTORE_TIMEOUT_MS;
    const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    this.reduced = typeof o.reducedMotion === 'boolean' ? o.reducedMotion : !!(mq && mq.matches);
    this.reducedQuery = typeof o.reducedMotion === 'boolean' ? null : mq; // followed at run time (init)
    this.state = {
      lens: isLensId(o.lens) ? o.lens : 'monofocal',
      lensB: isLensId(o.lensB) ? o.lensB : 'trifocal',
      compare: !!o.compare,
      distanceM: clamp(o.distanceM, DISTANCES.sliderMin, DISTANCES.sliderMax, DISTANCES.distance),
      lighting: LIGHTING_IDS.includes(o.lighting) ? o.lighting : 'day',
      refraction: normalizeRefraction(o.refraction),
      split: 0.5,
    };
    // A toric lens only matters with corneal astigmatism: opened on a toric lens (e.g. a shared link) without eye
    // settings, the picture assumes the same illustrative 1.5 D as the Toric switch does (setToric), so it shows what
    // the toric correction removes. Explicit eye settings are kept as given.
    if (isToric(this.state.lens) && this.state.refraction.cylD === 0 && !o.refraction) this.state.refraction = normalizeRefraction({ cylD: -1.5, axisDeg: 180 });
    if (SCENARIO_IDS.includes(o.scenario)) Object.assign(this.state, { distanceM: SCENARIOS[o.scenario].distanceM, lighting: SCENARIOS[o.scenario].lighting });
    // Lens Lab V4 (presentation state, never part of the optics): the Toric switch is a wish that outlives a design without
    // a toric version (multifocal) or the before-surgery view, and the lens shown before "Before surgery" was pressed
    this.toricWanted = isToric(this.state.lens);
    this.afterLens = this.state.lens === 'cataract' ? null : this.state.lens;
    this.status = 'idle';
    this.disposers = [];
    this.events = new Map();
    this.timers = new Set();
    this.destroyed = false;
    this.raf = null;
    this.visible = true;
    this.dirty = true;
    this.frames = 0;
    this.reblurs = 0;
    this.sourceVersion = 0;
    this.quality = 0;
    this.perf = { last: 0, samples: [] };
    // Closer view: which part of the full picture the viewer shows. Presentation only — never part of the optics
    // state, the saved choice, the review harness or the model values.
    this.closeUp = false;
    this.framing = { zoom: 1, x: 0, y: 0 };
    // scene clock (seconds) and the motion it drives; layerVersions tell the pipeline which layer moved
    // reduced motion always starts still (the visitor may still press Play); otherwise the option, else playing unless automated
    this.motionDefault = !this.reduced && (typeof o.motion === 'boolean' ? o.motion : !automated());
    const t0 = Number(o.sceneTime);
    this.clock = { t: Number.isFinite(t0) && t0 >= 0 ? t0 : 0, playing: this.motionDefault, last: null, fps: 0, slow: [], reason: null };
    this.layerVersions = { distance: 0, intermediate: 0, near: 0 };
    counters.mounts++; counters.live++;
    this.frame = this.frame.bind(this);
    const self = this;
    this.controller = {
      destroy: () => self.destroy(),
      setLang: (l) => self.setLang(l),
      setTheme: (t) => self.setTheme(t),
      getState: () => self.getState(),
      setLens: (id, slot) => self.setLens(id, slot),
      setToric: (on) => self.setToric(on),
      setBeforeSurgery: (on) => self.setBeforeSurgery(on),
      setDistance: (m) => self.setDistance(m),
      setLighting: (l) => self.setLighting(l),
      setCompare: (on, lensB) => self.setCompare(on, lensB),
      setRefraction: (r) => self.setRefraction(r),
      setSplit: (x) => self.setSplit(x),
      setScenario: (id, { sliced = false } = {}) => self.setScenario(id, false, sliced), // sliced: a visitor's tap in another module (see relight)
      reset: () => self.reset(),
      tour: (action) => self.tourAction(action),
      motion: (action) => self.motionAction(action),
      setSceneTime: (t) => self.setSceneTime(t),
      on: (ev, cb) => self.on(ev, cb),
    };
  }

  // ---------- infrastructure ----------
  listen(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    counters.listeners++;
    let done = false;
    const off = () => { if (done) return; done = true; target.removeEventListener(type, fn, opts); counters.listeners--; };
    this.disposers.push(off);
    return off;
  }
  timeout(fn, ms) {
    const id = setTimeout(() => { this.timers.delete(id); fn(); }, ms);
    this.timers.add(id);
    return id;
  }
  clearTimer(id) { if (id != null) { clearTimeout(id); this.timers.delete(id); } }
  on(ev, cb) {
    if (!this.events.has(ev)) this.events.set(ev, new Set());
    this.events.get(ev).add(cb);
    return () => this.events.get(ev)?.delete(cb);
  }
  emit(ev, payload) {
    const set = this.events.get(ev);
    if (!set) return;
    for (const cb of [...set]) { try { cb(payload); } catch (err) { console.warn('[vision-sim] listener error', err); } }
  }

  views(lighting = this.state.lighting) {
    const s = this.state, c = this.viewCache;
    // motion frames redraw with an unchanged state: reuse the views (computeView is pure in these inputs)
    if (c && c.distanceM === s.distanceM && c.lighting === lighting && c.refraction === s.refraction && c.lens === s.lens && c.lensB === s.lensB && c.compare === s.compare) return c.v;
    const base = { distanceM: s.distanceM, lighting, refraction: s.refraction };
    const v = { A: computeView({ ...base, lens: s.lens }), B: s.compare ? computeView({ ...base, lens: s.lensB }) : null };
    this.viewCache = { distanceM: s.distanceM, lighting, refraction: s.refraction, lens: s.lens, lensB: s.lensB, compare: s.compare, v };
    return v;
  }

  // ---------- lifecycle ----------
  async init() {
    this.ui = createUI(this.host, {
      lang: this.lang, theme: this.theme, mode: this.mode,
      listen: (t, e, f, o) => this.listen(t, e, f, o),
      handlers: {
        // choosing another design keeps the Toric switch as the visitor left it (also across the multifocal and the
        // before-surgery view, where it does not apply)
        lens: (id) => this.setLens(TORIC_BASES.includes(id) ? withToric(id, this.toricWanted) : id, 'A', true),
        toric: (on) => this.setToric(on, true),
        before: (on) => this.setBeforeSurgery(on, true),
        lensB: (id) => this.setLens(id, 'B', true),
        compare: (on) => this.setCompare(on, undefined, true),
        distance: (m, src) => this.setDistance(m, src),
        lighting: (l) => this.setLighting(l, true),
        refraction: (r) => this.setRefraction(r, true),
        split: (x) => this.setSplit(x),
        scenario: (id) => this.setScenario(id, true),
        closeUp: (on) => this.setCloseUp(on, true),
        expand: (on) => this.onExpand(on),
        more: () => this.emit('change', { what: 'more', state: this.getState() }),
        reset: () => this.reset(true),
        tour: () => this.tourAction('toggle'),
        motion: () => this.motionAction('toggle', true),
        retry: () => this.retryPipeline(),
      },
    });
    this.ui.build(this.state);
    this.ui.root.dataset.reducedMotion = this.reduced ? 'true' : 'false';
    this.showMotion();
    this.refreshUI();
    this.watchBench();
    if (this.debug) window.__visionSimCounters = counters;
    // a visitor who turns on "reduce motion" while the page is open: the scene stops, cross-fades and glides end
    if (this.reducedQuery && typeof this.reducedQuery.addEventListener === 'function') {
      this.listen(this.reducedQuery, 'change', (e) => {
        this.reduced = !!e.matches;
        if (this.ui) this.ui.root.dataset.reducedMotion = this.reduced ? 'true' : 'false';
        if (this.reduced && this.clock.playing) this.motionAction('pause');
      });
    }
    if (this.reviewMode) await this.setupReview();
    if (this.destroyed) return;
    await this.startPipeline();
  }

  // The picture code is a separate download: a failure here offers a retry instead of a dead end.
  async startPipeline() {
    this.status = 'loading';
    this.ui.showLoading(true);
    // the lettering's faces download alongside the 3D code (they used to be requested only after it had arrived)
    loadSceneFonts(this.lang);
    let pipelineMod, scenesMod;
    try {
      [pipelineMod, scenesMod] = await withTimeout(loadChunk('vision-sim-3d', () => Promise.all([import('./pipeline.js'), import('./scenes.js')])), this.loadTimeoutMs);
    } catch (err) {
      if (this.destroyed) return;
      console.warn('[vision-sim] could not load the 3D modules', err);
      if (await recoverStaleBuild(err)) return; // a tab left over from an older deploy reloads once
      if (this.destroyed) return;
      this.enterFallback(err && err.timeout ? 'load-timeout' : 'load-error', true);
      return;
    }
    if (this.destroyed) return;
    this.scenesMod = scenesMod;
    if (!this.canvasCacheHeld && scenesMod.retainCanvasCache) { scenesMod.retainCanvasCache(); this.canvasCacheHeld = true; }
    if (!pipelineMod.hasWebGL2()) { this.enterFallback('no-webgl'); return; }
    // The lettering (road sign, laptop page, phone chat) is drawn into canvases: wait (briefly) for its web fonts, so
    // the first picture is drawn with them and does not depend on when they happened to arrive.
    await this.sceneFontsReady(FONT_WAIT_MS);
    if (this.destroyed) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.className = 'vsim-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      const pipe = this.pipe = pipelineMod.createPipeline({ canvas, debug: this.debug });
      counters.renderers++;
      const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
      const small = coarse || this.ui.ref.viewport.clientWidth < 520;
      this.quality = small ? 1 : 0;
      // Scene detail is chosen once per simulator from the device class (phones: 'lite', see scenes.js), so a given
      // device always draws the same picture; a desktop keeps the full detail.
      if (!this.detail) this.detail = small ? 'lite' : 'full';
      if (!this.clock.fps) this.clock.fps = MOTION_FPS[this.detail];
      // PF-01 (2026-12-03): the slow parts of the scene build (procedural pictures, street layout, environment map) are
      // made in short slices first, so the page stays responsive; the build below then finds them ready.
      if (!this.texCache) this.texCache = new Map();
      const alive = () => !this.destroyed && this.pipe === pipe;
      await scenesMod.prepareScenes({ lighting: this.state.lighting, lang: this.lang, renderer: pipe.renderer, cache: this.texCache, detail: this.detail, pause, alive });
      if (this.destroyed) return;
      if (this.pipe !== pipe) { if (this.status !== 'fallback') this.enterFallback('init-error', true); return; }
      this.resize(true);
      // Compile the scene shaders in parallel (KHR_parallel_shader_compile) while the loading note shows, instead of
      // freezing the page on the first frame. Every lighting condition uses the same shaders (scenes.js), so later
      // lighting or language changes compile nothing new.
      await this.pipe.compile(this.scenes, this.camera, pause);
      if (this.destroyed) return;
      if (!this.pipe) { this.enterFallback('init-error', true); return; }
      // first use of each layer's shaders, textures and shadow maps: one layer per task
      for (const L of ['distance', 'intermediate', 'near']) {
        await pause();
        if (this.destroyed) return;
        if (!this.pipe) { if (this.status !== 'fallback') this.enterFallback('init-error', true); return; }
        if (this.scenes) this.pipe.prime(this.scenes, this.camera, L);
      }
      // the canvas joins the page with its first picture (it used to wait, empty, under the loading note)
      this.ui.attachCanvas(canvas);
      this.renderNow();
      // a shader the driver refuses to compile / link draws nothing: never leave a blank picture
      if (this.pipe.shaderError) throw Object.assign(new Error('shader-error'), { shader: true });
    } catch (err) {
      if (this.destroyed) return;
      console.warn('[vision-sim] 3D initialisation failed, using the static comparison', err);
      this.enterFallback(err && err.shader ? 'shader-error' : 'init-error', !(err && err.shader));
      return;
    }
    const canvas = this.pipe.renderer.domElement;
    this.listen(canvas, 'webglcontextlost', (e) => this.onContextLost(e));
    this.listen(canvas, 'webglcontextrestored', () => this.onContextRestored());
    if (!this.watching) this.watchViewport(); // once per mount, also after a retry
    this.status = 'ready';
    this.ui.showLoading(false);
    this.startLoop();
    if (this.debug) this.exposeDebug();
    this.emit('ready', this.getState());
  }

  watchViewport() {
    this.watching = true;
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => { this.dirty = true; this.resizePending = true; if (this.raf === null) this.resize(); });
      ro.observe(this.ui.ref.viewport);
      counters.observers++;
      this.disposers.push(() => { ro.disconnect(); counters.observers--; });
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        for (const e of entries) this.inView = e.isIntersecting;
        this.updateVisibility();
      }, { threshold: 0 });
      io.observe(this.ui.ref.viewport);
      counters.observers++;
      this.disposers.push(() => { io.disconnect(); counters.observers--; });
    }
    this.inView = true;
    this.listen(document, 'visibilitychange', () => this.updateVisibility());
  }

  /** Resolves when the scene fonts of the current language have loaded, or after `ms` (whichever comes first). */
  sceneFontsReady(ms) {
    const mod = this.scenesMod;
    if (!mod || !mod.loadSceneFonts || mod.fontsComplete(mod.fontsKey(this.lang))) return Promise.resolve();
    return Promise.race([mod.loadSceneFonts(this.lang), new Promise((r) => this.timeout(r, ms))]);
  }
  /** Scenes drawn while a lettering font was still loading are drawn again, once, when it has arrived. */
  watchSceneFonts() {
    const mod = this.scenesMod, lang = this.lang;
    if (!mod || !mod.loadSceneFonts || !this.scenes || mod.fontsComplete(this.scenes.fontKey || '')) return;
    if (this.fontWait === lang) return;
    this.fontWait = lang;
    mod.loadSceneFonts(lang).then(() => {
      if (this.fontWait === lang) this.fontWait = null;
      if (this.destroyed || !this.pipe || !this.scenes || this.lang !== lang) return;
      if (mod.fontsKey(lang) !== this.scenes.fontKey) this.rebuildScenes();
    });
  }

  async retryPipeline() {
    if (this.destroyed || this.status !== 'fallback' || FINAL_FAILURES.includes(this.fallbackReason)) return;
    this.camera = null; this.sceneK = null;
    this.fallbackReason = null;
    this.ui.showFallback(false);
    this.ui.measureBench();
    await this.startPipeline();
    if (this.status === 'ready') this.ui.announce(STRINGS[this.lang].restored);
  }

  // Keeps the workbench sized to the screen: the labels' real heights feed the viewer's height (see measureBench).
  watchBench() {
    if (this.mode !== 'full') return;
    this.ui.measureBench();
    this.listen(window, 'resize', () => this.ui && this.ui.measureBench());
    if (!('ResizeObserver' in window)) return;
    this.benchRO = new ResizeObserver(() => { if (this.ui) this.ui.measureBench(); });
    counters.observers++;
    this.disposers.push(() => { this.benchRO.disconnect(); this.benchRO = null; counters.observers--; });
    this.observeBench();
  }
  observeBench() {
    if (!this.benchRO) return;
    this.benchRO.disconnect();
    const r = this.ui.ref;
    for (const el of [r.disclaimer, r.presets, r.benchControls, r.stage]) if (el) this.benchRO.observe(el);
  }

  // ---------- clinical review mode ----------
  async setupReview() {
    let mod;
    try { mod = await import('./review.js'); } catch (err) { console.warn('[vision-sim] could not load the review panel', err); return; }
    if (this.destroyed) return;
    this.review = mod.createVisionReviewPanel(this.host, {
      getLang: () => this.lang,
      getTheme: () => this.theme,
      getState: () => this.getState(),
      applyParams: (p) => this.applyParams(p),
      screenshot: () => this.screenshot(),
      listen: (t, e, f, o) => this.listen(t, e, f, o),
    });
  }
  /** Review presets: set every viewing parameter exactly (lens A/B, comparison, distance, lighting, refraction, split). */
  applyParams(p = {}) {
    if (this.destroyed) return false;
    if (!isLensId(p.lens) || !isLensId(p.lensB) || !LIGHTING_IDS.includes(p.lighting)) return false;
    const rebuild = p.lighting !== this.state.lighting;
    Object.assign(this.state, {
      lens: p.lens,
      lensB: p.lensB,
      compare: !!p.compare,
      distanceM: clamp(Number(p.distanceM), DISTANCES.sliderMin, DISTANCES.sliderMax, DISTANCES.distance),
      lighting: p.lighting,
      refraction: normalizeRefraction(p.refraction),
      split: clamp(Number(p.split), 0, 1, 0.5),
    });
    if (rebuild) this.rebuildScenes();
    this.changed('preset', true);
    return true;
  }
  /** PNG of the current view (rendered now, read in the same task, so the drawing buffer is intact). */
  screenshot() {
    if (!this.pipe || this.status !== 'ready') return null;
    this.settle(); // the finished view, never a frame of a cross-fade
    this.dirty = true;
    this.renderNow();
    try { return this.pipe.renderer.domElement.toDataURL('image/png'); } catch { return null; }
  }

  updateVisibility() {
    this.visible = this.inView !== false && document.visibilityState !== 'hidden';
    if (this.visible) this.startLoop(); else this.stopLoop();
  }

  // The enlarged view covers the page; the page behind it must not scroll (restored on close / destroy).
  onExpand(on) {
    const de = document.documentElement;
    if (on) { this.prevOverflow = de.style.overflow; de.style.overflow = 'hidden'; } else if (this.prevOverflow !== undefined) { de.style.overflow = this.prevOverflow; this.prevOverflow = undefined; }
    this.dirty = true; this.resizePending = true;
    this.emit('change', { what: 'expanded', state: this.getState() });
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.prevOverflow !== undefined) { document.documentElement.style.overflow = this.prevOverflow; this.prevOverflow = undefined; }
    this.stopLoop();
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
    for (const off of this.disposers.splice(0).reverse()) { try { off(); } catch { /* ignore */ } }
    this.disposeRetired();
    if (this.scenes) { this.scenes.dispose(); this.scenes = null; }
    this.dropTextureCache();
    if (this.canvasCacheHeld && this.scenesMod) { this.scenesMod.releaseCanvasCache(); this.canvasCacheHeld = false; }
    if (this.pipe) {
      counters.renderTargets -= this.lastRT || 0; this.lastRT = 0;
      const r = this.pipe.renderer;
      this.pipe.dispose();
      try { r.forceContextLoss(); } catch { /* ignore */ }
      this.pipe = null;
      counters.renderers--;
    }
    if (this.review) { this.review.destroy(); this.review = null; }
    if (this.ui) { this.ui.detachCanvas(); this.ui.destroy(); this.ui = null; }
    this.events.clear();
    if (instances.get(this.host) === this.controller) instances.delete(this.host);
    if (this.debug && window.__visionSim && window.__visionSim.controller === this.controller) delete window.__visionSim;
    counters.live--; counters.destroys++;
  }

  enterFallback(reason, retry = false) {
    this.setRelighting(null); // no change of light goes on without a 3D view
    this.fallbackReason = reason;
    this.stopLoop();
    this.ui.showLoading(false);
    this.disposeRetired();
    if (this.scenes) { this.scenes.dispose(); this.scenes = null; }
    if (this.pipe) {
      counters.renderTargets -= this.lastRT || 0; this.lastRT = 0;
      try { this.pipe.dispose(); } catch { /* ignore */ }
      this.pipe = null; counters.renderers--;
      this.ui.detachCanvas();
    }
    this.dropTextureCache();
    this.status = 'fallback';
    this.ui.showNote(null);
    this.ui.showFallback(true, retry);
    this.emit('error', { type: 'fallback', reason });
    if (this.debug) this.exposeDebug();
  }

  // ---------- rendering ----------
  startLoop() {
    this.tourLast = null; // time off screen does not count towards the tour
    this.clock.last = null; // ...nor towards the scene clock
    if (this.raf !== null || this.destroyed || !this.pipe || !this.visible || this.status !== 'ready') return;
    this.raf = requestAnimationFrame(this.frame);
    counters.rafLoops++;
  }
  stopLoop() {
    if (this.raf === null) return;
    cancelAnimationFrame(this.raf);
    this.raf = null;
    counters.rafLoops--;
  }
  frame(now) {
    this.raf = requestAnimationFrame(this.frame);
    if (this.resizePending) this.resize();
    if (this.tour && this.tour.status === 'playing') this.tickTour(now);
    if (this.clock.playing) this.tickMotion(now);
    if (!this.dirty) { this.perf.last = 0; return; }
    const reblurred = this.renderNow();
    // motion frames redo only the layers that moved; they never feed the quality choice (see MOTION_SLOW_MS)
    if (this.lastMoved) { this.perf.last = 0; return; }
    // adaptive quality: sustained slow re-blur frames lower the internal resolution / tap count. Frames that also drew
    // the scene layers (a new lighting, language or framing) are one-off costs and are not counted, so the quality —
    // and therefore the picture — does not depend on how quickly the visitor happened to tap.
    if (this.lastSourced) { this.perf.last = 0; return; }
    if (reblurred && this.perf.last) {
      const s = this.perf.samples;
      s.push(now - this.perf.last);
      if (s.length > 12) s.shift();
      if (s.length >= 8 && s.reduce((a, b) => a + b, 0) / s.length > 34 && this.quality < QUALITY.length - 1) {
        this.quality++; s.length = 0; this.resize(true);
      }
    }
    this.perf.last = reblurred ? now : 0;
  }
  renderNow() {
    if (!this.pipe || !this.scenes || this.status === 'error') return false;
    this.dirty = false;
    const v = this.views(this.sceneLighting); // the light of the scene on screen: a new one arrives with its scene (relight)
    let mix = 1;
    if (this.fadeStart != null) {
      mix = (performance.now() - this.fadeStart) / FADE_MS;
      if (mix >= 1) { mix = 1; this.fadeStart = null; } else this.dirty = true; // keep drawing until the fade ends
    }
    const stats = this.pipe.render({ views: v, scenes: this.scenes, camera: this.camera, split: this.state.split, taps: QUALITY[this.quality].taps, sourceVersion: this.sourceVersion, frame: this.framing, mix, layerVersions: this.layerVersions });
    if (this.pipe.shaderError && this.status === 'ready') { // a material compiled later (e.g. the night lights) failed
      console.warn('[vision-sim] shader failed, using the static comparison', this.pipe.shaderError);
      this.enterFallback('shader-error');
      return false;
    }
    this.disposeRetired();
    counters.renderTargets += this.pipe.renderTargets - (this.lastRT || 0);
    this.lastRT = this.pipe.renderTargets;
    this.frames++;
    if (stats.reblurred) this.reblurs += stats.reblurred;
    this.lastSourced = stats.sourced;
    this.lastMoved = stats.moved > 0;
    if (this.debug) this.lastBlurred = stats.blurred;
    return stats.reblurred > 0;
  }
  resize(force = false) {
    this.resizePending = false;
    if (!this.pipe || !this.ui) return;
    const vp = this.ui.ref.viewport;
    const w = Math.max(1, vp.clientWidth), h = Math.max(1, vp.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const q = QUALITY[this.quality];
    const changed = this.pipe.setSize(w, h, dpr, q.scale);
    const aspect = w / h;
    if (!this.camera) this.camera = this.scenesMod.createCamera(aspect);
    if (Math.abs(this.camera.aspect - aspect) > 1e-3) { this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); }
    const k = Math.min(1, aspect / 1.6);
    if (!this.scenes || Math.abs((this.sceneK ?? -1) - k) > 0.02) this.rebuildScenes();
    else if (changed || force) this.sourceVersion++;
    this.dirty = true;
    this.applyFraming();
    this.placeTarget();
  }
  disposeRetired() {
    if (!this.retired) return;
    for (const sc of this.retired.splice(0)) { try { sc.dispose(); } catch { /* ignore */ } }
  }
  dropTextureCache() {
    if (this.texCache && this.scenesMod) this.scenesMod.disposeCache(this.texCache);
    this.texCache = null;
  }
  /**
   * New light, chosen by the visitor. The controls answer at once; the pictures of the new light are painted in short
   * slices like those of the first build (prepareScenes), and the picture changes when they are ready. In one go, the
   * first tap on Night held the page for 0.8 s on a slow phone (L-10). Until then the picture on screen keeps its own
   * light. Any other rebuild (size, language, lighting set by code) finishes the change by itself.
   */
  async relight() {
    if (this.status !== 'ready' || !this.scenes) { this.rebuildScenes(); return; }
    if (this.state.lighting === this.sceneLighting) { this.setRelighting(null); this.dirty = true; return; } // back before it changed
    const job = this.setRelighting({});
    const cache = this.texCache ||= new Map(), renderer = this.pipe.renderer;
    const alive = () => this.relighting === job && !this.destroyed && this.texCache === cache;
    try {
      await painted();
      if (!alive()) return;
      await this.scenesMod.prepareScenes({ lighting: this.state.lighting, lang: this.lang, renderer, cache, detail: this.detail, pause, alive });
    } catch (err) { console.warn('[vision-sim] lighting could not be prepared in slices', err); } // the build below makes what is missing
    if (!alive()) return;
    this.rebuildScenes();
    this.fade(); // after the build, so its time is not taken from the cross-fade
  }
  /** The change of light under way, or null. The page sees it as data-light="changing" on the simulator. */
  setRelighting(job) {
    this.relighting = job;
    if (this.ui) { if (job) this.ui.root.dataset.light = 'changing'; else delete this.ui.root.dataset.light; }
    return job;
  }
  /** The finished view for a measurement or a saved picture: a lighting change under way is completed now. */
  settle() {
    this.fadeStart = null;
    if (this.relighting) this.rebuildScenes();
  }
  rebuildScenes() {
    this.setRelighting(null);
    if (!this.scenesMod || !this.pipe) return;
    const vp = this.ui.ref.viewport;
    const aspect = Math.max(1, vp.clientWidth) / Math.max(1, vp.clientHeight);
    // The old scenes are freed only after the new ones have been drawn: their shaders are then still in use and are
    // shared by the new materials instead of being deleted and compiled again (a lighting change stays quick).
    if (this.scenes) (this.retired ||= []).push(this.scenes);
    if (!this.texCache) this.texCache = new Map();
    this.scenes = this.scenesMod.buildScenes({ lighting: this.state.lighting, lang: this.lang, aspect, renderer: this.pipe.renderer, cache: this.texCache, detail: this.detail || 'full' });
    this.sceneLighting = this.state.lighting;
    if (this.scenes.animate) this.scenes.animate(this.clock.t); // new scenes show the same moment
    this.watchSceneFonts();
    this.sceneK = Math.min(1, aspect / 1.6);
    if (!this.camera) this.camera = this.scenesMod.createCamera(aspect);
    this.sourceVersion++;
    this.dirty = true;
    this.applyFraming();
    this.placeTarget();
  }

  // ---------- state changes ----------
  refreshUI() {
    if (!this.ui) return;
    const v = this.views();
    this.lastView = v;
    this.applyFraming();
    this.ui.setCloseUp(this.closeUp && this.framing.zoom > 1);
    this.ui.update(this.state, v.A, v.B);
    this.placeTarget();
  }
  /** Frame around the object the chosen distance looks at (full mode), in percent of the viewer. */
  placeTarget() {
    if (this.mode !== 'full' || !this.ui) return;
    const box = this.targetBox();
    this.ui.setTarget(box, !!this.glide);
  }
  /**
   * Closer view: point the camera at the object the chosen distance looks at, so that it fills most of the viewer.
   * Only the framing changes. The same three layers are drawn with the same blur angles (the pipeline scales the
   * pixel sizes with the zoom), so the closer view is the matching part of the whole scene, shown larger.
   */
  applyFraming() {
    if (!this.camera) return;
    let next = { zoom: 1, x: 0, y: 0 };
    if (this.camera.view) this.camera.clearViewOffset();
    if (this.closeUp && this.mode === 'full' && !this.reviewMode && this.scenes && this.lastView) {
      if (this.camera.view) { this.camera.clearViewOffset(); }
      const box = this.targetBox(0); // in the whole picture, percent
      if (box) {
        const w = box.width / 100, h = box.height / 100;
        let zoom = Math.max(1, Math.min(2.2, 0.86 / w, 0.9 / h));
        // Framing per distance (50 cm "screen" button, 2026-11-26): the near object is drawn at its 40 cm size (the model
        // keeps object sizes fixed), so a closer view of a farther near distance is framed proportionally wider — the
        // object looks as large as it would from there. Framing only: blur angles scale with the zoom (pipeline.js).
        if (this.lastView.A.subject === 'near') zoom = Math.max(1, zoom * Math.min(1, DISTANCES.near / this.state.distanceM));
        const span = 1 / zoom;
        const x = Math.min(1 - span, Math.max(0, (box.left / 100 + w / 2) - span / 2));
        const y = Math.min(1 - span, Math.max(0, (box.top / 100 + h / 2) - span / 2));
        if (zoom > 1.12) next = { // below this the view would hardly change: stay on the whole scene
          zoom: Math.round(zoom * 1000) / 1000, x: Math.round(x * 1e4) / 1e4, y: Math.round(y * 1e4) / 1e4 };
      }
    }
    this.framingTarget = next;
    if (this.glide) next = this.glide.now; // the guided tour is gliding towards the target
    const cur = this.framing;
    const same = cur.zoom === next.zoom && cur.x === next.x && cur.y === next.y;
    if (next.zoom > 1) this.camera.setViewOffset(1, 1 / this.camera.aspect, next.x, next.y / this.camera.aspect, 1 / next.zoom, 1 / next.zoom / this.camera.aspect);
    else if (this.camera.view) this.camera.clearViewOffset();
    if (same) return;
    this.framing = next;
    if (this.ui) {
      this.ui.root.dataset.zoom = String(next.zoom);
      // "Whole scene" and the closer-view note only exist while the picture really is closer
      const shown = this.closeUp && next.zoom > 1;
      if (shown !== this.ui.closeUp) { this.ui.setCloseUp(shown); if (this.lastView) this.ui.update(this.state, this.lastView.A, this.lastView.B); }
    }
    this.sourceVersion++;
    this.dirty = true;

  }
  /** Closer view on or off (the Near / Intermediate / Far buttons turn it on; "Whole scene" and Reset turn it off). */
  setCloseUp(on, fromUI = false) {
    if (this.destroyed || this.mode !== 'full') return;
    const next = !!on;
    if (next === this.closeUp) return;
    if (!next) this.stopTour();
    this.closeUp = next;
    this.changed('closeUp', fromUI);
  }
  targetBox(pad = 1.5) {
    if (!this.scenes || !this.camera || !this.lastView) return null;
    const band = this.lastView.A.subject;
    // the object each distance looks at: phone, laptop lid, road-sign panel (scenes.js `targets`)
    const mesh = this.scenes.targets && this.scenes.targets[band];
    const size = mesh && mesh.geometry && mesh.geometry.parameters;
    if (!size || !size.width) return null;
    this.camera.updateMatrixWorld();
    mesh.updateWorldMatrix(true, false);
    const v = mesh.position.clone();
    const xs = [], ys = [];
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      v.set(sx * size.width / 2, sy * size.height / 2, 0).applyMatrix4(mesh.matrixWorld).project(this.camera);
      xs.push((v.x + 1) * 50); ys.push((1 - v.y) * 50);
    }
    const left = Math.max(1, Math.min(...xs) - pad), right = Math.min(99, Math.max(...xs) + pad);
    const top = Math.max(1, Math.min(...ys) - pad), bottom = Math.min(99, Math.max(...ys) + pad);
    return { left, top, width: Math.max(4, right - left), height: Math.max(4, bottom - top) };
  }
  /** Start a short cross-fade from the view on screen to the next one (display only; none with reduced motion). */
  fade() {
    if (this.reduced || this.reviewMode || !this.pipe || this.status !== 'ready') return;
    // nothing drawn since the last change: the running fade simply continues towards the newest view
    if (this.pipe.holdFrame()) this.fadeStart = performance.now();
  }
  changed(what, announce) {
    if (['lens', 'lensB', 'compare', 'distance', 'lighting', 'scenario', 'refraction', 'reset', 'closeUp'].includes(what) && !(what === 'lighting' && this.relighting)) this.fade();
    this.refreshUI();
    this.dirty = true;
    this.emit('change', { what, state: this.getState() });
    if (this.review) this.review.onViewChange();
    if (announce === 'tour') this.announceTour();
    else if (announce) this.announce(announce === 'debounce');
  }
  /** One short polite message per tour step ("Tour: Screen, 50 cm"); the step dwells for seconds, so it never floods. */
  announceTour() {
    if (!this.ui || !this.tour || this.tour.step < 0) return;
    this.clearTimer(this.announceTimer);
    const s = STRINGS[this.lang], key = PRESET_KEYS[this.tour.step];
    this.ui.announce(s.tourStep(s.presets[key], s.presetDist[key]));
  }
  announce(debounce) {
    this.clearTimer(this.announceTimer);
    const go = () => {
      if (!this.ui) return;
      const s = STRINGS[this.lang], st = this.state, v = this.lastView.A;
      const band = `${s.presets[v.subject]} · ${s.objects[v.subject]}`;
      const view = this.closeUp ? `${s.closeAnnounce(s.objects[v.subject])}. ` : '';
      this.ui.announce(view + s.announce(s.lenses[st.lens].name, formatDistance(this.lang, st.distanceM), band, s.lights[st.lighting], st.compare ? s.lenses[st.lensB].name : null));
    };
    if (debounce) this.announceTimer = this.timeout(go, 450); else go();
  }
  setLens(id, slot = 'A', fromUI = false) {
    if (this.destroyed || !isLensId(id)) return;
    const key = slot === 'B' ? 'lensB' : 'lens';
    if (key === 'lens') {
      if (id !== 'cataract') this.afterLens = id;
      if (TORIC_BASES.includes(baseLens(id))) this.toricWanted = isToric(id);
    }
    if (this.state[key] === id && !fromUI) return;
    this.state[key] = id;
    this.changed(key, true);
  }
  /**
   * "Before surgery (cataract)": the picture shows the eye before surgery instead of a lens (a comparison, never an
   * implanted lens). Off returns to the lens shown before, with the Toric switch as the visitor left it.
   */
  setBeforeSurgery(on, fromUI = false) {
    if (this.destroyed) return;
    if (!!on === (this.state.lens === 'cataract')) return;
    if (on) { this.state.lens = 'cataract'; this.changed('lens', true); return; }
    const back = this.afterLens && this.afterLens !== 'cataract' ? this.afterLens : 'monofocal';
    this.setLens(TORIC_BASES.includes(baseLens(back)) ? withToric(back, this.toricWanted) : back, 'A', fromUI);
  }
  /**
   * Toric correction on/off for the chosen design. A toric lens only matters with corneal astigmatism, so switching it
   * on in an eye set to "no astigmatism" sets the demonstration value (1.5 D) — the picture then shows what it corrects.
   */
  setToric(on, fromUI = false) {
    if (this.destroyed) return;
    // a design without a toric version (multifocal) and the before-surgery view keep their picture: nothing to correct
    if (!TORIC_BASES.includes(baseLens(this.state.lens))) return;
    this.toricWanted = !!on;
    const id = withToric(this.state.lens, !!on);
    if (on && this.state.refraction.cylD === 0) this.state.refraction = normalizeRefraction({ ...this.state.refraction, cylD: -1.5 });
    this.state.lens = id;
    this.afterLens = id;
    this.changed('lens', fromUI || true);
  }
  setCompare(on, lensB, fromUI = false) {
    if (this.destroyed) return;
    if (on) this.stopTour(); // no camera motion while two lenses are compared
    this.state.compare = !!on;
    if (isLensId(lensB)) this.state.lensB = lensB;
    this.changed('compare', fromUI || true);
  }
  setDistance(m, src) {
    if (this.destroyed) return;
    this.stopTour(); // the visitor takes over
    const d = clamp(Number(m), DISTANCES.sliderMin, DISTANCES.sliderMax, this.state.distanceM);
    if (Math.abs(d - this.state.distanceM) < 1e-9 && src !== 'preset') return;
    if (src === 'preset') this.closeUp = true; // choosing a distance looks at that object
    this.state.distanceM = d;
    this.changed('distance', src === 'slider' ? 'debounce' : true);
  }
  setLighting(l, fromUI = false) {
    if (this.destroyed || !LIGHTING_IDS.includes(l)) return;
    if (l === this.state.lighting && !fromUI) { if (this.relighting) this.settle(); return; } // set by code: the picture is right when the call returns
    const rebuild = l !== this.state.lighting;
    this.state.lighting = l;
    if (rebuild) { if (fromUI) this.relight(); else this.rebuildScenes(); }
    this.changed('lighting', true);
  }
  /** Everyday situation: one distance + one lighting level (see SCENARIOS). Unknown ids are ignored. */
  setScenario(id, fromUI = false, sliced = fromUI) {
    if (this.destroyed || !SCENARIO_IDS.includes(id)) return;
    this.stopTour();
    const sc = SCENARIOS[id];
    if (!fromUI && scenarioFor(this.state.distanceM, this.state.lighting) === id) { if (!sliced && this.relighting) this.settle(); return; }
    const rebuild = sc.lighting !== this.state.lighting;
    this.state.distanceM = sc.distanceM;
    this.state.lighting = sc.lighting;
    if (fromUI) this.closeUp = true;
    if (rebuild) { if (sliced) this.relight(); else this.rebuildScenes(); }
    this.changed('scenario', true);
  }
  /** Back to the starting view: monofocal, far, daylight, no comparison, no eye settings. */
  reset(fromUI = false) {
    if (this.destroyed) return;
    this.stopTour();
    const rebuild = this.state.lighting !== 'day';
    this.closeUp = false;
    Object.assign(this.state, { lens: 'monofocal', lensB: 'trifocal', compare: false, distanceM: DISTANCES.distance, lighting: 'day', refraction: normalizeRefraction(), split: 0.5 });
    this.toricWanted = false; this.afterLens = 'monofocal';
    // the scene clock starts again; playing or paused stays as the visitor left it (a pause is never undone, WCAG 2.2.2)
    Object.assign(this.clock, { t: 0, last: null });
    if (!fromUI && (rebuild || this.relighting)) this.rebuildScenes(); else { this.poseScene(); if (rebuild) this.relight(); }
    this.showMotion();
    this.changed('reset', fromUI);
  }
  setRefraction(r = {}, fromUI = false) {
    if (this.destroyed) return;
    this.state.refraction = normalizeRefraction({ ...this.state.refraction, ...r });
    this.changed('refraction', fromUI);
  }
  setSplit(x) {
    if (this.destroyed) return;
    this.state.split = clamp(Number(x), 0, 1, 0.5);
    this.ui.update(this.state, this.lastView.A, this.lastView.B);
    this.dirty = true;
    if (this.review) this.review.onViewChange();
  }

  // ---------- guided tour ----------
  /** 'toggle' (the button), 'start', 'pause', 'resume', 'stop', 'skip' (end the current step now — tests). */
  tourAction(action = 'toggle') {
    if (this.destroyed || this.mode !== 'full' || this.status !== 'ready') return;
    const st = this.tour ? this.tour.status : 'idle';
    if (action === 'toggle') action = st === 'playing' ? 'pause' : st === 'paused' ? 'resume' : 'start';
    if (action === 'start') { this.tour = { status: 'playing', step: -1, t: 0 }; this.tourNext(); }
    else if (action === 'pause' && st === 'playing') this.setTourStatus('paused');
    else if (action === 'resume' && st === 'paused') { this.tourLast = null; this.setTourStatus('playing'); }
    else if (action === 'stop') this.stopTour();
    else if (action === 'skip' && (st === 'playing' || st === 'paused')) this.tourNext();
  }
  setTourStatus(status) {
    if (!this.tour) this.tour = { status, step: -1, t: 0 };
    this.tour.status = status;
    if (this.ui) this.ui.setTour(status);
    this.emit('change', { what: 'tour', state: this.getState() });
  }
  /** End the tour where it is (the visitor took over); the button offers a new tour. */
  stopTour() {
    if (!this.tour) return;
    const wasGliding = !!this.glide;
    this.glide = null;
    this.tour = null;
    if (this.ui) { this.ui.setTour('idle'); this.ui.setGuide(null); }
    if (wasGliding) this.applyFraming();
  }
  tourNext() {
    const step = this.tour.step + 1;
    if (step >= PRESET_KEYS.length) {
      if (this.glide) { this.glide = null; this.applyFraming(); }
      if (this.ui) this.ui.setGuide(null);
      this.setTourStatus('done');
      return;
    }
    this.tour.step = step; this.tour.t = 0;
    const from = { ...this.framing };
    const comparing = this.state.compare;
    this.glide = !this.reduced && !comparing ? { from, now: { ...from }, to: null } : null;
    this.closeUp = !comparing;
    this.state.distanceM = PRESET_DISTANCES[PRESET_KEYS[step]];
    if (this.ui) this.ui.setGuide(PRESET_KEYS[step]); // one short line per step heads the caption
    this.changed('distance', 'tour');
    if (this.glide) this.glide.to = { ...this.framingTarget };
    this.setTourStatus(this.tour.status === 'paused' ? 'paused' : 'playing');
  }
  tickTour(now) {
    const dt = this.tourLast == null ? 0 : Math.min(100, Math.max(0, now - this.tourLast));
    this.tourLast = now;
    const T = this.tour;
    T.t += dt;
    const glideMs = this.reduced ? 0 : TOUR.glideMs;
    if (this.glide && this.glide.to) {
      const k = Math.min(1, T.t / glideMs);
      const e = k * k * (3 - 2 * k);
      const { from, to } = this.glide;
      const z = Math.exp(Math.log(from.zoom) + (Math.log(to.zoom) - Math.log(from.zoom)) * e);
      this.glide.now = { zoom: z, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
      if (k >= 1) this.glide = null;
      this.applyFraming();
      if (this.ui) this.ui.setTarget(this.targetBox(), true);
    }
    if (T.t >= glideMs + (this.reduced ? TOUR.reducedDwellMs : TOUR.dwellMs)) this.tourNext();
  }

  // ---------- ambient scene motion ----------
  /** Advance the scene clock with a drawn frame, at the motion frame rate; a device that cannot keep up slows it down. */
  tickMotion(now) {
    const c = this.clock;
    if (this.status !== 'ready' || !this.scenes) return;
    if (c.last == null) { c.last = now; return; }
    const elapsed = now - c.last;
    if (elapsed < 1000 / c.fps - 4) return;
    c.last = now;
    // one or two long hitches (a tab switch, a garbage collection) are not a slow device: they are left out, and the
    // window's median, not its mean, decides
    if (elapsed <= MOTION_HITCH_MS) {
      c.slow.push(elapsed);
      if (c.slow.length > MOTION_WINDOW) c.slow.shift();
    }
    if (c.slow.length === MOTION_WINDOW && medianOf(c.slow, this.slowScratch || (this.slowScratch = [])) > MOTION_SLOW_MS + 1000 / c.fps) {
      c.slow.length = 0;
      if (c.fps > 12) c.fps = c.fps > 20 ? 20 : 12;
      else {
        c.playing = false; c.reason = 'slow'; this.showMotion();
        if (this.ui) this.ui.announce(STRINGS[this.lang].motion.slowNote);
        this.emit('change', { what: 'motion', state: this.getState() });
        return;
      }
    }
    c.t += Math.min(elapsed / 1000, MAX_STEP_S);
    this.poseScene();
  }
  /** Pose the scenes at the clock's time and mark the layers that look different. */
  poseScene() {
    if (!this.scenes || !this.scenes.animate) return;
    const moved = this.scenes.animate(this.clock.t);
    if (moved.distance) { this.layerVersions.distance++; this.dirty = true; }
    if (moved.intermediate) { this.layerVersions.intermediate++; this.dirty = true; }
    if (moved.near) { this.layerVersions.near++; this.dirty = true; }
  }
  /** 'play', 'pause', 'toggle' (the button) or 'reset' (back to the start of the scene clock, playing state kept). */
  motionAction(action = 'toggle', fromUI = false) {
    if (this.destroyed || this.status === 'fallback') return;
    const c = this.clock;
    if (action === 'toggle') action = c.playing ? 'pause' : 'play';
    if (action === 'play') { c.playing = true; c.reason = null; c.last = null; c.slow = []; }
    else if (action === 'pause') { c.playing = false; c.reason = fromUI ? 'visitor' : null; }
    else if (action === 'reset') { c.t = 0; this.poseScene(); }
    else return;
    this.showMotion();
    if (fromUI && this.ui) this.ui.announce(STRINGS[this.lang].motion[c.playing ? 'playingNote' : 'pausedNote']);
    this.emit('change', { what: 'motion', state: this.getState() });
  }
  /** Pose the scene at time t (seconds) — tests and evidence; the playing state is kept. */
  setSceneTime(t) {
    if (this.destroyed) return;
    const v = Number(t);
    if (!Number.isFinite(v) || v < 0) return;
    this.clock.t = v;
    this.clock.last = null;
    this.poseScene();
    this.dirty = true;
  }
  showMotion() {
    if (!this.ui) return;
    this.ui.root.dataset.motion = this.clock.playing ? 'playing' : 'paused';
    this.ui.setMotion(this.clock.playing ? 'playing' : 'paused');
  }

  // ---------- i18n / theme ----------
  setLang(lang) {
    if (this.destroyed) return;
    const l = lang === 'en' ? 'en' : 'ar';
    if (l === this.lang) return;
    this.lang = l;
    this.ui.setLang(l, this.state);
    this.ui.root.dataset.reducedMotion = this.reduced ? 'true' : 'false';
    this.showMotion();
    this.observeBench();
    this.ui.measureBench();
    if (this.status === 'fallback') this.ui.showFallback(true);
    this.refreshUI();
    this.rebuildScenes(); // canvas text (road sign, screens) is localised
    if (this.review) this.review.refresh();
    this.emit('langchange', { lang: l });
  }
  setTheme(theme) {
    if (this.destroyed) return;
    this.theme = theme === 'dark' ? 'dark' : 'light';
    this.ui.setTheme(this.theme);
    if (this.review) this.review.setTheme(this.theme);
    this.emit('themechange', { theme: this.theme });
  }

  // ---------- WebGL context loss ----------
  onContextLost(e) {
    e.preventDefault();
    if (this.status !== 'ready') return;
    this.stopLoop();
    this.status = 'error';
    this.ui.showNote('restoring');
    this.emit('error', { type: 'context-lost' });
    this.lossTimer = this.timeout(() => { if (this.status === 'error') this.enterFallback('context-not-restored', true); }, this.restoreTimeoutMs);
  }
  onContextRestored() {
    if (this.status !== 'error' || !this.pipe) return;
    this.clearTimer(this.lossTimer);
    // three.js re-creates its GL state lazily. The environment map was rendered on the GPU (lost with the context), so
    // the scenes are rebuilt (canvas pictures are cached, this is quick); every layer and shadow map is drawn again.
    this.pipe.invalidateSources();
    this.dropTextureCache(); // the environment maps lived on the lost context
    this.rebuildScenes();
    this.sourceVersion++;
    this.status = 'ready';
    this.ui.showNote(null);
    this.ui.announce(STRINGS[this.lang].restored);
    this.dirty = true;
    this.resize(true);
    this.startLoop();
    this.emit('restored');
  }

  getState() {
    const v = this.lastView || this.views();
    const sum = (view) => view && {
      lens: view.lens,
      subject: view.subject,
      pupilMm: view.pupilMm,
      haloIndex: view.halo.haloIndex,
      contrastIndex: view.contrast.contrastIndex,
      layers: Object.fromEntries(Object.entries(view.layers).map(([k, l]) => [k, { distanceM: l.distanceM, defocusD: l.defocusD, blurArcmin: l.blurArcmin, sharpness: l.sharpness }])),
    };
    return {
      state: this.status,
      lens: this.state.lens,
      lensB: this.state.lensB,
      compare: this.state.compare,
      split: this.state.split,
      distanceM: this.state.distanceM,
      subject: v.A.subject,
      lighting: this.state.lighting,
      scenario: scenarioFor(this.state.distanceM, this.state.lighting),
      ui: this.mode,
      expanded: !!(this.ui && this.ui.expanded),
      closeUp: this.closeUp,
      frame: { ...this.framing },
      tour: { status: this.tour ? this.tour.status : 'idle', step: this.tour ? this.tour.step : -1, preset: this.tour && this.tour.step >= 0 ? PRESET_KEYS[this.tour.step] : null, gliding: !!this.glide },
      // Lens Lab V4: the chosen design and the Toric switch, and one object for every control's state (what the
      // buttons show: aria-pressed / aria-expanded / their labels)
      design: this.state.lens === 'cataract' ? null : baseLens(this.state.lens),
      toric: isToric(this.state.lens),
      toricAvailable: TORIC_BASES.includes(baseLens(this.state.lens)),
      beforeSurgery: this.state.lens === 'cataract',
      controls: {
        motion: this.clock.playing ? 'playing' : 'paused',
        tour: this.tour ? this.tour.status : 'idle',
        compare: this.state.compare,
        beforeSurgery: this.state.lens === 'cataract',
        toric: isToric(this.state.lens),
        toricWanted: this.toricWanted,
        expanded: !!(this.ui && this.ui.expanded),
        more: !!(this.ui && this.ui.more),
      },
      motion: { status: this.clock.playing ? 'playing' : 'paused', t: Math.round(this.clock.t * 1000) / 1000, fps: this.clock.fps, reason: this.clock.reason },
      pupilMm: v.A.pupilMm,
      refraction: { ...this.state.refraction },
      lang: this.lang,
      theme: this.theme,
      reducedMotion: this.reduced,
      webgl: !!this.pipe,
      fallbackReason: this.fallbackReason || null,
      review: this.reviewMode,
      quality: this.pipe ? { level: this.quality, ...QUALITY[this.quality], internal: this.pipe.size, halfFloat: this.pipe.halfFloat } : null,
      frames: this.frames,
      reblurs: this.reblurs,
      optics: { A: sum(v.A), B: sum(v.B) },
    };
  }

  exposeDebug() {
    const self = this;
    window.__visionSim = {
      controller: this.controller,
      counters,
      get renderer() { return self.pipe && self.pipe.renderer; },
      get frames() { return self.frames; },
      blurKeys: () => (self.pipe ? self.pipe.blurKeys() : null),
      get lastBlurred() { return self.lastBlurred || []; },
      renderNow() { if (self.relighting) self.settle(); self.dirty = true; return self.renderNow(); },
      get relighting() { return !!self.relighting; },
      screenshot: () => self.screenshot(),
      get review() { return self.review ? self.review.data : null; },
      get reviewPanel() { return self.review || null; },
      // Render now and summarise the frame buffer (proves the canvas is not blank).
      sample(region) {
        if (!self.pipe) return null;
        self.settle(); // measure the finished view, not a frame of a cross-fade
        self.dirty = true; self.renderNow();
        const gl = self.pipe.renderer.getContext();
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const r = region || { x: 0, y: 0, w: 1, h: 1 };
        const x0 = Math.floor(r.x * w), y0 = Math.floor(r.y * h), ww = Math.max(1, Math.floor(r.w * w)), hh = Math.max(1, Math.floor(r.h * h));
        const px = new Uint8Array(ww * hh * 4);
        gl.readPixels(x0, y0, ww, hh, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const colors = new Set();
        let sum = 0, sum2 = 0, n = 0, edge = 0;
        for (let i = 0; i < px.length; i += 4) {
          const l = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
          sum += l; sum2 += l * l; n++;
          colors.add(((px[i] >> 3) << 10) | ((px[i + 1] >> 3) << 5) | (px[i + 2] >> 3));
          if (i >= 4 && (i / 4) % ww !== 0) edge += Math.abs(l - (0.2126 * px[i - 4] + 0.7152 * px[i - 3] + 0.0722 * px[i - 2]));
        }
        const mean = sum / n;
        return { width: w, height: h, uniqueColors: colors.size, mean, std: Math.sqrt(Math.max(0, sum2 / n - mean * mean)), edgeEnergy: edge / n };
      },
      info() { return self.pipe ? { calls: self.pipe.renderer.info.render.calls, geometries: self.pipe.renderer.info.memory.geometries, textures: self.pipe.renderer.info.memory.textures, renderTargets: self.pipe.renderTargets } : null; },
    };
  }
}
