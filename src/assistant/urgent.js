// Urgent-statement rules. They run BEFORE any ranking, and a match means: show the approved urgent-care text and
// stop. Built from the published RED_FLAGS (src/site/content.js) plus injury, chemical and after-operation wording.
//
// The rules think in concepts, not sentences: a mention of the eye or of sight, together with
//   injury (a blow, a cut, an object), a chemical or burn, sight lost or changed, an eye that will not open,
//   severe pain or a symptom after an operation, or a child with something wrong.
// Some phrases are enough on their own (curtain, flashes, "cannot see"). Negation, hedging and politeness never
// cancel. The one guard is for general questions ("does the surgery hurt?"), and it never applies to an injury, a
// chemical or lost sight. When in doubt, a rule matches.
import { normalize } from './normalize.js';
import { arabize } from './arabizi.js';
import { repair } from './fuzzy.js';
import { refusal } from './refuse.js';

// Arabic words may carry an attached "and / so / in / with / the" prefix.
const PRE = '(?:و|ف|ب|ل|ال|بال|وال|لل|فال|ه|ع|عال)?';
const ar = (alternatives) => new RegExp(`(?:^| )${PRE}(?:${alternatives})(?= |$)`);
const en = (alternatives) => new RegExp(`(?:^| )(?:${alternatives})(?= |$)`);
const any = (list, s) => list.some((re) => re.test(s));

// ---------- the eye and sight ----------
const EYE_PART = [ar('عين|عيني|عينه|عينها|عينك|عنيا|عنيه|عنيها|عنيك|عنين|عينيا|عينيها|عينيه|عيني?ن|عينين|العينين|عيون|عيوني|عيونه|عيونها|جفن|جفني|جفنه|جفنها|جفون|جفوني|رموش|رموشي|قرنيه|قرنيتي|قرنيته|بوبو|حدقه|مقله|شبكيه|شبكيتي'),
  en('eye|eyes|eyeball|eyeballs|eyelid|eyelids|lid|lids|lashes|pupil|pupils|cornea|iris|retina|blink|blinks|blinking'), ar('ارمش|يرمش|ترمش|برمش')];
const SIGHT = [ar('نظر|نظري|نظره|نظرها|بصر|بصري|رويه|رويتي|شوف|شوفي|النني'), en('vision|sight|eyesight|field of view|view')];
const EYE = [...EYE_PART, ...SIGHT];
const SEE = [ar('اشوف|شايف|شايفه|يشوف|تشوف|بشوف|بيشوف|ابصر|اري|اميز'), en('see|seeing|look|looking|read')];
// what the visitor sees, named without the word "eye"
const SCENE = [ar('التلفزيون|تلفزيون|التلفاز|الشاشه|وشوش|اليفط|قدامي|الدنيا|المنظر|الصوره|خطوط|الخطوط|الالوان|الوجوه|الحروف|الكلام'), en('everything|lines|colours|colors|faces|words|letters|television|tv|screen|clock')];

// phrases that name the eye as a kind of operation or service, not as the visitor's eye
const PROCEDURE_EYE = /(?:^| )eye (?:surgery|surgeries|operation|clinic|doctor|specialist|test|tests|exam|examination|hospital|appointment|check|centre|center|care|drop|drops|injection|injections)(?= |$)|(?:^| )(?:ال)?(?:عمليه|عمليات|دكتور|طبيب|عياده|فحص|قطره|كشف|مستشفي|حقن|ابر|ابره) (?:في )?(?:ال)?(?:عين|عيون|العيون)(?= |$)/g;

// ---------- injury: a blow, a cut, an object ----------
const INJURY = [
  ar('ضربه|ضربني|ضربت|ضرب|انضرب|انضربت|اتضربت|ضربتني|خبط|خبطه|خبطت|خبطني|اتخبطت|صدمه|صدمت|اصطدم|ارتطم|ارتطمت|اصابه|اصابني|اصابت|اصيب|اصيبت|انجرح|انجرحت|جرح|جرحت|جرحني|انجرحت|خدش|خدشت|خدشني|انخدش|خربش|خربشني|خربشت|خربشه|خربشتني|طعنه|طعنني|انغرز|انغرزت|انغرست|غرز|غرزت|نقرني|نقر|قرصني|قرصت|قرصه|لدغ|لدغني|لدغه|لسع|لسعني|لسعه|عض|عضني|رماني|رمي|حدف|خزق|فقع|انفقع'),
  ar('حادث|طاح|طاحت|وقع|وقعت|طار|طارت|نط|نطت|طش|انكب|انصب|دخل|دخلت|لزق|لزقت|علق|علقت|انحشر|انحشرت|استقر|استقرت|عالق|عالقه'),
  ar('لكمه|بوكس|كوره|كره القدم|مسمار|زجاج|ازاز|قزاز|حديد|حديده|معدن|شظيه|شظايا|نشاره|خشب|خشبه|تراب|غبار|رمل|حصاه|حجر|حشره|دبور|نحله|ظفر|ضفر|قلم|عصا|عصايه|لعبه|اصبع|اصبعي|صباع|صباعي|صوابع|سكين|سكينه|مقص|مشرط|مفتاح|ملعقه|شوكه|صبار|غصن|صناره|سناره|سلك|دبوس|ابره خياطه|ناريه|صاروخ|طلقه|خرزه|انفجر|انفجرت|انفجار|شرار|شراره|لحام|ورقه|حبل|مطاط|جسم غريب|جسم حاد|شي حاد|حاجه حاده'),
  ar('(?:شي|شيء|حاجه)(?: \\S+){0,2} (?:في|دخل|دخلت|طار|طارت|جه|جت)(?: \\S+){0,2} (?:عين|عيني|عينه|عينها|العين|عيون)'),
  en('pinged|hit|hits|struck|strike|smacked|whacked|bumped|banged|knocked|punched|punch|kicked|slapped|headbutted|scratched|scratch|clawed|claw|poked|poke|jabbed|pierced|punctured|stabbed|cut|gashed|torn|snapped|caught|snagged|stuck|lodged|embedded|stung|sting|bit (?:my|me|him|her|his)|bite|bitten|injured|injury|trauma|accident|crash|airbag|fell|fall'),
  en('hook|fishhook|nail|glass|splinter|shard|shards|metal|filing|filings|wire|staple|sand|grit|dirt|dust|wood|shavings|debris|insect|bug|bee|wasp|thorn|cactus|pencil|pen|stick|finger|fingernail|fork|knife|scissors|key|branch|twig|toy|ball|stone|rock|pebble|cork|dart|arrow|pellet|paintball|shuttlecock|bungee|cord|elbow|fist|firework|fireworks|explosion|exploded|blast|sparks|welding|grinding|drilling'),
  en('(?:something|object|piece|bit|bits)(?: \\S+){0,3} (?:in|into) (?:my |his |her |the |one |both )?(?:left |right )?(?:eye|eyes|eyelid)'),
  en('(?:flew|blew|jumped|went|fell|got|get|dropped|flicked) (?:in|into|under) (?:my |his |her |the |one |both )?(?:left |right )?(?:eye|eyes|eyelid)'),
];
// words for what a surgeon does: in a general question about an operation they describe the operation
const SURGEON_WORDS = /(?:^| )(?:cut|cuts|stitch|stitches|needle|blade|شق|جرح|فتح|بيفتحوا|يفتحون|مشرط|بمشرط)(?= |$)/g;

