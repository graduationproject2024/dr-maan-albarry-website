// Vision simulator — intermediate layer (65 cm): a laptop on a café table, with a cup beside it.
// The laptop has an aluminium shell, a keyboard with individual keys, a trackpad, a glass bezel and a self-lit screen
// showing an ordinary web page (neutral everyday content, no medical advice). Everything in this layer shares one
// focus (the optics model blurs the layer as one object at 65 cm).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DEG, roundRect, mtx } from './kit.js';

const TABLE_Y = -0.243; // table top, metres below the eye
export const LAPTOP = { distanceM: 0.66, elDeg: -11.5, screenW: 0.30, screenH: 0.19 };

/** Place an object at a visual direction (azimuth right +, elevation up +) and distance from the eye, facing the eye. */
export function placeAt(obj, distM, azDeg, elDeg) {
  const az = azDeg * DEG, el = elDeg * DEG;
  obj.position.set(distM * Math.sin(az) * Math.cos(el), distM * Math.sin(el), -distM * Math.cos(az) * Math.cos(el));
  obj.lookAt(0, 0, 0);
  return obj;
}

function screenPage(kit, T, lang) {
  return kit.canvas(1024, 650, (x, w, h) => {
    const rtl = T.dir === 'rtl';
    const X = (px) => (rtl ? w - px : px);
    x.direction = T.dir; x.textBaseline = 'middle';
    // browser frame
    x.fillStyle = '#e9ebee'; x.fillRect(0, 0, w, 58);
    x.fillStyle = '#ffffff'; roundRect(x, 190, 11, w - 380, 34, 17); x.fill();
    x.fillStyle = '#5b6570'; x.font = `400 18px ${T.font}`; x.textAlign = 'center'; x.fillText(T.url, w / 2, 27);
    for (let i = 0; i < 3; i++) { x.fillStyle = ['#ef6a5e', '#f4bf4f', '#61c454'][i]; x.beginPath(); x.arc(rtl ? w - 26 - i * 22 : 26 + i * 22, 27, 7, 0, Math.PI * 2); x.fill(); }
    // page
    x.fillStyle = '#fbfaf7'; x.fillRect(0, 58, w, h - 58);
    x.fillStyle = '#18324a'; x.fillRect(0, 58, w, 64);
    x.textAlign = rtl ? 'right' : 'left';
    x.fillStyle = '#ffffff'; x.font = `700 30px ${T.font}`; x.fillText(T.site, X(40), 91);
    x.font = `400 19px ${T.font}`; x.fillStyle = '#c9d6e2';
    T.nav.forEach((n, i) => { x.textAlign = rtl ? 'left' : 'right'; x.fillText(n, rtl ? 40 + i * 120 : w - 40 - i * 120, 91); });
    x.textAlign = rtl ? 'right' : 'left';
    // picture: a painted waterfront at sunset (a large, low-detail feature)
    const ix = rtl ? 40 : w - 40 - 380, iy = 146, iw = 380, ih = 236, hz = iy + ih * 0.6;
    x.save(); x.beginPath(); x.rect(ix, iy, iw, ih); x.clip();
    const g = x.createLinearGradient(0, iy, 0, hz); g.addColorStop(0, '#7f9cc0'); g.addColorStop(0.6, '#f0b98a'); g.addColorStop(1, '#f8dfb0');
    x.fillStyle = g; x.fillRect(ix, iy, iw, ih);
    const sg = x.createRadialGradient(ix + iw * 0.66, hz - 8, 0, ix + iw * 0.66, hz - 8, 90); sg.addColorStop(0, 'rgba(255,246,220,1)'); sg.addColorStop(0.2, 'rgba(255,236,200,0.8)'); sg.addColorStop(1, 'rgba(255,220,170,0)');
    x.fillStyle = sg; x.fillRect(ix, iy, iw, ih);
    x.fillStyle = '#6d7c8e'; x.beginPath(); x.moveTo(ix, hz); for (let k = 0; k <= 12; k++) x.lineTo(ix + (iw * k) / 12, hz - 18 - 14 * Math.sin(k * 1.3) - (k % 3) * 6); x.lineTo(ix + iw, hz); x.fill();
    const sea = x.createLinearGradient(0, hz, 0, iy + ih); sea.addColorStop(0, '#c99a78'); sea.addColorStop(0.3, '#5b7d98'); sea.addColorStop(1, '#2a4a63');
    x.fillStyle = sea; x.fillRect(ix, hz, iw, iy + ih - hz);
    x.fillStyle = 'rgba(255,236,200,0.55)'; for (let k = 0; k < 9; k++) x.fillRect(ix + iw * 0.66 - 30 + ((k * 23) % 60), hz + 6 + k * 9, 24 - k * 2, 2);
    x.fillStyle = '#2c3640'; x.beginPath(); x.moveTo(ix + 70, hz + 34); x.lineTo(ix + 150, hz + 34); x.lineTo(ix + 138, hz + 48); x.lineTo(ix + 82, hz + 48); x.fill();
    x.beginPath(); x.moveTo(ix + 108, hz + 32); x.lineTo(ix + 108, hz - 34); x.lineTo(ix + 140, hz + 26); x.fill();
    x.restore();
    // headline and text
    const tx = rtl ? w - 40 : 40, tw = w - 80 - iw - 30;
    x.fillStyle = '#13212b'; x.font = `700 40px ${T.font}`;
    T.headline.forEach((line, i) => x.fillText(line, tx, 176 + i * 50, tw));
    x.fillStyle = '#b8955a'; x.fillRect(rtl ? w - 40 - 120 : 40, 262, 120, 5);
    x.fillStyle = '#3b4a55'; x.font = `400 24px ${T.font}`;
    T.paragraph.forEach((line, i) => x.fillText(line, tx, 306 + i * 38, tw));
    x.fillStyle = '#26343e'; x.font = `600 25px ${T.font}`; x.fillText(T.sub, tx, 432, w - 80);
    x.fillStyle = '#4a5660'; x.font = `400 22px ${T.font}`;
    T.more.forEach((line, i) => x.fillText(line, tx, 474 + i * 34, w - 80));
    x.fillStyle = '#d5dade';
    for (let i = 0; i < 3; i++) x.fillRect(rtl ? w - 40 - (900 - i * 140) : 40, 560 + i * 26, 900 - i * 140, 11);
    void lang;
  }, { key: `page|${lang}`, text: true });
}

