// ============================================================
// PRIVACY and DATA RIGHTS pages — the text of /privacy/ and /data-rights/ in Arabic and English (main.js renderLegalPage).
//
// Rule: these pages say only what the site does today. Every statement and the file or test that proves it is listed in
// docs/implementation/v5-launch/PRIVACY_PAGES.md. Change the site, and the text and that table change with it.
//
// A section: { id, title, body }. A body item is one of:
//   { p }                paragraph
//   { list: [ … ] }      bullets
//   { stored: [ … ] }    the items the browser keeps (STORED_ITEMS)
//   { links: [{ href, label }] }           pages of other organisations (new tab)
//   { page, hash, label }                  a page of this site
//   { contact: true }    the clinic's published phone, WhatsApp and hours (doctor-data.js)
// ============================================================

export const LAST_UPDATED = { iso: '2026-12-29', ar: '29 ديسمبر 2026', en: '29 December 2026' };

/** Who answers for this website's data. The owner's answer of 2026-12-29 (docs/implementation/v5-launch/OWNER_DECISIONS_V5.md). */
export const WEBSITE_CONTROLLER = {
  ar: 'المسؤول عن هذا الموقع هو د. معن البري، وهو «جهة التحكم» في ما يخص الموقع من بيانات.',
  en: 'Dr. Maan Al Barry is responsible for this website. He is the “controller” for data that concerns the website.'
};

/** Everything this site keeps in localStorage. tests/privacy-pages.spec.js compares the keys with what the site really stores. */
export const STORED_ITEMS = [
  {
    key: 'lang',
    name: { ar: 'اللغة', en: 'Language' },
    why: { ar: 'تُحفظ عندما تبدّل اللغة. إذا اخترت الإنجليزية، يفتح عنوان الموقع الرئيسي بها في زيارتك التالية.', en: 'Saved when you switch language. If you choose English, the main address of the website opens in English next time.' },
    clear: { ar: 'اضغط «إعادة ضبط اللغة والمظهر» أسفل أي صفحة. يظهر الزر بعد حفظ أحد الاختيارين.', en: 'Press “Reset language and theme” at the bottom of any page. The button appears once one of the two is saved.' }
  },
  {
    key: 'theme',
    name: { ar: 'المظهر', en: 'Theme' },
    why: { ar: 'يُحفظ عندما تبدّل بين الوضع النهاري والليلي، ليبقى المظهر الذي اخترته.', en: 'Saved when you switch between light and dark, so the website keeps the look you chose.' },
    clear: { ar: 'الزر نفسه: «إعادة ضبط اللغة والمظهر».', en: 'The same button, “Reset language and theme”.' }
  },
  {
    key: 'lens-lab-choice',
    name: { ar: 'محاكي الرؤية', en: 'Vision simulator' },
    why: { ar: 'يُحفظ عندما تغيّر العدسة أو المسافة أو الإضاءة في المحاكي، لتعود إلى آخر عرض اخترته. يظهر الاختيار أيضاً في عنوان الصفحة. لا يصف هذا الاختيار حالة عينك.', en: 'Saved when you change the lens, distance or lighting in the simulator, so your last view comes back. The choice also shows in the page address. It does not describe your eyes.' },
    clear: { ar: 'اضغط «إعادة الضبط» داخل المحاكي. زر إعادة ضبط اللغة والمظهر لا يمسح هذا الاختيار.', en: 'Press “Reset” inside the simulator. The language and theme button does not clear this one.' }
  }
];

// ------------------------------------------------------------
// Features behind a build flag (feature-flags.js). While a flag is off, its text is not in the build at all.
//
// PRIVACY_FACTS are the owner's decisions. null = not decided. Fill a fact with { ar, en }, never with a guess:
// scripts/privacy-check.mjs stops a build that turns booking or updates on while one of its facts is null.
// ------------------------------------------------------------
export const PRIVACY_FACTS = {
  controller: null,       // who decides why and how the data is used (the law's "controller")
  bookingHost: null,      // who hosts the booking service, and where
  bookingRetention: null, // how long a booking is kept
  updatesHost: null,      // who hosts the updates list, and where
  updatesRetention: null, // how long a subscription is kept
  privacyContact: null    // who answers requests about this data, and how to reach them
};
/** The facts each flag needs before it may go on. */
export const FACTS_NEEDED = {
  directBooking: ['controller', 'bookingHost', 'bookingRetention', 'privacyContact'],
  clinicUpdates: ['controller', 'updatesHost', 'updatesRetention', 'privacyContact']
};
const known = (...names) => names.every(n => PRIVACY_FACTS[n]);