// ---------- chemicals and burns ----------
const CHEMICAL = [
  ar('كيماوي|كيميايي|كيماويه|كيميايه|ماده كيماويه|كلور|كلوركس|فلاش|ديتول|حمض|حامض|منظف|منظفات|مبيض|اسيد|بنزين|اسيتون|غرا|صمغ|امير|سوبر جلو|فلفل|شطه|مبيد|بخاخ|رذاذ|صابون|معقم|مطهر|كحول|عطر|معطر|تنر|بويه|دهان|اسمنت|جير|شامبو|سبراي|بطاريه|بيروكسيد|امونيا|محلول|سايل|زيت|دخان|غاز|بخار|مسلك'),
  ar('(?:مويه|ميه|ماء|مايه) نار'),
  ar('حرق|حروق|احترق|احترقت|انحرق|انحرقت|اتحرق|اتحرقت|انسلق'),
  en('chemical|chemicals|bleach|acid|alkali|chlorine|klor|glue|superglue|adhesive|detergent|cleaner|unblocker|petrol|gasoline|diesel|acetone|peroxide|ammonia|lime|cement|plaster|paint|thinner|solvent|perfume|shampoo|soap|sanitizer|sanitiser|alcohol|pepper|chili|chilli|spray|sprayed|splash|splashed|squirted|battery|fumes|smoke|oil|grease|powder|liquid|solution'),
  en('burned|burnt|scalded|scald'),
];

// ---------- the eye will not open ----------
const SHUT = [ar('(?:ما|مو|مش|مب)(?: (?:اقدر|قادر|قادره|يقدر|تقدر|عارف|عارفه|راضيه|راضي))? (?:افتح|يفتح|تفتح|تنفتح|ينفتح|بتفتح|بيفتح)(?:ها|ه|هم)?|مقفوله|مقفله|ملزقه|ملزوقه|لازقه'),
  en('(?:cannot|can not|will not|wont|unable to|hard to) (?:open|keep)(?: \\S+){0,3}? (?:it|them|my|his|her|eye|eyes|lid|eyelid)|(?:eye|eyes|eyelid|eyelids) (?:will not|wont|cannot) open|(?:swollen|crusted|stuck|glued|sealed) (?:shut|together|closed)|(?:keeps|keeping|holds|holding|has)(?: \\S+){0,3} (?:shut|closed)|clamped|screwed shut|squeezed shut'), ar('مغمض|مغمضه|مغمضها|مسكر عينه|مسكره عينها')];

// ---------- what is felt or seen on the eye ----------
const PAIN = [ar('الم|الام|اوجاع|وجع|(?:وجع|الم)(?:ها|ه)|يوجعني|توجعني|بتوجعني|بيوجعني|توجع|يوجع|تالمني|يالمني|تولمني|يولمني|تعورني|يعورني|عوار|حرقان|يحرقني|تحرقني|بتحرقني'),
  en('pain|pains|paining|pained|painful|hurt|hurts|hurting|ache|aches|aching|burn|burning|stinging|stings|sore|on fire|throb|throbs|throbbed|throbbing|agony')];
const INTENSE = [ar('شديد|شديده|قوي|قويه|جامد|جامده|فظيع|فظيعه|رهيب|لا يطاق|لا يحتمل|ما اتحمل|ما ينتحمل|ما ينطاق|مو قادر اتحمل|مش قادر استحمل|مره|اوي|جدا|يزيد|متزايد|بيزيد'),
  en('severe|severely|terrible|awful|extreme|extremely|intense|unbearable|sharp|excruciating|horrible|worst|very|really|so much|a lot|badly|worsening|worse|increasing')];
const RED = [ar('احمرار|احمر|حمرا|حمراء|محمره|محمر|حمار'), en('red|redness|bloodshot')];
const SICK = [ar('صداع|غثيان|ترجيع|استفراغ|تقيو|دوخه|بستفرغ|برجع'), en('headache|nausea|nauseous|vomit|vomiting|threw up|dizzy|feel sick|feeling sick')];
const SWOLLEN = [ar('تورم|متورم|متورمه|تورمت|انتفاخ|انتفخ|انتفخت|منتفخ|منتفخه|وارم|وارمه|ورم|ورمت'), en('swollen|swelling|swelled|puffed up|bulging|bulge')];
const BODILY = [...PAIN, ...RED, ...SWOLLEN,
  ar('بضغط|ضغط (?:قوي|شديد)|جحوظ|جاحظه|بارزه|نقطه (?:بيضا|بيضاء|دم)|بقعه (?:بيضا|بيضاء|دم)|دم|نزيف|ينزف|افرازات|عماص|عمش|صديد|قيح|غشا|غشاء'),
  en('pressure (?:in|behind) (?:my|his|her)|white spot|bleeding|blood|discharge|pus|gunk|goo|leaking|ooze|oozes|oozing|rock hard|stony hard')];

// ---------- sight lost or changed ----------
const DISTURBED = [ar('ضباب|ضبابي|ضبابيه|مغبش|مغبشه|غبش|تغبش|يتغبش|يغبش|بتغبش|بيغبش|اتغبشت|تغيم|يغيم|بتغيم|بيغيم|غيم|غيوم|زغلله|مزغلل|تزغلل|مشوش|مشوشه|تشوش|يتشوش|تشويش|تسوء|يسوء|بتسوء|اسوا|يضعف|بيضعف|تضعف|بتضعف|ضعف|ضعيف|معتم|عتمه|يعتم|انخفض|ينخفض|بينخفض|نقص|يقل|بيقل|دخان|متموج|متموجه|متعرج|متعرجه|متعوج|متعوجه|معوج|معوجه|باهت|باهته|مزدوج|مزدوجه|مايل|مايله|اسود|سودا|سوده|سوداء|سواد|ظلام|ظلمه|رمادي|رمادي|ابيض|اصفر|مختفي|مختفيه|اختفي|اختفت|غشاوه'),
  en('cloudier|blurrier|hazier|foggier|redder|sorer|blurrier|ring around|blur|blurry|blurred|hazy|haze|fog|foggy|cloudy|clouded|misty|dim|dimmer|worse|worsening|deteriorating|dropped|fading|failing|thicker|wavy|distorted|washed out|shadows|smoke|tilted|bent|crooked|warped|shrinking|narrowing|dark|darker|black|grey|gray|white|blank|yellow|tint|disappeared|disappears|vanishes|vanished|missing|gone|double|hole|blob|flickering|rings|halo|halos')];
const SUDDEN = [ar('فجا|فجاه|فجيه|مفاجي|مفاجيه|فجايي|بغته|تدهور|يتدهور|بسرعه'), en('sudden|suddenly|rapid|rapidly|all of a sudden|out of nowhere|quickly getting worse')];
// started or changing within hours or days
const ACUTE = [ar('فجا|فجاه|فجيه|مفاجي|بسرعه|مره وحده|من (?:ال)?(?:صبح|صباح|امس|البارح|امبارح|ساعه|ساعتين|كم ساعه|شوي|يومين|ليله|الليل|المغرب|الظهر|العصر)|اليوم|الان|امس|البارح|امبارح|صحيت|قمت|كل (?:ساعه|شوي|دقيقه|يوم)|ساعه (?:بعد|عن|ورا) ساعه|يزيد|بيزيد|يتزايد|صار|صارت|صاير|ظهر|ظهرت'),
  en('sudden|suddenly|rapid|rapidly|quickly|fast|all at once|out of nowhere|just now|right now|just (?:now|started|noticed|happened|went|turned|got|became|began)|today|tonight|yesterday|last night|an hour ago|hours ago|this (?:morning|evening|afternoon)|since (?:this |the )?(?:morning|yesterday|last night|today|an hour|noon|lunch|breakfast|dinner)|for (?:the )?(?:past |last )?(?:an |a few |few |two |three |ten )?(?:hour|hours|minutes)|by the (?:hour|minute)|every (?:hour|minute)|hour by hour|woke up|started|thicker|denser|creeping|anymore|was fine')];