/** Oiled oak with grain (detail 'lite', phones: half size; see scenes.js). */
function woodTexture(kit, detail) {
  const half = detail === 'lite' ? 2 : 1;
  return kit.data(1024 / half, 512 / half, 'oak', null, { key: 'oak' });
}

/** Prepare mode (kit with jobs): list the table's pictures, made in slices before the build. */
export function prepareTable(kit, P, T, { lang, detail }) {
  woodTexture(kit, detail);
  screenPage(kit, T, lang);
}

export function buildTable(kit, P, T, { lang, aspect, detail }) {
  const scene = new THREE.Scene();
  const hf = Math.atan(Math.tan(17 * DEG) * aspect) / DEG;
  // On narrow frames the laptop (≈26° wide) and the phone (≈10°) are fitted to the field so they never overlap down to a
  // 7:6 frame; at 16:10 this gives exactly the original −9° / 13.5° placement.
  const laptopAz = -Math.max(0, Math.min(9, hf - 13.4));

  scene.add(new THREE.HemisphereLight(new THREE.Color(P.hemi.sky), new THREE.Color(P.hemi.ground), P.mid.hemi));
  const key = new THREE.DirectionalLight(new THREE.Color(P.mid.keyColor), P.mid.key);
  key.position.set(...P.mid.keyDir).normalize().multiplyScalar(3);
  key.target.position.set(0, TABLE_Y, -0.75);
  key.position.add(key.target.position);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, near: 0.5, far: 6 });
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.004; key.shadow.radius = 6;
  scene.add(key, key.target);
  { // a warm café light above the table after dark (present but off by day: the light rig never changes)
    const l = new THREE.PointLight(new THREE.Color('#ffc98f'), P.mid.lamp, 3, 2);
    l.position.set(-0.4, 0.75, -0.9); scene.add(l);
  }

  // table: oiled oak with grain
  const wood = woodTexture(kit, detail);
  const top = kit.mesh(new RoundedBoxGeometry(2.4, 0.036, 1.0, 2, 0.008), kit.std({ map: wood, roughness: 0.48 }), { receive: true });
  top.position.set(0, TABLE_Y - 0.018, -0.82);
  scene.add(top);

  // cup and saucer (glazed ceramic), between the laptop and the phone
  const ceramic = kit.std({ color: new THREE.Color('#f2f0eb'), roughness: 0.18 });
  const cupX = 0.105 + (laptopAz < -4 ? 0.02 : 0), cupZ = -0.9;
  const lathe = (pts, seg = 36) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg);
  const cup = kit.mesh(lathe([[0, 0.002], [0.026, 0.002], [0.029, 0.008], [0.035, 0.05], [0.038, 0.074], [0.0355, 0.075], [0.033, 0.052], [0.027, 0.013], [0, 0.013]]), ceramic, { cast: true, receive: true });
  cup.position.set(cupX, TABLE_Y + 0.008, cupZ);
  const saucer = kit.mesh(lathe([[0, 0], [0.05, 0], [0.068, 0.006], [0.07, 0.009], [0.06, 0.007], [0.035, 0.005], [0, 0.005]]), ceramic, { cast: true, receive: true });
  saucer.position.set(cupX, TABLE_Y, cupZ);
  const coffee = kit.mesh(new THREE.CircleGeometry(0.033, 28), kit.std({ color: new THREE.Color('#3a2214'), roughness: 0.15 }));
  coffee.rotation.x = -Math.PI / 2; coffee.position.set(cupX, TABLE_Y + 0.075, cupZ);
  const handle = kit.mesh(new THREE.TorusGeometry(0.016, 0.0045, 10, 20, Math.PI * 1.2), ceramic, { cast: true });
  handle.position.set(cupX + 0.045, TABLE_Y + 0.05, cupZ); handle.rotation.z = -Math.PI * 0.6;
  scene.add(saucer, cup, coffee, handle);

  // laptop
  const laptop = new THREE.Group();
  const { screenW, screenH } = LAPTOP;
  const lidW = screenW + 0.024, lidH = screenH + 0.026;
  const alu = kit.std({ color: new THREE.Color('#a7adb3'), roughness: 0.38, metalness: 0.9 });
  const shell = kit.mesh(new RoundedBoxGeometry(lidW, lidH, 0.006, 2, 0.0028), alu, { cast: true });
  shell.position.z = -0.0034; laptop.add(shell);
  const bezel = kit.mesh(new THREE.PlaneGeometry(lidW - 0.002, lidH - 0.002), kit.std({ color: new THREE.Color('#0b0c0e'), roughness: 0.12, metalness: 0.2, envMapIntensity: 1.2 }));
  bezel.position.z = 0.0001; laptop.add(bezel);
  const screen = kit.mesh(new THREE.PlaneGeometry(screenW, screenH), kit.basic({ map: screenPage(kit, T, lang), color: new THREE.Color(P.screen, P.screen, P.screen) }));
  screen.position.set(0, 0.003, 0.0004); laptop.add(screen);
  const target = kit.mesh(new THREE.PlaneGeometry(lidW, lidH), kit.basic({}));
  target.visible = false; laptop.add(target);
  placeAt(laptop, LAPTOP.distanceM, laptopAz, LAPTOP.elDeg);
  scene.add(laptop);
  // keyboard base, lying on the table from the hinge towards the viewer
  laptop.updateMatrixWorld(true);
  const hinge = laptop.localToWorld(new THREE.Vector3(0, -lidH / 2, 0));
  const toEye = new THREE.Vector2(-hinge.x, -hinge.z).normalize();
  const base = new THREE.Group();
  const baseD = 0.215;
  base.add(kit.mesh(new RoundedBoxGeometry(lidW, 0.014, baseD, 2, 0.004), alu, { cast: true, receive: true }));
  const well = kit.mesh(new THREE.PlaneGeometry(lidW - 0.03, 0.11), kit.std({ color: new THREE.Color('#5c6167'), roughness: 0.6, metalness: 0.5 }));
  well.rotation.x = -Math.PI / 2; well.position.set(0, 0.0071, -baseD / 2 + 0.068); base.add(well);
  const keys = [];
  const kw = 0.0168, pitch = 0.0192;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) {
    if (r === 4 && c > 3 && c < 10) continue;
    keys.push(mtx(-6.5 * pitch + c * pitch, 0.0078, -baseD / 2 + 0.02 + r * pitch, 0, 0, 0, 1, 1, 1));
  }
  keys.push(mtx(0, 0.0078, -baseD / 2 + 0.02 + 4 * pitch, 0, 0, 0, 5.6, 1, 1)); // space bar
  base.add(kit.instances(new RoundedBoxGeometry(kw, 0.0016, kw, 1, 0.0006), kit.std({ color: new THREE.Color('#1c1e21'), roughness: 0.55 }), keys, { receive: true }));
  const pad = kit.mesh(new THREE.PlaneGeometry(0.11, 0.068), kit.std({ color: new THREE.Color('#9aa0a6'), roughness: 0.28, metalness: 0.6 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.00705, baseD / 2 - 0.048); base.add(pad);
  base.position.set(hinge.x + toEye.x * baseD / 2, TABLE_Y + 0.007, hinge.z + toEye.y * baseD / 2);
  base.rotation.y = Math.atan2(toEye.x, toEye.y);
  scene.add(base);
  { // the screen lights the keyboard a little after dark
    const g = new THREE.PointLight(new THREE.Color('#dfe8ff'), P.mid.screenGlow, 0.5, 2);
    g.position.copy(laptop.localToWorld(new THREE.Vector3(0, -0.02, 0.08))); scene.add(g);
  }
  return { scene, target };
}
