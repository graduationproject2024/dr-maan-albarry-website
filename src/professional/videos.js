// ============================================================
// VIDEO LIBRARY — "مكتبة الفيديوهات" / "Video Library".
//
// Five surgical videos on Dr. Maan's YouTube channel (owner brief 2026-11-30; each ID checked against YouTube on
// 2026-11-30). Links are built only from a validated 11-character ID, to the canonical watch URL; nothing from YouTube
// is embedded or loaded by the site (no iframe, no script, no API). `thumb` is a local 16:9 image or null: V03's
// YouTube preview shows a patient, so it gets the labelled fallback instead. `youtubeTitle` is the title on YouTube.
// Held wording (unverified priority or award claims) is left out until it is verified.
// `homeSafe`: the local preview image was assessed by engineering (2026-12-06; not a physician or owner approval, owner confirmation pending) as non-surgical and non-identifying: it shows no surgical field (V02 a drawn paintbrush, V05 the
// title slide), so it may appear on the home page.
// `consent`: a per-video publication record. A preview that shows the operated eye may appear on the home page only when
// its record names the home page in `scope`. V01 is the only such video: the owner stated in chat on 2026-12-17 that the
// patient agreed to publication of this thumbnail and chose to show it on the home page and in the library. That consent
// is owner-reported; no signed document is on file (`documentReference: null`). It covers V01's thumbnail only.
// `homeVisible` = a local thumbnail AND (homeSafe OR a consent record whose scope names the home page). Every other preview
// shows the operated eye and stays on /videos/, behind the viewing notice; the home page draws a typographic plate for those.
// Every card, on the home page and in the library, keeps its surgical-footage label and opens on YouTube (no embed).
// ============================================================

export const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
export const YOUTUBE_CHANNEL = 'https://www.youtube.com/@drmaanalbarry3195';

/** Canonical watch URL for a validated ID; throws on anything else, so a malformed ID can never become a link. */
export function youtubeUrl(id) {
  if (typeof id !== 'string' || !YOUTUBE_ID.test(id)) throw new Error(`invalid YouTube id "${id}"`);
  return `https://www.youtube.com/watch?v=${id}`;
}

/** Does this consent record allow the thumbnail on the home page? Only an explicit scope naming it does. */
export const consentAllowsHome = (consent) => Boolean(consent && typeof consent.scope === 'string' && /\bhome\b/.test(consent.scope) && consent.source);
/** May this video's local preview image appear on the home page? */
export const isHomeVisible = (x) => Boolean(x && x.thumb && (x.homeSafe || consentAllowsHome(x.consent)));

const v = (id, youtubeId, thumb, youtubeTitle, title, summary, { homeSafe = false, consent = null } = {}) => {
  const rec = { id, youtubeId, thumb, youtubeTitle, title: Object.freeze(title), summary: Object.freeze(summary), surgical: true, homeSafe: Boolean(thumb && homeSafe), consent: consent && Object.freeze({ ...consent }) };
  return Object.freeze({ ...rec, homeVisible: isHomeVisible(rec) });
};

