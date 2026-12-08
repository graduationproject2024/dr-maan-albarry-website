# 11 — Portrait selection

**Current hero portrait:** `public/images/dr-maan-portrait-hero.webp`, 374 × 450 px. A studio portrait on a plain grey background, arms crossed, red shemagh. Strong composition and a clear professional look, but low resolution: it looks soft on large and high-density screens.

**Candidates from all 59 photos** (none of them is a studio portrait; all are event or phone photos):

| Rank | Photo | Usable crop without enlarging | Face width | Notes |
|---|---|---|---|---|
| 1 | 20 (853 × 1280) | 5:6 crop 853 × 1024 → 480 and 800 px widths | ~170 px | sharp, calm, frontal face; seated in the audience, looking to the side; purple stage light; other attendees and a conference badge in view |
| 2 | U34 (1080 × 720) | 4:5 crop 480 × 600 without logos → 480 px only | ~220 px | very sharp close-up, but speaking into a microphone from a low angle |
| 3 | U35 | 480 × 600 | ~165 px | same sequence as U34 |
| — | U01, podium shots (9, U19, U38, U10) | — | 70–100 px | face too small, or looking down |

**Assessment.** Candidate 1 has about twice the pixels of the current portrait, so it would look sharper. But it is a candid audience shot: side gaze, coloured stage light, other people behind him. For a doctor-first hero, the current studio portrait is the more credible image even though it is soft. The brief says not to replace a credible photograph with a less credible one just to tick a box.

**Status: PENDING OWNER DECISION.** Options:
1. Keep the current portrait (no change).
2. Use the photo 20 crop (`scripts/build-portrait.py` with the 5:6 crop; nothing generated, nothing retouched).
3. Best option: the owner sends the original high-resolution file of the current studio portrait, or a new studio photo. The script then builds sharp 480, 800 and 1200 px versions with no other change.

Crop previews are in the private intake folder (not in Git).