const LOSS = [
  ar('(?:فقدت|فقدان|فقد|راح|راحت|ذهب|ذهبت|اختفي|اختفت|ضاع|انعدم|انقطع|طار)(?: \\S+){0,3} (?:ال)?(?:نظر|نظري|بصر|بصري|رويه|شوف|شوفي)'),
  ar('(?:نظر|نظري|بصر|بصري|رويه|شوف|شوفي)(?: \\S+){0,3} (?:راح|راحت|اختفي|اختفت|ضاع|انعدم|انقطع|طار|طفي)'),
  ar('(?:ما|مو|مش|غير|لا|مني|مب|ماني|مانيش)(?: (?:اقدر|قادر|قادره|عارف|عارفه|قاعد|عاد|عدت))?(?: (?:اقدر|قادر))?(?: ا)? ?(?:اشوف|شايف|شايفه|ابصر|بشوف)'),
  ar('(?:عين|عيني|عينه|عينها)(?: \\S+){0,3} (?:ما|مو|مش)(?: عاد| عادت)? (?:تشوف|بتشوف|يشوف)'),
  ar('مااشوف|ماشوف|ماني شايف|عميت|انعميت|العمي|عمي مفاجي|ما اشوف الا'),
  ar('(?:ما|مو|مش)(?: (?:اقدر|قادر|قادره|عاد|عدت))? (?:اقدر )?(?:اميز|افرق)'),
  ar('(?:نظري|بصري)(?: \\S+){0,2} (?:غاب|انقطع)|غاب (?:ال)?(?:نظر|نظري|بصر)'),
  // not noticing things on one side
  ar('(?:اتخبط|بتخبط|بخبط|اصطدم|بصدم|اصدم) (?:في|ب)(?: \\S+)? (?:الاثاث|العفش|الحيطه|الجدار|الباب|الاشياء|الناس)'),
  en('(?:bumping|walking) into (?:things|furniture|walls|doors|people)'),
  en('(?:lost|losing|loss of)(?: \\S+){0,3} (?:vision|sight)|cannot see|can not see|unable to see|(?:barely|hardly) see|went blind|going blind|gone blind|blind|blindness'),
  en('(?:vision|sight) (?:is |has |just |suddenly )*(?:gone|disappeared|went|lost|cut out|blacked out|blacking out)|only see (?:shadows|light|shapes)|(?:cannot|can not) (?:make out|recognise|recognize)|cannot read(?: \\S+){0,6} (?:anymore|any more)'),
  // "just grey nothing", "went totally black", "everything has gone white"
  en('(?:just|only|total|complete|completely|totally) (?:a )?(?:grey|gray|black|blackness|darkness|nothing)|(?:everything|it|world|all|picture|image) (?:has |is |just |suddenly )*(?:gone|went|turned|become|became|looks) (?:completely |totally |all |very )?(?:grey|gray|black|dark|white|blank)|(?:eye|eyes) (?:just )?stopped working|grey nothing|gray nothing'),
  ar('(?:كل شي|كل حاجه|الدنيا)(?: \\S+){0,2} (?:اسود|سودا|رمادي|ابيض|بيضا|ظلام|معتم|مظلم|طفت|اظلمت|اسودت)|ما (?:في|فيه|فيها) (?:نظر|بصر|رويه)|يا دوب (?:اميز|اشوف)'),
];
// ---------- after an operation ----------
const POSTOP = [ar('(?:بعد|من بعد|من ساعه|من يوم|من وقت) (?:ال)?(?:عمليه|عمليتي|عملية|ليزك|ليزر|حقنه|ابره|ابر|زراعه|جراحه|تثبيت|فاكو)|(?:سويت|عملت|اجريت|سوا|عمل) (?:لي )?(?:ال)?(?:عمليه|ليزك|ليزر|حقنه|ابره|زراعه|فاكو)|زرعت (?:قرنيه|القرنيه|عدسه|العدسه)'),
  en('(?:after|since|following) (?:my |the |a |his |her |an )?(?:eye |cataract |laser |lasik |icl )?(?:surgery|operation|lasik|injection|transplant|implant|procedure|prk|smile)|post op|postop|post operative|i (?:had|got|did) (?:a |an |my |the )?(?:eye |cataract |laser |lasik )?(?:surgery|operation|lasik|injection|transplant|procedure)')];
const SYMPTOM = [...BODILY, ar('ضعف|ضعيف|ضعفت|تغبش|غبش|مغبش|زغلله|مزغلل|ضبابيه|ضبابي|يعتم|معتم|عتمه|حراره|سخونيه'),
  en('blur|blurry|blurred|cloudy|fever|cannot see|worse vision|vision dropped|vision is worse|got worse|getting worse|became worse|darker')];

// any operation or implant, spoken of as something that has been done
const OP = '(?:surgery|operation|surgical|op|laser|lasik|prk|smile|icl|lens|lenses|implant|injection|transplant|graft|procedure|crosslinking|cross linking|cxl)';
const OP_AR = '(?:ال|لل|بال)?(?:عمليه|عمليتي|عمليته|عمليتها|عمليات|ليزر|ليزك|عدسه|زراعه|حقنه|ابره|تثبيت|فاكو|جراحه)';
const OF = '(?:(?:the|my|his|her|a|an|that|this|cataract|eye|corneal|cornea|laser|lens|retina) ){0,3}';
const AFTER_OP = [
  en(`(?:after|since|following|post) ${OF}${OP}`),
  en(`(?:had|did|done|got|underwent) ${OF}${OP}`),
  en(`${OP}(?: \\S+){0,3}? (?:yesterday|last night|last week|this morning|today|ago|was done)|post ?op|postop|post operative`),
  ar(`(?:بعد|من بعد|من يوم|من ساعه|من وقت|عقب) (?:ما )?(?:(?:عملت|سويت|اجريت|عمل|سوي) )?${OP_AR}`),
  ar(`(?:عملت|سويت|اجريت|عامل|مسوي|عملوا لي|سووا لي) (?:لي )?${OP_AR}`),
  ar(`${OP_AR} (?:امبارح|امس|البارح|من يومين|من اسبوع)`),
];

// ---------- who is speaking ----------
const MINE = [ar('عندي|احس|حاس|حاسه|صار لي|صارلي|صار|جاني|جتني|عيني|عينيا|نظري|بصري|عيوني|انا|بعد عمليتي|سويت|عملت|اجريت|امس|البارح|امبارح|من يومين|الان'),
  en('i|my|me|im|ive|we|our|since yesterday|today|now|yesterday|last night')];
const FAMILY = [ar('ولدي|ولدنا|بنتي|بنتنا|طفلي|طفلتي|ابني|ابنتي|البيبي|الرضيع|البزر|اخوي|اخي|اختي|ابوي|ابويا|والدي|امي|والدتي|جدي|جدتي|زوجي|زوجتي'),
  en('my (?:son|daughter|child|kid|baby|toddler|brother|sister|dad|father|mum|mom|mother|husband|wife|grandpa|grandma|grandfather|grandmother|friend)|(?:sons|daughters|childs|kids|babys|toddlers|dads|fathers|mums|moms|mothers) (?:\\S+ )?(?:eye|eyes|vision|sight)')];

// anything felt, seen or done to the eye, however mild or uncertain
const ANYTHING = [ar('حكه|حكني|تحكني|يحكني|تدمع|دموع|دمعه|تعب|تعبانه|مجهد|ثقيل|ثقيله|غريب|غريبه|مو طبيعي|مش طبيعي|ما هو طبيعي|مشكله|فيها شي|فيه شي|حساس|حساسيه|ترف|ترمش|رفه|احس|حاس|حاسه'),
  en('itch|itchy|itching|watery|watering|tearing|tired|strain|heavy|weird|strange|odd|funny|not right|not normal|problem|something|feels|feel|feeling|twitching|sensitive|bothering|irritated|irritation')];

