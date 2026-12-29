// Answer library of the website assistant. Pure data: nothing is imported, so the worker stays small.
//
//   scope 'medical'      every answer part is a `ref` to published site text. Never retyped. scripts/assistant/library.mjs
//                        requires a review record that covers that module's current text.
//   scope 'operational'  `ref` to published facts; a `label` may name a fact.
//   scope 'navigation'   short written text is allowed. No medical claim.
//
// source = the published page and element id that shows the information ({ page } or { slug }).
// refs   = "<alias>#dot.path": D doctor-data.js, S site content, P procedure pages, L Lens Lab, V videos.
//          {lang} is the page language, * maps over a list, [key=value] picks an item.
// activities = everyday activities (engine.js ACTIVITIES) the entry's published text speaks about. A question that
//          names one is answered only by such an entry.
// probe  = English words that must appear in the resolved answer. Required when a ref picks an item by position, so a
//          reordered list cannot silently change an answer.

export const LIBRARY_VERSION = 1;

/** Topic buttons, in order. */
export const TOPICS = [
  { id: 'clinic', ar: 'العيادة والتواصل', en: 'Clinic and contact' },
  { id: 'booking', ar: 'الحجز', en: 'Booking' },
  { id: 'doctor', ar: 'عن الدكتور', en: 'About the doctor' },
  { id: 'cataract', ar: 'الماء الأبيض', en: 'Cataract' },
  { id: 'lenses', ar: 'العدسات المزروعة', en: 'Lens implants' },
  { id: 'vision', ar: 'تصحيح الإبصار', en: 'Vision correction' },
  { id: 'cornea', ar: 'القرنية والشبكية', en: 'Cornea and retina' },
  { id: 'tools', ar: 'المحاكيات والأدلة', en: 'Simulators and guides' },
];

const e = (id, topic, scope, ar, en, source, answer, synonyms, extra = {}) => ({
  id, topic, scope, revision: 1, enabled: true, needsFlag: null,
  title: { ar, en }, source, answer, synonyms, next: null, ...extra,
});
const clinicNext = { page: 'clinic', anchor: 'clinic' };
const labNext = { page: 'lens-lab', anchor: 'simulator' };
const CAT = 'P#CONTENT.cataract-surgery.{lang}';
const IOL = 'P#CONTENT.lens-implants.{lang}';
const LASER = 'P#CONTENT.laser-vision-correction.{lang}';

