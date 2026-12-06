// Vision simulator — near layer (40 cm): a phone held in the right hand.
// The phone has a rounded aluminium frame, a glass front that reflects the sky and a self-lit screen with an ordinary
// message conversation (legible text, neutral everyday content). The hand: the thumb lies over the lower right of the
// screen, the finger tips curl round the left edge (the palm is behind the phone; the whole hand is below the picture).
import * as THREE from 'three';
import { roundRect, roundedShape } from './kit.js';
import { placeAt } from './table.js';

export const PHONE = { distanceM: 0.40, elDeg: -9.5, w: 0.072, h: 0.152 };
const Y = new THREE.Vector3(0, 1, 0);

function screenTexture(kit, T, lang) {
  return kit.canvas(512, 1080, (x, w, h) => {
    const rtl = T.dir === 'rtl';
    x.clearRect(0, 0, w, h);
    x.save(); roundRect(x, 0, 0, w, h, 60); x.clip();
    x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, w, h);
    x.direction = T.dir; x.textBaseline = 'middle';
    // status bar + conversation header
    // a coloured app bar from the top edge to the conversation (a large, even feature)
    x.fillStyle = '#1f6f63'; x.fillRect(0, 0, w, 186);
    x.fillStyle = '#ffffff'; x.font = `600 28px ${T.font}`; x.textAlign = 'center'; x.fillText(T.phoneTime, rtl ? w - 70 : 70, 40);
    x.fillStyle = '#0b0d10'; roundRect(x, w / 2 - 62, 18, 124, 36, 18); x.fill(); // camera island
    x.fillStyle = '#e8c9a4'; x.beginPath(); x.arc(rtl ? w - 72 : 72, 130, 32, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#5a4630'; x.font = `600 30px ${T.font}`; x.fillText(T.contact.slice(0, 1), rtl ? w - 72 : 72, 132);
    x.textAlign = rtl ? 'right' : 'left';
    x.fillStyle = '#ffffff'; x.font = `700 34px ${T.font}`; x.fillText(T.contact, rtl ? w - 124 : 124, 118);
    x.fillStyle = '#cfe5df'; x.font = `400 22px ${T.font}`; x.fillText(T.online, rtl ? w - 124 : 124, 152);
    // messages
    let y = 222;
    const bubble = (text, mine) => {
      x.font = `400 27px ${T.font}`;
      const lines = [];
      let cur = '';
      for (const word of text.split(' ')) { const t = cur ? `${cur} ${word}` : word; if (x.measureText(t).width > 320 && cur) { lines.push(cur); cur = word; } else cur = t; }
      lines.push(cur);
      const bw = Math.min(380, Math.max(...lines.map((l) => x.measureText(l).width)) + 44), bh = lines.length * 37 + 26;
      const left = mine !== rtl;
      const bx = left ? w - 28 - bw : 28;
      x.fillStyle = mine ? '#d3efd9' : '#ffffff';
      roundRect(x, bx, y, bw, bh, 26); x.fill();
      x.fillStyle = '#18232b';
      x.textAlign = rtl ? 'right' : 'left';
      lines.forEach((l, i) => x.fillText(l, rtl ? bx + bw - 22 : bx + 22, y + 32 + i * 37));
      y += bh + 22;
    };
    x.fillStyle = '#8a959e'; x.font = `500 22px ${T.font}`; x.textAlign = 'center'; x.fillText(T.today, w / 2, y + 6); y += 36;
    T.chat.forEach(([mine, text]) => bubble(text, mine));
    // compose bar
    x.fillStyle = '#ffffff'; x.fillRect(0, h - 150, w, 150);
    x.fillStyle = '#eef1f4'; roundRect(x, 28, h - 128, w - 140, 64, 32); x.fill();
    x.fillStyle = '#8a959e'; x.font = `400 28px ${T.font}`; x.textAlign = rtl ? 'right' : 'left'; x.fillText(T.compose, rtl ? w - 156 : 56, h - 95);
    x.fillStyle = '#1f7a66'; x.beginPath(); x.arc(rtl ? 64 : w - 64, h - 96, 34, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#111a22'; roundRect(x, w / 2 - 80, h - 26, 160, 8, 4); x.fill();
    x.restore();
  }, { key: `chat|${lang}`, text: true });
}

/** A rounded limb segment (capsule) from a to b. */
function segment(kit, geoCache, mat, a, b, r) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length();
  const k = `${r.toFixed(4)}|${len.toFixed(4)}`;
  if (!geoCache.has(k)) geoCache.set(k, kit.geo(new THREE.CapsuleGeometry(r, len, 6, 14)));
  const m = kit.mesh(geoCache.get(k), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(Y, d.normalize());
  return m;
}

/** Prepare mode (kit with jobs): list the phone's picture, made before the build. */
export function preparePhone(kit, P, T, { lang }) {
  screenTexture(kit, T, lang);
}

export function buildPhone(kit, P, T, { lang, aspect }) {
  const scene = new THREE.Scene();
  const hf = Math.atan(Math.tan(17 * Math.PI / 180) * aspect) * 180 / Math.PI;
  const phoneAz = Math.max(0, Math.min(13.5, hf - 5.6));
  const phone = new THREE.Group();
  const { w: pw, h: ph } = PHONE;

  // body: rounded aluminium frame, glass front and back
  const depth = 0.0064, bev = 0.0008;
  const bodyGeo = new THREE.ExtrudeGeometry(roundedShape(pw + 0.006 - 2 * bev, ph + 0.006 - 2 * bev, 0.011), { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 12 });
  bodyGeo.translate(0, 0, -depth - bev);
  const glassBlack = kit.std({ color: new THREE.Color('#07080a'), roughness: 0.08, metalness: 0.3, envMapIntensity: 1.3 });
  const frame = kit.std({ color: new THREE.Color('#3b3f45'), roughness: 0.35, metalness: 0.9 }); // graphite aluminium
  phone.add(kit.mesh(bodyGeo, [glassBlack, frame]));
  const screen = kit.mesh(new THREE.PlaneGeometry(pw, ph), kit.basic({ map: screenTexture(kit, T, lang), color: new THREE.Color(P.screen, P.screen, P.screen), transparent: true }));
  screen.position.z = 0.0003; phone.add(screen);
  const target = kit.mesh(new THREE.PlaneGeometry(pw + 0.006, ph + 0.006), kit.basic({}));
  target.visible = false; phone.add(target);

  // the right hand (matte skin; nails a little glossier)
  const skin = kit.phys({ color: new THREE.Color(P.skin), roughness: 0.58, sheen: 0.4, sheenColor: new THREE.Color('#ffd9c8'), sheenRoughness: 0.6 });
  const nail = kit.std({ color: new THREE.Color('#e7c0b0'), roughness: 0.32 });
  const cache = new Map();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const chain = (pts, radii) => { for (let i = 0; i < pts.length - 1; i++) phone.add(segment(kit, cache, skin, pts[i], pts[i + 1], radii[i])); };
  // thumb: from the base of the hand at the lower right, over the screen edge
  // 2026-12-03: the hand holds the phone low, so it stays just below the picture (the picture shows 17° below the line
  // of sight; the phone runs out of the frame at the bottom): simple shapes up close read as rubber, not skin.
  const thumb = [V(0.062, -0.152, -0.006), V(0.053, -0.118, 0.003), V(0.041, -0.093, 0.009), V(0.032, -0.077, 0.011)];
  chain(thumb, [0.0135, 0.0112, 0.0098]);
  const tipDir = new THREE.Vector3().subVectors(thumb[3], thumb[2]).normalize();
  const nailM = kit.mesh(kit.geo(new THREE.SphereGeometry(1, 16, 10)), nail);
  nailM.scale.set(0.0068, 0.0085, 0.0024);
  nailM.position.copy(thumb[3]).addScaledVector(tipDir, -0.004).add(V(0, 0, 0.0085));
  nailM.quaternion.setFromUnitVectors(Y, tipDir);
  phone.add(nailM);
  const ball = kit.mesh(kit.geo(new THREE.SphereGeometry(1, 20, 14)), skin); // base of the thumb
  ball.scale.set(0.024, 0.032, 0.016); ball.position.set(0.058, -0.134, -0.01); phone.add(ball);
  // finger tips curling round the left edge from behind
  [[-0.07, 0.0088], [-0.09, 0.0092], [-0.11, 0.009], [-0.128, 0.0082]].forEach(([fy, r], i) => {
    chain([V(-0.02, fy + 0.004, -0.016), V(-pw / 2 - 0.002, fy, -0.011), V(-pw / 2 - 0.0025 + i * 0.0006, fy - 0.004, -0.0035)], [r * 0.86, r * 0.8]);
  });

  placeAt(phone, PHONE.distanceM, phoneAz, PHONE.elDeg);
  phone.rotateZ((lang === 'ar' ? 1 : -1) * 0.06);
  scene.add(phone);

  scene.add(new THREE.HemisphereLight(new THREE.Color(P.hemi.sky), new THREE.Color(P.hemi.ground), P.near.hemi));
  const key = new THREE.DirectionalLight(new THREE.Color(P.near.keyColor), P.near.key);
  key.position.set(...P.near.keyDir);
  scene.add(key);
  { // the screen lights the thumb after dark (present but off by day: the light rig never changes)
    const g = new THREE.PointLight(new THREE.Color('#e4ecff'), P.near.screenGlow, 0.2, 2);
    phone.updateMatrixWorld(true);
    g.position.copy(phone.localToWorld(V(0, -0.03, 0.04))); scene.add(g);
  }
  return { scene, target };
}