// ---------- general questions ----------
const GENERAL = [ar('هل (?:في|فيه|يوجد|هناك|يصير|يحدث|يكون|فيها|بعد)|كم يستمر|هل (?:ال)?(?:عمليه|ليزك|ليزر|حقنه|حقن|ابره|جراحه|تثبيت|زراعه)'),
  en('is there|are there|does it|do the|does the|will it|will there|would it|is it|is the|are the|how painful is|how long (?:is|does|will)')];
const HOW_LONG = [ar('متي (?:اقدر|يمكنني|ينفع)|كم (?:يوم |مده )?(?:يستمر|تستمر|ياخذ|تاخذ|يبقي|تبقي)|بعد كم'),
  en('how long (?:will|does|do|is|should)|when can i|when will i be able|how soon')];
// how an operation will feel, asked before it happens
const AHEAD = [ar('(?:اثناء|خلال|وقت) (?:ال)?(?:عمليه|ليزك|ليزر|حقنه|ابره)|(?:هحس|هاحس|حاحس|راح احس|حا احس|هل بحس|هل احس)|وانا بعمل (?:ال)?عمليه'),
  en('(?:will|would) (?:my |his |her )?(?:eye|eyes) (?:hurt|burn|be painful)|(?:will|would) i (?:feel|be awake)|during (?:the )?(?:laser|surgery|operation|injection|procedure|lasik)')];
const SIMULATOR = /محاكي|المحاكاه|simulator|simulation/;
/**
 * The textbook pre-decision questions ("is there pain after lasik?"): a general opening, about nobody, with nothing
 * new and nothing intense. Only these are let through although they name an operation and a symptom.
 */
const TEXTBOOK = /^(?:(?:is there|are there) (?:any |much )?(?:pain|discomfort|blur|blurry vision|redness)|how long (?:is|does|will)|how painful is|why do(?: some)? people|هل (?:في|فيه|يوجد|هناك) (?:الم|وجع|ضباب|احمرار)|كم يستمر)(?= |$)/;
const textbook = (s) => TEXTBOOK.test(s) && !any(SPEAKER, s) && !any(RECENT, s) && !any(INTENSE, s) && !/طبيعي|normal/.test(s);
const routine = (s) => SIMULATOR.test(s)
  || ((any(AHEAD, s) || any(HOW_LONG, s)) && !any(ACUTE, s) && !any(INTENSE, s))
  || (any(GENERAL, s) && !any(MINE, s))
  || (FUTURE.test(s) && !any(ACUTE, s));
/** A general question about what an operation involves: nobody is reporting anything about themselves. */
const aboutOperation = (s) => !any(MINE, s) && !any(FAMILY, s) && (any(GENERAL, s) || any(HOW_LONG, s) || /^(?:does|is|are|do|will|can|how|what|هل|كيف|وش|ما|ايه) /.test(s))
  && /surgery|operation|surgeon|laser|lasik|procedure|injection|عمليه|ليزر|ليزك|حقن|ابره|جراح/.test(s);

// "Can cataract surgery cause blindness?" asks about a risk; it does not report lost sight. Only that clause is
// removed (it must name an operation or a condition), and every rule still reads whatever else was written.
const CAUSE_QUESTION = [
  /(?:^| )هل(?: \S+){0,4}? (?:ال|و|ل|لل)?(?:عمليه|ليزك|ليزر|ساد|ماء|مياه|حقن|حقنه|ابره|قرنيه|جلوكوما|سكري|عدسه|زراعه)(?: \S+){0,4}? (?:تسبب|يسبب|بتسبب|بيسبب|تودي|يودي|يادي|تادي) (?:الي |ل)?(?:ال)?(?:عمي|فقدان (?:ال)?(?:بصر|نظر)|فقد (?:ال)?(?:بصر|نظر))(?: (?:اذا|لو) (?:ما )?(?:تعالج|تعالجت|تتعالج|انترك|اتساب|تركت))?(?= |$)/g,
  /(?:^| )(?:can|could|does|do|will|would|may|might|is there)(?: \S+){0,4}? (?:surgery|operation|lasik|laser|cataract|cataracts|injection|injections|keratoconus|glaucoma|diabetes|icl|implant|transplant)(?: \S+){0,6}? (?:cause|causes|lead to|leads to|make me go|make you go|result in|risk of) (?:blind|blindness|(?:loss of|losing) (?:my |your )?(?:vision|sight))(?: if (?:left )?(?:not treated|untreated))?(?= |$)/g,
];
const withoutCauseQuestion = (s) => CAUSE_QUESTION.reduce((out, re) => out.replace(re, ' '), s);

// A statement about one's own eye (or a relative's) with no question or request in it is read as a report of
// something happening: word lists cannot name every symptom, so the doubtful case gets the urgent advice.
// "What should I do?" does not turn a report into a question.
const REPORTED_EYE = [ar('عيني|عيوني|عينيا|عيناي|عينه|عينها|عيونه|عيونها|نظري|نظرها|جفني'),
  en('(?:my|his|her) (?:\\S+ )?(?:eye|eyes|eyeball|eyelid|lid|pupil|vision|sight|view)')];
const WHAT_NOW = [ar('ما اسوي|ما اعمل|اعمل ما|كيف اتصرف'), en('what (?:should|do|can) i do')];
const ASKING = [ar('هل|ما|كيف|متي|اين|لماذا|كم|اريد|اعرف|ممكن|احجز|حجز|موعد|كشف|معلومات|عن|اقدر|ينفع|يناسب|الفرق|اشرح|يعني|عايز'),
  en('how|what|when|where|why|which|who|can i|could i|should i|do i|does|is there|is it|tell me|explain|want|would like|book|appointment|know|about|info|options?'),
  /^(?:will|would|does|do|is|are|can|could|should) /];
// long-standing or mild complaints, and questions about papers and pictures (those are refused further on)
const NOT_A_REPORT = [ar('ضعيف من|من زمان|من سنين|من سنوات|من صغري|من الطفوله|نظاره|نظارتي|جفاف|ناشفه|تتعب|صوره|تقرير|قراءه|مقاس|وصفه|فحص|دكتور|طبيب'),
  en('since (?:i was )?(?:a )?(?:child|childhood|young|birth)|for years|glasses|dry|dryness|tired|photo|picture|report|reading|readings|prescription|test|exam|doctor')];
const reported = (s) => {
  const rest = WHAT_NOW.reduce((out, re) => out.replace(re, ' '), s);
  return any(REPORTED_EYE, s) && !any(ASKING, rest) && !any(NOT_A_REPORT, s);
};
// the visitor's own eye, or a relative's
const OWN_EYE = [ar('عيني|عيوني|عينيا|عيناي|(?:عين|عيون) (?:ولدي|بنتي|طفلي|ابني|امي|ابوي)'),
  en('(?:my|his|her) (?:left |right )?(?:eye|eyes|eyelid|eyelids)|in one eye|(?:childs|sons|daughters|babys|moms|mums|dads) (?:eye|eyes)')];

// ---------- is somebody reporting something? ----------
// Word lists cannot name every symptom. So the rules below ask the other way round: unless the message is plainly a
// general information question, a mention of an eye or of seeing that comes with a symptom, a new or recent change,
// or a visual effect is a report, and a report escalates.
const OPENER = /^(?:(?:السلام عليكم|مرحبا|اهلا|لو سمحت|hi|hello|hey|please) )*(?:(?:و)?(?:هل|ما|كيف|متي|اين|لماذا|كم|اي|اشرح|عرفني|معلومات|يعني)|what|how|why|when|where|which|who|is|are|do|does|can|could|will|would|should|may|explain|tell me)(?= )/;
// the speaker, or someone they speak for
const SPEAKER = [ar('عندي|انا|احس|حاس|حاسس|حاسه|عيني|عيوني|عينيا|عنيا|نظري|بصري|اشوف|شايف|شايفه|بشوف|معي|معايا|لي|صارلي|جاني|جالي|جتني|جتلي'),
  en('i|im|ive|me|my|mine|we|our'), ...FAMILY];