export const LIBRARY = [
  // ---------- clinic and contact ----------
  e('clinic-hours', 'clinic', 'operational', 'مواعيد العيادة', 'Clinic hours',
    { page: 'clinic', anchor: 'clinic' }, [{ ref: 'D#DOCTOR.clinic.workingHours.{lang}' }],
    { ar: ['مواعيد العيادة', 'اوقات الدوام', 'ساعات العمل', 'متى تفتح', 'متى يداوم الدكتور', 'ايام العيادة', 'الجمعة'], en: ['clinic hours', 'opening hours', 'working hours', 'open', 'close', 'schedule', 'days', 'friday', 'timings'] },
    { next: clinicNext }),
  e('clinic-location', 'clinic', 'operational', 'موقع العيادة والاتجاهات', 'Location and directions',
    { page: 'clinic', anchor: 'clinic' }, [{ ref: 'D#FAQ.1.a.{lang}', probe: 'Airport Road' }, { ref: 'D#DOCTOR.clinic.address.{lang}' }],
    { ar: ['موقع العيادة', 'عنوان', 'اين العيادة', 'كيف اوصل', 'الخريطة', 'لوكيشن', 'طريق المطار', 'المدينة المنورة', 'المستشفى'], en: ['location', 'address', 'directions', 'where', 'map', 'airport road', 'madinah', 'hospital', 'get there'] },
    { next: { external: 'map' } }),
  e('contact-phone', 'clinic', 'operational', 'أرقام التواصل', 'Contact numbers',
    { page: 'clinic', anchor: 'clinic' }, [
      { ref: 'D#DOCTOR.contact.clinicDirect.display', label: { ar: 'عيادة د. معن المباشرة', en: "Dr. Maan's clinic" } },
      { ref: 'D#DOCTOR.contact.callCenter.display', label: { ar: 'مركز اتصال مغربي', en: 'Magrabi contact center' } },
      { ref: 'D#DOCTOR.contact.callCenterShort.display', label: { ar: 'الرقم الموحد لمغربي', en: 'Magrabi short number' } },
    ],
    { ar: ['رقم الهاتف', 'رقم العيادة', 'اتصال', 'كلمكم', 'التواصل', 'مركز الاتصال'], en: ['phone number', 'telephone', 'call', 'contact', 'call center', 'reach you', 'number'] },
    { next: { external: 'call' } }),
  e('contact-whatsapp', 'clinic', 'operational', 'واتساب العيادة', 'Clinic WhatsApp',
    { page: 'clinic', anchor: 'clinic' }, [{ ref: 'D#DOCTOR.contact.clinicDirect.display', label: { ar: 'واتساب عيادة د. معن', en: "Dr. Maan's clinic on WhatsApp" } }],
    { ar: ['واتساب', 'رسالة', 'اراسلكم', 'رقم الواتساب'], en: ['whatsapp', 'message', 'text you', 'chat with the clinic'] },
    { next: { external: 'whatsapp' } }),
  e('visit-steps', 'clinic', 'medical', 'خطوات الزيارة', 'What happens at your visit',
    { page: 'clinic', anchor: 'visit' }, [{ ref: 'S#VISIT.*.{lang}' }],
    { ar: ['خطوات الزيارة', 'اول زيارة', 'ماذا يحدث في العيادة', 'المتابعة', 'الاستشارة'], en: ['visit', 'first visit', 'what happens', 'consultation', 'appointment process', 'follow up'] },
    { next: clinicNext }),
  e('pre-tests', 'clinic', 'medical', 'الفحوصات الأساسية', 'Core eye assessments',
    { page: 'clinic', anchor: 'visit' }, [{ ref: 'S#ASSESSMENTS.*.{lang}' }],
    { ar: ['الفحوصات', 'تصوير القرنية', 'القياسات', 'تصوير الشبكية', 'فحص النظر', 'قبل الإجراء'], en: ['tests', 'assessments', 'tomography', 'biometry', 'oct', 'eye examination', 'before surgery tests'] },
    { next: clinicNext }),

  // ---------- booking ----------
  e('booking-how', 'booking', 'operational', 'طرق الحجز', 'How to book',
    { page: 'home', anchor: 'faq' }, [{ ref: 'D#FAQ.2.a.{lang}', probe: 'Magrabi online booking portal' }],
    { ar: ['حجز موعد', 'احجز', 'الحجز', 'بوابة مغربي', 'حجز اونلاين', 'اريد موعد', 'كشف'], en: ['book', 'booking', 'appointment', 'reserve', 'schedule a visit', 'magrabi', 'online booking', 'see the doctor'] },
    { next: { external: 'booking' } }),
  e('booking-change', 'booking', 'navigation', 'تعديل أو إلغاء موعد', 'Change or cancel an appointment',
    { page: 'clinic', anchor: 'clinic' }, [
      { text: { ar: 'لتعديل موعد أو إلغائه تواصل مع العيادة أو مع مركز اتصال مغربي.', en: 'To change or cancel an appointment, contact the clinic or the Magrabi contact center.' } },
      { ref: 'D#DOCTOR.contact.clinicDirect.display', label: { ar: 'عيادة د. معن', en: "Dr. Maan's clinic" } },
      { ref: 'D#DOCTOR.contact.callCenter.display', label: { ar: 'مركز اتصال مغربي', en: 'Magrabi contact center' } },
    ],
    { ar: ['الغاء الموعد', 'تعديل الموعد', 'تغيير الموعد', 'تأجيل', 'ما اقدر احضر'], en: ['cancel', 'change', 'reschedule', 'postpone', 'move my appointment', 'cannot attend'] },
    { next: { external: 'call' } }),
  e('booking-direct', 'booking', 'navigation', 'الحجز الخاص مع د. معن', 'Direct booking with Dr. Maan',
    { page: 'booking', anchor: 'main' }, [{ text: { ar: 'توجد في الموقع صفحة للحجز الخاص مع د. معن. طلب الحجز يبقى مبدئياً حتى يؤكده فريق العيادة، ويبقى الحجز عبر مغربي متاحاً.', en: 'This site has a page for booking directly with Dr. Maan. A request stays pending until clinic staff confirm it, and booking through Magrabi remains available.' } }],
    { ar: ['الحجز الخاص', 'حجز مباشر مع الدكتور', 'خارج مغربي'], en: ['direct booking', 'private booking', 'book directly with dr maan'] },
    { needsFlag: 'directBooking', fallback: 'booking-how', next: { page: 'booking', anchor: 'main' } }),
  e('clinic-updates', 'booking', 'navigation', 'تحديثات مكان العيادة', 'Clinic location updates',
    { page: 'clinic', anchor: 'clinic' }, [{ text: { ar: 'يمكنك اختيارياً الاشتراك في تحديثات مكان العيادة وطرق الحجز من صفحة اشتراك مستقلة مرتبطة بالموقع.', en: 'You can choose to subscribe to updates about the clinic location and booking methods on a separate subscription page linked from this site.' } }],
    { ar: ['الاشتراك', 'تحديثات', 'انتقال العيادة', 'اشعار', 'تبليغي'], en: ['subscribe', 'updates', 'notify me', 'clinic moves', 'new location', 'newsletter', 'unsubscribe'] },
    { needsFlag: 'clinicUpdates', next: clinicNext }),

  // ---------- about the site ----------
  e('privacy', 'tools', 'navigation', 'خصوصية سؤالك', 'Privacy of your question',
    { page: 'privacy', anchor: 'privacy-assistant' }, [{ text: { ar: 'سؤالك لمساعد الموقع يُعالج داخل متصفحك: لا يُحفظ ولا يُرسل. وكذلك إجابات استبيان الزيارة في صفحة التثقيف لا تُحفظ ولا تُرسل.', en: 'Your question to the website assistant is handled inside your browser: it is not stored or sent. The answers to the visit questionnaire on the education page are not stored or sent either.' } }],
    { ar: ['الخصوصية', 'بياناتي', 'هل تحفظون', 'تسجيل المحادثة', 'كوكيز', 'سياسة'], en: ['privacy', 'my data', 'do you store', 'record', 'cookies', 'policy', 'saved', 'tracking'] }),
  e('data-rights', 'tools', 'navigation', 'حقوقك في بياناتك', 'Your data rights',
    { page: 'data-rights', anchor: 'rights' }, [{ text: { ar: 'صفحة حقوقك في بياناتك تلخّص حقوقك وفق نظام حماية البيانات الشخصية، وتوضّح كيف تتواصل مع العيادة أو تقدّم شكوى.', en: 'The data rights page summarises your rights under the Personal Data Protection Law, and explains how to contact the clinic or make a complaint.' } }],
    { ar: ['حقوقي في بياناتي', 'نظام حماية البيانات', 'احذف بياناتي', 'تقديم شكوى', 'سدايا'], en: ['data rights', 'delete my data', 'data protection law', 'pdpl', 'complaint about my data'] }),
  e('site-disclaimer', 'tools', 'medical', 'حدود محتوى الموقع', 'What this site content is',
    { page: 'home', anchor: 'faq' }, [{ ref: 'S#DISCLAIMER.{lang}' }],
    { ar: ['هل الموقع يغني عن الدكتور', 'اخلاء المسؤولية', 'محتوى توعوي', 'استشارة طبية من الموقع', 'هل المساعد طبيب'], en: ['disclaimer', 'medical advice', 'replace a doctor', 'are you a doctor', 'is this a diagnosis', 'is this a human'] },
    { next: clinicNext }),

  // ---------- about the doctor ----------
  e('doctor-profile', 'doctor', 'operational', 'تخصص د. معن', "Dr. Maan's specialty",
    { page: 'home', anchor: 'faq' }, [{ ref: 'D#FAQ.0.a.{lang}', probe: 'Consultant Ophthalmologist' }],
    { ar: ['من هو الدكتور معن', 'تخصص', 'ماذا يعالج', 'نبذة', 'السيرة', 'استشاري'], en: ['who is dr maan', 'specialty', 'specialises', 'what does he treat', 'background', 'about the doctor', 'biography'] },
    { next: { page: 'about', anchor: 'profile' } }),
  e('doctor-qualifications', 'doctor', 'operational', 'المؤهلات', 'Qualifications',
    { page: 'about', anchor: 'qualifications' }, [{ ref: 'D#DOCTOR.professional.qualifications.*.{lang}' }],
    { ar: ['المؤهلات', 'الشهادات', 'الزمالة', 'البورد', 'اين درس', 'التدريب'], en: ['qualifications', 'certificates', 'fellowship', 'board', 'frcs', 'training', 'where did he study', 'credentials'] },
    { next: { page: 'about', anchor: 'record' } }),
  e('doctor-roles', 'doctor', 'operational', 'المناصب الحالية والأكاديمية', 'Current and academic posts',
    { page: 'about', anchor: 'qualifications' }, [
      { ref: 'D#DOCTOR.professional.roles[id=magrabi-chief].{lang}' },
      { ref: 'D#DOCTOR.professional.academicRank.{lang}' },
      { ref: 'D#DOCTOR.professional.roles[id=taibah-chair].{lang}' },
    ],
    { ar: ['المنصب', 'يشتغل', 'يعمل حاليا', 'الجامعة', 'استاذ', 'طيبة', 'رئيس قسم'], en: ['position', 'role', 'job', 'works', 'university', 'professor', 'taibah', 'chief of staff', 'academic'] },
    { next: { page: 'about', anchor: 'record' } }),
  e('research', 'doctor', 'navigation', 'الأبحاث المنشورة', 'Research',
    { page: 'research', anchor: 'research-root' }, [{ text: { ar: 'صفحة الأبحاث تعرض مواضيعه البحثية بحسب السنة، مع رابط لكل بحث تم التحقق من سجل نشره. ويمكنك البحث فيها بالموضوع أو المجلة أو السنة.', en: 'The research page lists his research topics by year, with a link for each paper whose publication record has been verified. You can search it by topic, journal or year.' } }],
    { ar: ['الأبحاث', 'بحوث', 'دراسات', 'منشورات', 'مقالات علمية', 'مجلة'], en: ['research', 'publications', 'papers', 'studies', 'pubmed', 'journal', 'articles'] },
    { next: { page: 'about', anchor: 'publications' } }),
  e('videos', 'doctor', 'navigation', 'مكتبة الفيديوهات', 'Video library',
    { page: 'videos', anchor: 'vid-list-title' }, [
      { text: { ar: 'مكتبة الفيديوهات تعرض مقاطع جراحية حقيقية تُفتح على يوتيوب. من عناوينها:', en: 'The video library has real surgical videos that open on YouTube. Titles include:' } },
      { ref: 'V#VIDEOS.*.title.{lang}' },
    ],
    { ar: ['فيديو', 'فيديوهات', 'مقاطع', 'يوتيوب', 'مشاهدة العملية', 'كيس القزحية'], en: ['video', 'videos', 'youtube', 'watch', 'surgical footage', 'iris cyst', 'channel'] },
    { next: { page: 'videos', anchor: 'main' } }),

  // ---------- cataract ----------
  e('procedures-list', 'tools', 'operational', 'الإجراءات في الموقع', 'Procedures on this site',
    { page: 'procedures', anchor: 'procedures' }, [{ ref: 'D#PROCEDURES.*.name.{lang}' }],
    { ar: ['الاجراءات', 'العمليات', 'العلاجات', 'الخدمات', 'ماذا تقدمون', 'انواع العمليات'], en: ['procedures', 'operations', 'surgeries', 'services', 'treatments', 'what do you offer', 'list'] }),
  e('cataract-what', 'cataract', 'medical', 'ما هو الماء الأبيض؟', 'What is a cataract?',
    { slug: 'cataract-surgery', anchor: 'p-purpose' }, [{ ref: `${CAT}.intro` }],
    { ar: ['ما هو الماء الابيض', 'الساد', 'المياه البيضاء', 'اعتام عدسة العين', 'الكتاركت'], en: ['what is cataract', 'cataracts', 'cloudy lens', 'clouding'] },
    { next: { page: 'education', anchor: 'cataract-guide' } }),
  e('cataract-timing', 'cataract', 'medical', 'متى تُجرى الجراحة؟', 'When is cataract surgery done?',
    { slug: 'cataract-surgery', anchor: 'p-faq' }, [{ ref: `${CAT}.faq.0.a`, probe: 'no need to wait' }],
    { ar: ['ينضج', 'متى اعمل عملية الماء الابيض', 'الانتظار', 'تأجيل العملية', 'وقت العملية'], en: ['ripe', 'when is surgery needed', 'wait', 'timing', 'delay'] },
    { next: clinicNext }),
  e('cataract-steps', 'cataract', 'medical', 'كيف تُجرى العملية؟', 'How cataract surgery is done',
    { slug: 'cataract-surgery', anchor: 'p-steps' }, [{ ref: `${CAT}.steps` }],
    { ar: ['خطوات عملية الماء الابيض', 'كيف تتم', 'الفاكو', 'التخدير', 'مراحل العملية', 'المبيت'], en: ['how is cataract surgery done', 'steps', 'phaco', 'anaesthetic', 'awake', 'stages', 'overnight'] },
    { next: { page: 'surgical-education', anchor: 'stages' } }),
  e('cataract-recovery', 'cataract', 'medical', 'التعافي بعد عملية الماء الأبيض', 'Recovery after cataract surgery',
    { slug: 'cataract-surgery', anchor: 'p-recovery' }, [{ ref: `${CAT}.recovery` }],
    { ar: ['التعافي بعد الماء الابيض', 'العناية بعد العملية', 'كم تاخذ النقاهة', 'القطرات بعد العملية', 'متى تتحسن الرؤية'], en: ['cataract recovery', 'aftercare', 'healing', 'how long to recover', 'after cataract surgery'] },
    { next: { page: 'education', anchor: 'surgery-journey' } }),
  e('cataract-risks', 'cataract', 'medical', 'مخاطر عملية الماء الأبيض', 'Risks of cataract surgery',
    { slug: 'cataract-surgery', anchor: 'p-risks' }, [{ ref: `${CAT}.risks` }],
    { ar: ['مخاطر', 'مضاعفات', 'اضرار عملية الماء الابيض', 'هل هي امنة', 'خطورة'], en: ['cataract risks', 'complications', 'safe', 'side effects', 'dangers', 'what can go wrong'] },
    { next: clinicNext }),
  e('glasses-after-surgery', 'cataract', 'medical', 'النظارة بعد العملية', 'Glasses after cataract surgery',
    { slug: 'cataract-surgery', anchor: 'p-faq' }, [{ ref: `${CAT}.faq.3.a`, probe: 'spectacle independence' }],
    { ar: ['هل احتاج نظارة بعد العملية', 'الاستغناء عن النظارة', 'بدون نظارة'], en: ['glasses after surgery', 'need glasses', 'spectacles', 'without glasses'] },
    { next: labNext }),
  e('surgery-3d', 'cataract', 'navigation', 'العملية بالأبعاد الثلاثة', 'Cataract surgery in 3D',
    { page: 'surgical-education', anchor: 'stages' }, [{ text: { ar: 'صفحة الجراحة ثلاثية الأبعاد تعرض مراحل عملية الماء الأبيض على نموذج تفاعلي للعين، مع ملخص مكتوب للمراحل. اضغط زر البدء لتحميلها.', en: 'The 3D surgery page shows the stages of cataract surgery on an interactive model of the eye, with a written summary. Press start to load it.' } }],
    { ar: ['ثلاثي الابعاد', 'محاكاة العملية', 'شرح مرئي للعملية', 'انيميشن'], en: ['3d', '3d walkthrough', 'animation', 'surgery simulator', 'see the surgery'] },
    { next: { slug: 'cataract-surgery', anchor: 'p-steps' } }),

  // ---------- lens implants ----------
  e('lens-types', 'lenses', 'medical', 'أنواع العدسات المزروعة', 'Types of lens implant',
    { slug: 'lens-implants', anchor: 'p-types' }, [{ ref: `${IOL}.types` }],
    { ar: ['انواع العدسات', 'العدسات المزروعة', 'العدسات الذكية', 'الفرق بين العدسات', 'عدسة داخل العين'], en: ['lens types', 'types of iol', 'implants', 'intraocular lens', 'difference between lenses', 'premium lenses'] },
    { next: labNext }),
  e('lens-monofocal', 'lenses', 'medical', 'العدسة الأحادية والمطورة', 'Monofocal and enhanced monofocal lenses',
    { slug: 'lens-implants', anchor: 'p-types' }, [{ ref: `${IOL}.types.0.2`, probe: 'Gives distance vision' }, { ref: `${IOL}.types.1.2`, probe: 'distance with intermediate' }],
    { ar: ['العدسة الاحادية', 'احادية البؤرة', 'بؤرة واحدة', 'مونوفوكال', 'الاحادية المطورة'], en: ['monofocal', 'enhanced monofocal', 'single focus lens', 'one focal point', 'standard lens'] },
    { next: labNext }),
  e('lens-edof', 'lenses', 'medical', 'العدسة ممتدة المدى (EDOF)', 'Extended depth of focus (EDOF)',
    { slug: 'lens-implants', anchor: 'p-types' }, [{ ref: `${IOL}.types.2.2`, probe: 'about 50 cm' }],
    { ar: ['ممتدة المدى', 'ايدوف', 'العدسة الممتدة'], en: ['edof', 'extended depth of focus', 'extended range lens'] },
    { next: labNext }),
  e('lens-trifocal', 'lenses', 'medical', 'العدسة الثلاثية ومتعددة البؤر', 'Trifocal and multifocal lenses',
    { slug: 'lens-implants', anchor: 'p-types' }, [{ ref: `${IOL}.types.3.2`, probe: 'night halos' }, { ref: 'L#CONTENT.{lang}.lenses.multifocal.what' }],
    { ar: ['ثلاثية البؤرة', 'العدسة الثلاثية', 'متعددة البؤر', 'ترايفوكال', 'الهالات مع العدسات'], en: ['trifocal', 'multifocal', 'three focus lens', 'halos', 'bifocal'] },
    { next: labNext }),
  e('lens-toric', 'lenses', 'medical', 'عدسة الاستجماتيزم (Toric)', 'Toric lens for astigmatism',
    { slug: 'lens-implants', anchor: 'p-types' }, [{ ref: `${IOL}.types.4.2`, probe: 'astigmatism' }],
    { ar: ['توريك', 'العدسة اللابؤرية', 'الاستجماتيزم', 'الانحراف'], en: ['toric', 'astigmatism', 'cylinder lens'] },
    { next: labNext }),
  e('lens-choice', 'lenses', 'medical', 'كيف تُختار العدسة؟', 'How a lens is chosen',
    { page: 'lens-lab', anchor: 'lab' }, [{ ref: 'L#CONTENT.{lang}.lede' }],
    { ar: ['ما افضل عدسة', 'احسن عدسة', 'كيف اختار العدسة', 'هل الاغلى افضل', 'مقارنة العدسات'], en: ['best lens', 'which lens is best', 'how to choose a lens', 'compare lenses', 'more expensive better'] },
    { next: clinicNext }),
  e('eye-surface', 'lenses', 'medical', 'جفاف العين قبل زراعة العدسة', 'Dry eye before a lens implant',
    { page: 'lens-lab', anchor: 'ocular-surface' }, [{ ref: 'S#OCULAR_SURFACE.short.{lang}' }],
    { ar: ['جفاف العين', 'سطح العين', 'الدموع', 'ناشفة'], en: ['dry eye', 'ocular surface', 'tear film', 'dry eyes'] },
    { next: clinicNext }),

  // ---------- vision correction ----------
  e('laser-what', 'vision', 'medical', 'تصحيح الإبصار بالليزر', 'Laser vision correction',
    { slug: 'laser-vision-correction', anchor: 'p-purpose' }, [{ ref: `${LASER}.intro` }],
    { ar: ['الليزر', 'الليزك', 'تصحيح النظر', 'تصحيح الابصار', 'قصر النظر', 'طول النظر'], en: ['laser vision correction', 'laser eye surgery', 'lasik', 'short sight', 'long sight', 'myopia'] },
    { next: { page: 'education', anchor: 'lasik-candidacy' } }),
  e('laser-criteria', 'vision', 'medical', 'معايير الملاءمة لليزك', 'LASIK suitability criteria',
    { slug: 'laser-vision-correction', anchor: 'p-faq' }, [{ ref: `${LASER}.faq.3.a`, probe: 'at least 18' }],
    { ar: ['شروط الليزك', 'معايير', 'العمر المناسب', 'من يناسبه الليزر', 'سماكة القرنية'], en: ['lasik criteria', 'requirements', 'age limit', 'who is suitable', 'corneal thickness', 'eligibility for laser'] },
    { next: clinicNext }),
  e('laser-types', 'vision', 'medical', 'طرق الليزر', 'Laser methods',
    { slug: 'laser-vision-correction', anchor: 'p-types' }, [{ ref: `${LASER}.types` }],
    { ar: ['الفيمتوليزك', 'الفيمتو ليزك', 'الليزر السطحي', 'سمايل', 'الفرق بين الليزك'], en: ['femto lasik', 'prk', 'smile', 'surface laser', 'difference between lasik methods'] },
    { next: clinicNext }),
  e('laser-risks', 'vision', 'medical', 'مخاطر الليزر', 'Risks of laser correction',
    { slug: 'laser-vision-correction', anchor: 'p-risks' }, [{ ref: `${LASER}.risks` }],
    { ar: ['مخاطر الليزك', 'اضرار الليزر', 'مضاعفات الليزك', 'جفاف بعد الليزك'], en: ['lasik risks', 'laser complications', 'laser side effects', 'is lasik safe', 'dangers of laser'] },
    { next: clinicNext }),
  e('laser-recovery', 'vision', 'medical', 'التعافي بعد الليزر', 'Recovery after laser',
    { slug: 'laser-vision-correction', anchor: 'p-recovery' }, [{ ref: `${LASER}.recovery` }],
    { ar: ['التعافي بعد الليزك', 'كم يستغرق الليزر للشفاء', 'السباحة بعد الليزك', 'المكياج بعد الليزك'], en: ['lasik recovery', 'after laser healing', 'swimming after lasik', 'make up after laser'] },
    { next: clinicNext, activities: ['swim', 'makeup'] }),
  e('icl', 'vision', 'medical', 'العدسة اللاصقة الداخلية (ICL)', 'Implantable contact lens (ICL)',
    { slug: 'icl', anchor: 'p-purpose' }, [{ ref: 'P#CONTENT.icl.{lang}.intro' }, { ref: 'P#CONTENT.icl.{lang}.purpose' }],
    { ar: ['icl', 'العدسة اللاصقة الداخلية', 'زراعة العدسة مع بقاء العدسة الطبيعية', 'اي سي ال'], en: ['icl', 'implantable contact lens', 'phakic lens', 'lens without removing natural lens'] },
    { next: clinicNext }),

  // ---------- cornea and retina ----------
  e('keratoconus', 'cornea', 'medical', 'القرنية المخروطية', 'Keratoconus',
    { slug: 'keratoconus-cxl', anchor: 'p-anatomy' }, [{ ref: 'P#CONTENT.keratoconus-cxl.{lang}.intro' }],
    { ar: ['القرنية المخروطية', 'فرك العين', 'ترقق القرنية', 'بروز القرنية'], en: ['keratoconus', 'cone shaped cornea', 'thin cornea', 'eye rubbing'] },
    { next: { page: 'education', anchor: 'keratoconus-guide' } }),
  e('cxl', 'cornea', 'medical', 'تثبيت القرنية (CXL)', 'Corneal cross-linking (CXL)',
    { slug: 'keratoconus-cxl', anchor: 'p-purpose' }, [{ ref: 'P#CONTENT.keratoconus-cxl.{lang}.purpose' }, { ref: 'P#CONTENT.keratoconus-cxl.{lang}.steps' }],
    { ar: ['تثبيت القرنية', 'تصليب القرنية', 'الريبوفلافين', 'كروس لينكينج'], en: ['cxl', 'cross linking', 'crosslinking', 'riboflavin'] },
    { next: clinicNext }),
  e('corneal-transplant', 'cornea', 'medical', 'زراعة القرنية', 'Corneal transplant',
    { slug: 'corneal-transplant', anchor: 'p-purpose' }, [{ ref: 'P#CONTENT.corneal-transplant.{lang}.intro' }, { ref: 'P#CONTENT.corneal-transplant.{lang}.types' }],
    { ar: ['زراعة القرنية', 'ترقيع القرنية', 'متبرع', 'رفض القرنية'], en: ['corneal transplant', 'keratoplasty', 'donor cornea', 'graft'] },
    { next: clinicNext }),
  e('injections', 'cornea', 'medical', 'حقن العين', 'Eye injections',
    { slug: 'intravitreal-injections', anchor: 'p-purpose' }, [{ ref: 'P#CONTENT.intravitreal-injections.{lang}.intro' }, { ref: 'P#CONTENT.intravitreal-injections.{lang}.types' }],
    { ar: ['حقن العين', 'ابر العين', 'الحقن داخل العين', 'اعتلال الشبكية', 'التنكس البقعي'], en: ['eye injections', 'intravitreal', 'anti vegf', 'macular degeneration', 'diabetic macula'] },
    { next: clinicNext }),
  e('injections-recovery', 'cornea', 'medical', 'بعد حقنة العين', 'After an eye injection',
    { slug: 'intravitreal-injections', anchor: 'p-recovery' }, [{ ref: 'P#CONTENT.intravitreal-injections.{lang}.recovery' }, { ref: 'P#CONTENT.intravitreal-injections.{lang}.faq.2.a', probe: 'Driving' }],
    { ar: ['القيادة بعد الحقنة', 'بعد ابرة العين', 'التعافي من الحقن'], en: ['drive after injection', 'after eye injection', 'injection recovery'] },
    { next: clinicNext, activities: ['drive'] }),

  // ---------- simulators and guides ----------
  e('simulator-howto', 'tools', 'navigation', 'طريقة استخدام المحاكيات', 'How to use the simulators',
    { page: 'lens-lab', anchor: 'simulator' }, [{ text: {
      ar: 'في محاكي الرؤية بمختبر العدسات اختر العدسة ومسافة النظر والإضاءة، أو قارن بين عدستين. وفي النماذج ثلاثية الأبعاد بصفحات الإجراءات اضغط زر البدء، ثم اسحب لتدوير النموذج.',
      en: 'In the vision simulator on the Lens Lab page, choose a lens, a viewing distance and the lighting, or compare two lenses. In the 3D models on the procedure pages, press start, then drag to turn the model.' } }],
    { ar: ['كيف استخدم المحاكي', 'المحاكي', 'محاكي الرؤية', 'مختبر العدسات', 'تدوير النموذج'], en: ['how to use the simulator', 'vision simulator', 'lens lab', 'compare two lenses', 'rotate the model', 'controls'] },
    { next: labNext }),
  e('simulator-accuracy', 'tools', 'medical', 'ما مدى دقة المحاكي؟', 'How accurate is the simulator?',
    { page: 'lens-lab', anchor: 'lab' }, [{ ref: 'L#CONTENT.{lang}.limits.0', probe: 'does not predict' }, { ref: 'L#CONTENT.{lang}.limits.4', probe: 'clinically validated' }],
    { ar: ['دقة المحاكي', 'هل المحاكي يضمن النتيجة', 'هل الصورة حقيقية', 'حدود المحاكي'], en: ['simulator accuracy', 'is the simulator accurate', 'does the simulator guarantee', 'is it real', 'limitations of the simulator'] },
    { next: clinicNext }),
  e('how-vision-works', 'tools', 'medical', 'كيف ترى العين؟', 'How the eye sees',
    { page: 'how-vision-works', anchor: 'journey' }, [{ ref: 'S#LIGHT_PATH.*.{lang}' }],
    { ar: ['كيف ترى العين', 'رحلة الضوء', 'اجزاء العين', 'تشريح العين', 'الشبكية والقرنية'], en: ['how does the eye see', 'light journey', 'parts of the eye', 'anatomy of the eye', 'how vision works'] },
    { next: { page: 'how-vision-works', anchor: 'journey' } }),
  e('questionnaire', 'tools', 'navigation', 'استبيان نمط الحياة البصري', 'Visual lifestyle questionnaire',
    { page: 'education', anchor: 'questionnaire' }, [{ text: { ar: 'استبيان من أربعة أسئلة يساعدك على ترتيب أولوياتك قبل موعدك. ليس تشخيصاً، وإجاباتك لا تُحفظ ولا تُرسل.', en: 'A four-question questionnaire that helps you organise your priorities before your visit. It is not a diagnosis, and your answers are not stored or sent.' } }],
    { ar: ['الاستبيان', 'اسئلة قبل الموعد', 'اختبار نمط الحياة'], en: ['questionnaire', 'quiz', 'lifestyle', 'prepare for my visit'] }),
];

/** Ids the classifier knows that have no library entry. */
export const SPECIAL_INTENTS = ['urgent', 'refuse-medical', 'refuse-money', 'refuse-scope', 'off-topic'];
export const INTENT_IDS = [...LIBRARY.map((x) => x.id), ...SPECIAL_INTENTS];
export const entryById = (id) => LIBRARY.find((x) => x.id === id) || null;
/** Entries a visitor can reach with these feature flags. */
export const liveEntries = (flags = {}) => LIBRARY.filter((x) => x.enabled && (!x.needsFlag || flags[x.needsFlag]));
