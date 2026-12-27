// Recovery helpers for lazily loaded chunks (vision simulator, Lens Lab, picture code).
//
// Failure this addresses (06_LENS_LAB_FINAL_RECOVERY.md, path F1): after a deploy, a page that was opened — or served
// from a cache — before the deploy still references the OLD hashed chunk names. Those files no longer exist, so every
// dynamic import 404s, and a plain "Try again" retries the same dead URL forever. When a chunk fails we ask the server
// for the current HTML of this page (no-store); if it points at a different entry script, this tab is running a stale
// build and ONE reload brings the visitor the current one. A sessionStorage guard keyed on the new build prevents a
// reload loop if the new build fails too.
//
// Second failure (2026-12-26): a dropped connection. The build tool adds a <link> for each file of a chunk before it
// imports it, once per page. A FAILED link spoils every later try: WebKit answers import() from the failed hint without
// asking the server again (even after a page reload), and a stylesheet that failed is never asked for again, so in every
// browser the viewer came back without its styles. loadChunk() fetches those files again before a new try.

const ENTRY_RE = /\/assets\/index-[\w-]+\.js/;
const GUARD_KEY = 'stale-build-reload';
/** The HTML check must not wait on the same stalled connection that made the chunk fail: give up after this. */
const CHECK_TIMEOUT_MS = 4000;

/** A repair is given up when nothing has arrived for this long, so the next try starts a new request (callers wait 20 s). */
const REPAIR_TIMEOUT_MS = 15000;
/** Links of lazily loaded files that failed and have not arrived since → their running repair, or null. */
const failedLinks = new Map();
if (typeof document !== 'undefined') {
  document.addEventListener('error', (e) => { // does not bubble: capture it
    if (e.target instanceof HTMLLinkElement && /^(modulepreload|stylesheet)$/.test(e.target.rel)) failedLinks.set(e.target, null);
  }, true);
}

async function fetchAgain(link) {
  if (link.rel === 'stylesheet') {
    const again = link.cloneNode();
    try {
      await withTimeout(new Promise((resolve, reject) => { again.onload = resolve; again.onerror = reject; link.after(again); }), REPAIR_TIMEOUT_MS);
    } catch {
      again.remove(); failedLinks.delete(again);
      throw new Error(`Unable to preload CSS for ${link.href}`);
    }
  } else {
    // a plain request replaces the failure WebKit remembers; the import then finds the file in the HTTP cache
    const ctl = new AbortController();
    let id;
    const arriving = () => { clearTimeout(id); id = setTimeout(() => ctl.abort(), REPAIR_TIMEOUT_MS); }; // a slow line is not a dead one
    try {
      arriving();
      const res = await fetch(link.href, { signal: ctl.signal });
      if (!res.ok) return;
      const body = res.body.getReader();
      while (!(await body.read()).done) arriving();
    } catch { return; } finally { clearTimeout(id); } // not repaired: the import reports it
  }
  link.remove();
  failedLinks.delete(link);
}
function repair(link) { // shared: two viewers may start at the same time
  if (!failedLinks.get(link)) failedLinks.set(link, fetchAgain(link).finally(() => { if (failedLinks.has(link)) failedLinks.set(link, null); }));
  return failedLinks.get(link);
}

const allLinks = () => typeof document === 'undefined' ? [] : [...document.querySelectorAll('link[rel="modulepreload"], link[rel="stylesheet"]')];
const filesOf = new Map(); // chunk name → the files its first import added a link for

function importChunk(name, load) {
  if (filesOf.has(name)) return load();
  const before = new Set(allLinks());
  const loading = load(); // the build tool adds the links before this returns
  filesOf.set(name, new Set(allLinks().filter((l) => !before.has(l)).map((l) => l.href)));
  return loading;
}

/**
 * Runs the dynamic import of chunk `name`; its own files that failed before are asked for again first (never those of
 * another chunk: a request that hangs there must not hold this one up). Rejects while one of its stylesheets is still
 * missing: a viewer without its styles is not a success. If the import fails and files that failed do arrive when
 * asked again (WebKit still remembers a failure from before a page reload), it imports once more. A chunk that the build
 * tool adds no link for (it needs no other file) has nothing to repair: its failure is reported at once.
 */
export async function loadChunk(name, load) {
  const own = () => [...failedLinks.keys()].filter((l) => filesOf.get(name)?.has(l.href));
  await Promise.allSettled(own().map((l) => failedLinks.get(l))); // one that is already running; if it fails, ask again below
  const tried = own();
  await Promise.all(tried.map(repair));
  try {
    return await importChunk(name, load);
  } catch (err) {
    if (!isChunkError(err) || !filesOf.get(name)?.size) throw err;
    await new Promise((r) => { setTimeout(r); }); // the links report their errors
    // a script shared with another chunk has its link there, so every failed script counts here
    const failed = [...new Set([...own(), ...[...failedLinks.keys()].filter((l) => l.rel === 'modulepreload')])].filter((l) => !tried.includes(l));
    await Promise.allSettled(failed.map(repair));
    if (own().length || !failed.some((l) => !failedLinks.has(l))) throw err;
    return load();
  }
}

/** True for the errors browsers / Vite raise when a script or CSS chunk cannot be fetched or evaluated. */
export function isChunkError(err) {
  const m = String((err && (err.message || err)) || '');
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Failed to fetch|Load failed|NetworkError|ChunkLoadError|chunk-timeout/i.test(m);
}

/** Rejects with a recognisable error when `promise` takes longer than `ms` (the promise itself keeps running). */
export function withTimeout(promise, ms) {
  if (!(ms > 0) || !Number.isFinite(ms)) return promise;
  let id;
  const timer = new Promise((_, reject) => {
    id = setTimeout(() => { const e = new Error(`chunk-timeout after ${ms} ms`); e.timeout = true; reject(e); }, ms);
  });
  return Promise.race([promise, timer]).finally(() => clearTimeout(id));
}

function currentEntry() {
  const s = [...document.querySelectorAll('script[type="module"][src]')].map((e) => e.getAttribute('src')).find((src) => ENTRY_RE.test(src));
  const m = s && s.match(ENTRY_RE);
  return m ? m[0] : null;
}

/** The entry script the server now sends for this page, or null when it cannot tell (offline, no match). */
export async function serverEntry() {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const id = setTimeout(() => ctl && ctl.abort(), CHECK_TIMEOUT_MS);
  try {
    const res = await withTimeout(fetch(location.pathname + location.search, { cache: 'no-store', credentials: 'same-origin', signal: ctl ? ctl.signal : undefined }), CHECK_TIMEOUT_MS + 100);
    if (!res.ok) return null;
    const m = (await withTimeout(res.text(), CHECK_TIMEOUT_MS)).match(ENTRY_RE);
    return m ? m[0] : null;
  } catch { return null; } finally { clearTimeout(id); }
}

/**
 * After a chunk failure: reload once when this tab runs an older build than the server. Resolves true when a reload
 * was started (the caller should show nothing more), false otherwise (show the normal retry / static fallback).
 */
export async function recoverStaleBuild(err) {
  if (!isChunkError(err) || typeof location === 'undefined') return false;
  const mine = currentEntry();
  if (!mine) return false;
  const theirs = await serverEntry();
  if (!theirs || theirs === mine) return false;
  try {
    if (sessionStorage.getItem(GUARD_KEY) === theirs) return false; // already reloaded for this build once
    sessionStorage.setItem(GUARD_KEY, theirs);
  } catch { return false; } // no storage: cannot guard against a loop, so do not reload
  location.reload();
  return true;
}
