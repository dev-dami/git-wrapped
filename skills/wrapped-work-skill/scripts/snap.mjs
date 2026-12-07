// One frozen frame per page at a fixed virtual time, for pixel-exact before/after comparison.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const [base, query, out, from = '1', to = '19', at = '4500'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 1 });
for (let p = +from; p <= +to; p++) {
  const pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('PAGE ERROR', p, e.message));
  await pg.addInitScript({ path: new URL('./vclock.js', import.meta.url).pathname });
  await pg.goto(`${base}?${query}&page=${p}&still=1`);
  let ok = false;
  for (let i = 0; i < 400 && !ok; i++) { await pg.evaluate(() => window.__vt(50, false)); ok = await pg.evaluate(() => !!(window.__gw && window.__gw.ready)); }
  if (!ok) { console.log('NOT READY', p); await pg.close(); continue; }
  await pg.evaluate(() => document.fonts.ready);
  const n = await pg.evaluate(() => document.querySelectorAll('#pager > .w26-story').length);
  if (!n) { console.log('NO PAGE', p); await pg.close(); break; }
  for (let f = 0; f < Math.round(+at / (1000 / 60)); f++) await pg.evaluate(dt => window.__vt(dt, true), 1000 / 60);
  await pg.screenshot({ path: `${out}/p${String(p).padStart(2, '0')}.png`, timeout: 180000 });
  await pg.close();
}
await browser.close(); console.log('snap done');
