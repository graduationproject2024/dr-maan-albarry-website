// Text that only a feature's own code or content contains. While a flag is off in feature-flags.js, no file in the
// build may carry one of its markers, in its name or its content (tests/flags-off.spec.js). Each feature adds its own.
// Never import this file from the site: the markers would then be in the bundle.
export const FLAG_MARKERS = Object.freeze({
  // 'asst-' is in every class and id of the button, window and styles; 'refuse-medical' is a class of the model, so it
  // marks the worker file, which has no interface text. tests-v5/assistant.spec.js checks each chunk carries one.
  chat: ['مساعد الموقع', 'Website assistant', 'data-assistant', 'src/assistant', 'asst-', 'refuse-medical', 'I am not the doctor', 'privacy-assistant'],
  directBooking: ['booking.test.invalid', 'data-booking-wizard', 'privacy-booking', 'data-booking-host', 'clinic-direct-cta', 'الحجز الخاص مع د. معن', 'Private booking with Dr. Maan', 'booking-urgent', 'الحجز المباشر مع د. معن خدمة منفصلة', 'Direct booking and clinic updates are separate services'],
  clinicUpdates: ['updates.test.invalid', 'privacy-updates', 'خدمتا الحجز المباشر وتحديثات العيادة'],
  newPhotos: ['photo-16', 'photo-17']
});
