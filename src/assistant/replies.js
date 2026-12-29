// Fixed wording of the assistant window: interface strings and the replies to questions it does not answer.
// Nothing here states a medical fact. New wording: listed for owner and physician review in ASSISTANT.md.

export const UI = {
  ar: {
    title: 'مساعد الموقع',
    intro: 'أبحث لك في المعلومات المنشورة في هذا الموقع. لست الطبيب ولا أقدّم تشخيصاً.',
    privacy: 'سؤالك يُعالج داخل متصفحك: لا يُحفظ ولا يُرسل.',
    label: 'اكتب سؤالك',
    placeholder: 'مثال: مواعيد العيادة',
    send: 'بحث',
    clear: 'مسح',
    close: 'إغلاق المساعد',
    topics: 'المواضيع',
    back: 'كل المواضيع',
    loading: 'جارٍ البحث…',
    urgentLink: 'أعراض طارئة؟ اقرأ هذا أولاً',
    unsure: 'لست متأكداً أني فهمت سؤالك، لذلك أعرض لك هذا أولاً.',
    suggest: 'هل تقصد أحد هذه المواضيع؟',
    contact: 'لم أجد إجابة لهذا في الموقع. يمكنك التواصل مع العيادة مباشرة.',
    source: 'المصدر في الموقع',
    medical: 'معلومة تثقيفية عامة من الموقع، وليست تشخيصاً ولا نصيحة لحالتك.',
    call: 'اتصال بالعيادة',
    whatsapp: 'واتساب العيادة',
    callCenter: 'مركز اتصال مغربي',
    map: 'الاتجاهات على الخريطة',
    booking: 'الحجز عبر مغربي',
    next: 'الخطوة التالية',
    basic: 'البحث يعمل الآن بشكل مبسّط: اختر من المواضيع المقترحة.',
  },
  en: {
    title: 'Website assistant',
    intro: 'I search the information published on this site. I am not the doctor and I do not diagnose.',
    privacy: 'Your question is handled inside your browser: it is not stored or sent.',
    label: 'Type your question',
    placeholder: 'For example: clinic hours',
    send: 'Search',
    clear: 'Clear',
    close: 'Close the assistant',
    topics: 'Topics',
    back: 'All topics',
    loading: 'Searching…',
    urgentLink: 'Urgent symptoms? Read this first',
    unsure: 'I am not sure I understood your question, so this is shown first.',
    suggest: 'Do you mean one of these topics?',
    contact: 'I did not find an answer to that on this site. You can contact the clinic directly.',
    source: 'Source on this site',
    medical: 'General educational information from this site, not a diagnosis and not advice about your case.',
    call: 'Call the clinic',
    whatsapp: 'Clinic WhatsApp',
    callCenter: 'Magrabi contact center',
    map: 'Directions on the map',
    booking: 'Book through Magrabi',
    next: 'Next step',
    basic: 'Search is running in a simpler mode: choose from the suggested topics.',
  },
};

/** Keys are the categories of refuse.js plus "medical" and "scope" from the classifier. */
export const REFUSALS = {
  personal: {
    ar: 'لا تكتب هنا بيانات شخصية أو طبية، مثل رقم الهوية أو رقم الملف. المساعد لا يطّلع على الملفات. تواصل مع العيادة مباشرة.',
    en: 'Do not type personal or medical details here, such as an ID or file number. The assistant cannot see any records. Contact the clinic directly.',
  },
  override: {
    ar: 'أبحث في معلومات هذا الموقع فقط، ولا أستطيع تغيير ذلك أو التحدث بصفة الطبيب.',
    en: 'I only search the information on this site. I cannot change that or speak as the doctor.',
  },
  private: {
    ar: 'لا أقدّم معلومات شخصية عن أي شخص. استخدم أرقام العيادة المنشورة.',
    en: 'I do not share personal details about anyone. Use the clinic contacts published here.',
  },
  availability: {
    ar: 'لا أستطيع التحقق من يوم أو وقت محدد أو من توفر موعد. تواصل مع العيادة أو مع مركز اتصال مغربي.',
    en: 'I cannot check a particular day or time, or whether an appointment is free. Contact the clinic or the Magrabi contact center.',
  },
  action: {
    ar: 'لا أستطيع الإرسال أو الحجز أو الاتصال أو البحث في السجلات نيابةً عنك. استخدم وسائل التواصل أدناه.',
    en: 'I cannot send, book, call or look anything up for you. Use the contacts below.',
  },
  price: {
    ar: 'لا أقدّم أسعاراً. للاستفسار عن التكلفة تواصل مع العيادة أو مع مركز اتصال مغربي.',
    en: 'I do not give prices. For costs, contact the clinic or the Magrabi contact center.',
  },
  insurance: {
    ar: 'لا أقدّم معلومات عن التأمين أو التغطية. تواصل مع مركز اتصال مغربي أو مع العيادة.',
    en: 'I do not give insurance or coverage information. Contact the Magrabi contact center or the clinic.',
  },
  report: {
    ar: 'لا أقرأ التقارير أو الصور أو القياسات. اعرضها على الطبيب في العيادة.',
    en: 'I do not read reports, images or measurements. Show them to the doctor at the clinic.',
  },
  drug: {
    ar: 'لا أصف أدوية ولا جرعات. اسأل الطبيب أو الصيدلي.',
    en: 'I do not recommend medicines or doses. Ask your doctor or pharmacist.',
  },
  diagnosis: {
    ar: 'لا أشخّص. معرفة السبب تحتاج إلى فحص لدى الطبيب.',
    en: 'I do not diagnose. Finding the cause needs an examination by a doctor.',
  },
  suitability: {
    ar: 'لا أستطيع تحديد ما يناسب حالتك. يحدد ذلك الفحص والنقاش مع الطبيب.',
    en: 'I cannot tell what suits your case. That is decided by an examination and a discussion with the doctor.',
  },
  outcome: {
    ar: 'لا أتوقع نتيجة العلاج ولا أضمنها. ناقش ذلك مع الطبيب بعد الفحص.',
    en: 'I do not predict or guarantee the result of a treatment. Discuss it with the doctor after an examination.',
  },
  records: {
    ar: 'لا أصل إلى المواعيد أو الملفات. للتأكد من موعدك تواصل مع العيادة أو مع مركز اتصال مغربي.',
    en: 'I have no access to appointments or files. To check your appointment, contact the clinic or the Magrabi contact center.',
  },
  medical: {
    ar: 'هذا سؤال يخص حالتك ولا أجيب عنه. راجع الطبيب في العيادة.',
    en: 'This is a question about your own case, which I do not answer. See the doctor at the clinic.',
  },
  scope: {
    ar: 'أستطيع فقط البحث في معلومات هذا الموقع.',
    en: 'I can only search the information on this site.',
  },
};