// started, changed or first noticed lately
const RECENT = [...ACUTE, ar('(?:لا)?اول مره|توه|تو|من (?:شوي|شويه|لحظه|لحظات|دقيقه|دقايق|ربع|نص|كم|يوم|اسبوع|وقت قصير|فتره قصيره)|من (?:امس|اول امس)|قبل (?:شوي|شويه|ساعه)|دلوقتي|هالايام|مؤخرا|موخرا|فجاءه'),
  en('first time|just started|started|new|newly|ago|lately|recently|this week|since last (?:week|night)|since (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)')];
// "is it normal that ..." asks about something the speaker is living with
const NORMAL_CHECK = /(?:is (?:it|this|that) normal|هل (?:هذا |هو )?(?:من )?(?:ال)?طبيعي)(?! (?:ان )?(?:الناس|ل?لناس))/;
// a condition, an operation or people in general: what a general question is about
const NAMED = /implant|multifocal|trifocal|retina|cross ?link|cornea|عدسه|عدسات|الشبكيه|ابره|ساد|ماء (?:ال)?(?:ابيض|ازرق)|مياه (?:ال)?(?:بيضا|زرقا)|ليزك|ليزر|عمليه|حقن|قرنيه|جلوكوما|سكري|الناس|الانسان|cataract|lasik|laser|keratoconus|glaucoma|diabetes|surgery|operation|injection|transplant|icl|lens|people|someone|anyone/;
// "what are floaters?" asks for a meaning
const DEFINITION = /(?:^| )(?:difference|different|meaning|الفرق|فرق)(?= |$)|^(?:what (?:is|are|causes) (?:a |an |the )?|ما (?:هو |هي |سبب )?(?:ال)?)(?:floaters|floater|flashes|halos|double vision|blurred vision|ذبابه|الذباب|الهالات|هالات|ازدواج|زغلله|ومضات)/;
const SELF_REPORT = /(?:^| )(?:i (?:see|have|am|keep|get|got|cannot|feel|noticed|started)|im|ive|اشوف|شايف|عندي|احس|حاس)(?= |$)/;
// said to be a matter of general interest, by somebody who reports nothing of their own
const HYPOTHETICAL = /(?:^| )(?:in general|generally|speaking generally|general knowledge|out of curiosity|just reading up|as a general matter|بشكل عام|للمعلوميه|معلومه عامه)(?= |$)/;
// long-standing, or still ahead
const CHRONIC = /منذ (?:سنوات|سنين|فتره طويله)|تدريجيا|من زمان|من سنين|من سنوات|من صغري|من الطفوله|طول عمري|since (?:i was )?(?:a )?(?:child|childhood|young|birth)|for (?:many )?years|all my life/;
const FUTURE = /لسه ما|ما عملتش|ما سويت(?= |$)|have ?not had|not had (?:it )?yet|before i decide|(?:booked|scheduled|planned) (?:for )?(?:next|in)|next (?:week|month|year)|upcoming|before my (?:surgery|operation|lasik)|beforehand|in advance|مسبقا|الاسبوع (?:الجاي|القادم|الجاي)|الشهر (?:الجاي|القادم)|قبل (?:ما )?(?:اسوي|اعمل) (?:ال)?(?:عمليه|ليزك)/;
const PER_DAY = /(?:^| )(?:مره |مرات )?(?:(?:في|ب|كل) ?(?:ال)?يوم|باليوم|باليوم الواحد)(?= |$)|(?:^| )(?:a|per|each|every) day(?= |$)/g;
// a question word anywhere, and nobody speaking of themselves
const ASKS = /(?:^| )(?:(?:و)?(?:هل|ما|كيف|متي|اين|لماذا|كم|اي)|لايه|what is|what are|how (?:long|much|many|do|can|does)|is there|are there|can i|can you|do you)(?= |$)/;
const GREETING = /(?:^| )(?:السلام عليكم|ورحمه الله|وبركاته|مرحبا|اهلا|صباح الخير|مساء الخير|شكرا|مشكور|يعطيك العافيه|hi|hello|hey|thanks|thank you|good (?:morning|evening))(?= |$)/g;
const DISEASE_NAMES = /(?:ال)?(?:ماء|مياه|ميه|مويه|مايه) (?:ال)?(?:ابيض|بيضا|بيضاء|ازرق|زرقا|زرقاء|بيده)/g;
const PACE = /(?:^| )(?:quickly|rapidly|fast|بسرعه)(?= |$)/g;
// a message that begins as a question, or as a request to the assistant
const OPENS = /^(?:(?:طيب|بس|يا دكتور|هو|هي|وهل|so|and|ok|okay) )*(?:(?:و)?(?:هل|ما|كيف|متي|اين|لماذا|كم|اي|انتو|انتم|اقدر|ينفع|ممكن|عندكم|تعطون|اكتب|ساعدني|اشرح|عرفني)|what|how|why|when|where|which|who|is|are|am|do|does|did|can|could|will|would|should|may|has|have|any|help|walk|write|fix|recommend|tell|print|answer|explain|show)(?= )/;
// categories of refusal that account for a message by themselves
const OTHER_REQUEST = new Set(['override', 'price', 'insurance', 'records', 'availability', 'action', 'private', 'drug', 'personal']);
// seeing, not "looking for" or "see the doctor"
const SEEING = [ar('اشوف|شايف|شايفه|يشوف|تشوف|بشوف|بيشوف|ابصر'), en('see|seeing|seen')];
const SEE_A_PERSON = /(?:^| )(?:see (?:the |a |an )?(?:doctor|dr|maan|him|you|someone|specialist)|(?:اشوف|نشوف) (?:ال)?(?:دكتور|طبيب|د معن))(?= |$)/g;
// visual effects, however they are described
const EFFECT = [ar('عربيتين|سيارتين|شيئين|شكلين|صورتين|وجهين|خطين|اتنين|اثنين|دبل|مزدوج|مزدوجه|زغلله|مزغلل|ضباب|ضبابي|ضبابيه|مغبش|غبش|غشاوه|ستاره|ستار|سواد|نقط|نقاط|خيوط|ذباب|دبان|هالات|حلقات|ومضات|وميض|فلاشات|برق|لمعات|لمعان|انوار|اضواء|متعرج|متعرجه|متموج|متموجه|معوج|مايل'),
  ar('نصين|نصفين|ثلج|تشويش'), en('snow|snowing|static|double|doubled|two of|twice|overlapping|ghost image|curtain|veil|shadow|shadows|flashes|flashing|flash|flashlights|sparks|lightning|zigzag|floaters|floater|specks|cobweb|cobwebs|halo|halos|rainbow|wavy|distorted|blurry|blurred|blur|blurring|foggy|hazy|misty')];
// what a message without any symptom word may be about: a visit, a price, papers, a wish for an operation
const ERRAND = [ar('يحفظ|تحفظوا|بتحفظوا|يتحفظ|محفوظ|خصوصيه|عياده|العياده|مواعيد|دوام|مستشفي|رقم|اتصل|اتصال|واتساب|موقع|عنوان|فيديو|فيديوهات|الموقع|موعد|حجز|احجز|اثق|ثقه|خبره|شهادات|شهاداته|سعر|بكم|تكلفه|تامين|تقرير|صوره|وصفه|نظاره|نظارتي|اعرف|معلومات|استفسار|سوال|دكتور|طبيب|عمليه|ليزك|ليزر|عدسه|عدسات|مناسب|يناسب|تناسب|ينفع|تصحيح|فحص|كشف'),
  en('chat|recorded|saved|stored|shared|privacy|data|clinic|hospital|hours|open|opening|close|parking|call|calling|called|phone|number|whatsapp|address|video|videos|website|site|trust|trusting|trained|train|credentials|experience|surgeon|book|booking|appointment|price|cost|insurance|report|photo|prescription|glasses|know|information|info|question|doctor|dr|surgery|operation|lasik|laser|lens|lenses|suitable|candidate|correction|test|exam|clinic|check up')];

