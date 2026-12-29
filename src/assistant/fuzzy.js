// Noisy input: typos, dictation errors and missing spaces are repaired before the rules read a message. Only words the
// rules depend on are repaired towards, each within a small edit distance that grows with its length, so that short
// words do not over-match. Text arrives normalized (normalize.js). Pure: no DOM, no imports.

const list = (text) => text.split(' ');

/** Head words by concept. A repaired word is always one of these (or a pair of them). */
export const HEADS = {
  pain: list('pain painful hurts hurting ache aching burning stinging sore agony throbbing يوجعني توجعني بتوجعني بيوجعني تالمني حرقان تحرقني بتحرقني الالم وجعاني wag3 wagaa3 beywga3 bywga3ni wag3ani 7ara2an'),
  operation: list('operation operated surgery surgical laser lasik implant injection transplant procedure lens العمليه عمليه عمليتي ليزر ليزك زراعه حقنه عدسه 3amaleya 3amalia 3amaleyet'),
  worse: list('worse worsening worsened getting every hour increasing spreading يزيد بيزيد يتزايد تسوء بتسوء اسوا tezeed beyzeed'),
  sudden: list('sudden suddenly yesterday morning tonight فجاه مفاجي امبارح fagaa fag2a embare7'),
  sight: list('black dark vision sight blurry blurred cloudy foggy hazy misty distorted double flashes flashing floaters curtain shadow darkness disappeared blind losing نظري بصري النظر اشوف شايف ضبابيه مغبش زغلله ازدواجيه ومضات ستاره غشاوه اظلمت nazary nazari ghabash zaghlala'),
  injury: list('injury injured scratch scratched poked stabbed pierced splinter glass metal struck punched smacked stuck trauma ضربه خبطه انضربت اتخبطت خربشني جرحني دخلت khabta da5al dakhal'),
  chemical: list('chemical bleach chlorine detergent cleaner splashed sprayed acid superglue كلور منظف مبيض كيماوي 7amd'),
  look: list('redness swollen swelling discharge bleeding watering itching itchy headache nausea vomiting احمرار محمره وارمه منتفخه انتفخت صديد نزيف افرازات حكه تدمع صداع 7amra ahmar'),
  eye: list('eye eyes eyelid eyeball pupil cornea عيني عيوني عينيا 3eni 3eyni 3enaya'),
};
/** Words of the other questions the refusal layer and the operational topics look for. */
const OTHER = list('appointment booking book cancel reschedule clinic timings hours location address directions phone telephone number landline whatsapp messages videos video simulator sliders research published papers doctor surgeon qualifications certificates fellowship questionnaire privacy insurance price cost personal private tomorrow monday tuesday wednesday thursday friday saturday sunday candidate suitable report results prescription drops dosage guarantee '
  + 'مواعيد العياده العنوان موقع احجز حجز موعد هاتف رقم واتساب فيديو فيديوهات المحاكي ابحاث الدكتور شهادات مؤهلات استبيان سعر تامين بكره حالتي يناسبني ابعتلي احجزلي الشخصي تقرير قطره');

const CONCEPT = new Set(Object.values(HEADS).flat());
const HEAD = new Set([...CONCEPT, ...OTHER]);
/** Real words close to a head word, left as they are. */
const KNOWN = new Set(list('light lights right night might fight tight eight last list cost most host post lose paid pair rain gain main plain paint born barn turn horse house worst work word world blend bland block while write whine more some sure core store score shore each acne evil vein well hello half later lager layer less lends alter thing sing string clash flesh flask stock stick stolen class grass gloss medal cloud doubt version mission said beach breach preach bleak park mark dart bark data lazy navy wary ditch soggy seeing feeling saying ever very over even other than then them they there their these those this that with what when where which will would your yours from have having been being about going doing does done make made take took come came some same such only also just need want like know many much year years week days time times read reads dead head hear near year nose note none gone done bone tone lone open even hunting hurling prayed strayed slashed mourning spelling smelling dwelling breeding bleeping deterrent stubbed lashes slashes clashes flashy flurry throwing visiting looking blink blinking watching speaking screaming sort infection rejection lets closing phone photo press sense since start stars state still study sight\'s coast toast roast boast goat coat boat clinic click cleaner clear close cheaper paper papers pages place plane plans lung long lung line lines live liver drive driving drink paying going ring rings king kind find fine five fire file fill full fall fell feel feet felt left lift loss '
  + 'التي الذي اللتي الذين عليها عليه فيها فيه هذا هذه ذلك تلك كانت يكون تكون انها انه لها منها منه معي معه عنها عنه بها ايضا غير حتي لكن ليس ليست بين حول دون مثل نفس اول اخر جدا فقط الان هنا هناك اذا لان ماذا لماذا الحالي الحاليه حاليا الحاله منصب واحد احد حصل يحصل '
  + 'محميه العلميه علميه البوري بوره البوره العاليه المريض مريض موظف القلم النور القياده السياره سياره اسود اسوي اسوق يعني عطني الشخص اريد ارد يريد موعد عياده دكتور حجز رقم موقع متي ساعه كيف عمل اعمل تعمل يعمل نعمل العمل العالم نظاره نضاره ضريبه بعض بعيد قبل عند عندي علي الي اللي مين فين وين'));