// `typeof` first: the constants do not exist when this file runs in Node.
const ASSISTANT = typeof __FLAG_CHAT__ !== 'undefined' && __FLAG_CHAT__ ? [{
  id: 'privacy-assistant',
  title: { ar: 'مساعد الموقع', en: 'Website assistant' },
  body: [
    { p: { ar: 'يعمل المساعد بالكامل داخل متصفحك. لا يُرسل سؤالك إلى أي جهة ولا يُحفظ، ويُمسح عند إغلاق المساعد.', en: 'The assistant runs entirely in your browser. Your question is not sent anywhere and is not stored. It is cleared when you close the assistant.' } }
  ]
}] : [];

const BOOKING = typeof __FLAG_BOOKING__ !== 'undefined' && __FLAG_BOOKING__ && known(...FACTS_NEEDED.directBooking) ? [{
  id: 'privacy-booking',
  title: { ar: 'طلب الحجز المباشر', en: 'Direct booking request' },
  body: [
    { p: { ar: `يعمل طلب الحجز المباشر على خدمة منفصلة عن هذا الموقع. الجهة المسؤولة عن بياناتك فيها: ${PRIVACY_FACTS.controller?.ar}.`, en: `Direct booking runs on a service separate from this website. The organisation responsible for your data there: ${PRIVACY_FACTS.controller?.en}.` } },
    { p: { ar: 'تُستخدم بياناتك لترتيب موعدك والتواصل معك بشأنه. وهي:', en: 'Your data is used to arrange your appointment and to contact you about it. It is:' } },
    { list: [
      { ar: 'الاسم الذي نناديك به', en: 'the name you want us to use' },
      { ar: 'رقم الجوال للتواصل', en: 'a mobile number to call you back' },
      { ar: 'اليوم والمكان اللذان اخترتهما في جدول العيادة', en: 'the date and place you chose in the clinic schedule' },
      { ar: 'لغتك', en: 'your language' },
      { ar: 'سجل موافقتك', en: 'the record of your consent' }
    ] },
    { p: { ar: `مكان الاستضافة: ${PRIVACY_FACTS.bookingHost?.ar}. مدة الحفظ: ${PRIVACY_FACTS.bookingRetention?.ar}.`, en: `Hosted by: ${PRIVACY_FACTS.bookingHost?.en}. Kept for: ${PRIVACY_FACTS.bookingRetention?.en}.` } },
    { p: { ar: `للرجوع عن موافقتك أو لطلب يخص بيانات الحجز: ${PRIVACY_FACTS.privacyContact?.ar}.`, en: `To withdraw your consent, or for a request about your booking data: ${PRIVACY_FACTS.privacyContact?.en}.` } }
  ]
}] : [];

const UPDATES = typeof __FLAG_UPDATES__ !== 'undefined' && __FLAG_UPDATES__ && known(...FACTS_NEEDED.clinicUpdates) ? [{
  id: 'privacy-updates',
  title: { ar: 'الاشتراك في تحديثات العيادة', en: 'Clinic updates subscription' },
  body: [
    { p: { ar: `الاشتراك اختياري ومفتوح للجميع، وهو منفصل عن الحجز ولا يؤثر في رعايتك. الجهة المسؤولة عن بياناتك: ${PRIVACY_FACTS.controller?.ar}.`, en: `The subscription is optional and open to everyone. It is separate from booking and does not affect your care. The organisation responsible for your data: ${PRIVACY_FACTS.controller?.en}.` } },
    { p: { ar: 'يُستخدم رقم جوالك لإبلاغك بمكان العيادة وطرق الحجز فقط. ويُحفظ معه لغتك وسجل موافقتك وحالة اشتراكك.', en: 'Your mobile number is used only to tell you where the clinic is and how to book. Your language, the record of your consent and the status of your subscription are kept with it.' } },
    { p: { ar: `مكان الاستضافة: ${PRIVACY_FACTS.updatesHost?.ar}. مدة الحفظ: ${PRIVACY_FACTS.updatesRetention?.ar}.`, en: `Hosted by: ${PRIVACY_FACTS.updatesHost?.en}. Kept for: ${PRIVACY_FACTS.updatesRetention?.en}.` } },
    { p: { ar: `يمكنك إلغاء الاشتراك في أي وقت. للإلغاء أو لأي طلب يخص بياناتك: ${PRIVACY_FACTS.privacyContact?.ar}.`, en: `You can unsubscribe at any time. To unsubscribe, or for any request about your data: ${PRIVACY_FACTS.privacyContact?.en}.` } }
  ]
}] : [];

