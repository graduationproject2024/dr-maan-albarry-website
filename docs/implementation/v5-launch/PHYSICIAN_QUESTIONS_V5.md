# Physician questions, V5

For Dr. Maan. Nothing here is approved. Answer each as OK, change (how), or remove.

| # | Question | Where the text lives | Status |
| --- | --- | --- | --- |
| P1 | Lens Lab: is the new sentence explaining why Multifocal is not in the comparison acceptable, Arabic and English? | `multifocalNote` in [content.js](../../../src/lens-lab/content.js); [Lens Lab V5](LENS_LAB_V5.md) | Open |
| P2 | Open question V4-1: should the written comparison show Multifocal? What content and supporting data? | [content.js](../../../src/lens-lab/content.js); [review package](../final-release/PHYSICIAN_REVIEW_PACKAGE.md) | Open |
| P3 | Intermediate "level 2" wording against the model. Is level 2 right? | [content.js](../../../src/lens-lab/content.js); model values in [Lens Lab V5](LENS_LAB_V5.md) | Open |
| P4 | R08 topic says "new genetic variants"; the paper reports chromosomal regions | [research.js](../../../src/professional/research.js) | Open |
| P5 | R14 topic says "sequencing"; the method is SNP genotyping | [research.js](../../../src/professional/research.js) | Open |
| P6 | R14 and R08 are probably the same study (not confirmed). Are they? | [research.js](../../../src/professional/research.js) | Open |
| P7 | R10, R11, R14, R16 were not found in indexes. Can you supply the publication details? | [research.js](../../../src/professional/research.js) | Open |
| P8 | Booking: the urgent question, which also asks about "a problem after an eye operation" | [wizard.js](../../../src/booking/wizard.js) (flag off) | Open |
| P9 | Booking: the two eligible statements | Private service repository, `src/http/text.ar.ts` and `text.en.ts` | Open |
| P10 | Booking: the post-operative line | Same private files | Open |
| P11 | Assistant, only if it is ever released: urgent and refusal rules and every reply text | `src/assistant/` (`urgent.js`, `refuse.js`, `replies.js`), `content/assistant/library.js`; [assistant](ASSISTANT.md) | Open |
| P12 | Assistant: the new neutral line shown under the urgent advice. AR: "لست متأكداً أني فهمت سؤالك، لذلك أعرض لك هذا أولاً." EN: "I am not sure I understood your question, so this is shown first." | `src/assistant/replies.js`; [assistant](ASSISTANT.md) | Open |

A formal approval is recorded as in [review records](REVIEW_RECORDS.md). The actual review date is asked of the owner in
[owner decisions](OWNER_DECISIONS_V5.md).
