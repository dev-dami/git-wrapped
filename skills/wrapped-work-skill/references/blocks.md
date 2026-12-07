# Blocks

Every page is `{ "type": <block>, "theme": "lime" | "lilac" | "coral", ...props }`.

**Text props** accept `**bold**`, `` `code` `` and `\n` for a line break. Everything else is escaped, so pass plain text.

**Numbers** passed as numbers are printed with thousands separators. A string ending in `%` in a card stat prints with a small `%`.

## Frame props (any block)

| Prop | Meaning | Default |
|---|---|---|
| `theme` | the chapter's key colour | `lime` |
| `art` | `glows`, `rings`, `blobs`, `fan`, `portal` or `arcs` | per block, below |
| `timer` | auto-advance after this many ms; `false` to wait for a tap | per block |
| `share` | text on the share pill; `false` hides it | `Share this story` |
| `badge` | corner badge as `"TOP\|5"` | `TOP\|<items>` on `rank` and `covers` |
| `next` | `false` hides the next arrow | shown |

## The blocks

| Block | Default art, timer | Props | Use it for |
|---|---|---|---|
| `intro` | glows, 2600 | `title`, `body`, `graph` (false hides the commit-graph drawing and switches the art to `rings`) | the opening greeting |
| `count` | rings | `value`, `unit`, `caption`, plus either `praise` (exactly 4 tier labels; runs the 6 s climb) or `label` (a plain label over a short count). `bright: true` makes the caption white on busy art. | one big number |
| `show` | glows, 3600 | `eyebrow`, `date`, `time` (rolls in), `command`, `kind`, `id`, `tag`, `message`, `more`, `caption` | the first item of the year, shown as a terminal record |
| `skyline` | glows, 4200 | `eyebrow`, `title`, `year`, `days` (`{"YYYY-MM-DD": n}`; leave it out and a seeded year matching `peak` and `streak` is drawn, so say it's illustrative), `peak` `{date, value, unit}`, `streak` `{from, to}` (dates as "Mon D"), `seed`, `caption` | every day of the year as 3D bars |
| `statement` | fan, 2400 | `title`, `body` | a breather line between chapters |
| `rank` | glows, 3600 | `title`, `items` `[{name, hint}]`, where the hint shows on the first item only | a top-5 list |
| `dial` | rings | `label`, `hours` (24 counts, any scale; only their shape matters), `peak` (0–23), `caption` | when in the day the work happened |
| `reveal` | portal, 3800 | `eyebrow`, `name` (the last word drops to its own line), `line` | a persona or type |
| `diff` | blobs, 3400 | `title`, `added`, `removed`, `labels` `[a, b]`, `head` `[left, right]`, `seed`, `caption` | two opposing totals as a diff card |
| `covers` | glows, 4000 | `title`, `items` `[{name, sub, value, months[12]}]`, `caption` | top 5 projects, each with generated sleeve art |
| `card` | glows, 4200 | `eyebrow`, `name`, `cover` (a sleeve, below), `lockup` `[year, word]` (shrinks past 12 characters), `role`, `score`, `front` and `back` (`[[label, value]]`), `hint` | a flippable trading card for the top item |
| `log` | rings, 3800 | `title`, `command`, `lines` (scrolled; the `highlight` word is lit), `ids` (`false` drops the commit-style hashes for non-code lines), `chips` `[{word, n}]`, `seed`, `caption` | most-used words |
| `list` | glows, 4200 | `eyebrow`, `value`, `head`, `items` `[{title, meta, plus, minus}]` (up to 4; `plus` and `minus` add a green and red `+N −N` badge, so leave them out when there's no pair), `icon` (`merge`, `doc`, `check`, `star`, `dot`, or `false`; default `merge`), `stats` `[{value, label}]` (2–3), `caption` | a count with recent items |
| `bars` | glows, 4200 | `eyebrow`, `title`, `head`, `rows` `[{name, value, detail}]`, `foot` `[{value, label}]`, `caption` | a split across a few groups |
| `share` | glows, no timer | `cover`, `cols` `[{title, items}]`, `stats` `[{label, value}]` (2), `foot`, `field` (sleeve art) | the closing share card |
| `outro` | arcs, no next | `title`, `body`, `replay` (button text; `false` hides it) | the last page |

## Sleeve

`covers` items, `card.cover` and `share.cover` are sleeves: `{ name, sub, value, months }`. `sub` is the small label, `value` the total, and `months` 12 numbers that shape the generated art. Without `months` the art is seeded from the name.

## Spec

```json
{ "title": "Work Wrapped 2026: Rae", "mark": "work", "pages": [ … ] }
```

`mark` sets the icon in the top bar and on the share card: `"git"` (a commit node) or `"work"` (a check). Add more to `WrappedStory.marks`. Without one, the top bar shows an empty disc. `title` becomes the document title.