// With a separate service switched on, the sentences about "this website" also say where those details go instead.
// Empty with the flags off, so the pages are then exactly as before. The flag constant comes first in each test so
// that the bundler drops the unused sentence from the build (tests/flags-off.spec.js looks for it).
const WITH_SERVICES = (typeof __FLAG_BOOKING__ !== 'undefined' && __FLAG_BOOKING__ && BOOKING.length > 0)
  || (typeof __FLAG_UPDATES__ !== 'undefined' && __FLAG_UPDATES__ && UPDATES.length > 0)
  ? { ar: ' خدمتا الحجز المباشر وتحديثات العيادة منفصلتان عن هذا الموقع، وما تكتبه فيهما موضّح في القسم الخاص بكل منهما في صفحة الخصوصية.', en: ' Direct booking and clinic updates are separate services; what you enter there is described in their own sections of the privacy page.' }
  : { ar: '', en: '' };
const BOOKING_LINK = typeof __FLAG_BOOKING__ !== 'undefined' && __FLAG_BOOKING__ && BOOKING.length > 0
  ? { ar: 'الحجز عبر مغربي: يفتح موقع الحجز لدى مغربي. ما تكتبه هناك يصل إلى مغربي، لا إلى هذا الموقع. الحجز المباشر مع د. معن خدمة منفصلة موضّحة في قسمها في هذه الصفحة.', en: 'Booking through Magrabi opens Magrabi’s booking website. What you enter there goes to Magrabi, not to this website. Direct booking with Dr. Maan is a separate service, described in its own section on this page.' }
  : { ar: 'الحجز الإلكتروني: يفتح موقع الحجز لدى مغربي. ما تكتبه هناك يصل إلى مغربي، لا إلى هذا الموقع.', en: 'Online booking opens Magrabi’s booking website. What you enter there goes to Magrabi, not to this website.' };