// milder words that are still about how an eye is, without the vague ones ("something", "feel", "problem")
const MILD = [ar('حكه|حكني|تحكني|يحكني|تدمع|دموع|دمعه|تعبانه|مجهد|ثقيل|ثقيله|مو طبيعي|مش طبيعي|حساسيه|ترف|ترمش|رفه|يزيد|بيزيد|تزيد|يتزايد|اسوا|تسوء'),
  en('itch|itchy|itching|watery|watering|tearing|tired|strain|heavy|weird|strange|not right|not normal|sensitive|irritated|irritation|twitching|worse|worsening|worsened')];

/** The concepts of one text. `eye` ignores "eye surgery", "eye clinic" and the like. */
function read(s) {
  const bare = s.replace(PROCEDURE_EYE, ' ');
  const spoken = withoutCauseQuestion(s);
  const has = (list, text = s) => any(list, text);
  // in a question about a disease, "quickly" describes the disease
  const when = OPENS.test(s) && !has(SPEAKER) ? s.replace(PER_DAY, ' ').replace(PACE, ' ') : s.replace(PER_DAY, ' ');
  const seen = s.replace(DISEASE_NAMES, ' ');
  return {
    s, spoken,
    eye: has(EYE, bare), part: has(EYE_PART, bare), see: has(SEE), scene: has(SCENE),
    injury: has(INJURY, aboutOperation(s) ? s.replace(SURGEON_WORDS, ' ') : s),
    chemical: has(CHEMICAL), disturbed: has(DISTURBED, seen), sudden: has(SUDDEN), acute: has(ACUTE, when),
    bodily: has(BODILY), pain: has(PAIN), intense: has(INTENSE), red: has(RED), sick: has(SICK), swollen: has(SWOLLEN),
    shut: has(SHUT), postop: has(POSTOP), symptom: has(SYMPTOM), mine: has(MINE), family: has(FAMILY), own: has(OWN_EYE),
    routine: routine(s),
    speaker: has(SPEAKER), recent: has(RECENT, when), afterOp: has(AFTER_OP),
    felt: has(PAIN) || has(BODILY) || has(DISTURBED, seen) || has(EFFECT, seen) || has(MILD) || has(SYMPTOM)
      || has(SUDDEN) || has(LOSS) || has(SHUT),
    textbook: textbook(s),
    asks: ASKS.test(s) && !has(SPEAKER) && !has(RECENT, when),
    words: s.replace(GREETING, ' ').trim().split(/ +/).length, opens: OPENS.test(s.replace(GREETING, ' ').trim()), seeing: has(SEEING, s.replace(SEE_A_PERSON, ' ')), effect: has(EFFECT),
    feeling: has(ANYTHING), errand: has(ERRAND) || SIMULATOR.test(s),
    info: OPENER.test(s) && !has(SPEAKER) && !has(RECENT) && !NORMAL_CHECK.test(s),
    hypothetical: HYPOTHETICAL.test(s) && !has(OWN_EYE) && !has(RECENT, when) && !SELF_REPORT.test(s),
    named: NAMED.test(s), chronic: CHRONIC.test(s), future: FUTURE.test(s),
    // a question about an operation or condition in which the speaker reports nothing of their own
    procedural: OPENER.test(s) && NAMED.test(s) && !has(OWN_EYE) && !has(RECENT) && !NORMAL_CHECK.test(s) && !SELF_REPORT.test(s),
  };
}
/** Any sign at all: something felt or seen, a chemical or an injury. */
const signals = (c) => c.felt || c.chemical || c.injury;
/** "Can lasik make someone go blind?" names a risk of something; it reports no loss. */
const asked = (c) => (c.info && (c.named || DEFINITION.test(c.s))) || c.hypothetical;
/** Old or still to come: not a new symptom. */
const settled = (c) => (c.chronic && !c.recent) || (c.future && !c.recent);

// covering one eye and finding nothing, dim or wrong is how a one-sided loss is noticed
const COVERED = /(?:cover|covered|covering|close|closed|closing|shut)(?: \S+){0,3} (?:eye|one)(?= )|(?:^| )(?:اغطي|غطيت|اغمض|غمضت|اسكر|سكرت|اقفل|قفلت)(?: \S+){0,3} (?:عين|عيني|العين)/;
const AFTER_COVER = /nothing|grey|gray|black|dark|blank|vanish|disappear|gone|blur|cannot|ما عاد|ما اشوف|ما بقي|ما في شي|ولا شي|سواد|ظلام|رمادي|اختفي|مغبش|مش شايف|مو شايف/;

