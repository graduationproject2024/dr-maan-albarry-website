// ============================================================
// RESEARCH — "الأبحاث والدراسات العلمية المنشورة في المجلات الطبية المحكّمة" / "Research & Peer-Reviewed Publications".
//
// R01–R19 are the research topics Dr. Maan supplied (owner brief 2026-11-30), with the year he gave (`year`, which also
// places the record in the timeline). `topic` is his description (Arabic polished for typos only) with an English
// translation. `verified` is the matched publication record — { title, journal, year, authors, doi, pmid, url, volume,
// issue, pages } — taken from the verification matrix of 2026-11-30 (PubMed and Crossref; every record lists Dr. Maan as
// an author). `title` is the publication's own English title, `year` its publication year (which may differ from the
// supplied year). Optional bibliographic fields (doi, pmid, volume, issue, pages) are null until they are verified; the
// page renders each one only when it is present and never derives or guesses a value.
// `verified: null` means the publication record is still being confirmed: such a record shows only the topic summary,
// never a link, DOI or candidate title. Only verified records enter structured data (ScholarlyArticle).
// ============================================================

export const RESEARCH_CATEGORIES = Object.freeze([
  { id: 'cornea-refractive', ar: 'القرنية وتصحيح الإبصار', en: 'Cornea & refractive surgery' },
  { id: 'ocular-surface', ar: 'سطح العين', en: 'Ocular surface' },
  { id: 'cataract-iol', ar: 'الماء الأبيض والعدسات', en: 'Cataract & lens implants' },
  { id: 'glaucoma', ar: 'الماء الأزرق (الجلوكوما)', en: 'Glaucoma' },
  { id: 'retina', ar: 'الشبكية', en: 'Retina' },
  { id: 'uveitis-immunology', ar: 'الالتهابات العنبية والمناعة', en: 'Uveitis & immunology' },
  { id: 'genetics', ar: 'الوراثة وأمراض العيون', en: 'Genetics of eye disease' },
  { id: 'epidemiology-public-health', ar: 'صحة العين في المجتمع', en: 'Epidemiology & public health' }
]);

/** A verified publication record. `extra` holds the optional, separately verified fields { volume, issue, pages }. */
const ver = (title, journal, year, authors, doi, pmid, url, extra = {}) => Object.freeze({
  title, journal, year, authors: Object.freeze(authors), doi: doi || null, pmid: pmid || null, url,
  volume: extra.volume ?? null, issue: extra.issue ?? null, pages: extra.pages ?? null
});
const r = (id, year, category, ar, en, verified = null) => Object.freeze({ id, year, category, topic: Object.freeze({ ar, en }), verified });