/** Short words that join onto others when a space is missed. */
const GLUE = new Set(list('my i im the a an of in on to is it and after before feel got her his very so eye red بعد في من علي انا مره كتير قوي جدا وانا ال'));
/** What dictation writes for a word about the eye. */
const HEARD = { fone: 'phone', cancle: 'cancel', pane: 'pain', payne: 'pain', soar: 'sore', cite: 'sight', aye: 'eye', eys: 'eyes', eyse: 'eyes', eyy: 'eye', opration: 'operation', surgry: 'surgery' };

/** Everyday words that show where one word ends inside a run of letters. */
const JOINED = new Set([...HEAD, ...GLUE, ...list('last week weeks month yesterday today tonight morning evening night getting gets got become becoming '
  + 'red redder dark darker white black oozing ooze discharge swollen since with without cannot cant see seeing nothing anything something '
  + 'just now started after before left right one both me i not no has have had will can do does when what how why where was am are is '
  + 'your where is clinic located water glass metal hit fell lost pain tears out off up down again still more bad badly some any our we they them their be been '
  + 'بعد قبل عيني عينه عينها الم وجع يزيد احمر حمرا امبارح امس اليوم الصبح فجاه مش شايف اشوف ما عندي علي انا بس دم نزيف صديد '
  + 'الليزر الليزك الحقنه عين نظر نظري شي حاجه دلوقتي الان من اسبوع يوم وانا وعيني صار صارت')]);

/** The words inside a long run of letters, or null when most of it is not words. */
function segment(word) {
  const best = [0];
  const from = [];
  for (let i = 1; i <= word.length; i++) {
    best[i] = Infinity;
    for (let j = Math.max(0, i - 14); j < i; j++) {
      const piece = word.slice(j, i);
      const cost = best[j] + (JOINED.has(piece) ? 1 + (piece.length < 2 ? 1 : 0) : 2 + 2 * piece.length);
      if (cost < best[i]) { best[i] = cost; from[i] = j; }
    }
  }
  const pieces = [];
  for (let i = word.length; i > 0; i = from[i]) pieces.unshift(word.slice(from[i], i));
  const read = pieces.filter((p) => JOINED.has(p)).join('').length;
  return pieces.length > 1 && read >= word.length * 0.6 ? pieces.join(' ') : null;
}

const PREFIX = /^(وبال|وال|بال|لل|فال|ال|و|ب|ل|ف)(?=.{3})/;
const LATIN = /^[a-z0-9]+$/;

/** Edit distance with a swap of neighbours counted as one, cut off above `max`. */
export function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before = [];
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, before[j - 2] + 1);
      next.push(v);
    }
    before = row;
    row = next;
  }
  return row[b.length];
}

const swapped = (a, b) => a.length === b.length && distance(a, b, 1) === 1 && [...a].sort().join('') === [...b].sort().join('');
const doubled = (word, head) => word.length === head.length + 1 && word.replace(/(.)\1/, '$1') === head;

/** The head word a misspelling stands for, or null. */
function closest(word) {
  const max = LATIN.test(word) && word.length >= 8 ? 2 : 1;
  let found = null;
  let best = max + 1;
  for (const head of HEAD) {
    if (head.length < 3 || Math.abs(head.length - word.length) > max) continue;
    // a short word, or an Arabic one, rarely loses its first letter to a typo, and many real words differ only there
    if (head[0] !== word[0] && Math.max(head.length, word.length) < (LATIN.test(word) ? 6 : 7) && !swapped(word, head)) continue;
    const d = distance(word, head, max);
    if (d >= best) continue;
    // short words only when two letters are swapped or one is doubled, so that they do not swallow other words
    // (the words of the other topics need one letter more: "البؤره" is not "البكره")
    if (Math.min(word.length, head.length) < (CONCEPT.has(head) ? 4 : 5) && !swapped(word, head) && !doubled(word, head)) continue;
    found = head;
    best = d;
  }
  return found;
}

function split(word) {
  for (let i = 1; i < word.length; i++) {
    const a = word.slice(0, i);
    const b = word.slice(i);
    if ((HEAD.has(a) || GLUE.has(a)) && (HEAD.has(b) || GLUE.has(b)) && (HEAD.has(a) || HEAD.has(b))) return `${a} ${b}`;
  }
  return null;
}

const cache = new Map();
function fix(word) {
  if (word.length < 3 || HEAD.has(word) || KNOWN.has(word) || GLUE.has(word) || /^\d+$/.test(word)) return word;
  let out = cache.get(word);
  if (out !== undefined) return out;
  out = HEARD[word] || (word.length >= 14 && segment(word)) || closest(word);
  if (!out && !LATIN.test(word)) {
    // an Arabic word may carry "the", "and" or "in": repair what follows and keep the prefix
    const prefix = PREFIX.exec(word)?.[1];
    if (prefix) {
      const stem = word.slice(prefix.length);
      const head = HEAD.has(stem) || KNOWN.has(stem) ? stem : closest(stem);
      if (head) out = prefix + head;
    }
  }
  if (!out && word.length >= 5) out = split(word);
  out ||= word;
  if (cache.size < 2000) cache.set(word, out);
  return out;
}

/** True when a word, after repair, is made only of words written here: a split that leaves a stray piece is not. */
export const isReadable = (word) => repair(word).split(' ').every((w) => HEAD.has(w) || GLUE.has(w) || KNOWN.has(w));

/** A normalized text with its misspelled words repaired. */
export function repair(normalized) {
  const heard = normalized.replace(/(^| )(my|left|right|one) (i|aye)(?= |$)/g, '$1$2 eye').replace(/(cannot|not) sea(?= |$)/g, '$1 see');
  return heard.split(' ').map(fix).join(' ');
}
