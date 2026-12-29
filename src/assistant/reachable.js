// The entries a visitor can reach in this build: allowed by the feature flags, and pointing at a page that exists.
// An entry whose page another feature has not published yet is not offered; its fallback takes its place.
import { liveEntries } from '../../content/assistant/library.js';
import { sectionPage } from '../../site-routes.js';

const published = ({ page }) => !page || page === 'home' || Boolean(sectionPage(page));

export const reachableEntries = (flags) => liveEntries(flags).filter((e) => published(e.source));