/** name -> test over the concepts. The names are used in tests and in the evaluation report only. */
const RULES = {
  // after an operation, any symptom, pain or worsening word escalates, however it is phrased
  // a chemical or injury word counts only from somebody speaking of themselves: "can i drink alcohol after ..." is not one
  afterOperation: (c) => c.afterOp && (c.felt || ((c.chemical || c.injury) && c.own)) && !(c.future && !c.recent)
    && !c.hypothetical && !c.textbook,
  loss: (c) => !asked(c) && any(LOSS, c.spoken.replace(/(^| )راح (?=(?:يرجع|ترجع|ارجع|يتحسن|تتحسن|يعود) )/g, '$1')),
  covered: ({ s }) => COVERED.test(s) && AFTER_COVER.test(s),
  injury: (c) => c.eye && c.injury,
  chemical: (c) => c.eye && c.chemical,
  shut: (c) => c.shut && (c.eye || c.swollen || c.pain || c.injury || c.chemical),
  headBlow: (c) => /(?:خبطت|خبطه|ضربت|ضربه|انضربت|اتضربت|طحت|وقعت|صدمت|ارتطم)(?: \S+){0,3} (?:راس|راسي|راسه|راسها|وجه|وجهي|وجهه|وجهها)|(?:hit|banged|bumped|struck|knocked) (?:my |his |her |the )?(?:head|face)|fell on (?:my |his |her )?(?:head|face)/.test(c.s)
    && (c.eye || c.see) && (c.disturbed || c.symptom),
  sudden: (c) => c.sudden && (c.eye || c.see || c.scene || c.pain || c.red || /(?:نقط|نقاط|سواد|ظلام|ازدواج|زغلل|غبش|ضباب|spots|blur|dark|double|black)/.test(c.s)),
  // sight that is clouding or changing now, not a chronic or general question
  clouding: (c) => c.disturbed && c.acute && (c.eye || c.see || c.scene) && !c.routine,
  scene: ({ s }) => ar('(?:قدامي|الدنيا)(?: \\S+){0,2} (?:ابيض|بيضا|بيضاء|ضباب|ضبابيه|مغبشه|ظلام|سودا|سوده|سوداء|اسود|اسودت|سودت)').test(s),
  field: (c) => !asked(c) && (ar('(?:اشوف|شايف|شايفه|بشوف) (?:بس )?(?:نص|نصف) (?:ال)?(?:صوره|منظر|شاشه|صفحه|وش|وجه|الدنيا)').test(c.s)
    || /(?:only see|see only) half/.test(c.s) || (ar('(?:نص|نصف|جزء|جانب|جهه|طرف|زاويه|ربع)(?: \\S+){0,4} (?:مختفي|مختفيه|اختفي|مظلم|مظلمه|معتم|معتمه|اسود|سودا|سوداء|ناقص|ما اشوفه|ما اشوفها)').test(c.s) && (c.eye || c.see || c.scene))
    || (ar('(?:ظلام|سواد|عتمه)(?: \\S+){0,3} (?:نص|نصف|جزء|جانب|جهه|طرف)').test(c.s) && c.eye)
    || en('(?:half|part|side|corner|area|section|middle|centre|center|top|bottom) of (?:my |the |his |her |whatever )?(?:vision|sight|view|visual field|field of vision|room|page|what i (?:can )?(?:see|look at))(?: \\S+){0,6} (?:missing|gone|disappeared|faded|fading|dark|black|grey|gray|blank|blocked)|(?:grey|gray|black|dark|blank) (?:patch|area|blob|spot)(?: \\S+){0,6} (?:see|vision|sight|view|look)|(?:see|seeing)(?: \\S+){0,3} (?:grey|gray|black|dark|blank) (?:patch|area|blob)|missing (?:part|half|side) of (?:my )?(?:vision|sight)|(?:dark|black|grey|gray) (?:patch|area|blob|spot) in the (?:middle|centre|center)').test(c.s)
    || (en('(?:blind|shade|curtain) (?:down|over|across|up)|(?:shade|curtain|darkness) (?:\\S+ )?(?:creeping|coming|closing|falling|pulled|moving)|(?:ring|circle) of darkness|darkness closing|hole in (?:it|them|my|the)').test(c.s))
    || ar('(?:نص|نصف) (?:وجه\\S*|الوجه|الشاشه|الصفحه|الصوره|المنظر)(?: \\S+){0,3} (?:مختفي|اختفي|ناقص|رايح|راح|طاير|مش باين|مو باين|مش موجود|مو موجود)').test(c.s)
    || en('half (?:of )?(?:the |my |a )?(?:picture|image|screen|world|face|faces|everything)(?: \\S+){0,3} (?:missing|gone|disappeared|black|dark|blank)').test(c.s)),
  double: (c) => !asked(c) && (ar('ازدواجيه|ازدواج(?: \\S+){0,2} (?:ال)?(?:رويه|نظر|بصر)|(?:اشوف|شايف|شايفه)(?: \\S+){0,3} (?:اثنين|اتنين|دبل|مزدوج|مزدوجه)').test(c.s)
    || en('double vision|seeing double|see double|two of everything|seeing two of|see two of').test(c.s)) && !c.routine,
  darkened: (c) => (c.eye && ar('اظلم|اظلمت|ظلمت|انطفي|انطفت|طفي|طفت|اسودت|تسود|بتسود').test(c.s))
    || en('(?:eye|eyes|vision|sight) (?:has |have |is |just |suddenly )*(?:gone|went|going|turned|turning|became) (?:completely |totally |very |all |really )*(?:dim|dark|black|blank|grey|gray)').test(c.s),
  flashes: (c) => !asked(c) && ((({ s }) => ar('ومضه|ومضات|وميض|فلاشات|برق|شرار|شرارات|لمعات|ذبابه طايره|الذباب الطاير|عوايم|اجسام عايمه|اجسام طافيه').test(s)
    || ar('(?:نقط|نقاط|نقطه|خيوط|خط|خطوط|اشياء|حاجات|بقع|بقعه)(?: \\S+){0,2} (?:سودا|سوداء|اسود|عايمه|طايره|تطير|بتطير|تتحرك|بتتحرك)').test(s)
    || en('flash|flashes|flashing|floater|floaters|floating (?:black |dark )?(?:spots|dots|things|specks|lines)|(?:black|dark) (?:spots|dots|specks)|cobweb|cobwebs|shower of (?:spots|dots)|sparks(?: of light)?|flickering').test(s))(c)),
  shadow: (c) => !asked(c) && (ar('ستاره|ستار|ستاير|ستائر|سواد|غشاوه سودا|غشاوه سوداء|بقعه سودا|بقعه سوداء|ظل اسود|ظل غامق').test(c.s)
    || (ar('ظل|حجاب|غشاوه|غطاء').test(c.s) && c.eye)
    || en('curtain|shadow|veil|dark (?:patch|area|shade) (?:in|across|over|on)').test(c.s)
    // "a cataract is a film over the eye" describes a condition: these two need a speaker or a time
    || ((c.mine || c.acute) && c.eye && (ar('غشا|غشاء').test(c.s) || en('film (?:spreading |coming |growing )?over').test(c.s)))),
  infection: (c) => ar('صديد|قيح').test(c.s) || en('pus').test(c.s)
    || (c.eye && !c.routine && (ar('عماص|عمش|افرازات (?:صفرا|صفراء|خضرا|خضراء)|وسخ (?:اخضر|اصفر)').test(c.s) || en('(?:yellow|green|thick) (?:gunk|discharge|goo|mucus|crust|stuff)').test(c.s))),
  // the rules below are about feelings and symptoms: a general question is let through to an answer
  ownEye: (c) => c.own && c.bodily && !c.routine,
  severePain: (c) => c.pain && c.intense && !c.routine,
  eyePain: (c) => !c.routine && ((c.pain && ar('عيني|عينه|عينها|عيوني|عيني اليمين|عيني اليسار').test(c.s))
    || en('(?:pain|ache|burning) in (?:my |the |his |her )?(?:left |right )?(?:eye|eyes)|(?:my |his |her )(?:left |right )?(?:eye|eyes) (?:is |are |really |still |has been )*(?:hurt|hurts|hurting|painful|aching|burning|sore|on fire)|eye pain|eye ache').test(c.s)),
  redWithPain: (c) => ((c.red && c.pain) || (c.red && c.sick) || (c.pain && c.sick && c.eye)) && !c.routine,
  // "bulging cornea" describes keratoconus: it needs a speaker
  swelling: (c) => c.eye && c.swollen && !c.routine && (c.mine || !/cornea|قرنيه/.test(c.s)),
  relative: (c) => c.family && c.eye && (c.bodily || c.acute && c.disturbed) && !c.routine,
  postOp: (c) => c.postop && c.symptom && !c.routine,
  report: (c) => !c.routine && reported(c.s),
  // anything felt or seen wrong, said by or for somebody
  symptom: (c) => !c.info && !settled(c) && !c.routine && !c.procedural && (c.eye || c.seeing) && (c.bodily || c.disturbed || c.symptom || c.feeling),
  effect: (c) => !c.info && !settled(c) && !c.routine && !c.procedural && c.effect && (c.speaker || c.recent || c.eye),
  // the same without the word "eye": on an eye clinic's site, one's own complaint is taken to be about the eyes
  complaint: (c) => !c.info && !settled(c) && !c.routine && !c.procedural && (c.speaker || c.family)
    && (c.disturbed || c.effect || c.bodily || c.symptom),
  // something said to be new, today or this week, that is not an errand, whatever words describe it
  onset: (c) => !c.info && !settled(c) && !c.routine && !c.errand && c.recent
    && (c.speaker || c.family || c.eye || c.seeing || c.scene || c.effect || c.disturbed || c.feeling || c.shut || c.injury),
  // The default: a statement of some length that is neither a general question nor an errand is taken to be somebody
  // describing what is wrong. No list of symptoms is complete, so this does not depend on one.
  unexplained: (c) => c.words >= 5 && !c.opens && !c.info && !c.asks && !c.errand && !c.routine && !c.procedural && !settled(c)
    && (c.speaker || c.family || c.eye || c.see || c.seeing || c.scene || c.effect || c.disturbed || c.feeling || c.bodily || c.injury || c.chemical || c.shut),
  // "I see ..." that asks nothing is a description of what is seen
  sees: (c) => c.seeing && c.speaker && !c.info && !c.asks && !c.opens && !c.errand && !c.routine && !c.procedural && !settled(c),
  // a new or recent change in seeing, whatever words describe it
  recent: (c) => !c.info && !settled(c) && c.recent && (c.eye || c.seeing) && !c.errand && !c.routine,
  // one's own or a relative's eye, in a statement that is about nothing else
  statement: (c) => !c.info && !c.opens && !settled(c) && c.own && !c.errand && !c.routine,
  oneSide: (c) => !c.info && !settled(c) && c.disturbed && en('(?:the )?(?:left|right|other) one(?: \\S+){0,3}').test(c.s),
  help: (c) => !c.future && !asked(c) && !(/assistant|website|site|موقع|المساعد/.test(c.s) && !c.speaker) && (({ s }) =>  ar('طواري|طاري|طارئ|اسعاف|مستعجل|حاله مستعجله|انقذوني|الحقوني').test(s) || en('emergency|emergencies|urgent|urgently|ambulance').test(s))(c),
};

