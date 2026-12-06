// Structured data for the professional-journey pages (gallery, research, videos): the ItemList inside their
// CollectionPage (doctor-data.js buildSectionJsonLd). Used by the prerenderer and on client-side navigation, so both agree.
// Research: ScholarlyArticle for verified records only. Videos: a plain list of YouTube links (no VideoObject: the upload
// dates were not supplied, and nothing is invented to fill them).
import { publishedPhotos } from './gallery.js';
import { verifiedResearch, researchNewestFirst, researchUrl } from './research.js';
import { publishedVideos } from './videos.js';

/** ListItems for a section page, or undefined when the page has no list of its own. */
export function professionalListItems(key, lang, siteUrl) {
  const at = (i) => ({ '@type': 'ListItem', position: i + 1 });
  if (key === 'gallery') {
    return publishedPhotos().map((p, i) => ({
      ...at(i),
      item: { '@type': 'ImageObject', contentUrl: `${siteUrl}/${p.image}`, name: p.title[lang], caption: p.caption[lang], width: p.width, height: p.height, inLanguage: lang }
    }));
  }
  if (key === 'research') {
    return researchNewestFirst(verifiedResearch()).map((r, i) => {
      const v = r.verified;
      const ids = [v.doi && { '@type': 'PropertyValue', propertyID: 'DOI', value: v.doi }, v.pmid && { '@type': 'PropertyValue', propertyID: 'PMID', value: v.pmid }].filter(Boolean);
      return {
        ...at(i),
        item: {
          '@type': 'ScholarlyArticle', headline: v.title, name: v.title, datePublished: String(v.year), inLanguage: 'en',
          isPartOf: { '@type': 'Periodical', name: v.journal }, author: v.authors.map(name => ({ '@type': 'Person', name })),
          url: researchUrl(r), ...(v.doi && researchUrl(r) !== `https://doi.org/${v.doi}` ? { sameAs: `https://doi.org/${v.doi}` } : {}), ...(ids.length ? { identifier: ids } : {})
        }
      };
    });
  }
  if (key === 'videos') return publishedVideos().map((x, i) => ({ ...at(i), name: x.title[lang], url: x.url }));
  return undefined;
}
