// Vision simulator — DOM / accessibility layer. Native radio groups (keyboard + screen-reader semantics for
// free), a native range input for distance, a role="slider" divider for the lens comparison, and a polite
// live region. All listeners are delegated to the persistent root so a language re-render keeps them.
//
// Workbench (2026-11 mobile reconstruction): one wrapper holds the picture and the essential controls so they stay on
// screen together: viewer, distance presets attached under it, every focusing design with the Toric switch beside them,
// lighting, Compare, Before surgery, More settings and Reset (Lens Lab V4, 2026-12-17). More settings (Advanced mode)
// holds only genuine advanced parameters: the everyday situations, the comparison side, the exact distance slider,
// astigmatism / axis / sphere and the model numbers. Below the workbench: one plain-language
// explanation of the chosen lens; clarity bars, limits, questions and the method are expandable.
// mode 'viewer' renders only the picture (+ disclaimer, comparison divider): used when another module (the
// Vision & Lens Lab) provides its own controls.
import { STRINGS, LENS_INFO, fmt, formatDistance } from './i18n.js';
import { curveChart, fallbackHTML } from './fallback.js';
import { LENS_IDS, LIGHTING_IDS, SCENARIO_IDS, ALL_LENS_IDS, TORIC_BASES, baseLens, isToric } from './optics/params.js';
import { distanceToSlider, sliderToDistance, scenarioFor } from './optics/model.js';
import { PRESET_KEYS, PRESET_DISTANCES, presetFor } from './presets.js';
import { CONTENT as LAB } from '../lens-lab/content.js';

let instance = 0;
const TOUR_ICON = {
  idle: 'M8 5.5v13l11-6.5z', paused: 'M8 5.5v13l11-6.5z',
  playing: 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z',
  done: 'M12 5a7 7 0 1 1-6.6 4.7l1.9.6A5 5 0 1 0 12 7v3L7.5 6 12 2z',
};
/** Scene-motion button (Lens Lab V3): pause bars while the scene moves, an outlined play mark while it is still. */
const MOTION_ICON = {
  playing: '<path d="M8.5 6.5v11M15.5 6.5v11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  paused: '<path d="M8.5 6.2v11.6L18 12z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
};
const BANDS = ['distance', 'intermediate', 'near'];
// The lens row shows every focusing design the model supports (Lens Lab V4, 2026-12-17: standard monofocal, enhanced
// monofocal, EDOF, multifocal, trifocal). Toric is not another design but a switch beside them that adds astigmatism
// correction to the chosen one (monofocal, enhanced, EDOF, trifocal; the model has no toric multifocal). The cataract
// view is not a lens: it is the separate "Before surgery" control.
const PRIMARY_LENSES = LENS_IDS.filter((l) => l !== 'toric' && l !== 'cataract');
/** Lens B choices (More settings → compare): every design, every toric version, then the eye before surgery. */
const LENS_B = [...PRIMARY_LENSES, ...TORIC_BASES.map((b) => (b === 'monofocal' ? 'toric' : `${b}-toric`)), 'cataract'];
const LAB_LENSES = ['monofocal', 'enhanced', 'toric', 'edof', 'multifocal', 'trifocal'];
/** Lens-lab content key for a simulator lens id (toric versions use their design's levels). */
const labKey = (l) => (LAB_LENSES.includes(l) && l !== 'toric' ? l : LAB_LENSES.includes(baseLens(l)) ? baseLens(l) : null);
/**
 * The lens-lab level wording for "near" describes reading at about 40 cm. Beyond NEAR_WORDING_MAX (e.g. the 50 cm Screen
 * button, where a trifocal's modelled near sharpness falls from 0.27 to 0.06) no level is claimed until Dr. Maan approves
 * wording for that distance (N-09, 2026-11-28): the caption says the picture shows the modelled sharpness instead.
 */
const NEAR_WORDING_MAX = 0.45;
const noLevelClaim = (state, band) => band === 'near' && state.distanceM > NEAR_WORDING_MAX;
const SCENARIO_ROW = { signs: 'distance', laptop: 'intermediate', phone: 'near', book: 'near', 'night-driving': 'halos' };

