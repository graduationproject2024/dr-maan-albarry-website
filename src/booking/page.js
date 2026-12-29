// The static part of /booking/ (flag directBooking). It is prerendered and works without JavaScript, so it uses only
// the site's own classes (style.css). The questions mount later, from their own chunk (wizard.js).
// This module has no side effects: with the flag off the bundler drops it.
import { DOCTOR } from '../../doctor-data.js';
import { RED_FLAGS } from '../site/content.js';

const C = DOCTOR.contact;

/** The published ways to reach a person. `whatsapp` carries only the site's general message, never an answer. */
export function contactChannels(lang, { whatsapp, ext }) {
  const tr = (ar, en) => (lang === 'ar' ? ar : en);
  return `<p class="contact-numbers">
      <a href="tel:${C.clinicDirect.tel}" class="contact-number" data-cta="call">${tr('عيادة د. معن', 'Dr. Maan’s clinic')}: <bdi dir="ltr">${C.clinicDirect.display}</bdi></a>
      <a href="${whatsapp}" ${ext} class="contact-number" data-cta="whatsapp">${tr('واتساب العيادة', 'Clinic WhatsApp')}</a>
      <a href="tel:${C.callCenter.tel}" class="contact-number" data-cta="call">${tr('مركز اتصال مغربي', 'Magrabi contact center')}: <bdi dir="ltr">${C.callCenter.display}</bdi></a>
      <a href="tel:${C.callCenterShort.tel}" class="contact-number" data-cta="call"><bdi dir="ltr">${C.callCenterShort.display}</bdi></a>
    </p>`;
}

export function bookingPage({ lang, hero, icon, ext, whatsapp, urgentHref, updatesUrl }) {
  const tr = (ar, en) => (lang === 'ar' ? ar : en);
  const way = (num, title, body, cls = '') => `
          <li class="way ${cls}">
            <span class="way-num" aria-hidden="true">${num}</span>
            <div class="way-body">
              <h3>${title}</h3>
              ${body}
            </div>
          </li>`;
  return `
    ${hero({
      kicker: tr('حجز موعد', 'Booking'),
      title: tr('طريقتان لحجز موعدك', 'Two ways to book your visit'),
      lede: tr('احجز مع د. معن مباشرة، أو عبر مستشفيات مغربي.', 'Book directly with Dr. Maan, or through Magrabi Hospitals.'),
      after: `<p><a href="${urgentHref}" data-nav class="link-quiet link-alert">${icon('alert', 18)}<span>${RED_FLAGS.title[lang]}</span></a></p>`
    })}
    <section class="section bk-page" aria-labelledby="booking-choose">
      <div class="container">
        <h2 id="booking-choose">${tr('اختر طريقة الحجز', 'Choose how to book')}</h2>
        <div class="clinic-grid">
        <ol class="booking-ways">${way('01', tr('الحجز الخاص مع د. معن', 'Private booking with Dr. Maan'), `
              <p>${tr('طلب موعد مع د. معن مباشرة. تبدأ بأسئلة قصيرة لمعرفة طريقة الحجز المناسبة. الأماكن محدودة في كل يوم عيادة.', 'Request a visit with Dr. Maan directly. A few short questions come first, to find the right way to book. There are limited places each clinic day.')}</p>
              <div class="bk-host" data-booking-host>
                <p data-booking-nojs>${tr('تظهر الأسئلة هنا عند تفعيل JavaScript. إذا لم تظهر، فتواصل مع فريق العيادة أو احجز عبر مغربي.', 'The questions appear here when JavaScript is on. If they do not appear, contact the clinic team or book through Magrabi.')}</p>
              </div>`, 'way-featured')}${way('02', tr('الحجز عبر مغربي', 'Book through Magrabi'), `
              <p>${tr('البوابة الرسمية لمستشفيات مغربي. متاحة للجميع.', 'The official Magrabi Hospitals portal. Open to everyone.')}</p>
              <a href="${C.bookingUrl}" ${ext} class="btn btn-primary" id="booking-magrabi" data-cta="book"><span class="btn-label">${tr('الحجز عبر بوابة مغربي', 'Book on the Magrabi portal')}</span>${icon('external', 18)}<span class="sr-only">${tr(' (يفتح في نافذة جديدة)', ' (opens in a new tab)')}</span></a>`)}${way('03', tr('تواصل مع فريق العيادة', 'Contact the clinic team'), `
              ${contactChannels(lang, { whatsapp, ext })}`)}
        </ol>
        <div class="clinic-side">
          <aside class="red-flags" id="booking-urgent" aria-labelledby="booking-urgent-title">
            <h2 id="booking-urgent-title">${icon('alert', 20)}<span>${RED_FLAGS.title[lang]}</span></h2>
            <ul>${RED_FLAGS.items[lang].map(t => `<li>${t}</li>`).join('')}</ul>
            <p>${RED_FLAGS.action[lang]}</p>
          </aside>${updatesUrl ? `
          <p><a href="${updatesUrl}" ${ext} class="text-link" id="booking-updates">${tr('تحديثات العيادة — اختيارية ومنفصلة عن الحجز', 'Clinic updates — optional, separate from booking')}${icon('external', 14)}</a></p>` : ''}
        </div>
        </div>
      </div>
    </section>`;
}
