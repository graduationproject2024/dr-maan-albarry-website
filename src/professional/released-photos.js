// Photographs released after the gallery's first set (V5, docs/implementation/v5-launch/PHOTO_PUBLICATION.md).
// A photo is here only when the newPhotos flag is on AND content/photo-publication.json marks it "released" AND
// MEDIA_SOURCE supplies its files. Captions come with the files, from the restricted source, never from this repository.
//
// In the bundle the list is the constant __RELEASED_PHOTOS__ (vite.config.js). In Node (vite.config, prerender, tests)
// it is read from disk. The checks that stop a bad release are in scripts/media/verify.mjs, not here.
import { effectiveFlags } from '../../feature-flags.js';

/** Where each MEDIA_SOURCE keeps its manifest and files, relative to the repository root. */
export const MEDIA_SOURCES = Object.freeze({
  fixtures: Object.freeze({ manifest: 'tests/fixtures/media/photo-publication.json', media: 'tests/fixtures/media/files' }), // drawn test images
  restricted: Object.freeze({ manifest: 'content/photo-publication.json', media: '.released-media' }) // deployment only
});

function fromDisk() {
  const env = process.env;
  const source = MEDIA_SOURCES[env.MEDIA_SOURCE];
  if (!source || !effectiveFlags(env).newPhotos) return [];
  const fs = process.getBuiltinModule('node:fs');
  const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
  return read(source.manifest).photos.filter((p) => p.status === 'released').map((p) => ({
    id: p.id,
    consentRef: p.consentRef,
    files: p.files.map((f) => ({ name: f.name, width: f.width, height: f.height })),
    text: read(`${source.media}/${p.captionId}.json`)
  }));
}

export const RELEASED_PHOTOS = typeof __RELEASED_PHOTOS__ !== 'undefined' ? __RELEASED_PHOTOS__ : fromDisk();

/** A released record as a gallery entry (the shape of photo() in gallery.js). */
export function releasedEntry({ id, consentRef, files, text }, dir) {
  const sizes = [...files].sort((a, b) => a.width - b.width);
  const largest = sizes.at(-1);
  return Object.freeze({
    id,
    category: text.category,
    image: `${dir}${largest.name}`,
    thumb: `${dir}${sizes[0].name}`,
    srcset: sizes.map((f) => `${dir}${f.name} ${f.width}w`).join(', '),
    width: largest.width, height: largest.height,
    year: text.year ?? null, event: text.event ?? null, location: text.location ?? null,
    title: text.title, caption: text.caption, alt: text.alt,
    publicationStatus: 'published',
    permission: Object.freeze({ documented: true, reference: consentRef, ...(text.patientPrivacyReviewed === true ? { patientPrivacyReviewed: true } : {}) }),
    exifStripped: true // verify.mjs refuses any file that carries metadata
  });
}
