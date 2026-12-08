# Recording a story as 60 fps video

Live screen capture of the story stutters on any machine without a GPU, because SwiftShader draws a frame in about 0.3–1.5 s. So render frame by frame instead.

- `scripts/vclock.js` replaces page time with a virtual clock: `performance.now`, `Date`, timers, `requestAnimationFrame`, a seeded `Math.random`, and paused Web Animations.
- `scripts/record.mjs` advances the clock exactly 1/60 s, takes one screenshot, and pipes the frames to ffmpeg.

## Run

Requires Node with Playwright (`npm i playwright && npx playwright install chromium`) and ffmpeg.

```bash
# serve the story (bun src/cli.ts --spec story.json --no-open --port 8777, or any static server on web/)
node scripts/record.mjs http://127.0.0.1:8777/ me.json out.mp4 3600
```

**Arguments:** `base data out perPageMs [from to limit scale lead]`.
- Pages are 1-based. `to` is exclusive.
- `praise` count pages get 7 s automatically.
- 860×1800 output at `scale` 2.

## Parallel workers

Each frame costs about 0.3 s, so split the pages across workers, one per core:

```bash
node scripts/record.mjs URL me.json part1.mp4 3600 1 8
node scripts/record.mjs URL me.json part2.mp4 3600 8 14 0 2 1   # lead=1: plays page 7 unseen so page 8 slides in
node scripts/record.mjs URL me.json part3.mp4 3600 14 99 0 2 1
ffmpeg -i part1.mp4 -i part2.mp4 -i part3.mp4 -filter_complex "concat=n=3:v=1:a=0" -c:v libx264 -crf 17 -r 60 -movflags +faststart story.mp4
```

## Check before sharing

Frame-to-frame difference shows the problems a viewer would see:

```bash
ffmpeg -i story.mp4 -vf "scale=215:450,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=diff.txt" -f null -
```

| Pattern | Meaning |
|---|---|
| A slide that decays smoothly (40, 35, 30 … 5) | good |
| A spike after zeros, at a seam | a hard cut; re-render that part with `lead` |
| Equal values twice, then a jump | a held frame |
| A spike every 5th frame | the 12 fps film grain; intentional |
| A spike every 2nd frame on art pages | the 30 fps background field; intentional |

Before posting, also check that counters land on the real number. Sample the last frames of each count page.