export const VIDEOS = Object.freeze([
  v('V01', 'dan-NlZ-yj8', 'images/videos/dan-NlZ-yj8.webp', 'Novel removal of free floating iris cyst',
    { ar: 'إزالة كيس القزحية العائم', en: 'Removing a free-floating iris cyst' },
    { ar: 'تقنية جراحية مبتكرة لإزالة كيس القزحية الحرّ العائم داخل العين.', en: 'An innovative surgical technique to remove a free-floating iris cyst inside the eye.' },
    { consent: { scope: 'thumbnail: home + library', source: 'Owner in chat, 2026-12-17: patient agreed to publication of the requested thumbnail', documentReference: null } }),
  v('V02', 'X2RHuF1aGqk', 'images/videos/X2RHuF1aGqk.webp', 'Varieties of Uveitic cataract surgery management',
    { ar: 'الماء الأبيض لدى مرضى الالتهابات العنبية', en: 'Cataract surgery in patients with uveitis' },
    { ar: 'تقنية جراحية لإزالة الماء الأبيض لدى مرضى الالتهابات العنبية، قدّمها د. معن في عدة مؤتمرات علمية دولية.', en: 'A surgical technique for removing cataract in patients with uveitis, which Dr. Maan has presented at several international scientific conferences.' }, { homeSafe: true }),
  v('V03', 'vCjOnks3wkU', null, 'Management of Traumatic Aphakia by Fugo blade, optic capture and pinhole pupilloplasty',
    { ar: 'استعادة الإبصار بعد فقد عدسة العين إثر حادث', en: 'Restoring sight after losing the eye’s lens in an accident' },
    { ar: 'استعادة الإبصار لمريض فقد عدسة العين إثر حادث مروري، بزراعة عدسة داخل العين بتقنية احتجاز الجزء البصري للعدسة (Optic Capture) وإعادة ترميم حدقة العين (Pupilloplasty) في حالة إصابية معقدة.', en: 'Restoring sight for a patient who lost the eye’s lens in a road accident: a lens implant with optic capture and repair of the pupil (pupilloplasty) in a complex injury.' }),
  v('V04', 'nobeI7h9b9o', 'images/videos/nobeI7h9b9o.webp', 'Novel flanged scleral fixation of single piece IOL',
    { ar: 'تثبيت العدسة في الصلبة دون خيوط', en: 'Sutureless scleral fixation of a lens' },
    { ar: 'تقنية جراحية جديدة لتثبيت العدسات أحادية القطعة في الصلبة دون خيوط جراحية (Flanged Scleral Fixation).', en: 'A new surgical technique to fix single-piece lens implants in the sclera without stitches (flanged scleral fixation).' }),
  v('V05', 'PhPSxuRjOQs', 'images/videos/PhPSxuRjOQs.webp', 'Simplified Double Flanged CTS (Ahmed segment)',
    { ar: 'إعادة تثبيت العدسة المزروعة المنزاحة', en: 'Re-fixing a dislocated lens implant' },
    { ar: 'تقنية جراحية مبسّطة لإعادة تثبيت العدسة المزروعة المنزاحة إثر إصابة، باستخدام دعامة أحمد الجزئية لمحفظة العدسة (Ahmed CTS) وتقنية التثبيت مزدوج النهايات المتفلنجة (Double-Flanged Fixation).', en: 'A simplified technique to re-fix a lens implant that moved out of place after an injury, using the Ahmed capsular tension segment (Ahmed CTS) and double-flanged fixation.' }, { homeSafe: true })
]);

/** Videos whose ID is valid; each gets its canonical URL. */
export const publishedVideos = () => VIDEOS.filter(x => YOUTUBE_ID.test(x.youtubeId)).map(x => ({ ...x, url: youtubeUrl(x.youtubeId) }));

/** The video shown first in the library and on the home page (editorial choice; its preview must be home-visible). */
export const VIDEO_FEATURED = 'V05';
/** Library order: the featured video, then the rest in manifest order. */
export function libraryVideos() {
  const all = publishedVideos();
  const f = all.find(x => x.id === VIDEO_FEATURED) || all[0];
  return f ? [f, ...all.filter(x => x !== f)] : [];
}
/** Home page: the featured video (with a home-visible preview) and up to `n` supporting videos, home-visible previews first. */
export function homeVideos(n = 2) {
  const [first, ...rest] = libraryVideos();
  const featured = first && first.homeVisible ? first : rest.find(x => x.homeVisible) || first || null;
  const others = libraryVideos().filter(x => !featured || x.id !== featured.id);
  return { featured, supporting: [...others.filter(x => x.homeVisible), ...others.filter(x => !x.homeVisible)].slice(0, n) };
}