const PRIVACY = {
  kicker: { ar: 'بياناتك على هذا الموقع', en: 'Your data on this website' },
  title: { ar: 'سياسة الخصوصية', en: 'Privacy' },
  lede: {
    ar: 'يمكنك استخدام هذا الموقع دون حساب، ولا يطلب منك اسمك ولا رقمك. توضح هذه الصفحة ما يحفظه متصفحك على جهازك، ومتى تتعامل مع جهات أخرى.' + WITH_SERVICES.ar,
    en: 'You can use this website without an account, and it does not ask for your name or number. This page explains what your browser keeps on your device, and when other companies are involved.' + WITH_SERVICES.en
  },
  sections: [
    {
      id: 'today',
      title: { ar: 'كيف يعمل الموقع', en: 'How the website works' },
      body: [{ p: WEBSITE_CONTROLLER }, { list: [
        { ar: 'لا توجد في الموقع حسابات، ولا نماذج ترسل بياناتك.', en: 'There are no accounts, and no forms that send your details.' },
        { ar: 'لا يضع الموقع ملفات تعريف الارتباط (الكوكيز)، وليست فيه أدوات إحصاء أو إعلان أو تتبّع.', en: 'The website sets no cookies and has no analytics, advertising or tracking tools.' },
        { ar: 'تعمل المحاكيات والأدوات التعليمية داخل متصفحك.', en: 'The simulators and learning tools run in your browser.' },
        { ar: 'تبقى إجاباتك في استبيان نمط الحياة البصري في الصفحة المفتوحة فقط. لا تُحفظ ولا تُرسل، وتختفي عند إغلاق الموقع أو إعادة تحميله.', en: 'Your answers to the visual lifestyle questionnaire stay in the open page. They are not saved or sent, and they are gone when you close or reload the website.' }
      ] }]
    },
    {
      id: 'device',
      title: { ar: 'ما يحفظه متصفحك على جهازك', en: 'What your browser keeps on your device' },
      body: [
        { p: { ar: 'قد يحفظ متصفحك ثلاثة اختيارات. لا يُحفظ أيٌّ منها قبل أن تختاره بنفسك، وتبقى النسخة المحفوظة على جهازك.', en: 'Your browser may keep three choices. None is saved until you make it yourself, and the saved copy stays on your device.' } },
        { stored: STORED_ITEMS },
        { p: { ar: 'لمسحها كلها مرة واحدة، احذف بيانات هذا الموقع من إعدادات متصفحك.', en: 'To clear them all at once, delete this website’s data in your browser settings.' } },
        { p: { ar: 'وهناك أمران مؤقتان. يتذكر المتصفح موضع قراءتك ليعيدك إليه زر الرجوع. وإذا نُشرت نسخة أحدث من الموقع أثناء زيارتك، فقد يسجّل المتصفح رقم النسخة حتى لا يعيد تحميل الصفحة أكثر من مرة. يخص الأمران التبويب المفتوح وحده.', en: 'Two more things are temporary. The browser remembers how far you have read, so the Back button returns you there. And if a newer version of the website is published during your visit, the browser may note that version so that the page reloads only once. Both belong to the open tab only.' } }
      ]
    },
    {
      id: 'hosting',
      title: { ar: 'استضافة الموقع', en: 'Where the website is hosted' },
      body: [
        { p: { ar: 'يُستضاف الموقع على خدمة GitHub Pages التابعة لشركة GitHub. مثل أي مستضيف، تستقبل الشركة بيانات تقنية مع كل طلب، ومنها عنوان الإنترنت (IP) لجهازك وعنوان الصفحة التي تفتحها. وتذكر GitHub أنها تسجّل عناوين IP للزوار لأغراض أمنية.', en: 'The website is hosted on GitHub Pages, a service of GitHub. Like any web host, GitHub receives technical data with each request, including your IP address and the address of the page you open. GitHub states that it logs visitors’ IP addresses for security purposes.' } },
        { links: [
          { href: 'https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection', label: { ar: 'جمع البيانات في GitHub Pages (بالإنجليزية)', en: 'Data collection on GitHub Pages' } },
          { href: 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement', label: { ar: 'بيان الخصوصية لدى GitHub (بالإنجليزية)', en: 'GitHub privacy statement' } }
        ] }
      ]
    },
    {
      id: 'map',
      title: { ar: 'خريطة جوجل في صفحة العيادة', en: 'The Google map on the clinic page' },
      body: [
        { p: { ar: 'الخريطة في صفحة «العيادة والحجز» تأتي من جوجل. تُحمَّل تلقائياً عند فتح الصفحة أو عند الاقتراب منها أثناء التمرير، فتستقبل جوجل بيانات تقنية منها عنوان IP لجهازك وعنوان تلك الصفحة. لا تُحمَّل الخريطة في أي صفحة أخرى.', en: 'The map on the “Clinic & booking” page comes from Google. It loads by itself when you open the page or scroll near it, and Google then receives technical data, including your IP address and the address of that page. No other page loads the map.' } },
        { p: { ar: 'سياسة جوجل هي التي توضح كيف تستخدم هذه البيانات، ومنها أي ملفات كوكيز تضعها. وإذا كنت لا تريد تحميل الخريطة، فستجد عنوان العيادة أسفل كل صفحة.', en: 'Google’s policy explains how it uses this data, including any cookies it sets. If you do not want the map to load, the clinic’s address is at the bottom of every page.' } },
        { links: [{ href: 'https://policies.google.com/privacy', label: { ar: 'سياسة الخصوصية لدى جوجل', en: 'Google privacy policy' } }] }
      ]
    },
    {
      id: 'links',
      title: { ar: 'الروابط التي تنقلك إلى جهات أخرى', en: 'Links that take you to other services' },
      body: [
        { p: { ar: 'تُفتح المواقع الأخرى في نافذة جديدة، وتسري عليها سياسات الخصوصية الخاصة بأصحابها.', en: 'Other websites open in a new tab, and their own privacy policies apply there.' } },
        { list: [
          BOOKING_LINK,
          { ar: 'واتساب: يفتح برسالة عامة جاهزة يمكنك تعديلها قبل إرسالها. لا تتضمن إجاباتك في الاستبيان.', en: 'WhatsApp opens with a general message that you can change before sending. It does not include your questionnaire answers.' },
          { ar: 'أرقام الهاتف: تفتح تطبيق الاتصال في جهازك.', en: 'Phone numbers open the calling app on your device.' },
          { ar: 'يوتيوب: تُفتح المقاطع على يوتيوب. لا يُحمَّل أي شيء من يوتيوب داخل هذا الموقع.', en: 'Videos open on YouTube. Nothing from YouTube loads on this website.' },
          { ar: 'وتُفتح بالطريقة نفسها حسابات التواصل الاجتماعي، واتجاهات خرائط جوجل، والمراجع الطبية، والأبحاث.', en: 'Social media accounts, Google Maps directions, medical sources and research papers open the same way.' }
        ] }
      ]
    },
    ...ASSISTANT, ...BOOKING, ...UPDATES,
    {
      id: 'photos',
      title: { ar: 'صور الأشخاص ومقاطعهم', en: 'Photos and videos of people' },
      body: [
        { p: { ar: 'يعرض الموقع صوراً يظهر فيها أشخاص، وروابط لمقاطع على قناة د. معن في يوتيوب. إذا ظهرت أنت أو من ترعاه في صورة أو مقطع، وأردت طلب مراجعته أو إزالته، فتواصل مع العيادة واذكر اسم الصفحة وعنوان الصورة أو المقطع.', en: 'The website shows photos with people in them, and links to videos on Dr. Maan’s YouTube channel. If you, or someone in your care, appear in a photo or video and you want to ask for it to be reviewed or removed, contact the clinic and give the page and the title of the photo or video.' } },
        { page: 'data-rights', hash: '#contact', label: { ar: 'طرق التواصل', en: 'How to contact the clinic' } }
      ]
    },
    {
      id: 'your-rights',
      title: { ar: 'حقوقك', en: 'Your rights' },
      body: [
        { p: { ar: 'يمنحك نظام حماية البيانات الشخصية في المملكة العربية السعودية حقوقاً في بياناتك.', en: 'The Saudi Personal Data Protection Law gives you rights over your personal data.' } },
        { page: 'data-rights', hash: '', label: { ar: 'حقوقك في بياناتك والتواصل', en: 'Your data rights and contact' } }
      ]
    }
  ]
};

const DATA_RIGHTS = {
  kicker: { ar: 'نظام حماية البيانات الشخصية', en: 'Saudi Personal Data Protection Law' },
  title: { ar: 'حقوقك في بياناتك والتواصل', en: 'Your data rights and contact' },
  lede: {
    ar: 'ملخص عام لحقوقك في بياناتك الشخصية، ولمن توجّه طلبك.',
    en: 'A general summary of your rights over your personal data, and where to send a request.'
  },
  sections: [
    {
      id: 'held',
      title: { ar: 'ما لدى هذا الموقع عنك', en: 'What this website holds about you' },
      body: [
        { p: { ar: 'لا يحتفظ هذا الموقع اليوم بأي بيانات شخصية عن زواره. ليس لديه اسمك ولا رقمك ولا إجاباتك.' + WITH_SERVICES.ar, en: 'Today this website holds no personal data about its visitors. It does not have your name, your number or your answers.' + WITH_SERVICES.en } },
        { p: { ar: 'إذا حجزت عبر مغربي، أو اتصلت بالعيادة أو راسلتها، فبياناتك لدى الجهة التي تعاملت معها. وجّه طلبك إليها.', en: 'If you booked through Magrabi, or called or messaged the clinic, your details are with the organisation you dealt with. Send your request there.' } },
        { page: 'privacy', hash: '', label: { ar: 'سياسة الخصوصية', en: 'Privacy page' } }
      ]
    },
    {
      id: 'rights',
      title: { ar: 'حقوقك وفق النظام', en: 'Your rights under the law' },
      body: [
        { p: { ar: 'تكون هذه الحقوق أمام الجهة التي لديها بياناتك، ويسميها النظام «جهة التحكم»:', en: 'You have these rights with the organisation that holds your data, which the law calls the “controller”:' } },
        { list: [
          { ar: 'العلم: أن تعرف المسوغ النظامي لجمع بياناتك والغرض منه.', en: 'To be informed: to know the legal basis for collecting your data and its purpose.' },
          { ar: 'الوصول: أن تصل إلى بياناتك، وأن تطلب نسخة منها بصيغة مقروءة وواضحة.', en: 'Access: to see your data and to ask for a copy that is clear and readable.' },
          { ar: 'التصحيح: أن تطلب تصحيح بياناتك أو إتمامها أو تحديثها.', en: 'Correction: to ask for your data to be corrected, completed or updated.' },
          { ar: 'الإتلاف: أن تطلب إتلاف ما انتهت الحاجة إليه من بياناتك.', en: 'Destruction: to ask for data that is no longer needed to be destroyed.' },
          { ar: 'الرجوع عن الموافقة: أن ترجع في أي وقت عن موافقة أعطيتها على معالجة بياناتك.', en: 'Withdrawal: to withdraw, at any time, consent you gave to the use of your data.' },
          { ar: 'الشكوى: أن تتقدم بشكوى إلى الجهة المختصة.', en: 'Complaint: to complain to the competent authority.' }
        ] },
        { p: { ar: 'للنظام ولوائحه شروط واستثناءات على هذه الحقوق. هذا ملخص عام وليس استشارة قانونية، والمرجع هو نص النظام.', en: 'The law and its regulations set conditions and exceptions. This is a general summary, not legal advice. The text of the law is the reference.' } },
        { links: [{ href: 'https://dgp.sdaia.gov.sa/wps/portal/pdp/knowledgecenter/details/PDPL', label: { ar: 'نص نظام حماية البيانات الشخصية', en: 'Text of the law (in Arabic)' } }] }
      ]
    },
    {
      id: 'contact',
      title: { ar: 'التواصل مع العيادة', en: 'Contact the clinic' },
      body: [
        { p: { ar: 'لأي سؤال عن هاتين الصفحتين، أو لطلب يخص صورة أو معلومة عنك على الموقع، تواصل مع عيادة د. معن. اذكر الصفحة وما تطلبه.', en: 'For a question about these two pages, or a request about a photo or information about you on the website, contact Dr. Maan’s clinic. Say which page it is and what you are asking for.' } },
        { contact: true },
        { p: { ar: 'لا حاجة إلى إرسال تقارير طبية أو صورة هوية مع سؤالك الأول.', en: 'You do not need to send medical reports or a copy of your ID with your first message.' } }
      ]
    },
    {
      id: 'complaint',
      title: { ar: 'تقديم شكوى', en: 'Make a complaint' },
      body: [
        { p: { ar: 'تستقبل الهيئة السعودية للبيانات والذكاء الاصطناعي (سدايا) الشكاوى المتعلقة بالبيانات الشخصية عبر منصة حوكمة البيانات الوطنية.', en: 'The Saudi Data and Artificial Intelligence Authority (SDAIA) receives complaints about personal data through the National Data Governance Platform.' } },
        { links: [{ href: 'https://dgp.sdaia.gov.sa/wps/portal/pdp/services/reportscomplaints', label: { ar: 'تقديم شكوى لدى سدايا', en: 'Complaints service at SDAIA (in Arabic)' } }] }
      ]
    }
  ]
};

/** WhatsApp opening message of the contact block. */
export const PRIVACY_MESSAGE = {
  ar: 'مرحباً، لدي سؤال عن الخصوصية أو عن بياناتي على موقع د. معن البري.',
  en: 'Hello, I have a question about privacy or my data on Dr. Maan Al Barry’s website.'
};

export const LEGAL_PAGES = { privacy: PRIVACY, 'data-rights': DATA_RIGHTS };
