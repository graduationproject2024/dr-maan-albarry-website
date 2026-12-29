// The one place that says how many pages the site has, for the specs that count them.
import { FLAGGED_SECTIONS, isPublished } from '../section-registry.js';

/** Pages with every flag off: per language the home, 12 section pages (privacy and data-rights since V5) and 7 procedure pages. */
const BASE_PAGES = 40;
/** Plus one page per language for each published section that a flag adds. */
export const EXPECTED_PAGES = BASE_PAGES + 2 * FLAGGED_SECTIONS.filter(isPublished).length;
