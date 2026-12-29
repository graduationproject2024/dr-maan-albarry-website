// The flags this release ships with. A pull request that turns a flag on (or off) changes feature-flags.js AND this file:
// two deliberate edits in one reviewed change, so a flag cannot go on by accident. tests/flags-off.spec.js compares them.
// Turning a flag on also has its own build checks: the assistant needs a passing proof record, booking and updates need
// their service address and privacy facts, a photo needs a released entry with hashes.
export const RELEASED = Object.freeze({ chat: false, directBooking: false, clinicUpdates: false, newPhotos: false });
