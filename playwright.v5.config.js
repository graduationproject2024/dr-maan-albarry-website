import { defineConfig } from '@playwright/test';
import base from './playwright.config.js';

// The site with EVERY feature flag on, built into its own folder and served on its own ports. The normal suite
// (playwright.config.js, tests/) keeps testing the committed flags. Service addresses are reserved test names.
const port = Number(process.env.PW_V5_PORT || 4771);
const BUILD = {
  SITE_FLAGS: 'chat,directBooking,clinicUpdates,newPhotos',
  SITE_BOOKING_URL: 'https://booking.test.invalid',
  SITE_UPDATES_URL: 'https://updates.test.invalid',
  OUT_DIR: 'dist-v5',
  MEDIA_SOURCE: 'fixtures', // drawn test photos in tests/fixtures/media (never the real ones)
  CSIM_HARNESS: '1',
  // The owner has not decided the privacy facts of booking and updates; a test build may leave those two texts out.
  ALLOW_MISSING_PRIVACY_FACTS: '1',
  // The Lens Lab text changed after its review record, which stays lapsed until the owner renews it. A test build
  // prints it and goes on; a deployment cannot (scripts/assistant/library.mjs).
  ALLOW_LAPSED_REVIEW: '1',
  PRERENDER_PORT: String(process.env.PW_V5_PRERENDER_PORT || 4776)
};
// Also for the spec files, so that what they import (the page list, for one) matches the built site.
Object.assign(process.env, BUILD);
const ci = !!process.env.CI;

export default defineConfig({
  testDir: './tests-v5',
  testMatch: /.*\.spec\.js/,
  timeout: base.timeout,
  fullyParallel: true,
  forbidOnly: ci,
  retries: base.retries,
  workers: base.workers,
  outputDir: 'test-results-v5', // the gate's results in test-results/ stay
  reporter: ci ? [['list'], ['github']] : [['list']],
  use: { ...base.use, baseURL: `http://localhost:${port}/` },
  webServer: {
    ...base.webServer,
    command: `npm run build && npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/`,
    env: BUILD,
    reuseExistingServer: !!process.env.PW_REUSE
  }
});
