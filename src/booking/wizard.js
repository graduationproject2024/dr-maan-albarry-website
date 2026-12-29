// The booking questions: one at a time, urgent check first. Privacy by construction: the answers are a variable in
// this closure and nothing else. No <form>, no storage, no cookie, no address change, no request, no logging.
import './styles.css';
import { DOCTOR } from '../../doctor-data.js';
import { RED_FLAGS } from '../site/content.js';
import { QUESTIONS, nextQuestion, routeBooking } from './route.js';
import { contactChannels } from './page.js';

const C = DOCTOR.contact;
const EXT = 'target="_blank" rel="noopener noreferrer"';

export function mount(host, { lang, whatsapp }) {
  if (!host.isConnected || host.querySelector('[data-booking-wizard]')) return;
  const tr = (ar, en) => (lang === 'ar' ? ar : en);
  const newTab = `<span class="sr-only">${tr(' (يفتح في نافذة جديدة)', ' (opens in a new tab)')}</span>`;

  // Arabic wording of the three questions: owner's text, V5 brief section 04. Do not reword.
  const TEXT = {
    urgentOrPostOp: tr('هل لديك الآن إحدى هذه العلامات، أو مشكلة بعد عملية في عينك؟', 'Do you have one of these signs now, or a problem after an eye operation?'),
    priorSurgeryRecommendation: tr('هل سبق أن أوصى لك طبيب عيون بإجراء عملية للمشكلة التي تحجز من أجلها؟', 'Has an eye doctor ever recommended surgery for the problem you are booking for?'),
    firstWithMaan: tr('هل هذه أول زيارة لك مع د. معن البري؟', 'Is this your first visit with Dr. Maan Al Barry?'),
    priorOtherSameConcern: tr('هل سبق أن راجعت طبيب عيون آخر بخصوص نفس المشكلة؟', 'Have you seen another eye doctor about this same problem before?')
  };
  const HELP = {
    urgentOrPostOp: `<ul>${RED_FLAGS.items[lang].map(t => `<li>${t}</li>`).join('')}</ul>`,
    priorSurgeryRecommendation: `<p>${tr('تشمل التوصية من أي طبيب عيون. طلب التقييم فقط دون توصية سابقة بعملية يُعد «لا».', 'A recommendation from any eye doctor counts. Wanting an assessment, with no earlier advice to have surgery, counts as “No”.')}</p>`
  };
  const LABEL = { yes: tr('نعم', 'Yes'), no: tr('لا', 'No'), unsure: tr('لست متأكداً', 'I am not sure') };

  const root = document.createElement('div');
  root.className = 'bk-wizard';
  root.setAttribute('data-runtime', ''); // dropped by the prerenderer
  root.setAttribute('data-booking-wizard', '');
  root.innerHTML = `<p class="bk-note">${tr('إجاباتك تُستخدم على جهازك فقط لعرض طريقة الحجز المناسبة. لا تُرسل ولا تُحفظ، وتُمسح عند مغادرة الصفحة.', 'Your answers are used only on your device, to show the right way to book. They are not sent or saved, and are cleared when you leave the page.')}</p>
    <p class="sr-only" role="status" data-bk-live></p>
    <div class="bk-step"></div>`;
  const live = root.querySelector('[data-bk-live]');
  const step = root.querySelector('.bk-step');

  let answers = {};
  let current = 'urgentOrPostOp'; // the question on screen; null on a result

  const magrabi = (primary) => `<a href="${C.bookingUrl}" ${EXT} class="${primary ? 'btn btn-primary' : 'text-link'}" data-bk-magrabi><span class="btn-label">${primary ? tr('الحجز عبر بوابة مغربي', 'Book on the Magrabi portal') : tr('أو احجز عبر مغربي مباشرة', 'Or book directly through Magrabi')}</span>${newTab}</a>`;
  const back = () => `<button type="button" class="btn btn-quiet" data-bk="back">${tr('رجوع', 'Back')}</button>`;

  function questionView() {
    const i = QUESTIONS.indexOf(current);
    const progress = i === 0 ? tr('قبل الأسئلة: الحالات العاجلة', 'Before the questions: urgent cases')
      : tr(`السؤال ${i} من ${QUESTIONS.length - 1} على الأكثر`, `Question ${i} of up to ${QUESTIONS.length - 1}`);
    const before = answers[current];
    return `<p class="bk-progress" id="bk-progress">${progress}</p>
      <h4 class="bk-title" id="bk-title" tabindex="-1" aria-describedby="bk-progress">${TEXT[current]}</h4>
      ${HELP[current] || ''}
      <div class="bk-options" role="group" aria-labelledby="bk-title" data-bk-question="${current}">${Object.entries(LABEL).map(([value, label]) =>
        `<button type="button" class="btn btn-quiet" data-bk="answer" data-value="${value}"><span class="btn-label">${label}${before === value ? `<small>${tr(' (إجابتك السابقة)', ' (your earlier answer)')}</small>` : ''}</span></button>`).join('')}</div>
      ${i > 0 ? `<div class="bk-nav">${back()}</div>` : ''}
      <p>${magrabi(false)}</p>
      <p class="bk-help">${tr('تحتاج إلى مساعدة؟ اتصل بعيادة د. معن', 'Need help? Call Dr. Maan’s clinic')} <a class="text-link" href="tel:${C.clinicDirect.tel}"><bdi dir="ltr">${C.clinicDirect.display}</bdi></a></p>`;
  }

  const RESULT = {
    direct: () => ({
      title: tr('يمكنك طلب موعد مباشر مع د. معن', 'You can request a visit directly with Dr. Maan'),
      body: `<p>${answers.priorSurgeryRecommendation === 'yes'
          ? tr('لأن طبيب عيون سبق أن أوصى لك بعملية.', 'Because an eye doctor has recommended surgery for you before.')
          : tr('لأنها أول زيارة لك مع د. معن، ولم تراجع طبيب عيون آخر بخصوص نفس المشكلة.', 'Because this is your first visit with Dr. Maan and you have not seen another eye doctor about this problem.')}</p>
        <ul>
          <li>${tr('ستطلب منك خدمة الحجز إقراراً قصيراً مرة أخرى.', 'The booking service will ask a short declaration again.')}</li>
          <li>${tr('المكان مبدئي حتى يؤكده فريق العيادة.', 'A place is provisional until the clinic team confirms it.')}</li>
          <li>${tr('الأماكن محدودة في كل يوم عيادة.', 'There are limited places each clinic day.')}</li>
          <li>${tr('الموعد للتقييم أو التنسيق، ولا يضمن إجراء عملية.', 'The visit is for assessment or coordination. It does not guarantee surgery.')}</li>
        </ul>
        <p><a href="${__BOOKING_URL__}/${lang}/" ${EXT} class="btn btn-primary" data-bk-direct><span class="btn-label">${tr('متابعة إلى طلب الحجز', 'Continue to the booking request')}</span>${newTab}</a></p>
        <p>${magrabi(false)}</p>`
    }),
    magrabi: () => ({
      title: tr('احجز موعدك عبر مغربي', 'Please book through Magrabi'),
      body: `<p>${tr('الحجز المباشر مخصص لمن سبق أن أوصى له طبيب عيون بعملية، أو لمن يزور د. معن أول مرة ولم يراجع طبيب عيون آخر للمشكلة نفسها.', 'Direct booking is for people who already have a recommendation for eye surgery, or who are on a first visit with Dr. Maan and have not seen another eye doctor about the same problem.')}</p>
        <p>${tr('هذا يخص طريقة الحجز فقط، ولا يعني عدم حاجتك إلى الرعاية أو العلاج.', 'This is only about how to book. It says nothing about your need for care or treatment.')}</p>
        <p>${magrabi(true)}</p>`
    }),
    human: () => ({
      title: tr('تواصل مع فريق العيادة', 'Contact the clinic team'),
      body: `<p>${tr('لا بأس إن لم تكن متأكداً. يساعدك الفريق على اختيار طريقة الحجز.', 'It is fine not to be sure. The team can help you choose how to book.')}</p>
        ${contactChannels(lang, { whatsapp, ext: EXT })}
        <p>${magrabi(false)}</p>`
    }),
    urgent: () => ({
      title: tr('لا تنتظر موعداً عادياً', 'Do not wait for a routine appointment'),
      body: `<p class="bk-urgent">${RED_FLAGS.action[lang]}</p>`
    })
  };

  function render(focus) {
    let title = '';
    if (current) step.innerHTML = questionView();
    else {
      const route = routeBooking(answers);
      const r = RESULT[route]();
      title = r.title;
      step.innerHTML = `<div data-bk-result="${route}">
        <h4 class="bk-title" id="bk-title" tabindex="-1">${r.title}</h4>
        ${r.body}
        <div class="bk-nav">${back()}<button type="button" class="btn btn-quiet" data-bk="restart">${tr('ابدأ من جديد', 'Start again')}</button></div>
      </div>`;
    }
    live.textContent = title;
    if (!focus) return;
    const heading = step.querySelector('.bk-title');
    heading.focus({ preventScroll: true });
    const top = heading.getBoundingClientRect().top;
    if (top < 100 || top > window.innerHeight / 2) heading.scrollIntoView({ block: 'start' });
  }

  function reset(focus) {
    answers = {};
    current = QUESTIONS[0];
    render(focus);
  }

  root.addEventListener('click', (e) => {
    const button = e.target.closest('button[data-bk]');
    if (!button) return;
    const action = button.dataset.bk;
    if (action === 'restart') return reset(true);
    if (action === 'back') {
      // from a result: the last question answered; from a question: the one before it
      const asked = QUESTIONS.filter(q => answers[q] !== undefined);
      current = current ? QUESTIONS[QUESTIONS.indexOf(current) - 1] : asked[asked.length - 1];
    } else {
      // a changed answer drops the ones after it, so no stale answer can decide the route
      if (answers[current] !== button.dataset.value) QUESTIONS.slice(QUESTIONS.indexOf(current) + 1).forEach(q => delete answers[q]);
      answers[current] = button.dataset.value;
      current = nextQuestion(answers);
    }
    render(true);
  });
  // Leaving the page forgets everything, also when the browser keeps the page for the Back button.
  window.addEventListener('pagehide', function forget() {
    if (!root.isConnected) return window.removeEventListener('pagehide', forget);
    reset(false);
  });

  host.classList.add('is-enhanced'); // hides the no-JavaScript sentence (styles.css); the prerenderer removes the class
  host.appendChild(root);
  render(false);
}
