# Accessibility

- axe-core (WCAG A/AA) runs on every page (36 since 2026-11-30, `site-routes.js`) × 2 themes and on the simulators: 0 violations (journeys/axe.spec.js, surgical-sim axe, light-journey axe EN/AR light/dark).
- Fixed this pass: focus hidden under the booking bar in fade-in blocks (WCAG 2.4.11); Before/After single announcement; reduced motion respected in Light Journey (no autoplay, no attribute writes), Lens Lab cross-fade, cataract compare.
- Keyboard: data-act buttons are real `<button>`s; journeys persona E (keyboard + reduced motion) green.
- Not done: screen-reader session with NVDA/VoiceOver on real devices.
