# 35 — Trello read-back (v3)

Read back on 2026-12-08, after the comments in doc 34. Methods used:
- the board's activity feed, the 20 most recent actions;
- `list_comments` on card #26;
- the full card list with `list_by_board` and filter `all`, read just before the comments.

## Result

- **13 new comments**, one on each of #1, #2, #4, #5, #6, #10, #18, #22, #24, #26, #29, #30 and #32. All 13 appear in the activity feed with their full text, dated 2026-12-08 between 14:54 and 15:05 UTC.
- **No other action** from this pass: no card closed, archived, moved or relabelled, no due date or tick changed. The feed shows only `commentCard` entries for 2026-12-08.
- **Earlier comments are intact.** The 2026-12-06 comments, for example on #2, #5, #10, #22, #26 and #27, are still in the feed unedited, so no historical comment was erased.
- **Board:** 32 cards, all in the list "software", none archived.
- **"Complete" flags,** unchanged by this pass. The full card list read before the comments gave:
  - set on #1, #6, #10, #11, #12, #14, #15, #16, #17, #18, #19, #20, #21, #23, #24, #25, #26, #27, #28 and #31;
  - not set on #2, #3, #4, #5, #7, #8, #9, #13, #22, #29, #30 and #32.
  - The flags on #1, #10, #18 and #26 are stale (doc 34). The owner can clear them by hand.

## One write needed a retry

The first comment on #10 hit Trello's rate limit (HTTP 429, "retry after 4 s"). It was sent again once and succeeded. It appears once in the feed.
