// Feature flags. This file is the only source. A flag goes on in one small commit; the reverse commit rolls it back.
//
// The bundle does not read this file's values: vite.config.js writes them in as __FLAG_*__ constants (define), so the
// code of a flag that is off is removed from the build. Node (vite.config, prerender, tests) reads them from here.
// tests/flags-off.spec.js proves that nothing of an off feature reaches the build (markers: flag-markers.js).

export const COMMITTED = Object.freeze({ chat: false, directBooking: false, clinicUpdates: false, newPhotos: false });

/** https origins of the separate services, no path, query or hash. A service flag without one stays off. */
export const SERVICE_URLS = Object.freeze({ directBooking: '', clinicUpdates: '' });

// Test-only overrides. They add to the committed values and are refused in a deployment (DEPLOY=1).
const URL_OVERRIDES = { directBooking: 'SITE_BOOKING_URL', clinicUpdates: 'SITE_UPDATES_URL' };
const TEST_ONLY = ['SITE_FLAGS', ...Object.values(URL_OVERRIDES)];

const printed = new Set();
const printOnce = (line) => { if (!printed.has(line)) { printed.add(line); console.warn(line); } };

/** The origin of a usable service address, or '' when the value is not a plain https origin. */
function httpsOrigin(value) {
  if (!value || /[?#]/.test(value)) return '';
  let url;
  try { url = new URL(value); } catch { return ''; }
  return url.protocol === 'https:' && !url.username && !url.password && url.pathname === '/' ? url.origin : '';
}

/** The values a build uses: { chat, directBooking, clinicUpdates, newPhotos, urls }. The last two arguments are for
 *  tests of the rules themselves, so that they do not depend on what this file commits. */
export function effectiveFlags(env = process.env, committed = COMMITTED, serviceUrls = SERVICE_URLS) {
  if (env.DEPLOY === '1') {
    const used = TEST_ONLY.filter(name => env[name]);
    if (used.length) throw new Error(`feature flags: ${used.join(', ')} is for tests only and cannot be used with DEPLOY=1`);
  }
  const listed = String(env.SITE_FLAGS || '').split(',').map(s => s.trim()).filter(Boolean);
  const unknown = listed.filter(name => !Object.hasOwn(committed, name));
  if (unknown.length) throw new Error(`feature flags: unknown name in SITE_FLAGS: ${unknown.join(', ')}`);
  const flags = Object.fromEntries(Object.keys(committed).map(name => [name, committed[name] || listed.includes(name)]));
  const urls = {};
  for (const [name, variable] of Object.entries(URL_OVERRIDES)) {
    const origin = httpsOrigin(env[variable] || serviceUrls[name]);
    if (flags[name] && !origin) {
      flags[name] = false;
      printOnce(`feature flags: ${name} stays off (no valid https origin)`);
    }
    urls[name] = flags[name] ? origin : '';
  }
  return { ...flags, urls };
}

// For modules that run both in the bundle and in Node (section-registry.js).
export const FLAG_CHAT = typeof __FLAG_CHAT__ !== 'undefined' ? __FLAG_CHAT__ : effectiveFlags().chat;
export const FLAG_BOOKING = typeof __FLAG_BOOKING__ !== 'undefined' ? __FLAG_BOOKING__ : effectiveFlags().directBooking;
export const FLAG_UPDATES = typeof __FLAG_UPDATES__ !== 'undefined' ? __FLAG_UPDATES__ : effectiveFlags().clinicUpdates;
export const FLAG_PHOTOS = typeof __FLAG_PHOTOS__ !== 'undefined' ? __FLAG_PHOTOS__ : effectiveFlags().newPhotos;
