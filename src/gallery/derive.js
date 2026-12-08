// Pure, data-free gallery helpers (years, event collections). Kept apart from the photo manifest in
// src/professional/gallery.js so the lazy gallery viewer chunk does not pull the manifest into a shared chunk.

/** Landscape (wider than tall)? Used to keep portrait photographs out of the 3:2 home-page frames. */
export const isLandscape = p => Boolean(p && p.width > p.height);
/** Years that have at least one photograph, newest first (photos without a supplied year are never given one). */
export const yearsOf = list => [...new Set(list.map(p => p.year).filter(Boolean))].sort((a, b) => b - a);
const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Event collections: photographs whose supplied event name is identical, when an event has at least `min` photos.
 *  Nothing is merged by guesswork; most photos first, then the newest. → [{ id, event{ar,en}, ids, years, cover }] */
export function collectionsOf(list, min = 2) {
  const by = new Map();
  for (const p of list) {
    if (!p.event || !p.event.en) continue;
    const id = `ev-${slug(p.event.en)}`;
    if (!by.has(id)) by.set(id, { id, event: p.event, ids: [], years: new Set(), cover: p.id });
    const c = by.get(id);
    c.ids.push(p.id);
    if (p.year) c.years.add(p.year);
    if (!isLandscape(list.find(x => x.id === c.cover)) && isLandscape(p)) c.cover = p.id;
  }
  return [...by.values()].filter(c => c.ids.length >= min)
    .map(c => ({ ...c, years: [...c.years].sort((a, b) => a - b) }))
    .sort((a, b) => b.ids.length - a.ids.length || (b.years.at(-1) || 0) - (a.years.at(-1) || 0));
}
