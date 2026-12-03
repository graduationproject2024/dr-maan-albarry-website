// Vision simulator — sky and image-based lighting.
// One procedural equirectangular sky (gradient, sun or moon, clouds, stars) is drawn per lighting condition. The same
// picture is (1) the sky dome seen behind the street and (2) prefiltered into the environment map that lights every
// physically based material in all three layers (reflections in glass, car paint, the laptop's aluminium, the phone).
// One light source for everything keeps the three layers consistent with each other.
import * as THREE from 'three';
import { fbm, seeded } from './kit.js';

/** sRGB hex → linear [r, g, b]. */
export const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mix = (a, b, t) => { const k = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const toSRGB = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const byte = (c) => Math.round(255 * Math.min(1, toSRGB(Math.max(0, c))));

/**
 * Draw the sky into an equirectangular canvas texture (three.js convention: u = atan2(d.z, d.x) / 2π + 0.5,
 * v = asin(d.y) / π + 0.5, canvas row 0 = zenith).
 */
export function skyTexture(kit, P, { w = 1024, h = 512, key = null } = {}) {
  // the smooth sky is computed at half resolution and scaled up; stars are drawn at full resolution afterwards
  return kit.canvas(w, h, (x) => {
    const half = drawSky(P, w / 2, h / 2);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(half, 0, 0, w, h);
    if (P.stars) {
      // a city sky: light pollution leaves only the brighter stars, fewer towards the glowing horizon
      const r = seeded(P.cloudSeed * 7 + 1);
      for (let i = 0; i < 420; i++) {
        const sx = r() * w, sy = Math.pow(r(), 1.6) * h * 0.44, a = Math.pow(r(), 2.2);
        if (a < 0.08 + 0.5 * (sy / (h * 0.44))) continue;
        x.fillStyle = `rgba(215,222,240,${(0.25 + a * 0.6).toFixed(2)})`; x.fillRect(sx, sy, 1, 1);
      }
    }
  }, { aniso: 4, key });
}

function drawSky(P, w, h) {
  const sv = new THREE.Vector3(...P.sun.dir).normalize();
  const sun = [sv.x, sv.y, sv.z];
  const zen = lin(P.sky[0]), mid = lin(P.sky[1]), hor = lin(P.sky[2]), gnd = lin(P.groundEnv), glowC = lin(P.sunGlow), cloudC = lin(P.cloudColor), disc = lin(P.discColor);
  const horDim = hor.map((x) => x * 0.7);
  const cloud = fbm(P.cloudSeed, 8, 5);
  const c2 = document.createElement('canvas');
  c2.width = w; c2.height = h;
  const ctx = c2.getContext('2d');
  const img = ctx.createImageData(w, h);
  const out = [0, 0, 0];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / w;
    const phi = (u - 0.5) * Math.PI * 2, el = (0.5 - (j + 0.5) / h) * Math.PI;
    const ce = Math.cos(el);
    const dx = ce * Math.cos(phi), dy = Math.sin(el), dz = ce * Math.sin(phi);
    let c;
    if (el >= 0) {
      const t = Math.pow(el / (Math.PI / 2), 0.55);
      c = t < 0.35 ? mix(hor, mid, t / 0.35) : mix(mid, zen, (t - 0.35) / 0.65);
      // clouds: soft fractal noise, flattened towards the horizon
      const cu = u * 8, cv = 0.9 / Math.max(0.08, Math.tan(el + 0.06));
      let k = cloud(cu, cv) - (1 - P.clouds * 0.55);
      k = Math.max(0, Math.min(1, k * 2.6)) * Math.min(1, el * 9);
      if (k > 0) c = mix(c, cloudC, k * 0.85);
    } else {
      c = mix(horDim, gnd, -el * 6); // below the horizon: ground and building fronts, seen only in reflections
    }
    const cosA = dx * sun[0] + dy * sun[1] + dz * sun[2];
    const ang = Math.acos(Math.max(-1, Math.min(1, cosA)));
    if (el > -0.05) {
      const g = P.glow * (Math.exp(-ang * ang / 0.02) * 0.8 + Math.exp(-ang * ang / 0.35) * 0.35);
      c = [c[0] + glowC[0] * g, c[1] + glowC[1] * g, c[2] + glowC[2] * g];
    }
    if (ang < P.discRad) c = disc.map((x) => x * P.discGain);
    out[0] = byte(c[0]); out[1] = byte(c[1]); out[2] = byte(c[2]);
    const k = (j * w + i) * 4;
    img.data[k] = out[0]; img.data[k + 1] = out[1]; img.data[k + 2] = out[2]; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c2;
}

const SKY_VS = /* glsl */`varying vec3 vDir; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vDir = wp.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * wp; }`;
const SKY_FS = /* glsl */`
uniform sampler2D tSky; uniform float uGain; varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
  gl_FragColor = vec4(texture2D(tSky, uv).rgb * uGain, 1.0);
}`;

/** The sky dome: a large sphere drawn behind everything with the equirectangular sky (same mapping as the IBL). */
export function skyDome(kit, tex, gain = 1) {
  const m = kit.mat(new THREE.ShaderMaterial({ uniforms: { tSky: { value: tex }, uGain: { value: gain } }, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false }));
  const dome = kit.mesh(new THREE.SphereGeometry(1000, 48, 24), m);
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  return dome;
}

/** Prefiltered environment (PMREM) for physically based materials; null without a renderer. */
export function environment(kit, renderer, tex, key) {
  if (!renderer) return null;
  const rt = kit.cached(`env|${key}`, () => {
    const gen = new THREE.PMREMGenerator(renderer);
    const prev = tex.mapping;
    tex.mapping = THREE.EquirectangularReflectionMapping;
    const out = gen.fromEquirectangular(tex);
    tex.mapping = prev;
    gen.dispose();
    return out;
  });
  return rt.texture;
}
