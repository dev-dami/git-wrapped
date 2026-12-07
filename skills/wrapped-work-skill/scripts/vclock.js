/* Virtual clock for frame-exact capture: page time only moves when the recorder calls window.__vt(ms, stepAnimations).
   Fakes performance.now, Date, timers and requestAnimationFrame; seeds Math.random; pauses and steps Web Animations. */
(() => {
  let now = 0, id = 1; const start = 1796558400000, RD = Date, timers = new Map(), rafs = new Map();
  performance.now = () => now;
  let seed = 0x9e3779b9; Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };   // seeded: grain and seeded art repeat run to run
  class FD extends RD { constructor(...a) { a.length ? super(...a) : super(start + now); } static now() { return start + now; } }
  window.Date = FD;
  window.setTimeout = (fn, ms = 0, ...args) => { const i = id++; timers.set(i, { fn, at: now + Math.max(0, +ms || 0), args }); return i; };
  window.setInterval = (fn, ms = 0, ...args) => { const i = id++, iv = Math.max(1, +ms || 0); timers.set(i, { fn, at: now + iv, args, iv }); return i; };
  window.clearTimeout = window.clearInterval = i => { timers.delete(i); };
  window.requestAnimationFrame = fn => { const i = id++; rafs.set(i, fn); return i; };
  window.cancelAnimationFrame = i => { rafs.delete(i); };
  const run = f => { try { f(); } catch (e) { console.error(e); } };
  window.__vt = (dt, anims) => {
    const target = now + dt;
    for (let guard = 0; guard < 10000; guard++) {
      let best = null, bi = 0;
      for (const [i, t] of timers) if (t.at <= target && (!best || t.at < best.at)) { best = t; bi = i; }
      if (!best) break;
      now = Math.max(now, best.at);
      if (best.iv) best.at += best.iv; else timers.delete(bi);
      run(() => typeof best.fn === 'function' ? best.fn(...best.args) : (0, eval)(best.fn));
    }
    now = target;
    const cbs = [...rafs.values()]; rafs.clear(); for (const f of cbs) run(() => f(now));
    if (anims) for (const a of document.getAnimations()) {
      if (a.playState === 'running' || !a.__ctl) { a.pause(); a.__ctl = 1; a.currentTime = dt; }   // born during this frame: a real browser paints it ~1 frame in
      else a.currentTime = (a.currentTime || 0) + dt;
    }
  };
})();
