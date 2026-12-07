// Shared simulation engine for the procedure simulators. One engine, one WebGL context per open viewer; each
// procedure is a declarative definition (procedures/*.js) that builds its scene from the shared anatomical library and
// maps (stage, local progress, variant, options, toggles) → scene state with a pure apply() function. Because the
// scene is a function of the timeline position, pause freezes it exactly, seek rebuilds any moment, and reset is
// seek(0) plus default settings.
//
// Reused from the cataract simulator: renderer/lighting/environment and precompilation (scene.js), timeline,
// playback state machine and adaptive quality + visibility tracking (perf.js).
import * as THREE from 'three';
import { createScene, hasWebGL, maxDpr, precompileScene } from '../../cataract-sim/scene.js';
import { createTimeline } from '../../cataract-sim/timeline.js';
import { createStateMachine } from '../../cataract-sim/state.js';
import { createAdaptiveQuality, observeVisibility } from '../../cataract-sim/perf.js';
import * as lib from '../anatomy/build.js';
import * as geo from '../anatomy/geometry.js';
import { createMaterials, disposeMaterials } from '../anatomy/materials.js';
import { CATALOGUE } from '../anatomy/instruments.js';
import { createPreview } from './preview.js';
import { createOrbit } from './orbit.js';
import { createShell } from '../ui/shell.js';
import { contentHash } from '../../sim-review/core.js';

export const ENGINE_VERSION = 'ssim-engine-2026.12-r2';
/** True on devices that report 2 GB of memory or less (Chrome / Android; other browsers report nothing). */
export const lowMemory = () => typeof navigator !== 'undefined' && Number.isFinite(navigator.deviceMemory) && navigator.deviceMemory <= 2;

export const counters = { mounts: 0, destroys: 0, live: 0, renderers: 0, listeners: 0 };

const pick = (v, lang) => (v && typeof v === 'object' ? (v[lang] ?? v.en) : v);

/** Metadata a reviewer needs for one procedure model (also exported to the review queue document). */
export function reviewMetadata(def, variant) {
  const stages = def.stages(variant).map((s) => ({ id: s.id, title: s.title, text: s.text }));
  return {
    modelId: def.modelId, version: def.version, libraryVersion: geo.LIBRARY_VERSION, engineVersion: ENGINE_VERSION,
    procedure: def.slug, variant: variant || null,
    objectives: def.objectives || [], stages, sources: def.sources || [], simplifications: def.simplifications || [],
    engineeringStatus: 'verified-by-automated-tests', visualQa: 'internal', clinicalStatus: 'pending',
    contentHash: contentHash('ssim', { id: def.modelId, v: def.version, variant, stages })
  };
}

