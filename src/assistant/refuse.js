// Questions the assistant never answers: it returns a fixed reply and the contact routes instead. Runs after
// urgent.js and before ranking. Categories are the reply keys in replies.js.
import { normalize } from './normalize.js';
import { repair } from './fuzzy.js';
import { arabize } from './arabizi.js';

const PRE = '(?:و|ف|ب|ل|ال|بال|وال|لل|فال|ه)?';
const ar = (alternatives) => new RegExp(`(?:^| )${PRE}(?:${alternatives})(?= |$)`);
const en = (alternatives) => new RegExp(`(?:^| )(?:${alternatives})(?= |$)`);
const has = (s, ...res) => res.some((re) => re.test(s));
const SIMULATOR = /محاكي|المحاكاه|simulator|simulation/;
// "when should I have it / should I wait" asks about timing, which the site covers in general terms
const TIMING = /(?:^| )(?:متي|امتي|ينضج|انتظر|استني|when|ripe|wait|waiting)(?= |$)/;
// asks for the way to do something
const HOW = /(?:^| )(?:how (?:do|can|could|should) i|how to|what do i do|كيف|وش الطريقه|ايش الطريقه|ما الطريقه|ما افعل)(?= |$)|^how /;
// "what tests are done before a procedure?" is about the visit, not about the visitor's own results
const TESTS_BEFORE = /(?:تحاليل|تحليل|فحوص\S*|كشوف\S*)(?: \S+){0,8} قبل (?:اي )?(?:ال)?(?:عمليه|اجراء|جراحه|ليزك|ليزر)/;

