# Design rules

The look comes from the Wrapped '26 Study system in `web/w26/`: tokens, components and motion presets. These rules are what keep a composed story feeling like one piece. They come from judge rounds on Git Wrapped.

## Structure
- **Chapters:** each has one key colour, set by `theme`. Change colour only between chapters, never within one.
- **Pacing:** a chapter runs 3–6 pages. Open it with a statement, count or intro, and put lists and cards in the middle.
- **One idea per page:** one number or one list. If a page needs two numbers, the second goes in the caption.
- **Art:** alternate `glows` with a field (`rings`, `blobs`, `fan`) so neighbouring pages don't look alike. Save `portal` for `reveal` and `arcs` for `outro`.

## Copy
- **Voice:** second person, present-day warm, no hype words. Example: "You touched **4,218 files** this year".
- **Bold:** use it for the number and the one word that matters, nothing else.
- **Line breaks:** break titles by hand with `\n` at the phrase boundary. Titles get 3 lines at most, captions 2. A line holds about 16 characters in `intro`/`outro` titles, 22 in other titles and 40 in captions. Longer lines wrap on their own and break the count.
- **Asides:** one gentle joke per page at most ("We won't mention the **wip**s."). It should be true of the data, or left out.
- **Counts:** they land on the real number. Never round a headline number into a different claim.

## Things that broke before (check each)
- **Fixed-size text:** labels and numbers have fixed sizes, so long names, huge numbers and long PR titles overflow. Shorten them in the spec, or use the block's long variant (`diff` switches itself when the digits pass 9).
- **Edge labels:** a peak late in the year puts the skyline tag at the right edge. It flips left by itself; check it on real data.
- **Sleeve art:** if one month dominates, the sleeve art flattens. `months` are square-rooted with a floor, but pass real monthly values, not totals.
- **Dull words:** words like "only", "no" and "all" make dull word pages. Stoplist them before choosing `chips`.
- **Impossible counts:** if a total is smaller than its subset (merged PRs > opened), show the larger number as the total.
- **Contrast:** text on busy art needs `gw-scrim` (built into most blocks) or `bright: true` on a `count`.

## Motion
- **Page push:** 380 ms. The outgoing page resets 450 ms after a change, so it stays intact while it slides away.
- **Reveal delays:** use the block defaults. Captions come in last, at about 1.2–3.4 s.
- **Live pacing:** the `timer` sets it. Recordings set their own, at about 3.6 s per page and 7 s for `praise` counts.
