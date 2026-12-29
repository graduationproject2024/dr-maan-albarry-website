// Arabic typed in Latin letters ("3eni", "klor gah fe 3eni"): common spellings are rewritten to Arabic so that the
// urgent rules read them. Used by urgent.js only; the rules also read the text as typed.
const P = '(?:w|we|wa)?(?:b|f|l)?(?:el|il|al)?'; // attached "and", "in", "the"
const word = (pattern, arabic) => [new RegExp(`^(?:${pattern})$`), arabic];

const WORDS = [
  // eye and sight
  word(`${P}3[ae]{0,2}[iy]{0,2}n(?:i|y|ee|e)`, 'عيني'),
  word(`${P}3[ae]{0,2}[iy]{0,2}n(?:ya|ia|aya|eya|ayya|eyya)`, 'عينيا'),
  word(`${P}3[ae]{0,2}[iy]{0,2}n(?:aha|ha)`, 'عينها'),
  word(`${P}3[ae]{0,2}[iy]{0,2}n(?:o|oh|u)`, 'عينه'),
  word(`${P}3[ae]{0,2}[iy]{0,2}n`, 'عين'),
  word(`${P}3[eiy]{0,2}(?:o|oo|ou|u)y?[ou]{0,2}n(?:i|y)`, 'عيوني'),
  word(`${P}3[eiy]{0,2}(?:o|oo|ou|u)y?[ou]{0,2}n`, 'عيون'),
  word(`${P}na[zd]a?r(?:i|y)`, 'نظري'),
  word(`${P}na[zd]a?r`, 'النظر'),
  word('(?:b)?(?:sh|4)a[iy]?e?f(?:a|ah)?', 'شايف'),
  word('(?:b)?a(?:sh|4)(?:o|u|oo|ou)f', 'اشوف'),
  // negation, time, amount
  word('m[ei]?sh', 'مش'), word('mo|mu|mob|mab', 'مو'), word('ma', 'ما'), word('mafi|mafee?sh', 'ما في'),
  word('fa[gj](?:2)?a+(?:h)?|fj2a|fg2a', 'فجاه'), word('e?mbar[ea]7|embarh|ams', 'امبارح'), word('men|mn', 'من'),
  word('sa3[ae]h?', 'ساعه'), word('ra+[7h](?:et)?', 'راح'), word('nos+', 'نص'), word('da3+e*f|d3[ie]+f|da3if', 'ضعيف'),
  word('g[ae]?m[ei]?d(?:a|an)?', 'جامد'), word('2?awi|awy|2awy', 'اوي'), word('gedan|gdn|jiddan', 'جدا'), word('mara', 'مره'), word('sh?ade+d', 'شديد'),
  // pain and what shows
  word('(?:b|by|bt|bet|bi|t|ti|ta|to|y|yi|ye)?[aeo]?w[aeo]?[gj]a?3(?:ni|ny|na|ha|o|y)?', 'بتوجعني'),
  word('(?:el)?2?alam', 'الم'), word('(?:b|bt|bet|bte)?[7h]?r[2a]a?ni|bet7ra2ni|bte7ra2ni', 'بتحرقني'), word('so?da+3|seda3', 'صداع'),
  word('[7a]?7?a?mra2?|a7mar|7amra', 'حمرا'), word('wa?re?m(?:a|ah)?|war3ema|wrma', 'وارمه'), word('(?:e|i)?tnafa?khe?t|mnfo+kh[a]?', 'انتفخت'),
  word('3[aou]?ma[sz]', 'عماص'), word('asfar', 'اصفر'),
  // things that get in, hit or burn
  word('(?:c|k)h?l[ou]r(?:e)?|klur', 'كلور'), word('sam(?:gh|8)', 'صمغ'), word('zait|zeit', 'زيت'), word('kimaw[iy]|kemaw[iy]', 'كيماوي'),
  word('(?:dakhal|da5al|d5al|dkhal|dakhl)(?:et|t|at)?', 'دخل'), word('gah?|gat|gatlo|geh', 'جه'), word('6a+r(?:et|t)?|taret|tart', 'طار'),
  word('wa2a3(?:et|t)?|w2e3(?:t)?|wa3at', 'وقعت'), word('(?:5|kh)a?b[ae]?[6t](?:t|et|a|ah|o|ni|y)?', 'خبط'),
  word('(?:e|i)?t?dar[ae]?b(?:a|ah|t|et|ni|to)?', 'ضربه'), word('(?:5|kh)arb[ae]?sh(?:ni|t|a)?', 'خربش'),
  word('gar[ae]?[7h](?:a|t|et|ni)?', 'جرح'), word('mo?sm[a]?r', 'مسمار'), word('t[ou]?u?rab|trab', 'تراب'), word('[7h]a?di+d', 'حديد'),
  word(`${P}ko+ra+h?|kura`, 'كوره'), word('3[a]?dm(?:a|ah)?', 'حجر'), word('[sc9]o?u?ba3(?:i|y|ee)?|seba3(?:i|y)?', 'صباعي'),
  // vision and eyelids
  word('(?:e|i)?t3[a]?mat|[2e]?t?3[a]?ma?t', 'اظلمت'), word('(?:e|i)?t?gh?abb?ash(?:et|t)?|m[e]?gh?abb?esh(?:a)?|3abash', 'مغبش'),
  word('sa?wa+d|swad|sewad', 'سواد'), word('so+da|swda|sawda|souda', 'سودا'), word('e?swe?d|aswad', 'اسود'),
  word('s[ei]ta+ra', 'ستاره'), word('zagh?lal(?:a|ah)?|zghlala', 'زغلله'), word('wamd(?:a|at)', 'ومضات'), word('no2a?t|nu2at|no2ta', 'نقط'), word('no+u?r', 'نور'),
  word('[2a]?fta[7h](?:ha)?', 'افتح'), word('(?:e|i)?t2?afalet|et2afalet|ma2fola', 'مقفوله'), word('g[a]?der|2ader|adir', 'قادر'), word('3a+re?f', 'عارف'),
  // people and operations
  word('e?b[i]?n[iy]|ibn[iy]', 'ابني'), word('b[ie]?nt[iy]', 'بنتي'), word('ab[o]?uy[a]?|abo+ya', 'ابويا'), word('ommy|ummi|mama', 'امي'),
  word('3am[a]?l[iey]{1,2}(?:a|ah|t)?', 'العمليه'), word('ba3d', 'بعد'), word('la[sz][iy]k|lesik', 'ليزك'), word('3ayez|3awez|3ayza', 'عايز'),
  word('ma?3ad|mi3ad|me3ad', 'موعد'), word('(?:b)?(?:el)?ra2?k[a]?m', 'رقم'), word('(?:el)?tele?fo+n', 'هاتف'), word('a[7h]g[ei]z', 'احجز'),
  word('(?:el)?3(?:e|i)ya+da', 'العياده'), word('f[ei]+n|we+n', 'اين'), word('(?:e|i)?mta', 'متي'), word('(?:e|i)za+y', 'كيف'), word('l(?:e|ei|ai|i)h', 'ليه'),
  word('mwa3[ei]+d', 'مواعيد'), word('(?:el)?3(?:e|i)?ya+da', 'العياده'), word('abgha|abga|abi', 'ابغي'), word('(?:el)?f[ie]d[ie]?o+(?:hat)?', 'فيديوهات'), word('yom', 'يوم'),
  word('fat7a|fat7in', 'فاتحه'), word('a?kall?em', 'اكلم'), word('mawa3[ei]+d', 'مواعيد'), word('momken', 'ممكن'), word('bete?t3[ae]m[ae]l', 'بتتعمل'), word('2?awel', 'اول'), word('b?y?e?br[a2]2?', 'بيبرق'), word('fe|fi', 'في'), word('el|il', 'ال'), word('w', 'و'), word('ana', 'انا'), word('(?:el)?so+[uw]?ra', 'الصوره'), word('bas', 'بس'),
];

