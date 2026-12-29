// ============================================================
// PHOTO GALLERY MANIFEST — "محطات من مسيرتي العلمية والمهنية" / "Milestones from my scientific and professional journey".
//
// Public data only: every field below is published. Captions are the owner's Arabic text with typos and punctuation
// fixed (facts unchanged) and an English translation; nothing is added. A photo renders only when it passes
// isPublishablePhoto(). Files: public/images/gallery/photo-NN-480.webp and -960.webp (EXIF removed; photo-19 also
// has a 1440 file). width/height are the largest file's real pixel size, so the page reserves the right space.
//
// Entry: { id, category, image, srcset, width, height, alt{ar,en}, caption{ar,en}, title{ar,en}, year, event{ar,en},
//          location{ar,en}, publicationStatus, permission{documented,reference}, exifStripped }
//   title    short label for the grid; caption is the full text shown in the viewer
//   year     only when the owner supplied it (null otherwise; never inferred)
// Status: docs/implementation/phase-2-final-closure/13_PHOTO_GALLERY_STATUS.md
// ============================================================

import { isLandscape, yearsOf, collectionsOf } from '../gallery/derive.js';
import { RELEASED_PHOTOS, releasedEntry } from './released-photos.js';

export const GALLERY_CATEGORIES = Object.freeze([
  { id: 'conferences', ar: 'المؤتمرات والمحافل العلمية', en: 'Conferences & Scientific Events' },
  { id: 'operating-room', ar: 'من داخل غرفة العمليات', en: 'Inside the Operating Room' },
  { id: 'meetings', ar: 'اللقاءات العلمية والمهنية', en: 'Scientific & Professional Meetings' }
]);

const DIR = 'images/gallery/';
const PERMISSION = Object.freeze({ documented: true, reference: 'owner content brief and publication decisions, 2026-11-30' });
const EPOMEC = { ar: 'مؤتمر الإيبوميك (EPOMEC)', en: 'EPOMEC conference' };
const DUBAI = { ar: 'دبي', en: 'Dubai' };
const RED_SEA = { ar: 'مؤتمر البحر الأحمر لطب العيون', en: 'Red Sea Ophthalmology conference' };
const CAPSULASER = {
  ar: 'المشاركة بإلقاء محاضرة علمية في ندوة حول تقنية ليزر الكبسولة (CapsuLaser) في جراحات الماء الأبيض، بمشاركة مخترع الجهاز ونخبة من الخبراء – أمستردام، هولندا، 2025.',
  en: 'A scientific lecture at a symposium on CapsuLaser technology in cataract surgery, with the device’s inventor and a group of experts – Amsterdam, the Netherlands, 2025.'
};

/** One photo. `n` is the file number; `big` adds a 1440 file. */
function photo(n, w, h, fields, { big = false } = {}) {
  const id = `photo-${String(n).padStart(2, '0')}`;
  const sizes = [480, 960, ...(big ? [1440] : [])];
  return Object.freeze({
    id,
    image: `${DIR}${id}-${sizes.at(-1)}.webp`,
    thumb: `${DIR}${id}-480.webp`,
    srcset: sizes.map(s => `${DIR}${id}-${s}.webp ${s === 960 && w < 960 ? w : s}w`).join(', '),
    width: w, height: h,
    year: null, event: null, location: null,
    ...fields,
    publicationStatus: 'published', permission: PERMISSION, exifStripped: true
  });
}

