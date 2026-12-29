# Rollback, V5

Nothing of V5 is deployed today, so there is nothing to roll back yet. A merge to `main` deploys, so every rollback on
the public site needs a merge and the owner's yes.

| Feature | How to roll back |
| --- | --- |
| Whole public release | Revert the merge commit on `main`. This restores e0871a2 behaviour |
| Any flag (`chat`, `directBooking`, `clinicUpdates`, `newPhotos`) | One commit that turns it off (`feature-flags.js` and `tests/released-flags.js`), merge |
| Footer, gallery, Lens Lab toolbar, privacy pages (not flagged) | No switch. Revert the merge commit |
| Photos 16 and 17 | Set the entry to `withdrawn`, merge, deploy. Follow the full order in [taking a photo down](PHOTO_PUBLICATION.md#taking-a-photo-down) |
| Direct booking, service side | Pause web bookings with the dashboard switch, or `INTAKE_ENABLED=false`. With `directBooking` off the public site falls back to Magrabi |
| Clinic updates | `UPDATES_INTAKE_OPEN=false` (unsubscribe stays on); turn the site flag off if it was on |
| Assistant | Off already. The deployment guard refuses it until the owner's written decision is recorded |

Private service runbook: `docs/INCIDENT_AND_ROLLBACK.md` in the private repository. It has not been rehearsed on a server. It was written
before the dashboard pause existed: the pause switch exists (dashboard, or `INTAKE_ENABLED=false`).

Never re-run an old deployment run: it rebuilds the old commit.