// words that only an Arabizi writer would type; two of them, or a digit inside a word, switch the rewrite on
const SIGNS = new Set(['ana', 'bashof', 'ashof', 'ashoof', 'shayef', 'soora', 'msh', 'mesh', 'mish', 'fe', 'el', 'w', 'eh', 'enta', 'fel', 'bel', 'mn', 'gedan', 'awi', 'fagaa', 'nazar', 'nazary', 'nazari', 'momken', 'rakam', 'ezay', 'izay', 'feen', 'fein', 'wen', 'leh', 'emta', 'eyada']);
const DIGIT_WORD = /^(?!(?:\d+(?:d|k|x|st|nd|rd|th|am|pm|cm|mm)|x\d+)$)(?=.*[a-z])(?=.*[235679])[a-z0-9]+$/;

/** True when one word is an Arabizi spelling the rules know. */
export const isArabiziWord = (word) => /^[a-z0-9]+$/.test(word) && WORDS.some(([re]) => re.test(word));

/** The text with its Arabizi words in Arabic, or '' when nothing in it looks like Arabizi. */
export function arabize(normalized) {
  const words = normalized.split(' ');
  if (!words.some((w) => DIGIT_WORD.test(w)) && words.filter((w) => SIGNS.has(w)).length < 2) return '';
  return words.map((w) => {
    if (!/^[a-z0-9]+$/.test(w)) return w;
    const found = WORDS.find(([re]) => re.test(w));
    return found ? found[1] : w;
  }).join(' ');
}