export const GALLERY = Object.freeze([
  photo(1, 960, 720, {
    category: 'conferences', year: 2024, event: EPOMEC, location: DUBAI,
    title: { ar: 'محاضرة: جفاف العين في جراحات الجزء الأمامي', en: 'Lecture: dry eye in anterior-segment surgery' },
    caption: {
      ar: 'محاضرة في مؤتمر الإيبوميك (EPOMEC) بدبي 2024 بعنوان: «جفاف العين في جراحات الجزء الأمامي من العين: الأسباب والتحديات والحلول العلاجية».',
      en: 'A lecture at the EPOMEC conference in Dubai, 2024, titled “Dry eye in anterior-segment eye surgery: causes, challenges and treatment solutions”.'
    },
    alt: {
      ar: 'د. معن البري يلقي محاضرة من المنصة في مؤتمر الإيبوميك بدبي، وإلى جانبه أعضاء الجلسة وشاشة العرض',
      en: 'Dr. Maan Al Barry lecturing from the podium at EPOMEC in Dubai, beside the session panel and the presentation screen'
    }
  }),
  photo(2, 960, 720, {
    category: 'conferences', event: EPOMEC, location: DUBAI,
    title: { ar: 'تثبيت القرنية: البروتوكول الأمثل لكل مريض', en: 'Corneal cross-linking: the right protocol for each patient' },
    caption: {
      ar: 'مشاركة في مؤتمر الإيبوميك (EPOMEC) بدبي بعنوان: «تثبيت القرنية: من الأدلة العلمية إلى اختيار البروتوكول العلاجي الأمثل لكل مريض».',
      en: 'A talk at the EPOMEC conference in Dubai titled “Corneal cross-linking: from the scientific evidence to choosing the optimal treatment protocol for each patient”.'
    },
    alt: {
      ar: 'شاشة عرض لنتائج دراسات تثبيت القرنية لدى الأطفال في جلسة القرنية وتصحيح الإبصار بمؤتمر الإيبوميك، وأمامها أعضاء الجلسة',
      en: 'A slide summarising paediatric corneal cross-linking studies in the cornea and refractive session at EPOMEC, with the panel seated below'
    }
  }),
  photo(3, 960, 720, {
    category: 'conferences', year: 2024, event: EPOMEC, location: DUBAI,
    title: { ar: 'خبير في جلسة مناقشة الحالات السريرية', en: 'Expert panelist in a clinical case session' },
    caption: {
      ar: 'المشاركة بصفة خبير (Expert Panelist) في جلسة مناقشة الحالات السريرية والقرارات العلاجية – مؤتمر الإيبوميك (EPOMEC)، دبي 2024.',
      en: 'Taking part as an expert panelist in a session discussing clinical cases and treatment decisions – EPOMEC conference, Dubai 2024.'
    },
    alt: {
      ar: 'د. معن البري ضمن لجنة الخبراء على مسرح مؤتمر الإيبوميك في دبي',
      en: 'Dr. Maan Al Barry seated with the expert panel on stage at EPOMEC in Dubai'
    }
  }),
  photo(4, 960, 720, {
    category: 'conferences', year: 2023, event: { ar: 'مؤتمر مورفيلدز للعيون', en: 'Moorfields Eye Hospital conference' }, location: DUBAI,
    title: { ar: 'جلسة خبراء حول العدسات المزروعة مع الحفاظ على العدسة الطبيعية', en: 'Expert panel on phakic lens implants' },
    caption: {
      ar: 'المشاركة ضمن نخبة من الخبراء في جلسة علمية لاستعراض أنواع العدسات المزروعة داخل العين مع الحفاظ على العدسة الطبيعية (Phakic IOLs)، ودواعي استخدامها ونتائجها السريرية – مؤتمر مورفيلدز للعيون، دبي 2023.',
      en: 'One of a panel of experts in a scientific session reviewing the types of lens implanted inside the eye while keeping the natural lens (phakic IOLs), their indications and clinical results – Moorfields Eye Hospital conference, Dubai 2023.'
    },
    alt: {
      ar: 'د. معن البري مع مجموعة من الخبراء في مؤتمر مورفيلدز للعيون بدبي',
      en: 'Dr. Maan Al Barry with fellow experts at the Moorfields Eye Hospital conference in Dubai'
    }
  }),
  photo(5, 960, 720, {
    category: 'conferences', year: 2019, event: { ar: 'مؤتمر البحر الأحمر', en: 'Red Sea conference' }, location: { ar: 'جدة', en: 'Jeddah' },
    title: { ar: 'محاضرة: زراعة حلقات MyoRing للقرنية المخروطية', en: 'Lecture: MyoRing implantation for keratoconus' },
    caption: {
      ar: 'المشاركة بمحاضرة بعنوان: «زراعة حلقات MyoRing لمرضى القرنية المخروطية» – مؤتمر البحر الأحمر، جدة 2019.',
      en: 'A lecture titled “MyoRing implantation for patients with keratoconus” – Red Sea conference, Jeddah 2019.'
    },
    alt: {
      ar: 'د. معن البري يلقي محاضرته كما تظهر على شاشة مؤتمر البحر الأحمر الدولي الخامس لطب العيون في جدة',
      en: 'Dr. Maan Al Barry giving his lecture, shown on the screen of the 5th International Red Sea Ophthalmology Symposium in Jeddah'
    }
  }),
  photo(6, 960, 720, {
    category: 'conferences', year: 2019, event: EPOMEC,
    title: { ar: 'الفوز في مناظرة العدسات ثلاثية البؤر', en: 'Winning the trifocal lens debate' },
    caption: {
      ar: 'المشاركة والفوز في مناظرة علمية حول العدسات ثلاثية البؤر (Trifocal IOLs) مقابل العدسات ممتدة عمق التركيز (EDOF IOLs)، حيث تم الدفاع عن مزايا العدسات ثلاثية البؤر والفوز بتصويت الحضور – مؤتمر الإيبوميك (EPOMEC) 2019.',
      en: 'Taking part in, and winning, a scientific debate on trifocal IOLs versus extended-depth-of-focus (EDOF) IOLs: arguing for the advantages of trifocal lenses and winning the audience vote – EPOMEC 2019.'
    },
    alt: {
      ar: 'د. معن البري يتحدث من المنصة خلال المناظرة العلمية في مؤتمر الإيبوميك 2019، وإلى جانبه أعضاء الجلسة',
      en: 'Dr. Maan Al Barry speaking from the podium during the scientific debate at EPOMEC 2019, with the panel seated alongside'
    }
  }),
  photo(7, 960, 720, {
    category: 'conferences', year: 2025, event: EPOMEC,
    title: { ar: 'خبير في جلسة مستجدات جراحات الماء الأبيض', en: 'Expert panelist on cataract surgery updates' },
    caption: {
      ar: 'المشاركة بصفة خبير في جلسة نقاشية حول المستجدات والتحديات في جراحات الماء الأبيض – مؤتمر الإيبوميك (EPOMEC) 2025.',
      en: 'Expert panelist in a discussion of updates and challenges in cataract surgery – EPOMEC 2025.'
    },
    alt: {
      ar: 'د. معن البري ضمن لجنة الخبراء على مسرح مؤتمر الإيبوميك 2025',
      en: 'Dr. Maan Al Barry with the expert panel on stage at EPOMEC 2025'
    }
  }),
  photo(8, 960, 720, {
    category: 'meetings', year: 2022, event: { ar: 'المؤتمر الأوروبي (ESCRS)', en: 'ESCRS congress' }, location: { ar: 'ميلانو', en: 'Milan' },
    title: { ar: 'لقاء مع البروفيسور يوانيس باليكاريس', en: 'With Professor Ioannis Pallikaris' },
    caption: {
      ar: 'لقاء مع البروفيسور يوانيس باليكاريس، مبتكر الليزك والإبي ليزك، خلال المؤتمر الأوروبي لجراحات الماء الأبيض وتصحيح الإبصار (ESCRS) – ميلانو 2022.',
      en: 'With Professor Ioannis Pallikaris, pioneer of LASIK and Epi-LASIK, at the congress of the European Society of Cataract and Refractive Surgeons (ESCRS) – Milan 2022.'
    },
    alt: {
      ar: 'د. معن البري مع البروفيسور يوانيس باليكاريس في قاعة المعرض بالمؤتمر الأوروبي ESCRS في ميلانو',
      en: 'Dr. Maan Al Barry with Professor Ioannis Pallikaris in the exhibition hall of the ESCRS congress in Milan'
    }
  }),
  photo(9, 960, 1280, {
    category: 'conferences', year: 2024, event: RED_SEA,
    title: { ar: 'متحدث في جلسة ليزر الكبسولة (CapsuLaser)', en: 'Speaker on CapsuLaser in cataract surgery' },
    caption: {
      ar: 'المشاركة كأحد ثلاثة متحدثين، إلى جانب خبيرين عالميين، في جلسة علمية حول تقنية ليزر الكبسولة (CapsuLaser) في جراحات الماء الأبيض – مؤتمر البحر الأحمر لطب العيون 2024.',
      en: 'One of three speakers, alongside two international experts, in a scientific session on CapsuLaser technology in cataract surgery – Red Sea Ophthalmology conference 2024.'
    },
    alt: {
      ar: 'د. معن البري يتحدث من منصة مؤتمر البحر الأحمر لطب العيون 2024',
      en: 'Dr. Maan Al Barry speaking at the podium of the Red Sea Ophthalmology conference 2024'
    }
  }),
  photo(10, 960, 720, {
    category: 'conferences', year: 2019, event: { ar: 'ملتقى القرنية (Cornea Day)', en: 'Cornea Day' }, location: { ar: 'الرياض', en: 'Riyadh' },
    title: { ar: 'خبير في جلسات الحالات المعقدة – ملتقى القرنية', en: 'Expert in complex-case sessions at Cornea Day' },
    caption: {
      ar: 'المشاركة بصفة خبير في جلسات علمية لمناقشة الحالات السريرية المعقدة التي عرضها الأخصائيون، وتقديم الحلول والتوصيات العلاجية – ملتقى القرنية (Cornea Day)، الرياض 2019.',
      en: 'Taking part as an expert in scientific sessions discussing complex clinical cases presented by specialists, and offering treatment solutions and recommendations – Cornea Day, Riyadh 2019.'
    },
    alt: {
      ar: 'صورة جماعية للمشاركين في ملتقى القرنية بالرياض، ومن بينهم د. معن البري',
      en: 'Group photograph of the Cornea Day participants in Riyadh, including Dr. Maan Al Barry'
    }
  }),
  photo(11, 960, 720, {
    category: 'meetings', year: 2026, event: { ar: 'المؤتمر الأوروبي (ESCRS)', en: 'ESCRS congress' }, location: { ar: 'لندن', en: 'London' },
    title: { ar: 'نخبة من جراحي العيون السعوديين في ESCRS', en: 'Senior Saudi eye surgeons at ESCRS' },
    caption: {
      ar: 'صورة تجمع نخبة من كبار جراحي العيون في المملكة العربية السعودية، خلال مشاركتنا في المؤتمر الأوروبي لجراحات الماء الأبيض وتصحيح الإبصار (ESCRS) – لندن 2026.',
      en: 'A group of senior eye surgeons from Saudi Arabia during our participation in the congress of the European Society of Cataract and Refractive Surgeons (ESCRS) – London 2026.'
    },
    alt: {
      ar: 'مجموعة من جراحي العيون السعوديين، ومنهم د. معن البري، في قاعة المؤتمر الأوروبي ESCRS في لندن',
      en: 'A group of Saudi eye surgeons, including Dr. Maan Al Barry, at the ESCRS congress in London'
    }
  }),
  photo(12, 960, 720, {
    category: 'conferences', year: 2025, event: { ar: 'تدشين جهاز ELITA وتقنية SILK', en: 'Launch of ELITA and SILK' }, location: { ar: 'الرياض', en: 'Riyadh' },
    title: { ar: 'رئاسة الجلسة العلمية لتدشين ELITA وSILK', en: 'Chairing the ELITA and SILK launch session' },
    caption: {
      ar: 'رئاسة الجلسة العلمية المصاحبة لتدشين جهاز الليزر الفيمتوثانية (ELITA) وتقنية تصحيح الإبصار (SILK)، بتنظيم شركة جونسون آند جونسون (J&J) ووكيلها أميكو (AMICO) – الرياض، أغسطس 2025.',
      en: 'Chairing the scientific session that accompanied the launch of the ELITA femtosecond laser and the SILK vision-correction technique, organised by Johnson & Johnson (J&J) and its agent AMICO – Riyadh, August 2025.'
    },
    alt: {
      ar: 'صورة جماعية للمشاركين في تدشين جهاز ELITA وتقنية SILK في الرياض',
      en: 'Group photograph of the participants at the launch of ELITA and SILK in Riyadh'
    }
  }),
  photo(13, 960, 720, {
    category: 'meetings', year: 2025,
    title: { ar: 'المشاركة في مؤتمر لطب العيون', en: 'At an ophthalmology conference' },
    caption: { ar: 'المشاركة في مؤتمر لطب العيون، 2025.', en: 'Participation in an ophthalmology conference, 2025.' },
    alt: {
      ar: 'د. معن البري مع عدد من المشاركين في مؤتمر لطب العيون',
      en: 'Dr. Maan Al Barry with fellow participants at an ophthalmology conference'
    }
  }),
  photo(14, 960, 720, {
    category: 'conferences', year: 2025, event: { ar: 'ندوة ليزر الكبسولة (CapsuLaser)', en: 'CapsuLaser symposium' }, location: { ar: 'أمستردام', en: 'Amsterdam' },
    title: { ar: 'محاضرة في ندوة ليزر الكبسولة', en: 'Lecture at the CapsuLaser symposium' },
    caption: CAPSULASER,
    alt: {
      ar: 'د. معن البري مع مجموعة من الخبراء في ندوة ليزر الكبسولة بأمستردام',
      en: 'Dr. Maan Al Barry with a group of experts at the CapsuLaser symposium in Amsterdam'
    }
  }),
  photo(15, 960, 720, {
    category: 'conferences', year: 2025, event: { ar: 'ندوة ليزر الكبسولة (CapsuLaser)', en: 'CapsuLaser symposium' }, location: { ar: 'أمستردام', en: 'Amsterdam' },
    title: { ar: 'محاضرة في ندوة ليزر الكبسولة', en: 'Lecture at the CapsuLaser symposium' },
    caption: CAPSULASER,
    alt: {
      ar: 'د. معن البري مع مخترع جهاز ليزر الكبسولة ومجموعة من الخبراء في أمستردام',
      en: 'Dr. Maan Al Barry with the inventor of the CapsuLaser device and fellow experts in Amsterdam'
    }
  }),
  photo(18, 960, 597, {
    category: 'meetings', year: 2024, event: { ar: 'لقاء علمي دولي عبر Zoom', en: 'International scientific meeting on Zoom' },
    title: { ar: 'محاور في إطلاق عدسة TECNIS PureSee', en: 'Moderating the TECNIS PureSee launch' },
    caption: {
      ar: 'إطلاق عدسة TECNIS PureSee لعمليات سحب الماء الأبيض (الساد) من شركة جونسون آند جونسون (Johnson & Johnson). المحاضر: الدكتور مانويل دييز ديل كورال، والمحاور: الدكتور معن البري – لقاء علمي دولي عبر منصة Zoom، 2024.',
      en: 'Launch of the TECNIS PureSee lens for cataract surgery by Johnson & Johnson. Speaker: Dr. Manuel Díez del Corral; moderator: Dr. Maan Al Barry – an international scientific meeting on Zoom, 2024.'
    },
    alt: {
      ar: 'بطاقة اللقاء العلمي الافتراضي لإطلاق عدسة TECNIS PureSee، وفيها المحاضر الدكتور مانويل دييز ديل كورال والمحاور د. معن البري',
      en: 'Card of the virtual scientific meeting launching TECNIS PureSee, showing the speaker, Dr. Manuel Díez del Corral, and the moderator, Dr. Maan Al Barry'
    }
  }),
  photo(19, 1440, 896, {
    category: 'meetings', year: 2023, event: { ar: 'ندوة علمية عبر الإنترنت', en: 'Online scientific webinar' },
    title: { ar: 'ندوة: العدسات المزروعة لتصحيح الإبصار من الألف إلى الياء', en: 'Webinar: Phakic IOLs from A to Z' },
    caption: {
      ar: 'ندوة علمية حول زراعة العدسات اللاصقة داخل العين لتصحيح الإبصار – من الألف إلى الياء (Phakic IOLs: From A to Z). نظّم الندوة وأدار الحوار العلمي الدكتور معن البري، رئيس المجموعة السعودية لجراحات القرنية وتصحيح الإبصار آنذاك، عبر الإنترنت بتاريخ 10 مارس 2023.',
      en: 'A scientific webinar on implantable contact lenses for vision correction, from A to Z (Phakic IOLs: From A to Z). Organised and moderated by Dr. Maan Al Barry, then president of the Saudi Group of Cornea and Refractive Surgery; online, 10 March 2023.'
    },
    alt: {
      ar: 'بطاقة الندوة الإلكترونية «زراعة العدسات اللاصقة داخل العين لتصحيح الإبصار – من الألف إلى الياء»، وفيها المحاضر والمحاور د. معن البري',
      en: 'Card of the webinar “Phakic IOLs: From A to Z”, showing the lecturer and the moderator, Dr. Maan Al Barry'
    }
  }, { big: true }),
  photo(20, 853, 1280, {
    category: 'conferences', event: { ar: 'مؤتمر البحر الأحمر الدولي لطب العيون', en: 'Red Sea International Ophthalmology conference' },
    title: { ar: 'رئيس اللجان العلمية لمؤتمر البحر الأحمر الدولي', en: 'Head of the Red Sea conference scientific committees' },
    caption: {
      ar: 'رئيس اللجان العلمية لمؤتمر البحر الأحمر الدولي لطب العيون لدورتين متتاليتين، عامي 2022 و2024.',
      en: 'Head of the scientific committees of the Red Sea International Ophthalmology conference for two consecutive editions, 2022 and 2024.'
    },
    alt: {
      ar: 'د. معن البري جالساً بين الحضور في مؤتمر البحر الأحمر لطب العيون 2024',
      en: 'Dr. Maan Al Barry seated in the audience at the Red Sea Ophthalmology conference 2024'
    }
  }),
  // ---- v3 additions (2026-12-06): distinct photos from the owner's unnumbered set. Matched photos reuse the caption of
  // the numbered photo of the same session; the others say only what the photo itself shows (backdrop, podium, screen).
  // year/event/location only where the photo or the matched numbered photo states them. Status: 08_PHOTO_PUBLICATION_STATUS.md
  photo(21, 960, 640, {
    category: 'conferences', year: 2024, event: { ar: 'طب العيون السعودي 2024 – البحر الأحمر', en: 'Saudi Ophthalmology 2024 – The Red Sea' }, // name and year as printed on the photo's backdrop and overlay
    title: { ar: 'من مؤتمر طب العيون السعودي 2024', en: 'From Saudi Ophthalmology 2024' },
    caption: { ar: 'من مؤتمر طب العيون السعودي 2024 – البحر الأحمر.', en: 'From Saudi Ophthalmology 2024 – The Red Sea.' },
    alt: {
      ar: 'متحدث أمام حاسوب محمول وميكروفون، وخلفه شعار مؤتمر طب العيون السعودي 2024 – البحر الأحمر',
      en: 'A speaker at a laptop and microphone, with the Saudi Ophthalmology 2024 – The Red Sea backdrop behind'
    }
  }),
  photo(22, 960, 720, {
    category: 'conferences', year: 2019, event: EPOMEC,
    title: { ar: 'مناظرة العدسات ثلاثية البؤر: لقطة من الجلسة', en: 'The trifocal lens debate: a view of the session' },
    caption: {
      ar: 'المشاركة والفوز في مناظرة علمية حول العدسات ثلاثية البؤر (Trifocal IOLs) مقابل العدسات ممتدة عمق التركيز (EDOF IOLs)، حيث تم الدفاع عن مزايا العدسات ثلاثية البؤر والفوز بتصويت الحضور – مؤتمر الإيبوميك (EPOMEC) 2019.',
      en: 'Taking part in, and winning, a scientific debate on trifocal IOLs versus extended-depth-of-focus (EDOF) IOLs: arguing for the advantages of trifocal lenses and winning the audience vote – EPOMEC 2019.'
    },
    alt: {
      ar: 'شريحة «Trifocal IOL Implantation» على الشاشة والمتحدث على المنصة وأعضاء الجلسة، مؤتمر الإيبوميك 2019',
      en: 'The slide “Trifocal IOL Implantation” on screen, the speaker at the lectern and the panel, EPOMEC 2019'
    }
  }),
  photo(23, 960, 720, {
    category: 'conferences', year: 2019, event: { ar: 'مؤتمر البحر الأحمر', en: 'Red Sea conference' }, location: { ar: 'جدة', en: 'Jeddah' },
    title: { ar: 'محاضرة MyoRing: شريحة العنوان', en: 'MyoRing lecture: the title slide' },
    caption: {
      ar: 'المشاركة بمحاضرة بعنوان: «زراعة حلقات MyoRing لمرضى القرنية المخروطية» – مؤتمر البحر الأحمر، جدة 2019.',
      en: 'A lecture titled “MyoRing implantation for patients with keratoconus” – Red Sea conference, Jeddah 2019.'
    },
    alt: {
      ar: 'شاشة مؤتمر البحر الأحمر الدولي الخامس لطب العيون تعرض شريحة «MyoRing implantation in advanced keratoconus»',
      en: 'The screen of the 5th International Red Sea Ophthalmology Symposium showing the slide “MyoRing implantation in advanced keratoconus”'
    }
  }),
  photo(24, 960, 1280, {
    category: 'conferences', year: 2023, event: { ar: 'مؤتمر مورفيلدز للعيون', en: 'Moorfields Eye Hospital conference' }, // backdrop: 14–15 January 2023
    title: { ar: 'من مؤتمر مورفيلدز الدولي الخامس', en: 'From the 5th Moorfields international conference' },
    caption: {
      ar: 'من المؤتمر الدولي الخامس لطب العيون لمستشفيات مورفيلدز للعيون بالإمارات، يناير 2023.',
      en: 'From the 5th International Ophthalmology Conference of Moorfields Eye Hospitals UAE, January 2023.'
    },
    alt: {
      ar: 'متحدث على المنصة أمام خلفية المؤتمر الدولي الخامس لطب العيون لمستشفيات مورفيلدز بالإمارات',
      en: 'A speaker at the podium in front of the backdrop of the 5th International Ophthalmology Conference of Moorfields Eye Hospitals UAE'
    }
  }),
  photo(25, 960, 720, {
    category: 'conferences', event: EPOMEC,
    title: { ar: 'على منصة مؤتمر الإيبوميك الحادي عشر', en: 'At the podium of the 11th EPOMEC' },
    caption: { ar: 'من مؤتمر الإيبوميك (EPOMEC) الحادي عشر.', en: 'From the 11th EPOMEC conference.' },
    alt: {
      ar: 'متحدث على منصة مؤتمر الإيبوميك الحادي عشر، وإلى جانبه أحد أعضاء الجلسة',
      en: 'A speaker at the 11th EPOMEC podium, with a panel member seated beside'
    }
  }),
  photo(26, 960, 720, {
    category: 'conferences', event: EPOMEC, location: DUBAI,
    title: { ar: 'تثبيت القرنية لدى الأطفال: لقطة واسعة من الجلسة', en: 'Paediatric cross-linking: a wide view of the session' },
    caption: {
      ar: 'مشاركة في مؤتمر الإيبوميك (EPOMEC) بدبي بعنوان: «تثبيت القرنية: من الأدلة العلمية إلى اختيار البروتوكول العلاجي الأمثل لكل مريض».',
      en: 'A talk at the EPOMEC conference in Dubai titled “Corneal cross-linking: from the scientific evidence to choosing the optimal treatment protocol for each patient”.'
    },
    alt: {
      ar: 'مسرح مؤتمر الإيبوميك العاشر: المتحدث على المنصة وشريحة نتائج تثبيت القرنية لدى الأطفال وأعضاء الجلسة',
      en: 'The 10th EPOMEC stage: the speaker at the podium, a slide on paediatric cross-linking results and the panel'
    }
  }),
  photo(27, 960, 720, {
    category: 'conferences', year: 2019, event: { ar: 'مؤتمر البحر الأحمر', en: 'Red Sea conference' }, location: { ar: 'جدة', en: 'Jeddah' },
    title: { ar: 'على مسرح مؤتمر البحر الأحمر 2019', en: 'On stage at the Red Sea Symposium 2019' },
    caption: { ar: 'المشاركة في مؤتمر البحر الأحمر الدولي الخامس لطب العيون (RSOS) – جدة 2019.', en: 'Taking part in the 5th International Red Sea Ophthalmology Symposium (RSOS) – Jeddah 2019.' },
    alt: {
      ar: 'متحدث على المسرح بجوار المنصة أمام خلفية مؤتمر البحر الأحمر RSOS 2019',
      en: 'A speaker on stage beside the lectern, in front of the RSOS 2019 Red Sea Symposium backdrop'
    }
  }),
  photo(28, 960, 720, {
    category: 'conferences', year: 2019, event: EPOMEC,
    title: { ar: 'ندوة القرنية المخروطية', en: 'The keratoconus symposium' },
    caption: { ar: 'المشاركة في ندوة القرنية المخروطية – مؤتمر الإيبوميك (EPOMEC) 2019.', en: 'Taking part in the keratoconus symposium – EPOMEC 2019.' },
    alt: {
      ar: 'شاشة ندوة القرنية المخروطية في مؤتمر الإيبوميك 2019، وعليها صورة المتحدث واسم «Maan Al Barry»',
      en: 'The keratoconus symposium screen at EPOMEC 2019, showing the speaker’s video with the name “Maan Al Barry”'
    }
  }),
  photo(29, 960, 720, {
    category: 'meetings', year: 2025, event: { ar: 'تدشين جهاز ELITA وتقنية SILK', en: 'Launch of ELITA and SILK' }, location: { ar: 'الرياض', en: 'Riyadh' },
    title: { ar: 'مع الزملاء في تدشين ELITA وSILK', en: 'With colleagues at the ELITA and SILK launch' },
    caption: { ar: 'مع الزملاء خلال تدشين جهاز ELITA وتقنية SILK – الرياض 2025.', en: 'With colleagues at the launch of ELITA and SILK – Riyadh 2025.' },
    alt: {
      ar: 'ثلاثة مشاركين أمام خلفية تدشين جهاز ELITA وتقنية SILK في الرياض',
      en: 'Three participants in front of the ELITA and SILK launch backdrop in Riyadh'
    }
  }),
  photo(30, 960, 640, {
    category: 'conferences', year: 2024, event: { ar: 'طب العيون السعودي 2024 – البحر الأحمر', en: 'Saudi Ophthalmology 2024 – The Red Sea' }, // name and year as printed on the photo's overlay
    title: { ar: 'على منصة مؤتمر طب العيون السعودي 2024', en: 'At the podium, Saudi Ophthalmology 2024' },
    caption: { ar: 'من مؤتمر طب العيون السعودي 2024 – البحر الأحمر.', en: 'From Saudi Ophthalmology 2024 – The Red Sea.' },
    alt: {
      ar: 'صورة مقرّبة لمتحدث أمام الميكروفون، وخلفه حروف «THE RED SEA»',
      en: 'A close-up of a speaker at the microphone, with the letters “THE RED SEA” behind'
    }
  }),
  photo(31, 768, 1024, {
    category: 'conferences', event: EPOMEC, location: DUBAI, // no year: the owner's captions for the 10th and 11th EPOMEC both say 2024 (doc 08)
    title: { ar: 'على منصة مؤتمر الإيبوميك العاشر', en: 'At the podium of the 10th EPOMEC' },
    caption: { ar: 'من مؤتمر الإيبوميك (EPOMEC) العاشر بدبي.', en: 'From the 10th EPOMEC conference in Dubai.' },
    alt: {
      ar: 'متحدث على منصة مؤتمر الإيبوميك العاشر أمام شاشة بصورة أفق دبي',
      en: 'A speaker at the 10th EPOMEC podium in front of a screen showing the Dubai skyline'
    }
  }),
  photo(32, 960, 720, {
    category: 'meetings', event: { ar: 'مؤتمر مورفيلدز للعيون', en: 'Moorfields Eye Hospital conference' },
    title: { ar: 'في قاعة مؤتمر مورفيلدز', en: 'In the Moorfields conference hall' },
    caption: { ar: 'من مؤتمر مستشفيات مورفيلدز للعيون بالإمارات.', en: 'From the Moorfields Eye Hospitals UAE conference.' },
    alt: {
      ar: 'مجموعة من المشاركين يقفون في صف داخل قاعة المؤتمر',
      en: 'A group of participants standing in a line in the conference hall'
    }
  }),
  // released later (content/photo-publication.json): always appended last, so catalogue numbers above never move
  ...RELEASED_PHOTOS.map((p) => releasedEntry(p, DIR))
]);