export const RESEARCH = Object.freeze([
  r('R01', 2025, 'cornea-refractive',
    'تأخر التئام ظهارة القرنية بعد عمليات تصحيح الإبصار بالليزر السطحي، والعوامل المسببة له',
    'Delayed healing of the corneal epithelium after surface laser vision correction, and the factors that cause it',
    ver('Persistent epithelial defect following photorefractive keratectomy: A case presentation and review of contributing factors', 'Saudi Journal of Ophthalmology', 2025,
      ['Alabbasi OM', 'Al Barri MA', 'Alzahrani SA', 'Albadawi SA'], '10.4103/sjopt.sjopt_191_24', '41994238', 'https://pubmed.ncbi.nlm.nih.gov/41994238/', { volume: '40', issue: '1', pages: '88-91' })),
  r('R02', 2023, 'cataract-iol',
    'نتائج جراحة الماء الأبيض دون استخدام القطرات مقارنةً بالطريقة التقليدية',
    'Results of cataract surgery without eye drops compared with the conventional approach',
    ver('Clinical Outcomes of Phacoemulsification using Dropless Cataract Surgery Compared to Traditional Protocol using Preoperative and Post-operative Eye Drops', 'The Open Ophthalmology Journal', 2023,
      ['Albarry MO', 'Howldar SS', 'Alsaedi MG'], '10.2174/0118743641269187231005044429', null, 'https://doi.org/10.2174/0118743641269187231005044429', { volume: '17' })),
  r('R03', 2021, 'genetics',
    'اكتشاف طفرة جينية مرتبطة بمتلازمة واردنبرغ من النوع الثاني',
    'Discovery of a gene mutation associated with Waardenburg syndrome type 2',
    ver('Frameshift variant in MITF gene in a large family with Waardenburg syndrome type II and a co-segregation of a C2orf74 variant', 'PLoS One', 2021,
      ['Albarry MA', 'Latif M', 'Alreheli AQ', 'Awadh MA', 'Almatrafi AM', 'Albalawi AM', 'Basit S'], '10.1371/journal.pone.0246607', '33571247', 'https://pubmed.ncbi.nlm.nih.gov/33571247/', { volume: '16', issue: '2', pages: 'e0246607' })),
  r('R04', 2020, 'uveitis-immunology',
    'العوامل الوراثية والمناعية المرتبطة بمرض هارادا والالتهابات العنبية',
    'Genetic and immune factors associated with Harada disease and uveitis',
    ver('Genetic variations in autoimmune genes and VKH disease', 'International Ophthalmology', 2020,
      ['Albalawi AM', 'Al-Barry MA'], '10.1007/s10792-020-01407-3', '32974831', 'https://pubmed.ncbi.nlm.nih.gov/32974831/', { volume: '40', issue: '11', pages: '3175-3186' })),
  r('R05', 2020, 'glaucoma',
    'مأمونية استخدام شفرة كاهوك المزدوجة في العلاج الجراحي للماء الأزرق',
    'Safety of the Kahook Dual Blade in the surgical treatment of glaucoma',
    ver('The Safety of the Kahook Dual Blade in the Surgical Treatment of Glaucoma', 'Cureus', 2020,
      ['Barry M', 'Alahmadi MW', 'Alahmadi M', 'AlMuzaini A', 'AlMohammadi M'], '10.7759/cureus.6682', '31976190', 'https://pubmed.ncbi.nlm.nih.gov/31976190/', { volume: '12', issue: '1', pages: 'e6682' })),
  r('R06', 2020, 'epidemiology-public-health',
    'مستوى الوعي بمرض القرنية المخروطية لدى طلاب الجامعات',
    'Awareness of keratoconus among university students',
    ver('Level of awareness among non-medical students toward keratoconus, Abha, Saudi Arabia', 'Saudi Journal for Health Sciences', 2020,
      ['Abdulrahman Mohammed Al-Amri', 'Abdulhamid Saad Al-Ghamdi', 'Fatimah Ibrahim Al-Khabbaz', 'Amal Aziz Al-Qallaf', 'Jihan Jamal Siddiqui', 'Fatima Abdullah Al-Sadiq', 'Maan Abdullah Al-Barry'],
      '10.4103/sjhs.sjhs_228_19', null, 'https://doi.org/10.4103/sjhs.sjhs_228_19', { volume: '9', issue: '1', pages: '7' })),
  r('R07', 2019, 'ocular-surface',
    'بحث تجريبي حول تسريع التئام جروح القرنية وتحسين ترميم أنسجتها بتثبيط بروتين كونكسين 43',
    'An experimental study on speeding corneal wound healing and improving tissue repair by inhibiting the protein connexin 43',
    ver('Blocking connexin 43 accelerates corneal healing and improves tissue remodeling during the healing of diabetic rat corneas: A histological and immunohistochemical study', 'European Journal of Inflammation', 2019,
      ['Hossein M Elbadawy', 'Amany Elshawarby', 'Mona H Raafat', 'Nevine Bahaa', 'Mohi IM Abdul', 'Naif Aljuhani', 'Saleh Bahashwan', 'Heba M Eltahir', 'Maan Albarry', 'Mohit Parekh', 'Stefano Ferrari'],
      '10.1177/2058739219843389', null, 'https://doi.org/10.1177/2058739219843389', { volume: '17' })),
  r('R08', 2019, 'genetics',
    'اكتشاف متغيرات جينية جديدة مرتبطة بمتلازمة واردنبرغ الوراثية',
    'Discovery of new genetic variants associated with hereditary Waardenburg syndrome',
    ver('Whole genome genotyping mapped regions on chromosome 2 and 18 in a family segregating Waardenburg syndrome type II', 'Saudi Journal of Ophthalmology', 2019,
      ['Albarry MA', 'Alreheli AQ', 'Albalawi AM', 'Basit S'], '10.1016/j.sjopt.2019.09.004', '31920441', 'https://pubmed.ncbi.nlm.nih.gov/31920441/', { volume: '33', issue: '4', pages: '326-331' })),
  r('R09', 2018, 'cataract-iol',
    'نتائج تثبيت العدسات داخل العين بالقزحية باستخدام تقنية سيبسر الجراحية',
    'Results of fixing intraocular lenses to the iris using the Siepser surgical technique',
    ver('Outcome of Iris Fixation of Posterior Chamber Intraocular Lenses Using Siepser Sliding Knot Technique', 'The Egyptian Journal of Hospital Medicine', 2018,
      ['Abdulrahman A. Kaki', 'Maan A. Al-Barry', 'Ammar M. Al-Mahmood'], '10.12816/0042960', null, 'https://doi.org/10.12816/0042960', { volume: '70', issue: '1', pages: '39-41' })),
  r('R10', 2018, 'ocular-surface',
    'استخدام الأدوية المثبطة للمناعة في علاج جفاف العين',
    'The use of immunosuppressive medicines to treat dry eye'),
  r('R11', 2018, 'retina',
    'دواعي استخدام عقار أفاستين عن طريق الوريد ونتائجه العلاجية قصيرة المدى',
    'Indications for intravenous Avastin and its short-term treatment results'),
  r('R12', 2017, 'ocular-surface',
    'استخدام التاكروليموس في علاج الرمد الربيعي على المدى الطويل',
    'Long-term use of tacrolimus to treat vernal keratoconjunctivitis',
    ver('Long-term use of 0.003% tacrolimus suspension for treatment of vernal keratoconjunctivitis', 'Oman Journal of Ophthalmology', 2017,
      ['Al-Amri AM', 'Fiorentini SF', 'Albarry MA', 'Bamahfouz AY'], '10.4103/ojo.OJO_232_2014', '29118487', 'https://pubmed.ncbi.nlm.nih.gov/29118487/', { volume: '10', issue: '3', pages: '145-149' })),
  r('R13', 2017, 'epidemiology-public-health',
    'أنماط حالات طوارئ العيون في المدينة المنورة',
    'Patterns of eye emergencies in Madinah',
    ver('Patterns of ophthalmic emergencies presenting to a referral hospital in Medina City, Saudi Arabia', 'Saudi Journal of Ophthalmology', 2017,
      ['Alabbasi OM', 'Al-Barry M', 'Albasri RF', 'Khashim HF', 'Aloufi MM', 'Abdulaal MF', 'Alsaidalany DW', 'Alahmadi AS', 'Habeeb H', 'Aalam WA'],
      '10.1016/j.sjopt.2016.03.001', '29234226', 'https://pubmed.ncbi.nlm.nih.gov/29234226/', { volume: '31', issue: '4', pages: '243-246' })),
  r('R14', 2017, 'genetics',
    'تحديد المناطق الجينية المرتبطة بمتلازمة واردنبرغ باستخدام تقنية التسلسل الكامل للجينوم',
    'Identifying the genomic regions linked to Waardenburg syndrome with whole-genome sequencing'),
  r('R15', 2017, 'genetics',
    'اكتشاف طفرة جينية جديدة مرتبطة بالتهاب الشبكية الصباغي الوراثي لدى عائلة تمتد لستة أجيال',
    'Discovery of a new gene mutation associated with hereditary retinitis pigmentosa in a family spanning six generations',
    ver('Whole exome sequencing identified a novel single base pair insertion mutation in the EYS gene in a six generation family with retinitis pigmentosa', 'Congenital Anomalies (Kyoto)', 2018,
      ['Hashmi JA', 'Albarry MA', 'Almatrafi AM', 'Albalawi AM', 'Mahmood A', 'Basit S'], '10.1111/cga.12225', '28419563', 'https://pubmed.ncbi.nlm.nih.gov/28419563/', { volume: '58', issue: '1', pages: '10-15' })),
  r('R16', 2016, 'epidemiology-public-health',
    'انتشار اعتلال الشبكية السكري وعوامل الخطورة المرتبطة به في المدينة المنورة',
    'Prevalence of diabetic retinopathy and its risk factors in Madinah'),
  r('R17', 2016, 'uveitis-immunology',
    'العلاقة بين الجينات المرتبطة بفيتامين د ومرض هارادا المسبب للالتهابات العنبية',
    'The relationship between vitamin D–related genes and Harada disease, a cause of uveitis',
    ver('Sequence analysis of four vitamin D family genes (VDR, CYP24A1, CYP27B1 and CYP2R1) in Vogt-Koyanagi-Harada (VKH) patients: identification of a potentially pathogenic variant in CYP2R1', 'BMC Ophthalmology', 2016,
      ['Al-Barry MA', 'Albalawi AM', 'Sayf MA', 'Badawi A', 'Afzal S', 'Latif M', 'Samman MI', 'Basit S'], '10.1186/s12886-016-0354-6', '27716192', 'https://pubmed.ncbi.nlm.nih.gov/27716192/', { volume: '16', issue: '1', pages: '172' })),
  r('R18', 2015, 'genetics',
    'تحليل الجينات المرتبطة بمرض القرنية المخروطية ومراجعة الأدبيات العلمية',
    'Analysis of the genes associated with keratoconus, with a review of the scientific literature',
    ver('Sequence analysis of the VSX1 and SOD1 genes in families with Keratoconus and a review of the literature', 'Journal of Taibah University Medical Sciences', 2016,
      ['Huda S. Al-Raddadi', 'Ma\'an A. Al-Barry', 'Essa Al-Harbi', 'Mohammed I. Samman', 'Alia M. Albalawi', 'Sulman Basit'], '10.1016/j.jtumed.2015.08.004', null, 'https://doi.org/10.1016/j.jtumed.2015.08.004', { volume: '11', issue: '2', pages: '115-120' })),
  r('R19', 2013, 'retina',
    'العلاقة بين الإجهاد التأكسدي وانخفاض التعبير الجيني للإنزيمات المضادة للأكسدة واعتلال الشبكية السكري',
    'The relationship between oxidative stress, reduced gene expression of antioxidant enzymes and diabetic retinopathy',
    ver('Diabetic retinopathy is associated with oxidative stress and mitigation of gene expression of antioxidant enzymes', 'International Journal of General Medicine', 2013,
      ['El-Bab MF', 'Zaki NS', 'Mojaddidi MA', 'Al-Barry M', 'El-Beshbishy HA'], '10.2147/IJGM.S40665', '24092995', 'https://pubmed.ncbi.nlm.nih.gov/24092995/', { volume: '6', pages: '799-806' }))
]);