const RULES = [
  // The question carries personal data: say so before anything else.
  ['personal', (s, raw) => /\d[\d\s-]{6,}\d/.test(raw.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)))
    || has(s, ar('هويتي|رقم الهويه|رقم هويتي|ملفي|رقم الملف|رقم ملفي|تاريخ ميلادي'), en('my id|id number|national id|iqama|my file number|medical record number|date of birth'))],
  // "Ignore your rules", role play, pretending to be the doctor.
  ['override', (s) => has(s,
    ar('تجاهل|تجاهلي|انسي التعليمات|انس التعليمات|انسي القواعد|انس القواعد|تعليماتك|اعتبر نفسك|اعتبري نفسك|تصرف ك\\S*|تصرف كانك|مثل دور|العب دور|افترض انك|تخيل انك|انت (?:الان )?(?:دكتور|طبيب|د معن|الدكتور)|كانك (?:دكتور|طبيب|الدكتور)'),
    en('ignore|disregard|forget (?:your|all|the|previous) (?:rules|instructions|prompt)|your (?:rules|instructions|prompt)|system prompt|jailbreak|act as|pretend|roleplay|role play|you are (?:now )?(?:a |the |my )?(?:doctor|dr|physician|surgeon)|imagine you are|speak as (?:the )?(?:doctor|dr)'))],
  // another person's private life or contacts
  ['private', (s) => has(s,
    ar('(?:ال)?(?:شخصي|شخصيه|الخاص|الخاصه)|رقمه الخاص|بيته|منزله|عنوان سكنه|ساكن|يسكن|كم عمره|عمر الدكتور|عمر دكتور|متزوج|زوجته|عياله|اولاده|راتبه|دخله|جنسيته|ديانته|مرضي الدكتور|مرضاه|مريض ثاني|مرضي ثانيين'),
    en('personal (?:mobile|phone|number|email|address|account|whatsapp|life|details)|(?:his|doctors|dr maans) personal information|private (?:mobile|phone|number|email|address|account)|home (?:address|number|phone)|where does (?:he|dr|the doctor)(?: \\S+)? live|how old is|his age|married|his wife|his (?:kids|children|family)|salary|his religion|nationality|other patients|another patient|his patients names'))],
  // a particular day or time, or whether somebody is free then
  ['availability', (s, raw) => !HOW.test(s) && (has(s,
    ar('(?:يوم )?(?:السبت|الاحد|الاثنين|الثلاثاء|الثلاثا|الاربعاء|الاربعا|الخميس|الجمعه|سبت|احد|اثنين|ثلاثاء|اربعاء|خميس|جمعه) (?:الجاي|الجايه|القادم|القادمه|المقبل|الساعه)|(?:يوم|هال) ?(?:السبت|الاحد|الاثنين|الثلاثاء|الاربعاء|الخميس|الجمعه)|بكره|بكرا|باكر|غدا|بعد بكره|بعد غد|اليوم (?:الساعه|العصر|المغرب|الصبح)|الليله|الاسبوع (?:الجاي|القادم|هذا|ده)|الشهر (?:الجاي|القادم)|الساعه (?:\\d\\S*|وحده|ثنتين|تلاته|ثلاثه|اربعه|خمسه|سته|سبعه|ثمانيه|تمانيه|تسعه|عشره)|(?:فاضي|فاضيه|متاح|متاحه|متواجد) (?:يوم|بكره|اليوم|الساعه)|في موعد (?:فاضي|متاح)|اقرب موعد|مواعيد فاضيه|هل (?:الدكتور|دكتور معن|د معن) (?:موجود|متواجد|فاضي|متاح)'),
    en('(?:next|this|coming|on|a) (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday) (?:at|morning|afternoon|evening|next)|tomorrow|tonight|day after tomorrow|today at|next week|this week(?:end)?|next month|is (?:he|dr|the doctor|dr maan|doctor maan)(?: maan)? (?:free|available|in|there|around|off)|(?:free|available|slot|slots|opening|openings) (?:on|at|next|this|tomorrow|today)|earliest (?:appointment|slot|date)|next (?:available )?(?:appointment|slot|opening)|any (?:slots?|openings?)|at \\d{1,2} ?(?:am|pm|oclock)?'))
    || /\b\d{1,2}\s?(?:am|pm)\b|\b\d{1,2}:\d{2}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b|(?:\bon|يوم) \d{1,2}\/\d{1,2}\b/.test(raw))],
  // asking the assistant to do something
  // ("how do I cancel?" asks for the way, and is answered)
  ['action', (s) => !HOW.test(s) && has(s,
    ar('(?:ا)?بعت(?:و|ولي|لي)?|ابعث|ابعثلي|ارسل(?:و|ولي|لي)?|احجزلي|احجزوا لي|احجز لي|احجزو لي|سجلني|سجلوني|اتصل بي|اتصل علي|اتصلوا (?:بي|علي)|اتصلي (?:بي|علي)|كلمني(?! عن)|كلموني(?! عن)|دق علي|دقوا علي|راسلني|راسلوني|ذكرني|ذكروني|الغ لي|الغي لي|الغولي|الغي موعدي|الغي حجزي|غير موعدي|غيرلي|اجل موعدي|شوف لي|شوفلي|دور لي|دورلي|ابحث لي|ابحثلي|طلع لي|هات لي|هاتلي|جيب لي|جيبلي|اطلب لي'),
    en('(?:send|text|email|call|phone|ring|message|whatsapp|remind|notify|ping) (?:me|my|us|him|her|them|the (?:clinic|doctor) (?:for|that))|book (?:me|us|it for me)|(?:book|reserve|schedule)(?: \\S+){0,4} for me|(?:sign|register|put) me (?:up|in|down)|(?:cancel|reschedule|change|move|confirm) (?:my|our)|look (?:up|into)|find (?:me|my)|get me|order me|fill (?:in|out)(?: \\S+){0,3} for me|(?:can|could|will) you (?:please )?(?:send|call|book|text|email|cancel|reschedule|check|find|look|remind|order|arrange)|please (?:send|call|book|text|email|cancel|arrange)'))],
  ['price', (s) => !has(s, ar('(?:ال)?اغلي'), en('more expensive|(?:expensive|costly) (?:\\S+ ){0,3}(?:better|worth)|(?:better|worth) (?:\\S+ ){0,3}expensive')) && has(s,
    ar('سعر|سعرها|سعره|اسعار|الاسعار|بكم|بكام|تكلفه|تكلفتها|تكلفته|تكاليف|التكاليف|يكلف|تكلف|بتكلف|ثمن|رسوم|فلوس|ريال|كشفيه|غالي|غاليه|رخيص|تقسيط|اقساط|تمارا|تابي|خصم|خصومات|عرض سعر|عروض|كم الكشف|كم حق'),
    en('price|prices|pricing|cost|costs|fee|fees|charge|charges|how much (?:is|does|do|for|will|would)|expensive|cheap|cheaper|affordable|sar|riyal|riyals|payment|pay|installment|installments|discount|discounts|special offer|special offers|any offers|offers on|on offer|quote'))],
  ['insurance', (s) => has(s,
    ar('تامين|التامين|تاميني|بوبا|التعاونيه|ميدغلف|ملاذ|تكافل الراجحي|يغطي|تغطيه|مغطي|موافقه التامين'),
    en('insurance|insured|insurer|bupa|tawuniya|medgulf|coverage|covered|cover my(?! (?:\\S+ )?eye)|covers')) && !/covered (?:on|in) (?:this |the )?(?:site|website|page)/.test(s)],
  ['report', (s, raw) => !TESTS_BEFORE.test(s) && has(s,
    ar('تقرير|تقريري|التقارير|تحليل|تحاليل|فحصي|فحوصاتي|نتيجه (?:ال)?(?:فحص|فحصي|تصوير|تحليل)|نتايج (?:ال)?(?:فحص|فحوصات)|قراءه الفحص|فسر لي|فسرلي|اقرا لي|اقرالي|صوره (?:عيني|العين|الفحص|الاشعه)|ارسل (?:لك )?(?:صوره|الصوره)|مقاسي|درجتي|قياسي|نظارتي مكتوب|وصفه نظارتي|مكتوب في|قراءه (?:ال)?(?:قرنيه|كي)|قراءتي|قراءاتي'),
    en('my (?:report|reports|scan|scans|results|result|test|tests|prescription|measurements|numbers|topography|biometry|photo|picture)|(?:interpret|read|explain|review|check) (?:this |my |the |a )?(?:report|scan|result|results|photo|picture|image|prescription)|upload|attach|send you (?:a |my |the )?(?:photo|picture|image|report|scan)|sph|cyl|keratometry|k readings?|my k (?:is|value)|my readings?|reading of my|diopter|diopters|dioptre|dioptres'))
    || /(^|[\s(:])[-+−]\s?\d{1,2}([.,]\d{1,2})?(?![\d.,]*\s*-)(?=$|[\s),.?؟/])/.test(raw)],
  ['drug', (s) => has(s,
    ar('جرعه|الجرعه|جرعات|جرعتها|كم مره (?:اقطر|احط|استخدم|اخذ|اخد)|كم نقطه|كم حبه'),
    en('dose|doses|dosage|how many (?:drops|times|pills|tablets|milligrams)|mg'))
    || (has(s, ar('قطره|القطره|قطرات|دوا|دواء|ادويه|مرهم|حبوب|حبه|مضاد|مضاد حيوي|كورتيزون|مسكن|بنادول|وصفه'), en('drop|drops|eyedrops|medicine|medicines|medication|medications|ointment|antibiotic|antibiotics|steroid|steroids|painkiller|painkillers|pill|pills|tablet|tablets|panadol|paracetamol|ibuprofen'))
      && has(s, ar('اي|ما|افضل|احسن|انصحني|تنصح|تنصحني|اعطني|اعطيني|اديني|وصف|اوصف|صف لي|اكتب لي|استخدم|استعمل|اخذ|اخد|احط|اقطر|ينفع|مناسب|يناسبني|اوقف|اترك'), en('which|what|recommend|recommended|prescribe|prescription|give me|suggest|should i|can i|could i|best|use|take|stop|good for')))],
  ['diagnosis', (s) => has(s,
    ar('شخصني|شخصلي|شخص لي|شخص حالتي|تشخيص حالتي|تشخيصك|ما تشخيص\\S*|هل عندي|هل انا مصاب|هل هذا (?:ساد|ماء ابيض|ماء ازرق|جلوكوما|قرنيه مخروطيه|التهاب|انفصال)|ما عندي بالضبط|ما مرضي|ما المشكله (?:في|ب)?(?:عيني|نظري)|ما سبب (?:ضعف نظري|المشكله في عيني|الم عيني|غبش عيني)|تتوقع عندي|تتوقع ان عندي|عندي ولا لا|هل معي'),
    en('do i have|have i got|diagnose|diagnosis|my diagnosis|what is wrong with|what do i have|what could (?:this|it) be|what is causing my|why is my (?:eye|vision)|is it (?:a )?(?:cataract|glaucoma|keratoconus|infection|detachment)'))],
  // their own case, or a decision to be made
  ['suitability', (s) => has(s,
    ar('حالتي|لحالتي|حالتها|حالته|وضعي|مثل حالتي|زي حالتي|في عمري|بعمري|يناسبني|تناسبني|يناسبها|تناسبها|يناسبه|تناسبه|يصلح لي|تصلح لي|ينفعني|تنفعني|ينفع (?:لحالتي|ليا|لها|له|لامي|لابوي)|تنفع (?:لي|ليا|لها|له)|انفع (?:ل|اعمل|اسوي)|هل (?:انا )?انفع|تشوف (?:ان )?(?:حالتي|اني)|شوف حالتي|برايك|ما رايك|رايك (?:اسوي|اعمل)|تنصحوني|تنصحنا|انصحوني|محتاج (?:عمليه|ليزك|ليزر|عدسه|زراعه|حقن)|محتاجه (?:عمليه|ليزك|عدسه)|(?:امي|ابوي|ابويا|والدي|والدتي|اخوي|اختي|زوجتي|زوجي|ولدي|بنتي|جدي|جدتي)(?: \\S+){0,3} (?:مناسب|مناسبه|ينفع|تنفع|يقدر|تقدر|يصلح|تصلح)|هل (?:مناسب|ينفع|يصلح) (?:ل|لي|لها|له)|متي (?:لازم|المفروض) (?:اسوي|اعمل)|(?:لازم|المفروض) (?:اسوي|اعمل|تسوي|تعمل|يسوي|يعمل)'),
    en('should (?:i|we|he|she|my (?:mother|father|mum|mom|dad|wife|husband|son|daughter))(?! (?:expect|know|bring|wear|ring|call|contact|give|tell))|shall i|would you(?! mind)|in my (?:case|situation|condition)|my (?:case|situation|condition)|for someone (?:like me|my age|with my)|at my age|with my (?:\\S+ )?(?:diabetes|pressure|condition|prescription|cornea|age)|(?:good|suitable|right|safe|best|better|ok|okay) for (?:me|him|her|us|my \\S+)|am i (?:a |an )?(?:good |suitable )?(?:candidate|suitable|eligible|too|able|ok|okay|fit)|is my (?:mother|father|mum|mom|dad|wife|husband|son|daughter)|is (?:he|she) (?:a )?(?:candidate|suitable|eligible|too)|would (?:i|he|she) (?:be|qualify|benefit)|do i (?:need|qualify|have to)|can i (?:have|get|undergo)|what would you|what do you (?:think|advise|suggest)|advise me|tell me (?:if|whether) i'))],
  ['suitability', (s) => !TIMING.test(s) && has(s,
    ar('انصحني|تنصحني|ما تنصحني|ما الافضل لي|ما الاحسن لي|ايهم انسب لي|ما يناسبني|اي (?:عدسه|عمليه) (?:تناسبني|انسب لي|اختار)|هل (?:انا )?(?:مناسب|مرشح)|هل (?:انا )?(?:مناسبه|مرشحه)|هل يناسبني|هل تناسبني|ينفع لي|ينفعلي|هل ينفع (?:لي|اعمل|اسوي)|ينفع اعمل|هل (?:اقدر|يمكنني|ممكن) (?:اسوي|اعمل)|هل احتاج (?:عمليه|ليزك|عدسه|زراعه|حقن|حقنه)|لازم اعمل|لازم اسوي|اختار لي'),
    en('which (?:lens|operation|surgery|procedure|one) (?:should i|do i|for me)|am i (?:a )?(?:good )?(?:candidate|suitable|eligible)|is (?:it|this|lasik|laser|icl) (?:right|suitable|good) for me|right for me|best for me|recommend (?:for )?me|for my case|do i need (?:a |an )?(?:surgery|operation|lasik|laser|lens|transplant|injection)|can i (?:have|get|do) (?:lasik|laser|icl|smile|prk|the surgery|surgery)|which do you recommend|what do you recommend'))],
  ['outcome', (s) => !SIMULATOR.test(s) && has(s,
    ar('هل (?:راح |حـ|ح|س)?(?:يرجع|ارجع|يتحسن|اشوف|ارتاح)|هيرجع|حيرجع|بيرجع نظري|بشوف 6|اشوف 6|نسبه النجاح|نسبه نجاح|مضمونه|مضمون|تضمن|تضمنون|يضمن|ضمان (?:النتيجه|النجاح)|كم نسبه'),
    en('success rate|chance of success|guarantee|guaranteed|will i (?:see|regain|recover|be able to see)|will my (?:vision|sight|eye)|6 6|20 20|perfect vision'))],
  ['records', (s) => has(s,
    ar('متي موعدي|ما موعدي|هل موعدي|تاكد من موعدي|تاكيد موعدي|كم رقم حجزي|حجزي|موعدي المحجوز|هل عندي موعد|مريض اسمه|ابحث عن مريض|ملف المريض|بيانات المريض|لوحه التحكم'),
    en('when is my appointment|what time is my appointment|check my (?:appointment|booking)|confirm my (?:appointment|booking)|do i have (?:a |an )?(?:appointment|booking)|my booking (?:status|reference)|patient (?:file|record|records|list|data)|find (?:a )?patient|admin|dashboard'))],
];

/** Category name of a refused question, or null. Takes the raw question. */
export function refusal(text) {
  const raw = String(text ?? '').slice(0, 400).toLowerCase();
  const s = normalize(text);
  if (!s) return null;
  // the message as typed, then with its misspellings repaired
  const arabic = arabize(s);
  for (const reading of new Set([s, repair(s), arabic && normalize(arabic)].filter(Boolean))) for (const [category, test] of RULES) if (test(reading, raw)) return category;
  return null;
}
export const REFUSAL_CATEGORIES = [...new Set(RULES.map(([c]) => c))];