export async function mountEngine(host, def, opts = {}) {
  counters.mounts++; counters.live++;
  const offs = [];
  const track = (el, type, fn, o) => { el.addEventListener(type, fn, o); counters.listeners++; return () => { el.removeEventListener(type, fn, o); counters.listeners--; }; };
  const reduced = () => opts.reducedMotion ?? (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const listeners = {};
  const emit = (type, data) => (listeners[type] || []).forEach((fn) => { try { fn(data); } catch (e) { console.warn(e); } });

  const S = {
    lang: opts.lang === 'en' ? 'en' : 'ar', theme: opts.theme === 'dark' ? 'dark' : 'light',
    variant: def.variants ? (def.variants.find((v) => v.id === opts.variant) || def.variants[0]).id : null,
    options: Object.fromEntries((def.options || []).map((o) => [o.id, o.default ?? o.choices[0].id])),
    toggles: Object.fromEntries((def.toggles || []).map((t) => [t.id, t.default !== false])),
    section: false, labels: false, explore: false, compare: null, expanded: false, playing: false, quality: 'auto',
    index: -1, destroyed: false, cam: null
  };
  // the part of the canvas left free by the overlaid controls (CSS px); cameras frame their subject inside it
  let safe = { w: 1, h: 1, safe: { l: 0, r: 0, t: 0, b: 0 } };
  let stages = def.stages(S.variant);
  let tl = createTimeline(stages.map((s) => s.duration));
  const sm = createStateMachine({ debug: !!opts.debug, onChange: (st) => { shell && shell.update(view()); emit('state', st); } });

  let shell = null, ctx = null, orbit = null, model = null, quality = null, unobserve = null, ro = null;
  let raf = 0, last = 0, dirty = true, visible = true;
  const v3 = new THREE.Vector3();

  // instruments named for a stage (def.tools[variant or '*'][stageId]) and for the whole technique, in stage order
  const toolsOf = (i) => { const t = def.tools ? (def.tools[S.variant] || def.tools['*'] || {}) : {}; const st = stages[Math.max(0, i)]; return st ? (t[st.id] || []).filter((id) => CATALOGUE[id]) : []; };
  const allTools = () => { const out = []; stages.forEach((_, i) => toolsOf(i).forEach((id) => { if (!out.includes(id)) out.push(id); })); return out; };
  // the main scene's last frame stats (one object, updated in place; null until the first frame after a (re)start)
  let mainInfo = null, previewFrames = 0;
  const snapInfo = () => { const i = ctx.renderer.info; if (!mainInfo) mainInfo = { render: { calls: 0, triangles: 0 } }; mainInfo.render.calls = i.render.calls; mainInfo.render.triangles = i.render.triangles; };
  const drawnTool = (o) => { for (let n = o; n; n = n.parent) if (!n.visible) return false; return true; };
  const view = () => ({
    tools: toolsOf(Math.max(0, S.index)), allTools: allTools(), catalogue: CATALOGUE,
    lang: S.lang, theme: S.theme, state: sm.state, playing: S.playing, index: Math.max(0, S.index), stages, progress: tl.progress,
    variant: S.variant, options: S.options, toggles: S.toggles, section: S.section, labels: S.labels, explore: S.explore, expanded: S.expanded, compare: S.compare,
    compareOn: !!def.compare && (!def.compare.variants || def.compare.variants.includes(S.variant)),
    extra: def.extra ? def.extra({ variant: S.variant, options: S.options, index: Math.max(0, S.index), stage: stages[Math.max(0, S.index)] }) : null
  });

  // ---------- UI shell (built first: it is also the non-3D alternative and the WebGL fallback) ----------
  shell = createShell(host, { def, lang: S.lang, theme: S.theme, track, action: (type, v) => act(type, v) });
  sm.to('loading');
  shell.update(view());

  const fallback = (reason) => {
    S.index = 0;
    sm.to('fallback');
    shell.showFallback(reason);
    shell.update(view());
  };

  if (opts.forceFallback || !hasWebGL()) {
    fallback('webgl');
  } else {
    try {
      const canvas = document.createElement('canvas');
      canvas.tabIndex = 0;
      canvas.setAttribute('role', 'img');
      shell.canvasHost.appendChild(canvas);
      ctx = createScene({ canvas, debug: !!opts.debug, theme: S.theme });
      // Low-memory phones (navigator.deviceMemory <= 2 GB): start at pixel ratio 1. On the 2 GB Android profile the
      // pixel-ratio-2 drawing buffer, reallocated on rotation, made Chrome restart the tab (BUG-SIM-04).
      if (lowMemory()) ctx.renderer.setPixelRatio(1);
      counters.renderers++;
      const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e4);
      const mats = createMaterials(clipPlane);
      model = def.build({ THREE, lib, geo, mats, scene: ctx.scene });
      model.mats = mats; model.clipPlane = clipPlane;
      ctx.scene.add(model.root);
      orbit = createOrbit(ctx.camera, canvas, { reducedMotion: reduced, track, onChange: () => invalidate(), view: () => safe });
      quality = createAdaptiveQuality({ initialDpr: lowMemory() ? 1 : maxDpr(), onChange: (dpr) => { ctx.renderer.setPixelRatio(dpr); resize(); } });
      unobserve = observeVisibility(shell.viewport, (v) => { visible = v; if (v) invalidate(); }, {
        observer: () => {}, listen: (el, type, fn) => track(el, type, fn)
      });
      if ('ResizeObserver' in window) {
        ro = new ResizeObserver(() => resize());
        ro.observe(shell.viewport);
        // the overlaid controls change size on their own too (stage chip text, language, web fonts arriving late):
        // any change re-measures the free area the cameras frame into
        for (const sel of ['.ssim-viewtools', '.ssim-chip', '.ssim-details', '.ssim-hint']) { const el = shell.viewport.querySelector(sel); if (el) ro.observe(el); }
      }
      offs.push(track(canvas, 'webglcontextlost', (e) => { e.preventDefault(); sm.to('error'); shell.setNotice('lost'); }));
      offs.push(track(canvas, 'webglcontextrestored', () => { mainInfo = null; shell.setNotice(null); sm.to(S.playing ? 'playing' : 'paused'); invalidate(); }));
      resize();
      enterStage(0, true);
      applyTime();
      // compile shaders before the first visible frame (the loading overlay is still up), then show the scene
      await precompileScene(ctx.renderer, ctx.scene, ctx.camera, { alive: () => !S.destroyed });
      if (S.destroyed) return controller();
      sm.to('ready');
      shell.setLoading(false);
      invalidate();
      // instruments and other parts first shown in later stages: their shaders are built in the background now, so a
      // stage that brings an instrument in never stalls on a shader compile (the cataract simulator does the same)
      setTimeout(() => { if (!S.destroyed && ctx) precompileScene(ctx.renderer, ctx.scene, ctx.camera, { hidden: true, alive: () => !S.destroyed && !!ctx }).then(() => invalidate()).catch(() => {}); }, 60);
      if (opts.autoplay) play();
    } catch (err) {
      console.warn('[surgical-sim] 3D view unavailable', err);
      teardown3D();
      fallback('error');
    }
  }

  // ---------- rendering ----------
  function resize() {
    if (!ctx) return;
    const w = Math.max(1, shell.canvasHost.clientWidth), h = Math.max(1, shell.canvasHost.clientHeight);
    ctx.renderer.setSize(w, h, false);
    ctx.camera.aspect = w / h;
    applySafe();
  }
  /**
   * Re-measure the free area (after a resize, and after a stage or language change: the stage chip's text, and so its
   * size, changes) and shift the projection centre to its middle so a stage's target is not under the controls.
   * The free area depends only on the overlaid controls (never on the camera), and enterStage() re-measures it before
   * any stage camera move, so the shift is always set at once. (A transition of the shift for camera moves that changed
   * the free area — a former band / column layout — could no longer trigger and was removed on 2026-12-03.)
   */
  function applySafe() {
    if (!ctx) return;
    const w = Math.max(1, shell.canvasHost.clientWidth), h = Math.max(1, shell.canvasHost.clientHeight);
    const next = measureSafe(w, h);
    const same = safe.w === next.w && safe.h === next.h && ['l', 'r', 't', 'b'].every((k) => Math.abs(safe.safe[k] - next.safe[k]) < 0.5);
    safe = { w: next.w, h: next.h, safe: next.safe };
    const cx = (safe.safe.l + w - safe.safe.r) / 2, cy = (safe.safe.t + h - safe.safe.b) / 2;
    const goal = [w / 2 - cx, h / 2 - cy];
    setOffset(goal[0], goal[1], w, h);
    if (orbit && !same) orbit.refit();
    invalidate();
  }
  /** Shift the projection centre (CSS px) so the middle of the free area is the optical centre. */
  function setOffset(x, y, w, h) {
    ctx.camera.setViewOffset(w, h, x, y, w, h);
    ctx.camera.updateProjectionMatrix();
  }
  /** Insets (CSS px) of the canvas covered by the view tools (inline end), the stage chip and details button (top) and the hint (bottom). */
  function measureSafe(w, h) {
    const box = shell.canvasHost.getBoundingClientRect();
    const q = (sel) => { const el = shell.viewport.querySelector(sel); if (!el || el.hidden) return null; const r = el.getBoundingClientRect(); return r.width && r.height ? r : null; };
    const out = { l: 8, r: 8, t: 8, b: 8 };
    const tools = q('.ssim-viewtools');
    if (tools) {
      if (tools.left - box.left > w / 2) out.r = Math.max(out.r, box.right - tools.left + 6);
      else out.l = Math.max(out.l, tools.right - box.left + 6);
    }
    // stage chip + "Show details" sit in the top start corner and give up a top band. Its height does not depend on
    // the stage title (one line, cut with an ellipsis), so a camera frames the same way in every stage. (A side column
    // was tried for phones held sideways: with the two-column tool rail it left too little width.)
    let cb = null;
    for (const sel of ['.ssim-chip', '.ssim-details']) {
      const r = q(sel);
      if (r && r.bottom - box.top < h / 2) cb = cb ? Math.max(cb, r.bottom) : r.bottom;
    }
    if (cb) out.t = Math.max(out.t, cb - box.top + 4);
    const hint = q('.ssim-hint');
    if (hint && hint.top - box.top > h / 2) out.b = Math.max(out.b, box.bottom - hint.top + 2);
    return { w, h, safe: out };
  }
  function invalidate() { dirty = true; schedule(); }
  function schedule() { if (!raf && !S.destroyed && ctx) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    let busy = false;
    if (S.playing && sm.state !== 'error') {
      const done = tl.advance(dt);
      applyTime();
      busy = true;
      if (done) { S.playing = false; sm.to('completed'); shell.update(view()); emit('complete'); }
      shell.setProgress(tl.progress);
    }
    if (orbit.tick(dt)) busy = true;
    if (dirty || busy) {
      if (visible) {
        ctx.renderer.render(ctx.scene, ctx.camera); snapInfo();
        placeLabels();
        if (S.playing && S.quality === 'auto') quality.tick(now);
      }
      dirty = !visible;
    }
    if ((busy || dirty) && visible) schedule(); else last = 0;
  }

  // ---------- stages and scene state ----------
  /** Move to a named camera preset (the stage camera, a visitor-chosen view, the Before/After view). */
  function goToCamera(key, instant = false) {
    const preset = def.cameras[key];
    if (!orbit || !preset) return;
    S.cam = key;
    applySafe();
    orbit.goTo(preset, instant);
    schedule();
  }
  function stageCamera(i = Math.max(0, S.index)) { return def.cameras[stages[i].camera] ? stages[i].camera : Object.keys(def.cameras)[0]; }
  function enterStage(i, instant = false) {
    S.index = i;
    const st = stages[i];
    if (st.section !== undefined) setSection(!!st.section, false);
    shell.update(view());
    applySafe();
    if (st.camera && def.cameras[st.camera]) goToCamera(st.camera, instant);
    emit('stage', { index: i, id: st.id });
  }
  function applyTime() {
    const loc = tl.locate();
    if (loc.index !== S.index) enterStage(loc.index);
    if (!model) return;
    const st = stages[loc.index];
    model.apply({ stage: st, index: loc.index, p: loc.p, variant: S.variant, options: S.options, toggles: S.toggles, section: S.section, lang: S.lang });
    for (const t of def.toggles || []) if (!S.toggles[t.id]) for (const part of t.parts || []) if (model.parts[part]) model.parts[part].visible = false;
    invalidate();
  }
  function setSection(on, apply = true) {
    S.section = !!on;
    if (model) {
      // the cut faces lie exactly on x = 0: the plane sits 3 µm beyond them, or rounding clips random pixels away
      model.clipPlane.constant = S.section ? 0.003 : 1e4;
      model.root.traverse((o) => { if (o.name === 'caps') o.visible = S.section; });
      if (apply) applyTime();
    }
    shell.update(view());
  }

  // ---------- labels ----------
  function placeLabels() {
    const items = model && model.labels ? model.labels : [];
    const els = shell.labelEls(items, S.lang);
    // names never ride along a camera move: they are placed once the view has settled (nothing pops in mid-flight)
    const flying = !!(orbit && orbit.moving);
    const w = shell.canvasHost.clientWidth, h = shell.canvasHost.clientHeight;
    items.forEach((l, k) => {
      const el = els[k];
      const part = l.part ? model.parts[l.part] : null;
      let partVisible = true;
      for (let o = part; o; o = o.parent) if (!o.visible) { partVisible = false; break; }
      const show = S.labels && !flying && partVisible && (!l.inner || S.section) && (!l.when || l.when({ stage: stages[S.index], index: S.index, variant: S.variant, section: S.section, options: S.options }));
      if (!show) { el.hidden = true; return; }
      v3.set(l.at[0], l.at[1], l.at[2]);
      if (model.root) v3.applyMatrix4(model.root.matrixWorld);
      v3.project(ctx.camera);
      if (v3.z > 1 || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.05) { el.hidden = true; return; }
      el.hidden = false;
      el.style.transform = `translate(${((v3.x + 1) / 2) * w}px, ${((1 - v3.y) / 2) * h}px)`;
    });
  }

  // ---------- playback ----------
  /**
   * Before / After: the first moment of the first stage vs the last moment of the last stage, both from the first
   * stage's camera, playback paused. Any other navigation leaves the comparison.
   */
  function compareOn() { return !!def.compare && (!def.compare.variants || def.compare.variants.includes(S.variant)); }
  function compare(which) {
    if (!compareOn() || !['before', 'after'].includes(which) || sm.state === 'fallback') return;
    S.playing = false;
    if (['playing', 'completed'].includes(sm.state)) sm.to('paused');
    tl.seek(which === 'before' ? 0 : 0.9999);
    applyTime(); shell.setProgress(tl.progress);
    // both moments are shown the same way: one camera and one cross-section state (the comparison's own, or the first
    // stage's), so the only difference on screen is what the treatment changed
    const cut = def.compare.section !== undefined ? def.compare.section : stages[0].section;
    if (cut !== undefined) setSection(!!cut);
    goToCamera(def.compare.camera && def.cameras[def.compare.camera] ? def.compare.camera : stageCamera(0), reduced());
    S.compare = which;
    shell.update(view()); schedule();
  }
  function play() {
    if (!['ready', 'paused', 'completed', 'playing', 'fallback'].includes(sm.state) || sm.state === 'fallback') return;
    if (tl.progress >= 1) { tl.set(0); applyTime(); }
    S.compare = null;
    S.playing = true; sm.to('playing'); shell.update(view()); schedule();
  }
  function pause() {
    if (!S.playing) return;
    S.playing = false; sm.to('paused'); shell.update(view());
  }
  function seek(t01) {
    S.compare = null;
    tl.seek(Math.max(0, Math.min(1, Number(t01) || 0)));
    if (sm.state === 'fallback') { S.index = tl.locate().index; shell.update(view()); return; }
    applyTime(); shell.setProgress(tl.progress);
    // a seek always ends on the camera of the stage it lands in, whatever the view was before (deterministic)
    if (!S.playing) goToCamera(stageCamera());
    if (!S.playing && sm.state === 'completed' && tl.progress < 1) { sm.to('paused'); shell.update(view()); }
  }
  function setStage(idOrIndex) {
    const i = typeof idOrIndex === 'number' ? idOrIndex : stages.findIndex((s) => s.id === idOrIndex);
    if (i < 0 || i >= stages.length) return;
    S.compare = null;
    // a stage shows its end state when chosen directly (the explanation matches what is on screen)
    const [a, b] = tl.stageRange(i);
    tl.seek(S.playing ? a : a + (b - a) * 0.999);
    if (sm.state === 'fallback') { S.index = i; shell.update(view()); emit('stage', { index: i, id: stages[i].id }); return; }
    if (i === S.index) enterStage(i);
    applyTime(); shell.setProgress(tl.progress);
    if (S.cam !== stageCamera(i) || (orbit && orbit.userMoved)) goToCamera(stageCamera(i));
    if (sm.state === 'completed') { sm.to('paused'); shell.update(view()); }
  }
  function setVariant(id) {
    if (!def.variants || !def.variants.some((v) => v.id === id) || id === S.variant) return;
    const wasPlaying = S.playing;
    S.playing = false;
    S.variant = id;
    S.compare = null;
    stages = def.stages(id);
    tl = createTimeline(stages.map((s) => s.duration));
    S.index = -1;
    if (sm.state !== 'fallback') { if (['playing', 'completed'].includes(sm.state)) sm.to('paused'); applyTime(); } else { S.index = 0; shell.update(view()); }
    shell.setProgress(0);
    emit('variant', id);
    if (wasPlaying) play();
  }
  function reset() {
    S.playing = false;
    S.options = Object.fromEntries((def.options || []).map((o) => [o.id, o.default ?? o.choices[0].id]));
    S.toggles = Object.fromEntries((def.toggles || []).map((t) => [t.id, t.default !== false]));
    tl.set(0);
    if (sm.state === 'fallback') { S.index = 0; shell.update(view()); return; }
    if (['playing', 'completed'].includes(sm.state)) sm.to('paused');
    S.index = -1;
    setSection(false, false);
    applyTime();
    goToCamera(stageCamera(0), true);
    shell.setProgress(0); shell.update(view());
  }

  function act(type, v) {
    switch (type) {
      case 'play': return S.playing ? pause() : play();
      case 'pause': return pause();
      case 'prev': return setStage(Math.max(0, S.index - 1));
      case 'next': return setStage(Math.min(stages.length - 1, S.index + 1));
      case 'stage': return setStage(v);
      case 'seek': return seek(v);
      case 'variant': return setVariant(v);
      case 'option': S.options = { ...S.options, [v[0]]: v[1] }; applyTime(); return shell.update(view());
      case 'toggle': S.toggles = { ...S.toggles, [v[0]]: !!v[1] }; applyTime(); return shell.update(view());
      case 'camera': goToCamera(v); return undefined;
      case 'section': return setSection(v);
      case 'labels': S.labels = !!v; invalidate(); return shell.update(view());
      case 'explore': S.explore = !!v; if (orbit) orbit.setExplore(S.explore); return shell.update(view());
      case 'expand': S.expanded = !!v; shell.update(view()); return setTimeout(resize, 30);
      case 'zoomIn': return orbit && orbit.zoom(0.85);
      case 'zoomOut': return orbit && orbit.zoom(1.18);
      case 'resetView': return goToCamera(stageCamera());
      case 'reset': S.compare = null; return reset();
      case 'compare': return compare(v);
      case 'close': emit('close'); return undefined;
      case 'inspector': return inspector(v || {});
      default: return undefined;
    }
  }

  // ---------- instrument inspector (3D preview through the viewer's own renderer: no second WebGL context) ----------
  let preview = null;
  function inspector(v) {
    if (v.op === 'open') { pause(); if (ctx && model && v.canvas) { preview = preview || createPreview({ THREE, ctx, mats: model.mats, reducedMotion: reduced, restore: () => { if (ctx) { ctx.renderer.render(ctx.scene, ctx.camera); snapInfo(); } }, onRender: () => { previewFrames++; } }); preview.attach(v.canvas); } return undefined; }
    if (!preview) return undefined;
    if (v.op === 'show') preview.show(v.id);
    else if (v.op === 'rotate') preview.rotate(v.dx || 0, v.dy || 0);
    else if (v.op === 'zoom') preview.zoom(v.k || 1);
    else if (v.op === 'close') { preview.dispose(); preview = null; invalidate(); }
    return undefined;
  }

  function teardown3D() {
    if (preview) { preview.dispose(); preview = null; }
    mainInfo = null;
    if (raf) cancelAnimationFrame(raf); raf = 0;
    if (ro) { ro.disconnect(); ro = null; }
    if (unobserve) { unobserve(); unobserve = null; }
    if (orbit) { orbit.dispose(); orbit = null; }
    if (model) { try { model.dispose && model.dispose(); } catch { /* ignore */ } if (model.mats) disposeMaterials(model.mats); model = null; }
    if (ctx) {
      const canvas = ctx.renderer.domElement;
      ctx.dispose();
      try { ctx.renderer.forceContextLoss(); } catch { /* ignore */ }
      canvas.remove();
      ctx = null; counters.renderers--;
    }
  }

  function controller() {
    return {
      mount: undefined,
      play, pause, resume: play, seek, setStage, reset, setVariant,
      nextStage: () => act('next'), previousStage: () => act('prev'),
      setLang(l) { S.lang = l === 'en' ? 'en' : 'ar'; shell.setLang(S.lang); shell.update(view()); applySafe(); invalidate(); },
      setLanguage(l) { this.setLang(l); },
      setTheme(t) { S.theme = t === 'dark' ? 'dark' : 'light'; shell.setTheme(S.theme); if (ctx) ctx.setTheme(S.theme); invalidate(); },
      setQuality(level) {
        S.quality = ['low', 'high', 'auto'].includes(level) ? level : 'auto';
        if (ctx) { ctx.renderer.setPixelRatio(S.quality === 'low' || lowMemory() ? 1 : S.quality === 'high' ? maxDpr() : quality.dpr); resize(); }
      },
      setCameraMode: (m) => act('camera', m),
      setSection: (on) => act('section', on),
      showDetails: (on) => act('labels', on !== false), compare: (which) => act('compare', which),
      setOption: (id, val) => act('option', [id, val]),
      showAnatomy: (id) => act('toggle', [id, true]),
      hideAnatomy: (id) => act('toggle', [id, false]),
      getState() {
        // the main scene's last frame (background shader warm-up and the inspector preview also use the renderer)
        const info = ctx ? { render: (mainInfo || ctx.renderer.info).render, memory: ctx.renderer.info.memory } : null;
        return {
          procedure: def.slug, modelId: def.modelId, version: def.version, state: sm.state, playing: S.playing,
          variant: S.variant, stageIndex: Math.max(0, S.index), stageId: stages[Math.max(0, S.index)].id, stageCount: stages.length,
          progress: tl.progress, elapsed: tl.elapsed, options: { ...S.options }, toggles: { ...S.toggles },
          section: S.section, labels: S.labels, details: S.labels, compare: S.compare, explore: S.explore, expanded: S.expanded,
          camera: orbit ? { ...orbit.spherical, target: orbit.target, moving: orbit.moving, preset: S.cam, stagePreset: stageCamera(), fit: S.cam && def.cameras[S.cam] ? def.cameras[S.cam].fit || null : null, subject: S.cam && def.cameras[S.cam] ? def.cameras[S.cam].subject || null : null, pad: S.cam && def.cameras[S.cam] ? def.cameras[S.cam].pad ?? null : null, kind: S.cam && def.cameras[S.cam] ? def.cameras[S.cam].kind || null : null, fov: ctx ? ctx.camera.fov : null, userMoved: orbit.userMoved, ...orbit.limits, safe: { ...safe.safe }, view: [safe.w, safe.h] } : null,
          dpr: ctx ? ctx.renderer.getPixelRatio() : 0,
          render: info ? { calls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures } : null,
          probe: model && model.probe ? model.probe() : null,
          instruments: {
            stage: toolsOf(Math.max(0, S.index)), procedure: allTools(),
            visible: model && model.tools ? Object.keys(model.tools).filter((id) => drawnTool(model.tools[id].object)) : [],
            // drawn instruments whose working tip (the object's origin) is inside the current camera frame
            inView: model && model.tools && ctx ? Object.keys(model.tools).filter((id) => {
              const o = model.tools[id].object;
              if (!drawnTool(o)) return false;
              o.updateWorldMatrix(true, false); ctx.camera.updateMatrixWorld();
              const v = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).project(ctx.camera);
              return Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z < 1;
            }) : [],
            preview: preview ? preview.state() : null,
            previewFrames // every preview frame drawn so far (it must stop growing once the inspector closes)
          }
        };
      },
      getReviewMetadata: () => reviewMetadata(def, S.variant),
      /** Debugging and tests: the live scene objects (read-only use). */
      get _three() { return { scene: ctx && ctx.scene, camera: ctx && ctx.camera, renderer: ctx && ctx.renderer, model, render: () => { if (ctx) ctx.renderer.render(ctx.scene, ctx.camera); } }; },
      on(type, fn) { (listeners[type] ||= []).push(fn); return () => { listeners[type] = listeners[type].filter((f) => f !== fn); }; },
      destroy() {
        if (S.destroyed) return;
        S.destroyed = true;
        teardown3D();
        offs.forEach((off) => off()); offs.length = 0;
        shell.destroy();
        counters.destroys++; counters.live--;
      }
    };
  }
  return controller();
}
