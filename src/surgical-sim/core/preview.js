// Instrument inspector preview. The selected instrument is drawn by the viewer's OWN renderer (no second WebGL
// context): into a corner of the main drawing buffer with a temporary scene and camera, copied at once into the
// inspector's 2D canvas, and the main scene is drawn again in the same task, so the swap never reaches the screen.
// Lights mirror the main scene's rig (cataract-sim/scene.js) so the instrument materials reuse the shader programs
// already built for the viewer. Built lazily when the inspector opens; everything is released when it closes.
import { buildInstrument } from '../anatomy/instruments.js';

export function createPreview({ THREE, ctx, mats, reducedMotion, restore, onRender }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1.4, 0.5, 600);
  const hemi = new THREE.HemisphereLight(0xf5f1ea, 0x3a2f2a, 0.55);
  const key = new THREE.DirectionalLight(0xfff4e6, 2.1); key.position.set(8, 14, 24);
  const rim = new THREE.DirectionalLight(0xcfe3ff, 1.3); rim.position.set(-14, 8, -16);
  const fill = new THREE.DirectionalLight(0xffffff, 0.45); fill.position.set(-12, -6, 10);
  const coax = new THREE.PointLight(0xfff8ef, 60, 0, 2); camera.add(coax);
  scene.add(hemi, key, rim, fill, camera);
  const pivot = new THREE.Group(); scene.add(pivot);
  let canvas = null, g2 = null, item = null, id = null, raf = 0, last = 0, renders = 0;
  const view = { theta: 0.9, phi: 1.15, zoom: 0, centre: new THREE.Vector3(), radius: 30 };
  const box = new THREE.Box3(), sphere = new THREE.Sphere();
  const target = new THREE.Vector3(), size = new THREE.Vector2(); // reused every frame (no per-frame allocation)

  function clear() {
    if (!item) return;
    pivot.remove(item.object);
    item.object.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    for (const m of item.own || []) m.dispose();
    item = null;
  }
  function show(next) {
    if (next === id && item) return frame();
    clear();
    id = next;
    try { item = buildInstrument(next, { inst: mats.inst, instCut: mats.inst }); } catch { item = null; return undefined; }
    item.object.visible = true;
    if (item.setPlunger) item.setPlunger(0.2);
    pivot.add(item.object);
    item.object.updateMatrixWorld(true);
    box.setFromObject(item.object); box.getBoundingSphere(sphere);
    view.centre.copy(sphere.center); view.radius = Math.max(4, sphere.radius);
    view.zoom = 0; view.theta = 0.9; view.phi = 1.15;
    return frame();
  }
  function place() {
    // zooming in moves the look-at point from the middle of the instrument to its working tip (the local origin)
    const t = target.copy(view.centre).multiplyScalar(1 - view.zoom * 0.95);
    const d = (view.radius / Math.sin((camera.fov * Math.PI) / 360)) * (1.05 - 0.93 * view.zoom);
    const sp = Math.sin(view.phi);
    camera.position.set(t.x + d * sp * Math.sin(view.theta), t.y + d * Math.cos(view.phi), t.z + d * sp * Math.cos(view.theta));
    camera.near = Math.max(0.05, d * 0.02); camera.far = d + view.radius * 3 + 50;
    camera.lookAt(t);
  }
  function render() {
    if (!canvas || !item || !ctx) return;
    const r = ctx.renderer, main = r.domElement, dpr = r.getPixelRatio();
    const w = Math.floor(Math.min(canvas.clientWidth, main.width / dpr)), h = Math.floor(Math.min(canvas.clientHeight, main.height / dpr));
    if (w < 16 || h < 16) return;
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    camera.aspect = w / h; camera.updateProjectionMatrix(); place();
    scene.background = ctx.scene.background; scene.environment = ctx.scene.environment; scene.environmentIntensity = ctx.scene.environmentIntensity;
    r.getSize(size);
    r.setScissorTest(true); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h);
    try {
      r.render(scene, camera);
      g2.drawImage(main, 0, main.height - ph, pw, ph, 0, 0, pw, ph);
      renders++;
      if (onRender) onRender();
    } finally {
      r.setScissorTest(false); r.setViewport(0, 0, size.x, size.y);
      restore();
    }
  }
  function frame() { if (!raf) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    if (!reducedMotion() && !view.held) { view.theta += dt * 0.35; }
    // a lost context (or any render failure) must not leave an uncaught error in the loop: stop and wait for input
    try { render(); } catch { last = 0; return; }
    if (!reducedMotion() && canvas && item) frame(); else last = 0;
  }
  return {
    attach(c) { canvas = c; g2 = c.getContext('2d'); },
    show,
    rotate(dx, dy) { view.held = true; view.theta += dx; view.phi = Math.max(0.2, Math.min(Math.PI - 0.2, view.phi + dy)); frame(); clearTimeout(view.t); view.t = setTimeout(() => { view.held = false; frame(); }, 1600); },
    zoom(k) { view.zoom = Math.max(0, Math.min(0.85, view.zoom + (k > 1 ? -0.17 : 0.17))); frame(); },
    state: () => ({ id, renders, zoom: +view.zoom.toFixed(2) }),
    dispose() {
      if (raf) cancelAnimationFrame(raf); raf = 0;
      clearTimeout(view.t);
      clear();
      camera.remove(coax);
      for (const l of [hemi, key, rim, fill, coax]) l.dispose && l.dispose();
      canvas = null; g2 = null;
    }
  };
}