export function createUI(host, { lang, theme, listen, handlers, mode = 'full' }) {
  const n = ++instance;
  const viewerOnly = mode === 'viewer';
  const root = document.createElement('section');
  root.className = `vsim${viewerOnly ? ' vsim--viewer' : ''}`;
  root.dataset.vsimInstance = String(n);
  host.appendChild(root);
  let L = lang, canvas = null, fallbackShown = false, fallbackRetry = false, noteKey = null, expanded = false, more = false, loading = false, targetBox = null, closeUp = false, lastPreset = '', tourStatus = 'idle', motionStatus = 'paused', guideKey = null, lastArgs = null, scrollBack = null;
  const ref = {};

  const radios = (name, values, labelFn, checked, cls = '', group = name) => values.map((v) => {
    const id = `vsim${n}-${name}-${String(v).replace(/[^a-z0-9-]/gi, '_')}`;
    return `<input class="vsim-radio" type="radio" name="vsim${n}-${name}" id="${id}" value="${v}" data-group="${group}" ${String(v) === String(checked) ? 'checked' : ''}><label for="${id}" class="vsim-seg-btn ${cls}">${labelFn(v)}</label>`;
  }).join('');
  const step = (k) => `<span class="vsim-step" aria-hidden="true">${fmt(L, k)}</span>`;

  function stageHTML(s) {
    const notice = `<p class="vsim-disclaimer" data-ref="disclaimer"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v6M12 16.5v.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span>${s.disclaimer}</span></p>`;
    return `
  <div class="vsim-stage" data-ref="stage">
    ${viewerOnly ? '' : notice}
    <div class="vsim-viewport" dir="ltr" data-ref="viewport">
      <div class="vsim-canvas-host" data-ref="canvasHost"></div>
      ${viewerOnly ? '' : '<span class="vsim-target" data-ref="target" aria-hidden="true" hidden></span>'}
      <span class="vsim-tag vsim-tag-a" data-ref="tagA" dir="${root.dir}"></span>
      <span class="vsim-tag vsim-tag-b" data-ref="tagB" dir="${root.dir}" hidden></span>
      ${viewerOnly ? '' : `<span class="vsim-caption" data-ref="caption" dir="${root.dir}"></span><p class="vsim-loading" data-ref="loading" role="status" dir="${root.dir}" hidden></p>`}
      <div class="vsim-divider" data-ref="divider" role="slider" tabindex="0" aria-label="${s.divider}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" aria-orientation="horizontal" hidden><span class="vsim-divider-line"></span><span class="vsim-divider-knob" aria-hidden="true"></span></div>
      ${viewerOnly ? '' : `<button type="button" class="vsim-whole" data-ref="whole" dir="${root.dir}" hidden><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${s.wholeScene}</span></button>`}
      ${viewerOnly ? '' : `<button type="button" class="vsim-tour" data-ref="tour" data-status="idle" aria-label="${s.tour.idle}" title="${s.tour.idle}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path data-ref="tourIcon" d="${TOUR_ICON.idle}" fill="currentColor"/></svg><span class="vsim-tour-label" aria-hidden="true">${s.tourShort}</span></button>`}
      <button type="button" class="vsim-motion" data-ref="motion" data-status="${motionStatus}" aria-label="${motionStatus === 'playing' ? s.motion.pause : s.motion.play}" title="${motionStatus === 'playing' ? s.motion.pause : s.motion.play}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" data-ref="motionIcon">${MOTION_ICON[motionStatus]}</svg></button>
      <button type="button" class="vsim-expand" data-ref="expand" aria-pressed="false" aria-label="${s.enlarge}" title="${s.enlarge}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path data-ref="expandIcon" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <p class="vsim-note" data-ref="note" role="status" hidden></p>
      <p class="vsim-rotate" dir="${root.dir}">${s.rotateHint}</p>
      <div class="vsim-fallback" data-ref="fallback" dir="${root.dir}" hidden></div>
    </div>
    ${viewerOnly ? notice : ''}
  </div>`;
  }

  function build(state) {
    const s = STRINGS[L];
    const lab = LAB[L];
    root.lang = L;
    root.dir = L === 'ar' ? 'rtl' : 'ltr';
    root.dataset.theme = theme;
    root.setAttribute('aria-label', s.region);
    if (viewerOnly) {
      root.innerHTML = `${stageHTML(s)}<p class="vsim-sr" data-ref="live" aria-live="polite" aria-atomic="true"></p>`;
    } else {
      // a narrow distance row (four buttons) shows a shorter word where one exists; the full word stays the accessible name
      const presetLabel = (k) => `<span class="vsim-seg-main">${s.presetShort[k] ? `<span class="vsim-pl-long">${s.presets[k]}</span><span class="vsim-pl-short" aria-hidden="true">${s.presetShort[k]}</span>` : s.presets[k]}</span><span class="vsim-seg-sub">${s.presetDist[k]}</span>`;
      const scnLabel = (k) => `<span class="vsim-seg-main">${lab.scenarios[k].label}</span><span class="vsim-seg-sub">${lab.scenarios[k].sub}</span>`;
      const lensLabel = (k) => `<span class="vsim-seg-main">${s.lenses[k].short}</span>`;
      // the comparison side may also be the eye before surgery: named as such, never as a lens
      const lensBLabel = (k) => (k === 'cataract' ? `<span class="vsim-seg-main">${s.before.short}</span><span class="vsim-seg-sub">${s.before.sub}</span>` : lensLabel(k));
      // "Extended range" with the abbreviation directly under it: the plain words explain EDOF where it first appears
      const primaryLabel = (k) => (k === 'edof' ? `<span class="vsim-seg-main">${s.edofPlain}</span><span class="vsim-seg-sub" lang="en" dir="ltr">EDOF</span>` : lensLabel(k));
      const scenario = scenarioFor(state.distanceM, state.lighting) || '';
      root.innerHTML = `
  <div class="vsim-bench" data-ref="bench">
    <div class="vsim-bench-view">
      ${stageHTML(s)}
      <fieldset class="vsim-field vsim-field-presets" data-ref="presets">
        <legend class="vsim-legend-title">${s.distance}</legend>
        <div class="vsim-seg vsim-seg-4 vsim-seg-presets">${radios('preset', PRESET_KEYS, presetLabel, '')}</div>
      </fieldset>
    </div>
    <div class="vsim-bench-side">
      <div class="vsim-bench-controls" data-ref="benchControls">
        <fieldset class="vsim-field vsim-field-lens" data-ref="lensField">
          <legend class="vsim-legend-title">${s.lens}</legend>
          <div class="vsim-seg vsim-seg-lensA" data-ref="lensA">${radios('lensA', PRIMARY_LENSES, primaryLabel, baseLens(state.lens))}<label class="vsim-seg-btn vsim-toric" data-ref="toricBox"><input type="checkbox" role="switch" data-ref="toric" aria-label="${s.toricSwitch}" aria-describedby="vsim${n}-toric-why" ${isToric(state.lens) ? 'checked' : ''}><span class="vsim-toric-head"><span class="vsim-toric-track" aria-hidden="true"></span><span class="vsim-seg-main">${s.toricShort}</span></span><span class="vsim-seg-sub" data-ref="toricSub" aria-hidden="true">${s.toricSub}</span></label></div>
          <p class="vsim-why" id="vsim${n}-toric-why" data-ref="toricWhy"></p>
        </fieldset>
        <fieldset class="vsim-field vsim-field-light">
          <legend class="vsim-legend-title">${s.lighting}</legend>
          <div class="vsim-seg vsim-seg-3">${radios('lighting', LIGHTING_IDS, (k) => `<span class="vsim-seg-main">${s.lights[k]}</span>`, state.lighting)}</div>
        </fieldset>
        <div class="vsim-bench-actions">
          <button type="button" class="vsim-action vsim-compare" data-ref="compareBtn" aria-pressed="${state.compare ? 'true' : 'false'}">${s.compareShort}</button>
          <button type="button" class="vsim-action vsim-before" data-ref="before" aria-pressed="${state.lens === 'cataract' ? 'true' : 'false'}"><span class="vsim-action-two"><span>${s.before.short}</span> <span class="vsim-action-sub">(${s.before.sub})</span></span></button>
          <button type="button" class="vsim-action vsim-more" data-ref="more" aria-expanded="${more ? 'true' : 'false'}" aria-controls="vsim${n}-adv"><span class="vsim-more-long">${s.more}</span><span class="vsim-more-short" aria-hidden="true">${s.moreShort}</span><svg class="vsim-more-chev" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <button type="button" class="vsim-action vsim-reset" data-ref="reset">${s.reset}</button>
        </div>
      </div>
      <div class="vsim-adv" id="vsim${n}-adv" data-ref="adv" ${more ? '' : 'hidden'}>
        <section class="vsim-group" aria-labelledby="vsim${n}-g-compare">
          <h3 class="vsim-group-title" id="vsim${n}-g-compare">${s.groupCompare}</h3>
          <div class="vsim-field vsim-field-compare">
            <label class="vsim-switch"><input type="checkbox" data-ref="compare" ${state.compare ? 'checked' : ''}><span class="vsim-switch-track" aria-hidden="true"></span><span>${s.compare}</span></label>
            <fieldset class="vsim-field" data-ref="lensBField" ${state.compare ? '' : 'hidden'}>
              <legend class="vsim-legend-title">${s.compareWith}</legend>
              <div class="vsim-seg vsim-seg-lens" data-ref="lensB">${radios('lensB', LENS_B, lensBLabel, state.lensB)}</div>
            </fieldset>
          </div>
        </section>
        <section class="vsim-group" aria-labelledby="vsim${n}-g-where">
          <h3 class="vsim-group-title" id="vsim${n}-g-where">${s.groupWhere}</h3>
          <fieldset class="vsim-field vsim-field-scenario">
            <legend class="vsim-legend-title">${s.scenario}</legend>
            <div class="vsim-seg vsim-seg-scn">${radios('scenario', SCENARIO_IDS, scnLabel, scenario)}</div>
            <p class="vsim-custom" data-ref="custom" hidden>${s.customView}</p>
          </fieldset>
          <div class="vsim-field-sub vsim-range-field">
            <p class="vsim-legend-title">${s.exactDistance}</p>
            <div class="vsim-range-row">
              <input type="range" class="vsim-range" data-ref="range" min="0" max="1000" step="1" value="${distanceToSlider(state.distanceM)}" aria-label="${s.distance}">
              <output class="vsim-range-out" data-ref="rangeOut" aria-hidden="true"></output>
            </div>
          </div>
        </section>
        <details class="vsim-group vsim-group-fold" data-ref="eyeBox">
          <summary class="vsim-group-title">${s.eye}<span class="vsim-group-now" data-ref="eyeNow" hidden></span></summary>
          <fieldset class="vsim-field-sub"><legend class="vsim-legend-title">${s.astig}</legend>
            <div class="vsim-seg vsim-seg-3">${radios('cyl', [0, 1, 2], (v) => (v ? `${fmt(L, v, 1)} ${s.D}` : s.none), Math.abs(state.refraction.cylD))}</div></fieldset>
          <fieldset class="vsim-field-sub" data-ref="axisField"><legend class="vsim-legend-title">${s.axis}</legend>
            <div class="vsim-seg vsim-seg-2">${radios('axis', [180, 90], (v) => `${fmt(L, v)}°`, state.refraction.axisDeg)}</div></fieldset>
          <fieldset class="vsim-field-sub"><legend class="vsim-legend-title">${s.sphere}</legend>
            <div class="vsim-seg vsim-seg-3">${radios('sphere', [-1, 0, 1], (v) => (v ? `<bdi dir="ltr">${v > 0 ? '+' : '−'}${fmt(L, Math.abs(v), 2)}</bdi> ${s.D}` : s.none), state.refraction.sphereD)}</div></fieldset>
        </details>
        <details class="vsim-group vsim-group-fold" data-ref="modelBox">
          <summary class="vsim-group-title">${s.model}</summary>
          <div class="vsim-modelbox" data-ref="model"></div>
        </details>
      </div>
    </div>
  </div>
  <section class="vsim-explain" aria-labelledby="vsim${n}-seeing">
    <h3 id="vsim${n}-seeing">${s.seeing}</h3>
    <p class="vsim-seeing" data-ref="seeing"></p>
    <p class="vsim-fine vsim-close-note" data-ref="closeNote" hidden></p>
    <p class="vsim-fine vsim-toric-note" data-ref="toricNote" hidden>${s.toricNote}</p>
    <div class="vsim-lensinfo" data-ref="lensInfo"></div>
    <p class="vsim-exam">${s.exam}</p>
  </section>
  <div class="vsim-help">
    <details class="vsim-clarity" data-ref="clarityBox">
      <summary>${s.clarity}</summary>
      <div class="vsim-meters" data-ref="meters"></div>
    </details>
    <details class="vsim-limits" data-ref="limits">
      <summary>${s.limitsTitle}</summary>
      <ul>${lab.limits.map((x) => `<li>${x}</li>`).join('')}</ul>
    </details>
    <details class="vsim-questions" data-ref="qbox">
      <summary>${s.questionsTitle}</summary>
      <ul data-ref="questions"></ul>
    </details>
    <details class="vsim-how" data-ref="howBox"><summary>${s.how}</summary><div data-ref="how"></div></details>
  </div>
  <p class="vsim-sr" data-ref="live" aria-live="polite" aria-atomic="true"></p>`;
    }
    for (const k of Object.keys(ref)) delete ref[k];
    root.querySelectorAll('[data-ref]').forEach((el) => { ref[el.dataset.ref] = el; });
    if (canvas) ref.canvasHost.appendChild(canvas);
    if (fallbackShown) showFallback(true);
    if (noteKey) showNote(noteKey);
    if (loading) showLoading(true);
    if (targetBox) setTarget(targetBox);
    if (ref.tour) setTour(tourStatus);
    setMotion(motionStatus);
    if (ref.whole) ref.whole.hidden = !closeUp;
    root.dataset.closeUp = closeUp ? 'true' : 'false';
    applyExpanded();
    applyMore();
  }

  // ---------- Simple / Advanced ----------
  function applyMore() {
    root.dataset.mode = more ? 'advanced' : 'simple';
    if (!ref.adv) return;
    ref.adv.hidden = !more;
    ref.more.setAttribute('aria-expanded', more ? 'true' : 'false');
  }
  function setMore(on) {
    more = !!on;
    applyMore();
    // the settings panel opens with a short height reveal when the site's optional motion layer is present (src/motion);
    // closing stays immediate so the controls are never in an in-between state. The bench is measured first, at the
    // panel's final height: the reveal starts from height 0 and must not be what the fit check sees (BUG-P2-10).
    measureBench();
    if (more && ref.adv && typeof window !== 'undefined' && window.__siteMotion) window.__siteMotion.expand(ref.adv);
    if (handlers.more) handlers.more(more);
  }

  // ---------- workbench fit (phones) ----------
  // The viewer takes the height the controls leave between the site header and the booking bar. Heights are measured
  // so that translated labels and enlarged text keep working; the viewer only sticks when the controls do not fit
  // with it, or while More settings is open (see the workbench rules in styles.css).
  function measureBench() {
    if (!ref.bench || fallbackShown) return;
    const height = (el) => (el ? el.getBoundingClientRect().height : 0);
    // Controlled fallback 1 — one column. A phone held sideways shows the picture beside the controls, but when the
    // space between the bars is under ~9.5 lines of the reader's text size (a 320 px-high screen, or enlarged text),
    // the narrow columns wrap every label into a tall block. Then the workbench goes back to one column, as on a
    // phone held upright. The rule uses only the screen and the text size, never the layout it changes, so it cannot flip.
    {
      const cs0 = getComputedStyle(ref.bench);
      const room0 = window.innerHeight - (parseFloat(cs0.getPropertyValue('--vsim-chrome-top')) || 0) - (parseFloat(cs0.getPropertyValue('--vsim-chrome-bottom')) || 0);
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const sideways = typeof matchMedia === 'function' && matchMedia('(orientation: landscape) and (max-height: 520px)').matches;
      if (sideways && room0 / rem < 9.5) ref.bench.dataset.stack = ''; else delete ref.bench.dataset.stack;
    }
    const setVar = (name, v) => { const px = `${Math.ceil(v)}px`; if (ref.bench.style.getPropertyValue(name) !== px) ref.bench.style.setProperty(name, px); };
    const stage = height(ref.stage), presets = height(ref.presets), side = height(ref.benchControls);
    setVar('--vsim-strip-h', height(ref.disclaimer));
    setVar('--vsim-presets-h', presets);
    setVar('--vsim-side-h', side);
    setVar('--vsim-stage-h', stage);
    const cs = getComputedStyle(ref.bench);
    const px = (name) => parseFloat(cs.getPropertyValue(name)) || 0;
    const room = window.innerHeight - px('--vsim-chrome-top') - px('--vsim-chrome-bottom');
    const fits = stage + presets + side <= room + 0.5;
    // only the stacked layout sticks the picture alone; the two-column layout keeps its whole left column in place
    const stacked = getComputedStyle(ref.stage.parentElement).display === 'contents';
    // ...and only when the stuck picture still leaves room for the distance row below it. On a 360 x 800 Android phone
    // held sideways in Chrome only 122 px remain between the bars: a stuck 98 px picture left 24 px, so the distance row
    // slid under the picture and could not be tapped (BUG-P2-10, Android Emulator). There the workbench scrolls as
    // ordinary content instead.
    if (stacked && (more || !fits) && stage + presets <= room + 0.5) ref.bench.dataset.sticky = ''; else delete ref.bench.dataset.sticky;
    // Controlled fallback 2 — no sticking. In two columns, when the picture column alone is taller than the space
    // between the bars, it stops sticking and the whole workbench scrolls as ordinary content, so the distance row
    // can never be trapped under the booking bar.
    if (!stacked && stage + presets > room + 0.5) ref.bench.dataset.flow = ''; else delete ref.bench.dataset.flow;
    // a picture this short has no room for the second caption line or the lens tag
    const vh = ref.viewport ? ref.viewport.clientHeight : 0;
    root.dataset.viewer = vh && vh < 170 ? 'short' : 'normal';
    // a picture under 200 px: "Whole scene" shows its icon only (its name stays the accessible name)
    root.dataset.whole = vh && vh < 200 ? 'icon' : 'label';
  }

  // ---------- expanded (large) view ----------
  function applyExpanded() {
    root.classList.toggle('vsim--expanded', expanded);
    if (!ref.expand) return;
    const s = STRINGS[L];
    ref.expand.setAttribute('aria-pressed', expanded ? 'true' : 'false');
    ref.expand.setAttribute('aria-label', expanded ? s.shrink : s.enlarge);
    ref.expand.title = expanded ? s.shrink : s.enlarge;
    if (ref.expandIcon) ref.expandIcon.setAttribute('d', expanded ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
  }
  // Real full screen where the browser allows it (escapes any transformed host ancestor); otherwise a fixed overlay.
  function setExpanded(on) {
    if (expanded === on) return;
    if (on) scrollBack = typeof window !== 'undefined' ? window.scrollY : null;
    expanded = on;
    applyExpanded();
    const fsEl = document.fullscreenElement;
    if (on && ref.stage && ref.stage.requestFullscreen && !fsEl) {
      try { const p = ref.stage.requestFullscreen({ navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch { /* overlay only */ }
    } else if (!on && fsEl && root.contains(fsEl) && document.exitFullscreen) {
      try { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); } catch { /* ignore */ }
    }
    if (ref.expand) ref.expand.focus({ preventScroll: true });
    if (handlers.expand) handlers.expand(on);
    // closing returns the page to where the visitor was (full screen and the fixed overlay can both move it)
    // (leaving browser full screen restores the page's own scroll later, so the return waits for that to finish)
    if (!on && scrollBack != null) {
      const y = scrollBack; scrollBack = null;
      const back = () => requestAnimationFrame(() => { if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y); });
      back();
      if (fsEl) { let done = false; const once = () => { if (done) return; done = true; document.removeEventListener('fullscreenchange', once); back(); }; document.addEventListener('fullscreenchange', once); setTimeout(once, 600); }
    }
  }
  // leaving browser full screen (Esc / back gesture) also closes the enlarged view
  listen(document, 'fullscreenchange', () => { if (expanded && !document.fullscreenElement) setExpanded(false); });

  // ---------- delegated listeners ----------
  listen(root, 'change', (e) => {
    const t = e.target;
    if (t.dataset.group === 'lensA') handlers.lens(t.value);
    else if (t.dataset.group === 'lensB') handlers.lensB(t.value);
    else if (t.dataset.group === 'scenario') handlers.scenario(t.value);
    else if (t.dataset.group === 'preset') handlers.distance(PRESET_DISTANCES[t.value], 'preset');
    else if (t.dataset.group === 'lighting') handlers.lighting(t.value);
    else if (t.dataset.group === 'cyl') handlers.refraction({ cylD: -Number(t.value) });
    else if (t.dataset.group === 'axis') handlers.refraction({ axisDeg: Number(t.value) });
    else if (t.dataset.group === 'sphere') handlers.refraction({ sphereD: Number(t.value) });
    else if (t === ref.compare) handlers.compare(t.checked);
    else if (t === ref.toric) handlers.toric(t.checked);
    else if (t === ref.range) handlers.distance(sliderToDistance(Number(t.value)), 'slider-commit');
  });
  listen(root, 'input', (e) => { if (e.target === ref.range) handlers.distance(sliderToDistance(Number(e.target.value)), 'slider'); });
  listen(root, 'click', (e) => {
    // the Toric switch stays focusable when it does not apply (its reason is read out), but it does not toggle
    if (ref.toric && e.target === ref.toric && ref.toric.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    if (ref.expand && e.target.closest('.vsim-expand')) setExpanded(!expanded);
    else if (ref.more && e.target.closest('.vsim-more')) setMore(!more);
    else if (ref.tour && e.target.closest('.vsim-tour')) handlers.tour();
    else if (ref.motion && e.target.closest('.vsim-motion')) handlers.motion();
    else if (ref.compareBtn && e.target.closest('.vsim-compare')) handlers.compare(ref.compareBtn.getAttribute('aria-pressed') !== 'true');
    else if (ref.before && e.target.closest('.vsim-before')) handlers.before(ref.before.getAttribute('aria-pressed') !== 'true');
    else if (ref.reset && e.target.closest('.vsim-reset')) handlers.reset();
    else if (ref.whole && e.target.closest('.vsim-whole')) handlers.closeUp(false);
    // tapping the distance that is already chosen (no change event) still brings the closer view
    else if (e.target.dataset && e.target.dataset.group === 'preset' && e.target.value === lastPreset) handlers.distance(PRESET_DISTANCES[e.target.value], 'preset');
    else if (e.target.closest('[data-vsim-reload]')) handlers.retry();
  });
  // divider: pointer + keyboard
  let drag = null;
  const splitFrom = (e) => { const r = ref.viewport.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  listen(root, 'pointerdown', (e) => {
    if (!ref.divider || ref.divider.hidden || !e.target.closest('.vsim-divider')) return;
    drag = e.pointerId;
    try { ref.divider.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    e.preventDefault();
    handlers.split(splitFrom(e));
  });
  listen(root, 'pointermove', (e) => { if (drag === e.pointerId) handlers.split(splitFrom(e)); });
  const end = (e) => { if (drag === e.pointerId) drag = null; };
  listen(root, 'pointerup', end);
  listen(root, 'pointercancel', end);
  listen(root, 'keydown', (e) => {
    if (e.key === 'Escape' && expanded) { e.preventDefault(); setExpanded(false); return; }
    if (e.key === 'Tab' && expanded && ref.stage) { // the enlarged view keeps keyboard focus inside it
      const items = [...ref.stage.querySelectorAll('button, [tabindex="0"]')].filter((el) => !el.hidden && el.offsetParent !== null);
      if (items.length) {
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || !ref.stage.contains(document.activeElement))) { e.preventDefault(); last.focus(); return; }
        if (!e.shiftKey && (document.activeElement === last || !ref.stage.contains(document.activeElement))) { e.preventDefault(); first.focus(); return; }
      }
    }
    if (e.target !== ref.divider) return;
    const cur = Number(ref.divider.getAttribute('aria-valuenow')) / 100;
    const step = { ArrowLeft: -0.05, ArrowDown: -0.05, ArrowRight: 0.05, ArrowUp: 0.05, PageDown: -0.2, PageUp: 0.2 }[e.key];
    let v = null;
    if (step !== undefined) v = cur + step;
    else if (e.key === 'Home') v = 0;
    else if (e.key === 'End') v = 1;
    if (v === null) return;
    e.preventDefault();
    handlers.split(Math.min(1, Math.max(0, v)));
  });

  const seeingText = (state, s) => {
    const lab = LAB[L];
    const scn = scenarioFor(state.distanceM, state.lighting);
    const parts = [];
    if (scn) parts.push(lab.scenarios[scn].detail);
    const words = (lens) => {
      if (lens === 'cataract') return s.catSeeing;
      if (!labKey(lens)) return '';
      const row = scn ? SCENARIO_ROW[scn] : (state.distanceM < 0.52 ? 'near' : state.distanceM < 1.6 ? 'intermediate' : 'distance');
      if (!scn && noLevelClaim(state, row)) return s.neutralLevel(s.lenses[lens].short, formatDistance(L, state.distanceM));
      return `${s.lenses[lens].short}: ${lab.dims[row].label} — ${lab.lenses[labKey(lens)].levels[row]}.`;
    };
    parts.push(words(state.lens));
    if (state.compare && state.lensB !== state.lens) parts.push(words(state.lensB));
    return parts.filter(Boolean).join(' ');
  };
  // one short line for the picture: how the chosen lens is described at the distance being looked at (same wording as
  // the comparison table; qualitative, pending physician review). Empty for a comparison and for the cataract view.
  const levelText = (state, view) => {
    if (state.compare || !labKey(state.lens)) return '';
    if (noLevelClaim(state, view.subject)) return STRINGS[L].neutralLevel(STRINGS[L].lenses[state.lens].short, formatDistance(L, state.distanceM));
    return `${STRINGS[L].lenses[state.lens].short}: ${LAB[L].lenses[labKey(state.lens)].levels[view.subject]}`;
  };

  /** Name on the picture's badge: the lens, or "Before surgery" for the cataract view (it is not a lens). */
  const tagName = (lens) => (lens === 'cataract' ? STRINGS[L].before.short : STRINGS[L].lenses[lens].short);

  function update(state, view, viewB) {
    lastArgs = [state, view, viewB];
    const s = STRINGS[L];
    const set = (group, value) => root.querySelectorAll(`input[data-group="${group}"]`).forEach((r) => { r.checked = String(r.value) === String(value); });
    const distText = formatDistance(L, state.distanceM);
    const obj = s.objects[view.subject];
    ref.tagA.textContent = tagName(state.lens);
    ref.tagB.textContent = tagName(state.lensB);
    ref.tagB.hidden = !state.compare;
    root.dataset.compare = state.compare ? 'true' : 'false';
    ref.divider.hidden = !state.compare;
    ref.divider.style.left = `${state.split * 100}%`;
    ref.divider.setAttribute('aria-valuenow', String(Math.round(state.split * 100)));
    ref.divider.setAttribute('aria-valuetext', `${tagName(state.lens)} ${fmt(L, Math.round(state.split * 100))}% · ${tagName(state.lensB)} ${fmt(L, 100 - Math.round(state.split * 100))}%`);
    // role="img" sits on the picture layer, not on the viewport: the viewport also holds the comparison divider and
    // the enlarge button, and interactive controls must not be nested inside an image (axe nested-interactive).
    ref.canvasHost.setAttribute('role', 'img');
    ref.canvasHost.setAttribute('aria-label', `${s.viewerLabel(s.lenses[state.lens].name, state.compare ? s.lenses[state.lensB].name : null)}. ${distText} · ${obj}. ${s.lights[state.lighting]}.`);
    if (viewerOnly) return;
    const level = levelText(state, view);
    const guide = guideKey ? `<span class="vsim-caption-guide">${s.guide.step(fmt(L, PRESET_KEYS.indexOf(guideKey) + 1), fmt(L, PRESET_KEYS.length))} · ${s.guide[guideKey]}</span>` : '';
    ref.caption.innerHTML = `${guide}<span class="vsim-caption-main">${distText} · ${obj} · ${s.lights[state.lighting]}</span>${level ? `<span class="vsim-caption-sub">${level}</span>` : ''}`;
    ref.compareBtn.setAttribute('aria-pressed', state.compare ? 'true' : 'false');
    // in a closer view of one lens the caption already names the lens: the tag would only cover the object
    ref.tagA.hidden = closeUp && !state.compare && !!level;
    placeWhole();
    ref.closeNote.hidden = !closeUp;
    ref.closeNote.textContent = closeUp ? s.closeNote(obj) : '';

    const scn = scenarioFor(state.distanceM, state.lighting);
    set('scenario', scn || '');
    ref.custom.hidden = !!scn;
    // the before-surgery view is not a lens: no design is checked while it is shown
    const before = state.lens === 'cataract';
    set('lensA', baseLens(state.lens)); set('lensB', state.lensB); set('lighting', state.lighting);
    ref.lensField.dataset.before = before ? 'true' : 'false';
    ref.before.setAttribute('aria-pressed', before ? 'true' : 'false');
    // Toric: on the four designs that have a toric version; beside the multifocal (no toric version in the model) and the
    // before-surgery view it stays visible, marked unavailable, with its reason
    const toricWhy = TORIC_BASES.includes(baseLens(state.lens)) ? '' : (before ? 'cataract' : 'multifocal');
    ref.toric.checked = isToric(state.lens);
    if (toricWhy) ref.toric.setAttribute('aria-disabled', 'true'); else ref.toric.removeAttribute('aria-disabled');
    ref.toricBox.dataset.disabled = toricWhy ? 'true' : 'false';
    ref.toricBox.title = toricWhy ? s.toricWhy[toricWhy] : '';
    ref.toricWhy.textContent = toricWhy ? s.toricWhy[toricWhy] : '';
    ref.toricSub.textContent = toricWhy ? s.toricOff[toricWhy] : s.toricSub;
    const latin = !toricWhy && L === 'ar';
    if (latin) { ref.toricSub.lang = 'en'; ref.toricSub.dir = 'ltr'; } else { ref.toricSub.removeAttribute('lang'); ref.toricSub.removeAttribute('dir'); }
    ref.toricNote.hidden = !isToric(state.lens);
    set('cyl', Math.abs(state.refraction.cylD)); set('axis', state.refraction.axisDeg); set('sphere', state.refraction.sphereD);
    const preset = presetFor(state.distanceM);
    set('preset', preset);
    lastPreset = preset;
    const rx = state.refraction, eyeSet = rx.cylD !== 0 || rx.sphereD !== 0;
    ref.axisField.hidden = rx.cylD === 0; // the axis only matters once there is astigmatism
    ref.eyeNow.hidden = !eyeSet;
    ref.eyeNow.textContent = eyeSet ? s.changed : '';
    if (eyeSet && !ref.eyeBox.dataset.auto) { ref.eyeBox.open = true; ref.eyeBox.dataset.auto = '1'; }
    ref.compare.checked = state.compare;
    ref.lensBField.hidden = !state.compare;
    const sv = distanceToSlider(state.distanceM);
    if (Number(ref.range.value) !== sv && document.activeElement !== ref.range) ref.range.value = String(sv);
    ref.range.setAttribute('aria-valuetext', `${distText} — ${obj}`);
    ref.rangeOut.textContent = `${distText} · ${obj}`;
    ref.seeing.textContent = seeingText(state, s);
    // lens info cards (neutral)
    const card = (lens, tag) => `<article class="vsim-card"><h3>${tag ? `<span class="vsim-card-tag">${tag}</span>` : ''}${s.lenses[lens].name}</h3>
      <p>${LENS_INFO[L][lens].intended} ${LENS_INFO[L][lens].tradeoffs}</p></article>`;
    ref.lensInfo.innerHTML = card(state.lens, state.compare ? 'A' : '') + (state.compare ? card(state.lensB, 'B') : '');
    // relative clarity bars per distance (no numbers on screen; the value is in the bar's accessible name)
    const row = (band) => {
      const a = view.layers[band], b = viewB ? viewB.layers[band] : null;
      const bar = (layer, tag) => `<span class="vsim-bar" role="img" aria-label="${tag ? `${tag} ` : ''}${s.sharpness} ${fmt(L, layer.sharpness, 2)}"><span style="width:${Math.round(Math.min(1, layer.sharpness) * 100)}%"></span></span><span class="vsim-bar-val" aria-hidden="true">${tag}</span>`;
      return `<li class="${band === view.subject ? 'is-subject' : ''}"><span class="vsim-meter-label">${s.presets[band]} · ${s.objects[band]} · ${formatDistance(L, a.distanceM)}</span>
        <span class="vsim-meter-bars${b ? ' is-pair' : ''}">${bar(a, b ? 'A' : '')}${b ? bar(b, 'B') : ''}</span></li>`;
    };
    ref.meters.innerHTML = `<ul>${BANDS.map(row).join('')}</ul><p class="vsim-fine">${s.clarityNote}</p>`;
    // questions for your doctor (from the lens-lab content: one source of truth)
    const lab = LAB[L];
    const qs = [...new Set([state.lens, ...(state.compare ? [state.lensB] : [])].flatMap((l) => (labKey(l) ? lab.lenses[labKey(l)].ask : [])).concat(lab.generalQuestions.slice(0, 2)))];
    ref.questions.innerHTML = qs.map((q) => `<li>${q}</li>`).join('');
    // model values (Advanced)
    const dl = (v, tag) => `<dl class="vsim-model">${tag ? `<div class="vsim-model-tag">${tag}</div>` : ''}
      <div><dt>${s.pupil}</dt><dd><bdi>${fmt(L, v.pupilMm, 1)} ${s.mm}</bdi></dd></div>
      <div><dt>${s.defocus}</dt><dd><bdi dir="ltr">${fmt(L, v.layers[v.subject].defocusD, 2)} ${s.D}</bdi></dd></div>
      <div><dt>${s.blur}</dt><dd><bdi>${fmt(L, v.layers[v.subject].blurArcmin, 0)} ${s.arcmin}</bdi></dd></div>
      <div><dt>${s.sharpness}</dt><dd>${fmt(L, v.layers[v.subject].sharpness, 2)}</dd></div>
      <div><dt>${s.halo}</dt><dd>${fmt(L, v.halo.haloIndex, 2)}</dd></div>
      <div><dt>${s.contrast}</dt><dd>${fmt(L, v.contrast.contrastIndex, 2)}</dd></div></dl>`;
    ref.model.innerHTML = `${dl(view, viewB ? 'A' : '')}${viewB ? dl(viewB, 'B') : ''}<p class="vsim-fine">${s.sharpnessNote}</p>`;
    const lensesForChart = [...new Set([state.lens, ...(state.compare ? [state.lensB] : []), 'monofocal', 'edof', 'trifocal'])].filter((l) => l !== 'toric');
    const howKey = `${L}|${lensesForChart.join()}|${view.pupilMm}|${state.lens}|${state.lensB}`;
    if (ref.how.dataset.key !== howKey) {
      ref.how.dataset.key = howKey;
      ref.how.innerHTML = `${s.howBody.map((p) => `<p>${p}</p>`).join('')}${curveChart(L, lensesForChart, { pupilMm: view.pupilMm, highlight: [state.lens, state.lensB].filter(Boolean) })}`;
    }
  }

  function announce(text) {
    if (!ref.live) return;
    ref.live.textContent = '';
    // a fresh text node after clearing makes screen readers re-announce identical messages
    ref.live.textContent = text;
  }
  function showNote(key) {
    noteKey = key;
    if (!ref.note) return;
    ref.note.hidden = !key;
    ref.note.textContent = key ? STRINGS[L][key] : '';
  }
  // All three distances are always drawn at once, so choosing Near / Intermediate / Far does not alter the rendered
  // image; this frame shows which object the eye is looking at. It is a page element over the picture: it is not part
  // of the simulated image and never reaches the review screenshots or the model.
  function setTarget(box) {
    targetBox = box;
    if (!ref.target) return;
    ref.target.hidden = !box;
    if (!box) return;
    Object.assign(ref.target.style, { left: `${box.left}%`, top: `${box.top}%`, width: `${box.width}%`, height: `${box.height}%` });
    placeWhole();
  }
  const portraitStack0 = () => !expanded && typeof matchMedia === 'function' && matchMedia('(max-width: 480px) and (orientation: portrait)').matches;
  const inPortraitStack = () => !viewerOnly && portraitStack0();
  /**
   * Lens Lab V4: the lens badges and the top-right scene-motion button never cover the object being looked at in the
   * whole scene (the road sign at the top right when comparing on a phone). An item over the frame moves down just below
   * it, while that keeps it in the upper half of the picture. Returns how far tag A moved (the left button stack follows).
   */
  function clearTarget() {
    const items = [ref.tagA, ref.tagB, viewerOnly ? null : ref.motion].filter(Boolean);
    for (const el of items) el.style.top = '';
    if (!targetBox || !ref.viewport || closeUp || expanded || viewerOnly) return 0;
    const vw = ref.viewport.clientWidth, vh = ref.viewport.clientHeight;
    if (!vw || !vh) return 0;
    const t = { l: targetBox.left / 100 * vw, t: targetBox.top / 100 * vh };
    t.r = t.l + targetBox.width / 100 * vw; t.b = t.t + targetBox.height / 100 * vh;
    const vr = ref.viewport.getBoundingClientRect();
    const box = (el) => { const b = el.getBoundingClientRect(); return { l: b.left - vr.left, r: b.right - vr.left, t: b.top - vr.top, b: b.bottom - vr.top, h: b.height }; };
    const hits = (b) => b.l < t.r - 2 && b.r > t.l + 2 && b.t < t.b - 2 && b.b > t.t + 2;
    let shiftA = 0;
    // The right-hand column, top to bottom: tag B, then the motion button when it sits there (wide pictures). Each item
    // keeps clear of the one above it (a badge may take two lines). The column steps below the object only when all of
    // it still fits in the upper half of the picture; otherwise it stays at the top, as before.
    const col = [ref.tagB, inPortraitStack() ? null : ref.motion].filter((el) => el && !el.hidden && el.offsetParent).map((el) => ({ el, b: box(el) })).filter((x) => x.b.l >= vw / 2);
    const plan = (avoid) => {
      let next = 10;
      return col.map(({ b }) => {
        let top = Math.max(b.t, next);
        if (avoid && hits({ ...b, t: top, b: top + b.h })) top = Math.ceil(t.b + 6);
        next = top + b.h + 6;
        return top;
      });
    };
    let tops = plan(true);
    if (tops.some((top, i) => top + col[i].b.h > vh / 2)) tops = plan(false);
    col.forEach(({ el, b }, i) => { if (Math.abs(tops[i] - b.t) > 0.5) el.style.top = `${tops[i]}px`; });
    if (ref.tagA && !ref.tagA.hidden && ref.tagA.offsetParent) {
      const b = box(ref.tagA);
      if (hits(b) && t.b + 6 + b.h <= vh / 2) { ref.tagA.style.top = `${Math.ceil(t.b + 6)}px`; shiftA = Math.ceil(t.b + 6) - b.t; }
    }
    return shiftA;
  }
  // "Whole scene" takes the corner where it covers the least of the object being looked at: top right, else top
  // left under the lens tag, else bottom right above the enlarge button. It never sits on the caption or a tag.
  let refit = null;
  function placeWhole() {
    placeOverlays();
    fitCaption();
    // the left-hand stack glides to its place (0.2 s, styles.css): fit the caption again once it has arrived
    clearTimeout(refit);
    refit = setTimeout(() => { refit = null; if (root.isConnected) fitCaption(); }, 260);
  }
  /**
   * Lens Lab V4: the caption never runs under a button. It stops short of the buttons in the lower right, and when a
   * button still meets it (a short picture, enlarged text) it keeps its first line only; the lens line stays in
   * "What are you seeing?".
   */
  function fitCaption() {
    if (!ref.caption || !ref.viewport) return;
    root.dataset.caption = 'full';
    ref.caption.style.maxWidth = '';
    ref.caption.style.left = '';
    const vw = ref.viewport.clientWidth, vh = ref.viewport.clientHeight;
    if (!vw || !vh || expanded) return;
    const vr = ref.viewport.getBoundingClientRect();
    const rel = (e) => { if (!e || e.hidden || !e.offsetParent) return null; const b = e.getBoundingClientRect(); return { l: b.left - vr.left, t: b.top - vr.top, r: b.right - vr.left, b: b.bottom - vr.top }; };
    const cap = () => rel(ref.caption);
    const buttons = [ref.tour, ref.motion, ref.expand, ref.whole].map(rel).filter(Boolean);
    const c0 = cap();
    if (!c0) return;
    // buttons level with the caption, to its right: the caption ends 8 px before the nearest one
    const beside = buttons.filter((b) => b.l > c0.l + 60 && b.b > c0.t - 4);
    if (beside.length) ref.caption.style.maxWidth = `${Math.max(120, Math.min(...beside.map((b) => b.l)) - c0.l - 8)}px`;
    const meets = () => { const c = cap(); return buttons.some((b) => b.l < c.r + 2 && b.r > c.l - 2 && b.t < c.b + 2 && b.b > c.t - 2); };
    if (!meets()) return;
    root.dataset.caption = 'short';
    // still meeting the buttons stacked on the left edge (a portrait phone): the caption starts right of them
    const c1 = cap();
    const left = buttons.filter((b) => b.r < vw / 2 && b.l < c1.r + 2 && b.r > c1.l - 2 && b.t < c1.b + 2 && b.b > c1.t - 2);
    if (!meets() || !left.length) return;
    const x = Math.ceil(Math.max(...left.map((b) => b.r))) + 6;
    const right = buttons.filter((b) => b.l > x && b.b > c1.t - 4).map((b) => b.l - 8);
    ref.caption.style.left = `${x}px`;
    ref.caption.style.maxWidth = `${Math.max(80, Math.min(vw - 10, ...right) - x)}px`;
  }
  function placeOverlays() {
    // Portrait phones stack the tour and enlarge buttons on the left edge (styles.css): under the lens tag, at the top
    // when the tag gives way, or under "Whole scene" when that takes the top-left corner (set below).
    const tagVisible = !!(ref.tagA && !ref.tagA.hidden);
    clearTarget();
    // the stack starts 8 px under the lens tag, measured: a long name can take two lines
    const tagBottom = tagVisible && ref.viewport && ref.tagA.offsetParent ? Math.ceil(ref.tagA.getBoundingClientRect().bottom - ref.viewport.getBoundingClientRect().top) + 8 : 10;
    const tagBBottom = ref.tagB && !ref.tagB.hidden && ref.viewport && ref.tagB.offsetParent ? Math.ceil(ref.tagB.getBoundingClientRect().bottom - ref.viewport.getBoundingClientRect().top) + 10 : 10;
    if (ref.viewport) {
      ref.viewport.style.setProperty('--vsim-stack-top', `${tagBottom}px`);
      ref.viewport.style.removeProperty('--vsim-stack-dx'); ref.viewport.style.removeProperty('--vsim-stack-dy'); // a column
      // Lens Lab V4: on a short portrait picture the column of three buttons would reach the caption; it becomes a row
      // under the lens tag instead (the whole-scene view; the closer view places it below with "Whole scene")
      if (!closeUp && !expanded && inPortraitStack()) {
        const top = tagBottom;
        const capH = ref.caption ? ref.caption.offsetHeight : 0;
        if (top + 3 * 44 + 2 * 6 > ref.viewport.clientHeight - capH - 10 - 6) { ref.viewport.style.setProperty('--vsim-stack-dx', '60px'); ref.viewport.style.setProperty('--vsim-stack-dy', '0px'); }
      }
    }
    if (!ref.whole || ref.whole.hidden || !targetBox || !ref.viewport) return;
    const vw = ref.viewport.clientWidth, vh = ref.viewport.clientHeight;
    const bw = ref.whole.offsetWidth, bh = ref.whole.offsetHeight;
    if (!vw || !vh || !bw) return;
    const t = { l: targetBox.left / 100 * vw, t: targetBox.top / 100 * vh };
    t.r = t.l + targetBox.width / 100 * vw; t.b = t.t + targetBox.height / 100 * vh;
    const tagB = ref.tagB && !ref.tagB.hidden;
    // The low spot clears the enlarge button and a caption of any height (two or three lines on narrow phones). The
    // enlarge button is measured, not assumed: on a short landscape picture it sat 10 px into the low spot and the two
    // buttons overlapped (BUG-P2-07, Android Emulator 863 × 304).
    const vr = ref.viewport.getBoundingClientRect();
    const rel = (e) => { if (!e || e.hidden || !e.offsetParent) return null; const b = e.getBoundingClientRect(); return { l: b.left - vr.left, t: b.top - vr.top, r: b.right - vr.left, b: b.bottom - vr.top }; };
    const buttons = [rel(ref.expand), rel(ref.tour), rel(ref.motion)].filter(Boolean);
    // a portrait phone stacks tour, motion and enlarge on the left edge (styles.css), reaching into the lower half
    const portraitStack = portraitStack0();
    // (only a portrait phone stacks buttons on the left; on a short wide picture scene motion alone holds the top-left corner)
    const inStack = (b) => b.l < vw / 2 && portraitStack;
    const lowButtons = buttons.filter((b) => b.t > vh / 2 && !inStack(b));
    const clearExpand = lowButtons.length ? vh - Math.min(...lowButtons.map((b) => b.t)) + 8 : 0;
    const captionH = ref.caption ? ref.caption.offsetHeight : 0;
    const low = Math.max(62, captionH + 18, clearExpand);
    // a stack of buttons on the left edge moves down under "Whole scene" when that takes the top-left corner
    const stack = buttons.filter(inStack);
    const stackH = stack.length ? Math.max(...stack.map((b) => b.b)) - Math.min(...stack.map((b) => b.t)) : 0;
    const others = buttons.filter((b) => !stack.includes(b));
    const leftTop = tagVisible ? tagBottom + 2 : 10;
    const rightTop = tagB ? tagBBottom : 10;
    // the scene-motion button holds the top-right corner on wide pictures: the top spot sits just left of it
    const mo = rel(ref.motion);
    const motionTopRight = mo && mo.l > vw / 2 && mo.t < vh / 2 ? mo.r - mo.l + 8 : 0;
    const spots = {
      '': { l: vw - 10 - bw - motionTopRight, t: rightTop },
      'is-left': { l: 10, t: leftTop },
      'is-low': { l: vw - 10 - bw, t: vh - low - bh },
    };
    if (spots['is-low'].t < rightTop + bh + 4) delete spots['is-low']; // no room between the top spot and the enlarge button
    // under "Whole scene" the stack stays a column if it clears the caption, else becomes a row; neither: no left spot
    const rowH = stack.length ? Math.max(...stack.map((b) => b.b - b.t)) : 0;
    const roomUnder = vh - captionH - 18 - (leftTop + bh + 6);
    const asRow = stack.length > 1 && stackH > roomUnder;
    if (stack.length && (asRow ? rowH : stackH) > roomUnder) delete spots['is-left'];
    const hits = (p, list) => list.some((x) => p.l + bw > x.l - 4 && p.l < x.r + 4 && p.t + bh > x.t - 4 && p.t < x.b + 4);
    for (const k of Object.keys(spots)) if (hits(spots[k], k === 'is-left' ? others : buttons)) delete spots[k];
    // no corner is free (a very short picture): the first place along the top edge, left to right, that meets no button
    if (!Object.keys(spots).length) {
      for (let x = 10; x + bw <= vw - 10; x += 25) {
        const p = { l: x, t: 6 };
        if (!hits(p, [...buttons, rel(ref.tagA), rel(ref.tagB)].filter(Boolean))) { spots['is-free'] = p; break; }
      }
    }
    let best = Object.keys(spots)[0] ?? 'is-left', bestArea = Infinity;
    for (const [cls, p] of Object.entries(spots)) {
      const area = Math.max(0, Math.min(t.r, p.l + bw) - Math.max(t.l, p.l)) * Math.max(0, Math.min(t.b, p.t + bh) - Math.max(t.t, p.t));
      if (area < bestArea - 0.5) { best = cls; bestArea = area; }
    }
    if (stack.length) {
      // the stack also steps down past an object at the top of the picture (the road sign) when there is room for it
      let top = best === 'is-left' ? leftTop + bh + 6 : tagBottom;
      if (best === 'is-left' && asRow) { ref.viewport.style.setProperty('--vsim-stack-dx', '60px'); ref.viewport.style.setProperty('--vsim-stack-dy', '0px'); }
      const row = best === 'is-left' && asRow, h = row ? rowH : stackH;
      const sl = Math.min(...stack.map((b) => b.l)), sr = row ? sl + 50 * stack.length - 6 : Math.max(...stack.map((b) => b.r));
      const onTarget = sl < t.r && sr > t.l && top < t.b && top + h > t.t;
      if (onTarget && t.b + 6 + h <= vh - captionH - 18) top = Math.max(top, Math.ceil(t.b + 6));
      ref.viewport.style.setProperty('--vsim-stack-top', `${top}px`);
    }
    ref.whole.classList.toggle('is-left', best === 'is-left');
    ref.whole.classList.toggle('is-low', best === 'is-low');
    ref.whole.classList.toggle('is-free', best === 'is-free');
    ref.whole.style.bottom = best === 'is-low' ? `${low}px` : '';
    ref.whole.style.top = best === 'is-left' ? `${leftTop}px` : best === 'is-free' ? `${spots['is-free'].t}px` : '';
    ref.whole.style.left = best === 'is-free' ? `${spots['is-free'].l}px` : '';
    ref.whole.style.right = best === '' && motionTopRight ? `${10 + motionTopRight}px` : ''; // beside the scene-motion button, not on it
  }
  // Closer view on/off: the "Whole scene" button is only there while the picture is close to one object.
  function setCloseUp(on) {
    closeUp = !!on;
    root.dataset.closeUp = closeUp ? 'true' : 'false';
    if (ref.whole) ref.whole.hidden = !closeUp;
    placeWhole();
    if (ref.canvasHost && closeUp !== (ref.canvasHost.dataset.close === '1')) {
      ref.canvasHost.dataset.close = closeUp ? '1' : '0';
      ref.canvasHost.classList.remove('is-reframed');
      void ref.canvasHost.offsetWidth; // restart the short settle animation
      ref.canvasHost.classList.add('is-reframed');
    }
  }
  /** Guided tour button: play (idle), pause (playing), resume (paused), replay (done). */
  function setTour(status) {
    tourStatus = status;
    if (!ref.tour) return;
    const s = STRINGS[L];
    ref.tour.dataset.status = status;
    ref.tour.setAttribute('aria-label', s.tour[status]);
    ref.tour.title = s.tour[status];
    ref.tourIcon.setAttribute('d', TOUR_ICON[status]);
  }
  /** Scene-motion button: pause while the scene moves, play while it is still. */
  function setMotion(status) {
    motionStatus = status === 'playing' ? 'playing' : 'paused';
    if (!ref.motion) return;
    const s = STRINGS[L], label = motionStatus === 'playing' ? s.motion.pause : s.motion.play;
    ref.motion.dataset.status = motionStatus;
    ref.motion.setAttribute('aria-label', label);
    ref.motion.title = label;
    ref.motionIcon.innerHTML = MOTION_ICON[motionStatus];
  }
  /** Guided tour: the step being shown (a preset key) or null; it heads the caption with one short line. */
  function setGuide(key) {
    guideKey = PRESET_KEYS.includes(key) ? key : null;
    if (lastArgs) update(...lastArgs);
  }
  function showLoading(on) {
    loading = on;
    if (!ref.loading) return;
    ref.loading.hidden = !on;
    ref.loading.textContent = on ? STRINGS[L].loading : '';
  }
  function showFallback(on, retry = fallbackRetry) {
    fallbackShown = on;
    fallbackRetry = on && retry;
    if (!ref.fallback) return;
    ref.fallback.hidden = !on;
    ref.fallback.innerHTML = on ? `${fallbackHTML(L)}${fallbackRetry ? `<button type="button" class="vsim-action" data-vsim-reload>${STRINGS[L].retry}</button>` : ''}` : '';
    root.classList.toggle('vsim--fallback', on);
    if (on && expanded) setExpanded(false);
  }

  return {
    root, ref,
    build,
    update,
    announce,
    showNote,
    showFallback,
    showLoading,
    setTarget,
    setCloseUp,
    setTour,
    setMotion,
    setGuide,
    measureBench,
    setExpanded,
    setMore,
    get expanded() { return expanded; },
    get more() { return more; },
    get closeUp() { return closeUp; },
    attachCanvas(c) { canvas = c; if (ref.canvasHost) ref.canvasHost.appendChild(c); },
    detachCanvas() { if (canvas) canvas.remove(); canvas = null; },
    setLang(l, state) {
      const active = document.activeElement;
      const key = active && root.contains(active) ? (active.id || active.dataset.ref) : null;
      const open = ['clarityBox', 'limits', 'qbox', 'howBox', 'eyeBox', 'modelBox'].filter((k) => ref[k] && ref[k].open);
      L = l; build(state);
      for (const k of open) if (ref[k]) ref[k].open = true;
      if (key) { const el = root.querySelector(`#${CSS.escape(key)}`) || ref[key]; if (el) el.focus({ preventScroll: true }); }
    },
    setTheme(t) { theme = t; root.dataset.theme = t; },
    get lang() { return L; },
    destroy() { clearTimeout(refit); root.remove(); },
  };
}
