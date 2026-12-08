---
name: wrapped-work-skill
description: Wrapped-style year-in-review stories for any kind of work, composed from page blocks on the Wrapped '26 Study design system. Use when someone wants a Wrapped, recap or year-in-review of work data (commits, tickets, docs, meetings, sales, agent sessions), when adding a new page block to the story engine, or when recording a story as a smooth 60 fps video to post.
---

# Wrapped work stories

The engine is `web/story.js` in this repo. It plays a **spec**, a JSON list of pages where each page is one block. Git Wrapped (`web/git.js`) is just one adapter that turns collected data into a spec. Any other work follows the same path: data, then spec, then story.

## Make a story

1. **Write the message and the chapters.** Write one line that says what the year was. Then plan 3–5 chapters with one key colour each. Lime opens with how much, lilac covers how you work, coral covers what you made, and an extra chapter (who helped) goes back to lilac. Lime closes with `share` and `outro`. Done when every planned page fits a chapter and none is left over.
2. **Gather the numbers.** Every page needs one real number or list at its centre. Read the source (an API, an export or local logs) into plain values. Mark invented demo data as demo, and keep personal data out of anything you share. Done when each planned page has its value, with the source written next to it.
3. **Compose the spec.** Pick blocks from the file `references/blocks.md` and copy their props. Start from `examples/work-year.json` for non-code work, or from `web/git.js` for code. Done when the spec has an `intro` first, a `share` and an `outro` last, and no page without a value.
4. **Write the copy.** Follow the voice rules in the file `references/design.md`: second person, short lines with `\n` breaks, the number in **bold**, and one warm aside per page at most. Done when every title fits in 3 lines and every caption in 2.
5. **Play it.** Run `bun src/cli.ts --spec path/to/spec.json`, or serve `web/` and open `index.html?spec=path`. To check one page, open `?spec=…&page=N&still=1`. Done when every page renders with no console errors and nothing is clipped or overlapping at 402×874.
6. **Judge it.** Take screenshots and have them scored by a different model before anyone sees them. Fix everything it flags that is real. Done when the judge has no must-fix items left.
7. **Record it, if it's going out as video.** Follow the file `references/recording.md`. Live screen capture on a machine without a GPU drops to about 2 fps, so render frame by frame. Done when the frame-diff check shows no stalls, no hard cuts and no counter overshoot.

## Add a block

Use a new block only when no existing block can carry the number. Register it in `web/story.js` with `block(name, defaults, body)`. Reuse the bundle's classes (`w26-*`) and keep any new CSS in `web/git.css` under a `gw-` prefix. Add it to the file `references/blocks.md` in the same change. Done when the block plays inside a spec, survives `&still=1`, and its entry lists every prop.

## Gotchas

- **Count pages:** the `praise` count runs a 6 s four-stage climb with tier labels. Give its page at least 7 s, both when recording and in the live timer.
- **Number scale:** `count` takes a whole number. Scale big values yourself (13,258,225,732 tokens becomes `13` with the unit "billion tokens").
- **Long names:** names over 11 characters in a `rank` list shrink. Above about 18 they still truncate, so shorten them in the spec.
- **Year and dates:** the `skyline` reads `days` as `{ "YYYY-MM-DD": n }` for one `year`. Without `days` it draws a seeded year that agrees with `streak` and `peak`.
- **Design system:** `web/w26/` is a vendored copy of the Wrapped '26 Study design system. Change it only to fix a bug in it, and say so in the commit.
