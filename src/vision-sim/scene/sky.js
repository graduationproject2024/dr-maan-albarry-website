// Vision simulator — sky and image-based lighting.
// One procedural equirectangular sky (gradient, sun or moon, clouds, stars) is drawn per lighting condition. The same
// picture is (1) the sky dome seen behind the street and (2) prefiltered into the environment map that lights every
// physically based material in all three layers (reflections in glass, car paint, the laptop's aluminium, the phone).
// One light source for everything keeps the three layers consistent with each other.
import * as THREE from 'three';
import { seeded, PICTURE_2D } from './kit.js';
import { PIXELS } from './pixels.js';

/** sRGB hex → linear [r, g, b]. */
export const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

/** The numbers the per-pixel sky needs (pixels.js sky): linear colours and the normalised sun direction. */
function skyParams(P) {
  const sv = new THREE.Vector3(...P.sun.dir).normalize();
  return {
    sun: [sv.x, sv.y, sv.z],
    zen: lin(P.sky[0]), mid: lin(P.sky[1]), hor: lin(P.sky[2]), gnd: lin(P.groundEnv), glowC: lin(P.sunGlow), cloudC: lin(P.cloudColor), disc: lin(P.discColor),
    cloudSeed: P.cloudSeed, clouds: P.clouds, glow: P.glow, discRad: P.discRad, discGain: P.discGain,
  };
}

/**
 * Draw the sky into an equirectangular canvas texture (three.js convention: u = atan2(d.z, d.x) / 2π + 0.5,
 * v = asin(d.y) / π + 0.5, canvas row 0 = zenith).
 */
export function skyTexture(kit, P, { w = 1024, h = 512, key = null } = {}) {
  // the smooth sky is computed at half resolution and scaled up; stars are drawn at full resolution afterwards
  const hw = w / 2, hh = h / 2, args = skyParams(P);
  return kit.canvas(w, h, function* (x, W, H, c, pre) {
    const half = document.createElement('canvas');
    half.width = hw; half.height = hh;
    const hx = half.getContext('2d', PICTURE_2D);
    const img = hx.createImageData(hw, hh);
    img.data.set(pre || (yield* PIXELS.sky(hw, hh, args)));
    hx.putImageData(img, 0, 0);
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
  }, { aniso: 4, key, worker: { kind: 'sky', w: hw, h: hh, args } });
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