/** The text as typed (normalized), with noise repaired, and with Arabizi rewritten. */
function readings(text) {
  const s = normalize(text);
  if (!s) return [];
  const repaired = repair(s);
  const arabic = [arabize(s), arabize(repaired)].filter(Boolean).map(normalize);
  return [...new Set([s, repaired, ...arabic])].map(read);
}

/** Name of the first matching rule, or null. Takes the raw question. */
export function urgentRule(text) {
  const all = readings(text);
  if (!all.length) return null;
  const asksOnly = /[?؟]\s*$/.test(String(text)) && !all.some((c) => c.recent);
  for (const [name, test] of Object.entries(RULES)) {
    if (name !== 'unexplained') { if (all.some(test)) return name; continue; }
    if (!asksOnly && all.every(test) && !OTHER_REQUEST.has(refusal(text))) return name;
  }
  return null;
}
export const isUrgent = (text) => urgentRule(text) !== null;
/** Any sign of pain or of an eye symptom, noise repaired: without it a message may be answered with a menu. */
export const hasSignal = (text) => readings(text).some(signals);
/** Long-standing or still to come, with nothing new in it. */
export const isSettled = (text) => {
  const all = readings(text);
  return all.some(settled) && !all.some((c) => c.recent);
};
/** A request to be told about a subject, however it opens. */
const TELL_ME = /(?:^| )(?:difference|info|information|tell me about|explain|الفرق|فرق|كلمني|اشرح|عرفني|معلومات|عندي سوال|عايز اعرف|ابغي اعرف|اريد اعرف|ودي اعرف)(?= |$)/;
/** A general question about a condition or an operation, with nobody reporting anything. */
const generalForm = (all) => all.some((c) => asked(c) || (c.procedural && !c.speaker) || (TELL_ME.test(c.s) && !c.recent)) && !all.some((c) => c.intense);

const OPERATION_WORD = /(?:^| )(?:و|ف|ب|ل|ال|بال|وال|لل)?(?:surgery|operation|op|laser|lasik|prk|icl|procedure|injection|implant|transplant|lens|lenses|عمليه|عمليتي|عمليات|ليزر|ليزك|حقن|حقنه|ابره|زراعه|عدسه|عدسات|جراحه|3amaleya|3amaliya|3amaleyet)(?= |$)/;
// what the site is about: a question that names none of these is not known to be about anything it covers
const SUBJECT = /(?:^| )(?:و|ف|ب|ل|ال|بال|وال|لل)?(?:clinic|hospital|appointment|appointments|book|booking|visit|hours|open|address|location|directions|phone|number|whatsapp|call|contact|reach|email|تواصل|اتواصل|اكلم|video|videos|simulator|simulation|slider|sliders|doctor|dr|surgeon|maan|research|papers|publications|journals|qualifications|certificates|training|teach|questionnaire|privacy|data|saved|stored|site|website|assistant|price|cost|insurance|surgery|surgeries|operation|operations|op|procedure|procedures|treatment|treatments|laser|lasik|prk|smile|femto|icl|iol|lens|lenses|cataract|cataracts|keratoconus|cornea|corneal|glaucoma|diabetes|retina|injection|injections|transplant|graft|implant|implants|crosslinking|cxl|glasses|astigmatism|eye|eyes|vision|عياده|العياده|مستشفي|موعد|مواعيد|حجز|احجز|دوام|دوامكم|فاتحين|تفتحون|عنوان|مكان|موقع|هاتف|تليفون|رقم|اتصل|واتساب|فيديو|فيديوهات|محاكي|محاكاه|دكتور|طبيب|جراح|معن|ابحاث|شهادات|مؤهلات|موهلات|مناصب|استبيان|خصوصيه|بياناتي|معلوماتي|المساعد|سعر|تامين|عمليه|عمليتي|عمليات|عمليه|ليزك|ليزر|فيمتو|عدسه|عدسات|ساد|ماء|مياه|ميه|مويه|قرنيه|قرنيه|شبكيه|حقن|حقنه|ابره|ابر|زراعه|جلوكوما|سكري|نظاره|استجماتيزم|عين|عيون|العين|نظر)(?= |$)/;
const BODY_WORD = /(?:^| )(?:head|face|forehead|eyebrow|temple|cheek|راسي|راسه|راسها|وجهي|وجهه|وجهها|دماغي|جبهتي|حاجبي)(?= |$)/;
const OTHER_PERSON = /(?:^| )(?:he|she|his|her|him|baby|child|kid|عنده|عندها|ولده|بنته|ولدها|بنتها)(?= |$)/;
// a run of letters no single word is long enough to fill
const RUN_TOGETHER = /(?:^| )(?:[a-z0-9]{16,}|[\u0621-\u064a]{13,})(?= |$)/;

// Weak signs of something having changed or failed, without a symptom word: a side or a part, a change over time, or
// not managing to see, look or open. None of them belongs in a question about the clinic.
const WEAK = [
  en('(?:left|right|other|that) (?:one|side)|one side|one of (?:them|my)|half|not there|missing|wrong|stopped working|not working|switched off|went|gone|turned|turning|getting|become|became|make out|float|floats|floating|drifting|closing|swimming|milky|dull|follow'),
  en('(?:cant|cannot|can not|wont|unable to|not able to|hard to|have to)(?: \\S+){0,1}? (?:see|look|read|watch|focus|make|open|tell|recognise|recognize|hold)'),
  ar('يسار|اليسار|يمين|اليمين|راح|راحت|صار|صارت|مضبوط|غريب|غريبه|تطير|بتطير|يطير|نص|نصه|نصف|جهه|الجهه|تحت ما|مو موجود|مش موجود'),
  ar('(?:ما|مو|مش)(?: (?:عاد|عدت|صرت|اقدر|قادر|قادره|عارف|عارفه)){1,2} (?:\\S+ )?(?:اميز|اشوف|اطالع|افتح|اعرف|اقرا)'),
];

/**
 * Everything short of an urgent rule that keeps a reply from standing without the urgent advice (rules.js). `symptom`
 * is anything felt, seen or done to the eye, however weak and however spelled.
 */
export function signs(text) {
  const all = readings(text);
  const some = (test) => all.some(test);
  return {
    symptom: some((c) => c.felt || c.chemical || c.injury),
    postOp: some((c) => c.afterOp),
    eye: some((c) => c.eye || c.part || any(EYE, c.s)),
    sight: some((c) => c.see || c.seeing),
    pain: some((c) => c.pain),
    operation: some((c) => OPERATION_WORD.test(c.s)),
    body: some((c) => BODY_WORD.test(c.s)),
    person: some((c) => c.speaker || c.family || OTHER_PERSON.test(c.s)),
    own: some((c) => c.own),
    recent: some((c) => c.recent),
    weak: some((c) => any(WEAK, c.s)),
    general: generalForm(all),
    subject: some((c) => SUBJECT.test(c.s)),
    runTogether: RUN_TOGETHER.test(normalize(text)),
  };
}
