# Owner approval package

Purpose: the questions only the owner can answer, with what happens on each answer.
Status: Question 13 is answered (merge once all checks are green, 2026-12-26). All others Open.

Answer by number. Nothing in this list is assumed.

| # | Question | Options | What happens |
|---|---|---|---|
| 1 | photo-16 and photo-17: will you supply bilingual captions and alt text, and keep written patient consent? | A. Yes, supply both. B. Supply captions only. C. Keep them private | A: they can be published after a check. B: they stay private (consent not on file). C: no change |
| 2 | V01 thumbnail: written patient consent is not on file. Will you obtain it and give us a reference? | A. Yes, reference given. B. Not now. C. Remove the thumbnail | A: the record gets a `documentReference`. B: it stays shown on the owner's chat statement, flagged Open. C: narrow its scope and the plate returns |
| 3 | Research R10, R11, R16: can you send the publication details? | A. Send details. B. Not available | A: records verified and linked after a check. B: they stay pending, no link |
| 4 | R14: is it the same paper as R08? | A. Yes. B. No, here are the details. C. I do not know | A: R14 is merged or removed. B: verified after a check. C: stays pending |
| 5 | R01, R02, R05: is the printed author name yours? | A. Yes for each. B. No for some. C. I do not know | A: name notes closed. B: record removed. C: stays as is |
| 6 | Candidate DOI 10.24911/ijmdc.51-1613759319: is this your paper? | A. Yes. B. No | A: added after a check. B: not added |
| 7 | Privacy page: no page exists, so the footer has no privacy link. Do you want one? | A. Yes, text will be supplied. B. No | A: page and link added in a later change. B: no change |
| 8 | Domain drmaanalbarry.com does not resolve. Authorize a purchase and DNS setup? | A. Yes. B. No, not now | A: setup is a separate task. B: the site stays on the GitHub Pages address. No purchase is made without your authorization |
| 9 | Deferred scope: reservation API and chatbot. Build either? | A. Yes, with a written scope. B. No | A: a separate plan is made. B: nothing is built |
| 10 | Multifocal in the Lens Lab row and Toric switch design (V4 choices). Accept until the physician answers? | A. Accept. B. Revert before release | A: ships pending physician review. B: the Lens Lab V4 change is reverted on its own |
| 11 | Lens Lab short-phone limits (L-1, L-2 in [FINAL_BUG_REGISTER.md](FINAL_BUG_REGISTER.md)): accept for this release? L-1 is new: on a short phone held sideways, lighting and the buttons now need one scroll. The live site does not need it. | A. Accept. B. Fix before the merge. C. Fix in the next release | B delays the release. B and C need a more compact control row on sideways phones |
| 12 | Real-device tests: who runs them and when? | A. Before merge. B. After merge | A delays the merge. B means the site ships without them. Both are your call |
| 13 | Merge `release/v4-final` to `main`? | A. Yes, after the final gate and GPU run are green. B. Wait | A: deploy follows. Answered 2026-12-26: A, once all checks are green |

Related: [FINAL_RELEASE_HANDOVER.md](FINAL_RELEASE_HANDOVER.md), [ASSET_AND_CONSENT_REGISTER.md](ASSET_AND_CONSENT_REGISTER.md), [RESEARCH_CITATION_REGISTER.md](RESEARCH_CITATION_REGISTER.md).
