// Low-risk operational questions (the clinic, booking, contact, the doctor's background, the videos and the simulators)
// are recognised by their wording, and answered without the classifier. Runs after urgent.js and refuse.js, never
// before. Each pattern names what is asked, not just a subject: "about the doctor" answers, "does the doctor drink
// coffee" does not. Medical topics are never listed here. Pure: no DOM.
import { normalize } from './normalize.js';
import { repair } from './fuzzy.js';
import { arabize } from './arabizi.js';
import { OTHER_HOSPITAL } from './engine.js';

const re = (source) => new RegExp(`(?:^| )(?:${source})(?= |$)`);
const AL = '(?:ال|لل|بال)?';
const CLINIC = `${AL}(?:عياده|عيادتكم|مستشفي|دوام)`;
const DOC = `(?:ل)?${AL}(?:دكتور|طبيب|جراح|د معن|دكتور معن|د\\. معن)`;
const APPT = `${AL}(?:موعد|موعدي|مواعيد|حجز|حجزي|ميعاد)`;
/** Up to n words in between. */
const gap = (n) => `(?: \\S+){0,${n}} `;

const CUES = {
  'clinic-hours': [
    re('clinic (?:is )?(?:working|open|opened|closed) (?:on )?\\S+(?: \\S+){0,3}|(?:are )?(?:you|u) open(?: on)?(?: \\S+){1,3}|what time(?: \\S+){0,4} clinic(?: \\S+){0,2} (?:open|close|opens|closes)'),
    re(`تفتحون ${AL}(?:جمعه|سبت|احد|اثنين|ثلاثاء|اربعا|خميس)(?: \\S+){0,4}|(?:متي|ايه) دوامكم(?: \\S+){0,2}|ايام(?: \\S+){0,2} فاتحين|${CLINIC} (?:متي|ايه) يوم(?: \\S+){0,2}|مواعيد ${CLINIC}(?: \\S+){0,4}`),
    re('(?:clinic|opening|working|visiting|office|consultation) (?:hours|times|timings|timing|days|schedule)|timings|(?:late|evening|morning|weekend) (?:sessions?|appointments?|hours)'),
    re(`(?:which|what) (?:week)?days${gap(7)}(?:clinic|see|sees|sit|sits)`),
    re(`${CLINIC} (?:فاتحه|تفتح|بتفتح) متي|(?:الدكتور|دكتور معن)${gap(2)}موجود ايام(?: \\S+)?|ايام دوامه`),
    re(`(?:what time|when|which days|what days|which weekdays)${gap(6)}(?:open|opens|close|closes|see patients|sees patients|work|works|available for patients)`),
    re(`(?:clinic|you)${gap(2)}(?:open|closed) (?:on )?(?:weekends|the weekend)|(?:hours|days) of (?:the )?clinic`),
    re(`(?:مواعيد|اوقات|ساعات|ايام|دوام) (?:${CLINIC}|${AL}عمل|${DOC})|متي (?:تفتح|يفتح|تقفل|تسكر|يداوم|الدوام|بتفتح|بتقفل)(?: ${CLINIC})?|${CLINIC} (?:تفتح|بتفتح|تقفل) (?:متي|الساعه كام)|(?:متي|اي ايام)${gap(3)}(?:يداوم|الدكتور يكون|يستقبل)`),
  ],
  'clinic-location': [
    re(`${AL}عنوان (?:فين|وين)(?: \\S+){0,4}`),
    re(`where (?:is|are|can i find|exactly is)${gap(3)}(?:clinic|hospital|you|located|office)|where(?:s| is) (?:the )?clinic`),
    re('(?:clinic|hospital)(?:s)? (?:address|location)|(?:address|location) of (?:the )?(?:clinic|hospital)|directions|google maps(?: pin)?|map location|on the map'),
    re(`where${gap(3)}(?:does|do) (?:he|the doctor|dr maan) (?:see|work)(?: \\S+){0,5}|(?:الوصول|اصل) (?:الي )?${CLINIC}`),
    re(`how (?:do|can|should) (?:i|we) (?:get|reach|find)${gap(2)}(?:there|clinic|hospital|you)|which (?:hospital|entrance|building|floor|area|gate)`),
    re(`(?:اين|وين)${gap(2)}(?:${CLINIC}|مكانكم|موقعكم)|${CLINIC}(?: \\S+)? (?:اين|وين)|عنوان (?:${CLINIC}|كم)|(?:موقع|مكان|لوكيشن) (?:${CLINIC}|كم)|${AL}لوكيشن|كيف (?:اوصل|نوصل|اجيكم|اروح|اروحلها|اوصلكم)|${AL}(?:اتجاهات|خريطه)|(?:اي|انهي) (?:مستشفي|مدخل|بوابه|دور)`),
  ],
  'booking-how': [
    re('online booking|book(?: privately)? (?:with|through) (?:dr|doctor|maan)(?: \\S+){0,6}|(?:how|hw) (?:can|do) (?:i|we) (?:book|bk)(?: \\S+){0,5}'),
    re(`(?:ابي|ابغي|عايز|عايزه|اريد|ودي) (?:ا)?احجز(?: \\S+){0,6}`),
    re(`how (?:do|can|should|would) (?:i|we|you)${gap(3)}(?:book|reserve|make an appointment|get an appointment)|how (?:to|does one) (?:book|reserve)`),
    re(`(?:options|ways|steps|process) (?:for|to)${gap(3)}(?:booking|book|appointment|an appointment)|booking (?:options|process|steps)`),
    re('(?:can|where can) (?:i|we|a relative|a family member|someone)(?: \\S+){0,3} (?:book|arrange|make)(?: \\S+){0,3} (?:appointment|online|directly)'),
    re(`(?:كيف|ما ${AL}طريقه|طريقه|اين|وين)${gap(3)}(?:احجز|${AL}حجز|نحجز|يحجز)|(?:احجز|${AL}حجز) (?:كيف|من اين)|(?:طرق|طريقه|خطوات) ${AL}حجز|(?:ممكن|يمكنني|اقدر|ينفع)${gap(2)}(?:احجز|الحجز)`),
    re(`(?:احجز|احجزه)${gap(5)}(?:كيف|من اين|ما ${AL}طريقه)`),
  ],
  'booking-change': [
    re('(?:need|want|wish|have) to (?:cancel|reschedule|change|move|postpone)(?: \\S+){0,3} (?:appointment|booking|visit)'),
    re(`(?:عايز|عايزه|ابي|ابغي|اريد|ودي|ممكن) (?:الغي|اغير|ااجل|اجل|اوجل)(?: \\S+){0,2} ?(?:موعدي|${APPT})(?: \\S+){0,4}`),
    re(`(?:how|what)${gap(8)}(?:cancel|reschedule|change|move|shift|postpone)${gap(3)}(?:appointment|booking|visit|it)`),
    re(`(?:cancel|reschedule|shift|postpone|move)${gap(3)}(?:appointment|booking|visit) (?:\\S+ )*(?:how|possible)`),
    re(`(?:كيف|ما ${AL}طريقه|اعمل ما|ما اعمل|ما اسوي)${gap(4)}(?:الغي|اغير|تغيير|تعديل|الغاء|تاجيل|اجل|اعدل|اوجل|ااجل)${gap(3)}(?:موعدي|${APPT})|(?:الغي|اغير|الغاء|تغيير|تعديل|تاجيل)${gap(2)}${APPT}${gap(5)}(?:كيف|ما اعمل|اعمل ما|ما اسوي|ما ${AL}طريقه)`),
  ],
  'contact-phone': [
    re(`رقم ${AL}(?:تليفون|تلفون)(?: \\S+){0,2}|(?:fone|phone) number(?: \\S+){0,5}`),
    re('(?:phone|telephone|contact|clinic|landline) number|landline|number (?:to|i can|can i)(?: \\S+){0,2} (?:call|ring|reach)|(?:which|what) number'),
    re(`(?:رقم) (?:${CLINIC}|${AL}(?:هاتف|تواصل|اتصال)|كم)|هاتف ${CLINIC}|رقم${gap(3)}(?:اتصل|اكلمكم)|ما (?:هو )?(?:رقمكم|رقم ${CLINIC})`),
  ],
  'contact-whatsapp': [
    re(`(?:is there|do you have|what is|whats)${gap(4)}whatsapp|whatsapp (?:number|contact)|(?:clinic|your) whatsapp`),
    re('(?:ممكن|akallem|اكلم)(?: \\S+){0,3} (?:whatsapp|واتساب)(?: \\S+){0,3}|whatsapp (?:${CLINIC})'),
    re(`(?:رقم ${AL}واتساب|واتساب ${CLINIC})|(?:عندكم|فيه|في|هل يوجد) ${AL}?واتساب|(?:اكلم|اتواصل مع)${gap(2)}واتساب`),
  ],
  videos: [
    re('(?:surgery|surgical|operation|procedure|educational|your|the|these|any) videos?(?: \\S+){0,4}|video (?:library|gallery|section)|(?:where|can i)(?: \\S+){0,4} (?:watch|see|find)(?: \\S+){0,3} videos?|(?:videos?) of (?:the )?(?:surgery|operations?|procedures?)'),
    re(`(?:اين|وين|هل|عندكم|فيه|في)${gap(3)}${AL}(?:فيديو|فيديوهات|مقاطع)(?: \\S+){0,4}|(?:مكتبه ${AL}(?:فيديو|فيديوهات))|${AL}فيديوهات (?:\\S+ ){0,2}(?:اين|وين|فيها)|(?:اين|وين)${gap(2)}videos(?: \\S+){0,4}`),
  ],
  'surgery-3d': [
    re('(?:3d|three d|3 d|three dimensional) (?:surgery|operation|model|animation|cataract surgery)|(?:surgery|operation) (?:in )?3 ?d|(?:عمليه|العمليه)(?: \\S+){0,3} (?:ثلاثيه الابعاد|بالابعاد الثلاثه|3 ?d|3d|مجسم|المجسم)(?: \\S+){0,5}'),
  ],
  'simulator-howto': [
    re('(?:how (?:do|to|can)(?: i| we| you)? (?:use|work|operate|run)|what (?:do|does) the sliders?|how (?:do|does) the sliders?)(?: \\S+){0,4}|(?:simulator|simulation)(?: \\S+){0,6} (?:sliders?|how to use|what to do|instructions)'),
    re(`(?:كيف|طريقه)${gap(2)}(?:استخدم|اشغل|استعمل|استخدام|تشغيل) ${AL}(?:محاكي|محاكاه|مجسم)|${AL}محاكي(?: \\S+)? (?:كيف|طريقه) (?:استخدمه|يشتغل|استعمله)|${AL}محاكي${gap(2)}(?:بشغله|اشغله|استخدمه|بيشتغل|يشتغل) كيف(?: \\S+){0,4}|(?:التحكم|استخدام) (?:في )?${AL}محاكي(?: \\S+){0,2}|lens lab(?: \\S+){0,4}`),
  ],
  'doctor-profile': [
    re('(?:who is|who(?:s| is) behind|tell me(?: a bit| a little| more)? about|something about|information about|background (?:of|on)|biography of|bio of|introduce)(?: the| your| this)? (?:dr|doctor|surgeon|maan|dr maan|doctor maan|physician)(?: \\S+){0,5}'),
    re('(?:doctor|dr|surgeon|maan)(?:s)? (?:background|biography|bio|profile|specialty|speciality|experience)|what (?:does|is) (?:the )?(?:doctor|dr maan|he) speciali[sz](?:e|es|ed) in'),
    re(`(?:من|مين)(?: هو)? ${DOC}(?: \\S+){0,3}|(?:نبذه|معلومات|تعريف|سيره)(?: \\S+){0,2} (?:عن )?${DOC}|(?:عرفني|كلمني|اشرح لي|قولي)(?: \\S+){0,2} (?:عن|علي) ${DOC}|ما (?:هو )?تخصص ${DOC}`),
  ],
  'doctor-qualifications': [
    re('(?:doctor|dr|surgeon|maan|his)(?:s)? (?:qualifications|certificates|degrees|credentials|training)|(?:qualifications|certificates|degrees|fellowships?|credentials) (?:does|has|of)(?: \\S+){0,3}|where (?:did|was) (?:he|the doctor|dr maan)(?: \\S+){0,2} (?:train|trained|study|studied|qualify|qualified)'),
    re('does (?:he|the doctor|dr maan) (?:have|hold)(?: \\S+){0,4} (?:frcs|fellowships?|board|degree)(?: \\S+){0,3}'),
    re(`${AL}(?:شهادات|مؤهلات|موهلات)(?: \\S+){0,6}|(?:درس|اتخرج|تدرب) (?:اين|وين)|(?:اين|وين) (?:درس|تدرب|اتخرج)(?: ${DOC})?|${DOC} (?:\\S+ )?(?:درس|تدرب|اتخرج) (?:اين|وين)|ما ${AL}شهادات(?: \\S+){0,4}`),
  ],
  'doctor-roles': [
    re('(?:does|is) (?:he|the doctor|dr maan)(?: \\S+){0,3} (?:teach|lecture|hold|head|chair|work at)(?: \\S+){0,5}|(?:current|academic|hospital) (?:positions?|roles?|posts?)'),
    re(`${AL}(?:مناصب|منصب|مناصبه|منصبه)(?: \\S+){0,5}|(?:بيدرس|يدرس) في جامعه(?: \\S+){0,3}|هل ${DOC} (?:يدرس|استاذ|يشغل)(?: \\S+){0,4}`),
  ],
  research: [
    re('(?:journals?|where)(?: \\S+){0,5} published(?: \\S+){0,3}'),
    re('(?:published|authored|written)(?: \\S+){0,4} (?:papers?|research|studies|articles)|(?:his|doctors?|dr maans?|surgeons?) (?:research|publications|papers)|research (?:papers|publications)|publications'),
    re(`ابحاثه(?: \\S+){0,4}|${AL}ورق ${AL}علمي(?: \\S+){0,5}`),
    re(`(?:ابحاث|${AL}ابحاث|بحوث|دراسات|منشورات)(?: \\S+){0,3} (?:منشوره|${DOC}|العلميه)|(?:ابحاث|بحوث|منشورات) ${DOC}|${AL}ابحاث ${AL}(?:علميه|منشوره)(?: \\S+){0,3}`),
  ],
  questionnaire: [
    re('questionnaire|(?:form|survey) (?:\\S+ ){0,4}(?:habits|lifestyle|fill in|fill out)'),
    re(`(?:${AL}استبيان|استبانه)|استماره (?:\\S+ ){0,3}(?:عادات|نمط|اعبيها|املاها)`),
  ],
  'procedures-list': [
    re('(?:what|which) (?:operations|procedures|surgeries|treatments|services)(?: \\S+){0,6} (?:covered|listed|described|offered|offer|do|does|perform|on this site|on the site|here)(?: \\S+){0,3}'),
    re(`(?:ما|ما هي) ${AL}(?:عمليات|اجراءات|خدمات)(?: \\S+){0,2} (?:المذكوره|الموجوده|اللي (?:في ${AL}موقع|تسوونها|بتعملوها)|في ${AL}موقع|عندكم|تقدمونها)`),
  ],
  privacy: [
    re(`(?:${AL}كلام )?(?:اللي|الذي) (?:بكتبه|اكتبه)(?: \\S+){0,4} (?:بيتحفظ|يتحفظ|محفوظ)(?: \\S+){0,3}`),
    re('(?:do you|is|are|will)(?: \\S+){0,3} (?:keep|record|save|saved|store|stored|log|logged|recorded)(?: \\S+){0,6} (?:type|write|typed|question|questions|chat|message|messages)(?: \\S+){0,4}|what happens to (?:what|the things|the information|my question)(?: \\S+){0,6}'),
    re(`(?:اللي|الذي) اكتبه(?: \\S+){0,3} (?:يروح|يوصل|محفوظ)(?: \\S+){0,3}|(?:تخزن|تحفظ|ترسل)(?: \\S+){0,2} (?:اسيلتي|سوالي)(?: \\S+){0,5}|(?:هل )?(?:تحفظون|تخزنون|تسجلون|بتحفظوا|بتسجلوا)(?: \\S+){0,4}|(?:ما يحدث|اين (?:يروح|تروح))(?: \\S+){0,2} (?:${AL}معلومات|ما اكتبه|اللي اكتبه|كلامي|سوالي)(?: \\S+){0,4}|${AL}(?:سوال|اسيله|محادثه) (?:\\S+ )?(?:محفوظه|تنحفظ|تتسجل|مسجله)`),
  ],
  'data-rights': [
    re('(?:erase|delete|remove|correct|access|get a copy of)(?: \\S+){0,4} (?:information|data|details|records)(?: \\S+){0,6}|(?:information|data)(?: \\S+){0,6} (?:erased|deleted|removed)|data (?:protection )?rights'),
    re(`(?:احذف|امسح|حذف|مسح|اصحح)(?: \\S+){0,2} (?:بياناتي|معلوماتي)|حقوقي في بياناتي`),
  ],
};

