// Records a story at 60 fps, frame by frame on a virtual clock (vclock.js). See ../references/recording.md.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
const [base, data, out, perPage = '3200', from = '1', to = '99', limit = '0', scale = '2', lead = '0'] = process.argv.slice(2);
// lead=1: start one page early and step it without capturing, so the first captured page slides in like it does in one take
const FPS = 60, dt = 1000 / FPS;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: +scale });
const pg = await ctx.newPage();
pg.on('pageerror', e => console.log('PAGE ERROR', e.message));
await pg.addInitScript({ path: new URL('./vclock.js', import.meta.url).pathname });
const first = +from - (+lead ? 1 : 0);
await pg.goto(`${base}?data=${data}&page=${first}`);
for (let i = 0; i < 600; i++) { await pg.evaluate(() => window.__vt(50, false)); if (await pg.evaluate(() => !!(window.__gw && window.__gw.ready))) break; }
await pg.evaluate(() => document.fonts.ready);
await pg.evaluate(() => { const h = document.querySelector('.w26-swipehint'); if (h) h.remove(); });
const n = await pg.evaluate(() => window.__gw.pager.pages.length);
const last = Math.min(+to, n + 1);
const cdp = await ctx.newCDPSession(pg);
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
  '-vf', 'scale=860:1800:flags=lanczos', '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '18', '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
const step = () => pg.evaluate(dt => {
  for (const a of document.getAnimations()) {
    if (a.playState === 'running' || !a.__ctl) { a.pause(); a.__ctl = 1; a.currentTime = 0; }
    else a.currentTime = (a.currentTime || 0) + dt;
  }
}, dt);
let frames = 0; const t0 = Date.now(), per = Math.round(+perPage / dt), max = +limit || Infinity;
outer: for (let p = first; p < last; p++) {
  if (p > first) await pg.evaluate(() => window.__gw.pager.next());
  const long = await pg.evaluate(p => !!window.__gw.pager.pages[p - 1].querySelector('[data-preset="minutes"]'), p);   // the 6 s four-stage count needs its full run
  const base = long ? Math.round(7000 / dt) : per;
  const count = p === 1 ? base + 30 : p === n ? base + 90 : base;
  for (let f = 0; f < count; f++) {
    await pg.evaluate(dt => window.__vt(dt, true), dt);
    if (p < +from) continue;
    const { data: b64 } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true });
    const buf = Buffer.from(b64, 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (++frames >= max) { console.log(`${frames} frames ${((Date.now() - t0) / frames).toFixed(0)}ms/frame`); break outer; }
  }
  console.log(`page ${p}/${n} frames ${frames} ${((Date.now() - t0) / frames).toFixed(0)}ms/frame`);
}
ff.stdin.end(); await new Promise(r => ff.on('close', r));
await browser.close(); console.log('done', frames, 'frames');