/** Shown on the home page: the first is the featured photograph, the next two the mosaic. Landscape photos only (the home
 *  page frames them 3:2), one per occasion. */
export const GALLERY_HIGHLIGHTS = Object.freeze(['photo-01', 'photo-08', 'photo-14']);

const bilingual = v => Boolean(v && typeof v.ar === 'string' && v.ar.trim() && typeof v.en === 'string' && v.en.trim());

/** A photograph may render only when it is marked published, has bilingual alt text, a documented permission, stripped
 *  metadata and a known category, and (operating room) a patient-privacy review. */
export function isPublishablePhoto(p) {
  return Boolean(p && p.publicationStatus === 'published' && p.image && bilingual(p.alt) &&
    p.permission && p.permission.documented && p.permission.reference && p.exifStripped &&
    (p.category !== 'operating-room' || p.permission.patientPrivacyReviewed === true) &&
    GALLERY_CATEGORIES.some(c => c.id === p.category));
}
export const publishedPhotos = () => GALLERY.filter(isPublishablePhoto);
/** Categories that hold at least one published photo (an empty category never shows a filter). */
export const galleryCategoriesInUse = () => GALLERY_CATEGORIES.filter(c => publishedPhotos().some(p => p.category === c.id));

// The pure helpers live in src/gallery/derive.js (no data imports); the defaults here use the published list.
export { isLandscape };
export const galleryYears = (list = publishedPhotos()) => yearsOf(list);
export const galleryCollections = (list = publishedPhotos(), min = 2) => collectionsOf(list, min);
/** The collection id of a photograph ('' when its event has no collection). */
export const photoCollection = (p, collections) => (collections.find(c => c.ids.includes(p.id)) || {}).id || '';