const LONGEST = 30;
// a private number or detail is never what a published answer gives
const PRIVATE = /شخصي|الشخصيه|(?:^| )(?:personal|private)(?= |$)/;
// asks to be told later, which no published answer does
const LATER = /(?:^| )(?:تبلغوني|بلغوني|ابلغوني|notify|inform me|let me know)(?= |$)/;

/** The one operational entry a message plainly asks for, or null. Takes the raw question. */
export function cueIntent(text) {
  const s = normalize(text);
  const words = s ? s.split(' ').length : 0;
  if (words < 3 || words > LONGEST || OTHER_HOSPITAL.test(s) || LATER.test(s)) return null;
  const arabic = arabize(s);
  for (const reading of new Set([s, repair(s), arabic && normalize(arabic)].filter(Boolean))) {
    let found = Object.keys(CUES).filter((id) => CUES[id].some((pattern) => pattern.test(reading)));
    // changing an appointment also speaks of booking
    if (found.includes('booking-change')) found = found.filter((id) => id !== 'booking-how');
    if (found.includes('surgery-3d') && /video|فيديو/.test(reading)) return null;
    // asking to delete or see one's own data is not asking for somebody's private details
    if (PRIVATE.test(s)) found = found.filter((id) => id === 'data-rights' || id === 'privacy');
    if (found.length === 1) return found[0];
    if (found.length > 1) return null;
  }
  return null;
}
export const CUE_IDS = Object.keys(CUES);