// A publication link must be https to PubMed or doi.org. Anything else is never rendered as a link.
const SAFE_URL = /^https:\/\/(pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/|doi\.org\/10\.\d{4,9}\/[^\s"'<>]+)$/;
/** The verified publication link of a record, or null. */
export const researchUrl = rec => (rec && rec.verified && typeof rec.verified.url === 'string' && SAFE_URL.test(rec.verified.url) ? rec.verified.url : null);
export const isVerifiedResearch = rec => Boolean(rec && rec.verified && rec.verified.title && rec.verified.journal && researchUrl(rec));
export const verifiedResearch = () => RESEARCH.filter(isVerifiedResearch);
/** Newest first by supplied year; within a year, by id. */
export const researchNewestFirst = (list = RESEARCH) => [...list].sort((a, b) => b.year - a.year || a.id.localeCompare(b.id));
export const researchYears = () => [...new Set(RESEARCH.map(x => x.year))].sort((a, b) => b - a);
export const researchCategory = id => RESEARCH_CATEGORIES.find(c => c.id === id) || null;

/** The publication shown first on the research page and on the home page (editorial choice; must be verified). */
export const RESEARCH_FEATURED = 'R03';
/** The featured record, or the newest verified record when the featured one is not (or no longer) verified. */
export function featuredResearch() {
  const pick = RESEARCH.find(r => r.id === RESEARCH_FEATURED);
  return isVerifiedResearch(pick) ? pick : researchNewestFirst(verifiedResearch())[0] || null;
}
/** 'verified' (linked publication record) or 'pending' (topic summary only, publication record being confirmed). */
export const researchStatus = rec => (isVerifiedResearch(rec) ? 'verified' : 'pending');

// Identifiers: shown (and linked) only when they have the right shape. Nothing is ever built from a guess.
const PMID = /^\d{1,9}$/;
const DOI = /^10\.\d{4,9}\/[^\s"'<>]+$/;
export const pubmedUrl = pmid => (typeof pmid === 'string' && PMID.test(pmid) ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` : null);
export const doiUrl = doi => (typeof doi === 'string' && DOI.test(doi) ? `https://doi.org/${doi}` : null);
/** The identifiers of a verified record that are present and well formed: [{ kind: 'PMID'|'DOI', value, url }]. */
export function researchIdentifiers(rec) {
  if (!isVerifiedResearch(rec)) return [];
  const v = rec.verified, out = [];
  if (pubmedUrl(v.pmid)) out.push({ kind: 'PMID', value: v.pmid, url: pubmedUrl(v.pmid) });
  if (doiUrl(v.doi)) out.push({ kind: 'DOI', value: v.doi, url: doiUrl(v.doi) });
  return out;
}
/** "16(2):e0246607" from the optional volume, issue and pages; '' when none is present. */
export function researchLocator(rec) {
  const v = (rec && rec.verified) || {};
  if (!v.volume && !v.pages) return '';
  return `${v.volume || ''}${v.volume && v.issue ? `(${v.issue})` : ''}${v.pages ? `${v.volume ? ':' : 'pp. '}${v.pages}` : ''}`;
}
/** Is Dr. Maan the first listed author of the verified record? (Read from the record's author list.) */
export const isLeadAuthor = rec => Boolean(isVerifiedResearch(rec) && /barr(y|i)\b/i.test(rec.verified.authors[0] || ''));

// ---- search: Arabic and English, forgiving of diacritics, letter variants and digit scripts ----
/** Fold a string for matching: lower case; no Latin accents, Arabic diacritics or tatweel; one form of alef, yaa, taa
 *  marbuta and hamza carriers; Western digits; single spaces. */
export function foldSearch(s) {
  return String(s || '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[ً-ٰٟۖ-ۭـ]/g, '')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
/** Everything a record can be found by, in both languages: topic, years, category and the verified title/journal/authors. */
export function researchHaystack(rec) {
  const c = researchCategory(rec.category);
  const v = rec.verified || {};
  return foldSearch([rec.id, rec.year, rec.topic.ar, rec.topic.en, c && c.ar, c && c.en, v.title, v.journal, (v.authors || []).join(' '), v.year, v.pmid, v.doi].filter(Boolean).join(' '));
}
/** Does the record match every word of the query? An empty query matches everything. */
export function researchMatches(rec, query) {
  const words = foldSearch(query).split(' ').filter(Boolean);
  if (!words.length) return true;
  const hay = researchHaystack(rec);
  return words.every(w => hay.includes(w));
}
