/* Wrapped story engine: plays a story spec on the Wrapped '26 Study bundle (w26/).
   A spec is { title, mark, pages: [{ type, theme, ...props }] }; each page is one block from WrappedStory.blocks.
   Text props take **bold**, `code` and \n line breaks; everything else is escaped.
   Loads ?spec= or ?data= (default demo.json). JSON with `pages` plays as is; any other JSON goes through
   WrappedStory.adapter first (git.js registers one). ?page=N opens on page N; &still=1 keeps only that page. */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var pagerEl = document.getElementById('pager'), fitEl = document.getElementById('fit');

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<b class="gw-code">$1</b>').replace(/\n/g, '<br>'); }
  function n(v) { return typeof v === 'number' ? Math.round(v).toLocaleString('en-US') : fmt(v); }
  function val(v) { return typeof v === 'string' && /%$/.test(v) ? fmt(v.slice(0, -1)) + '<small>%</small>' : n(v); }
  function hash(s) { var x = 2166136261; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  function attr(k, v) { return v == null || v === false ? '' : ' ' + k + (v === true ? '' : '="' + esc(v) + '"'); }

  /* fit the 402 x 874 frame to the window; never reflow */
  function fit() {
    if (!fitEl) return;
    var s = Math.min(innerWidth / 402, innerHeight / 874);
    if (innerWidth > 520) s = Math.min(s * 0.94, 1.25);
    fitEl.style.transform = 'translate(-50%, -50%) scale(' + s.toFixed(4) + ')';
  }
  addEventListener('resize', fit); fit();

  var MARKS = {
    git: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 1.5V8M12 16v6.5"/></svg>',
    work: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l4.6 4.6L19.5 6.7"/></svg>'
  };
  var PLAY = '<svg class="w26-ranklist__icon" viewBox="0 0 15 17.3" aria-hidden="true"><path d="M0 0l15 8.65L0 17.3z"/></svg>';

  /* a sleeve: ramp gradient art seeded by name and shaped by 12 monthly values, the name set large */
  function cover(c, cls, extra, bare) {
    var len = String(c.name).length, fs = Math.max(14, Math.min(34, Math.floor(150 / Math.max(4, len)))) + 'cqw';
    var data = esc(JSON.stringify({ name: c.name, commits: c.value, months: c.months || null }));
    return '<div class="gw-cover ' + (cls || '') + '" style="--fs:' + fs + '"' + (extra || '') + '><canvas class="gw-cover__art" data-repo="' + data + '" aria-hidden="true"></canvas>' +
      (bare ? '' : '<small>' + esc(c.sub || '') + '</small><b>' + esc(c.name) + '</b>') + '</div>';
  }

  /* the skyline's days: a { 'YYYY-MM-DD': value } map, or a seeded year that agrees with the streak and peak beside it */
  function calendar(p) {
    var cal = p.days || {}, keys = Object.keys(cal), y = p.year, out = [];
    var start = new Date(Date.UTC(y, 0, 1)), daysIn = (y % 4 === 0 && (y % 100 || y % 400 === 0)) ? 366 : 365;
    var seed = hash(String(p.seed || '') + y);
    function rnd() { seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0; seed = Math.imul(seed ^ (seed >>> 13), 3266489909) >>> 0; return ((seed ^= seed >>> 16) >>> 0) / 4294967296; }
    for (var d = 0; d < daysIn; d++) {
      var dt = new Date(start.getTime() + d * 864e5), iso = dt.toISOString().slice(0, 10), v;
      if (keys.length) v = cal[iso] || 0;
      else { var dow = dt.getUTCDay(), busy = 0.45 + 0.4 * Math.sin(d / 40) + (dow === 0 || dow === 6 ? -0.25 : 0.1); v = rnd() < busy ? Math.round(rnd() * rnd() * 16) : 0; }
      out.push({ iso: iso, dow: dt.getUTCDay(), v: v });
    }
    if (!keys.length) {
      var day = function (s) { return Math.round((Date.parse(s + ' ' + y + ' 12:00 UTC') - start.getTime()) / 864e5); };
      if (p.streak) for (var k = day(p.streak.from), b = day(p.streak.to); k <= b && k < out.length; k++) if (k >= 0 && !out[k].v) out[k].v = 2 + Math.round(rnd() * 6);
      var pk = p.peak ? day(p.peak.date) : -1;
      if (pk >= 0 && pk < out.length) out[pk].v = 40;
    }
    return out;
  }

  /* ---------- blocks: one page each. `d` holds the block's defaults for the page frame. ---------- */
  var B = {};
  function block(name, d, body) { B[name] = { d: d, body: body }; }

  block('intro', { art: 'glows', timer: 2600, share: false }, function (p) {
    return (p.graph === false ? '' : '<svg class="gw-graph" viewBox="0 0 402 874" aria-hidden="true">' +
      '<path pathLength="1" style="--d:0ms" d="M201 -20V352"/><path pathLength="1" style="--d:150ms" d="M201 64C201 104 263 100 263 142V224C263 266 201 262 201 304"/>' +
      '<path pathLength="1" style="--d:300ms" d="M201 122C201 156 139 152 139 186V236C139 268 201 266 201 290"/><path pathLength="1" style="--d:450ms" d="M263 160C263 180 317 178 317 196V200C317 216 263 214 263 222"/>' +
      '<path pathLength="1" style="--d:200ms" d="M201 524V900"/><path pathLength="1" style="--d:350ms" d="M201 560C201 600 137 596 137 638V760C137 800 201 796 201 836"/>' +
      '<path pathLength="1" style="--d:500ms" d="M201 600C201 632 271 628 271 662V800C271 830 201 828 201 856"/><path pathLength="1" style="--d:650ms" d="M137 664C137 684 85 682 85 702V716C85 736 137 734 137 752"/>' +
      [[201, 24], [263, 170], [263, 206], [139, 200], [317, 198], [201, 250], [201, 560], [137, 650], [137, 726], [271, 690], [271, 770], [85, 709], [201, 700], [201, 808]].map(function (c, i) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="5.5" style="--d:' + (700 + i * 60) + 'ms"/>'; }).join('') +
      '<circle class="is-head" cx="201" cy="296" r="7" style="--d:1500ms"/></svg>') +
      '<div class="w26-story__body"><h2 class="w26-h w26-h--lg" data-reveal="title">' + fmt(p.title) + '</h2>' +
      '<p class="w26-body" data-reveal="fade">' + fmt(p.body) + '</p></div>';
  });

  block('count', { art: 'rings' }, function (p) {
    var praise = p.praise && p.praise.length === 4;
    return '<div class="w26-story__body w26-story__body--count"><div class="w26-count gw-scrim">' +
      (praise ? '<p class="w26-label w26-label--praise" data-count-label data-reveal>' + esc(p.praise[0]) + '</p>' : p.label ? '<p class="w26-label" data-reveal>' + fmt(p.label) + '</p>' : '') +
      '<p class="w26-hero' + (praise ? ' w26-hero--stat' : '') + '" data-w26-count="' + Math.round(p.value) + '"' + (praise ? ' data-preset="minutes" data-labels="' + esc(p.praise.join('|')) + '"' : '') + ' data-reveal>0</p>' +
      (p.unit ? '<p class="w26-h">' + fmt(p.unit) + '</p>' : '') + '</div>' +
      (p.caption ? '<p class="w26-body' + (p.bright ? ' gw-tokbody' : '') + '" data-reveal="fade" data-delay="' + (praise ? 3400 : 1450) + '" style="margin-top:40px">' + fmt(p.caption) + '</p>' : '') + '</div>';
  });

  block('show', { timer: 3600 }, function (p) {
    return '<div class="w26-story__body"><p class="w26-eyebrow" data-reveal>' + fmt(p.eyebrow) + '</p>' +
      '<p class="w26-h w26-h--date" data-reveal>' + esc(p.date) + ', <span class="gw-clock">' + esc(p.time) + '</span></p>' +
      '<div class="gw-log gw-show" data-reveal="scale"><div class="gw-log__bar"><i></i><i></i><i></i><span>' + esc(p.command) + '</span></div>' +
      '<div class="gw-show__body"><p><span class="gw-show__k">' + esc(p.kind || 'commit') + '</span> <b>' + esc(p.id) + '</b> <em>' + esc(p.tag) + '</em></p>' +
      '<p><span class="gw-show__k">Date:</span>&nbsp;&nbsp; ' + esc(p.date) + ', ' + esc(p.time) + '</p>' +
      '<p class="gw-show__msg">' + esc(p.message) + '</p>' +
      '<p class="gw-show__stat"><span>' + fmt(p.more) + '</span><i>' + '<s></s>'.repeat(18) + '</i></p></div></div>' +
      '<p class="w26-body" data-reveal="fade" data-delay="1200" style="margin-top:27px">' + fmt(p.caption) + '</p></div>';
  });

  block('skyline', { timer: 4200 }, function (p) {
    var pk = p.peak || {};
    return '<div class="w26-story__body w26-story__body--top" style="padding-top:150px"><p class="w26-eyebrow" data-reveal>' + fmt(p.eyebrow) + '</p>' +
      '<h2 class="w26-h" data-reveal style="margin-top:10px">' + fmt(p.title) + '</h2>' +
      '<div class="gw-sky"><div class="gw-sky__tag"><b>' + esc(pk.date) + '</b>' + n(pk.value) + ' ' + esc(pk.unit) + '</div></div>' +
      '<p class="w26-body" data-reveal="fade" data-delay="2300">' + fmt(p.caption) + '</p></div>';
  });

  block('statement', { art: 'fan', timer: 2400, share: false }, function (p) {
    return '<div class="w26-story__body"><h2 class="w26-h" data-reveal="title">' + fmt(p.title) + '</h2>' +
      '<p class="w26-body" data-reveal="fade">' + fmt(p.body) + '</p></div>';
  });

  block('rank', { timer: 3600 }, function (p) {
    return '<div class="w26-story__body"><h2 class="w26-h w26-h--sm" data-reveal="title" style="margin-bottom:27px">' + fmt(p.title) + '</h2><ol class="w26-ranklist">' +
      p.items.map(function (t, i) {
        return '<li' + (i ? '' : ' class="is-active"') + ' data-reveal><span class="w26-ranklist__n">' + (i + 1) + '</span><span class="w26-ranklist__t' + (String(t.name).length > 11 ? ' gw-rank-long' : '') + '">' + esc(t.name) + '</span>' +
          (i ? PLAY : '<span class="w26-eq w26-eq--row"></span><span class="w26-ranklist__hint">' + fmt(t.hint || '') + '</span>') + '</li>';
      }).join('') + '</ol></div>';
  });

  block('dial', { art: 'rings' }, function (p) {
    return '<div class="w26-story__body w26-story__body--top" style="padding-top:192px"><p class="w26-label gw-scrim" data-reveal>' + fmt(p.label) + '</p>' +
      '<div class="gw-dial" data-reveal="scale"><svg viewBox="0 0 354 354" aria-hidden="true"><circle class="gw-dial__face" cx="177" cy="177" r="72"/>' +
      '<text x="177" y="96" text-anchor="middle">12a</text><text x="264" y="181" text-anchor="middle">6a</text><text x="177" y="266" text-anchor="middle">12p</text><text x="90" y="181" text-anchor="middle">6p</text>' +
      '<circle class="gw-dial__arc" cx="177" cy="177" r="96" pathLength="1" transform="rotate(-90 177 177)"/><g class="gw-dial__hand"><circle cx="177" cy="81" r="5"/></g></svg>' +
      '<p class="gw-dial__read"><b data-w26-count="' + (p.peak % 12 || 12) + '" data-delay="200">0</b><span>' + (p.peak < 12 ? 'am' : 'pm') + '</span></p></div>' +
      '<p class="w26-body" data-reveal="fade" data-delay="2600" style="margin-top:22px">' + fmt(p.caption) + '</p></div>';
  });

  block('reveal', { art: 'portal', timer: 3800 }, function (p) {
    var name = /\n/.test(p.name) ? fmt(p.name) : esc(p.name).replace(/ (\S+)$/, '<br>$1');
    return ((p.art || 'portal') === 'portal' ? '<div class="w26-portal"></div>' : '') + '<div class="w26-story__body"><p class="w26-eyebrow" data-reveal>' + fmt(p.eyebrow) + '</p>' +
      '<h2 class="w26-h w26-h--reveal" data-reveal style="margin:14px 0 27px">' + name + '</h2>' +
      '<p class="w26-body" data-reveal="fade" style="max-width:270px">' + fmt(p.line) + '</p></div>';
  });

  block('diff', { art: 'blobs', timer: 3400 }, function (p) {
    var head = p.head || ['', ''], lab = p.labels || ['added', 'removed'];
    return '<div class="w26-story__body"><h2 class="w26-h w26-h--light gw-scrim" data-reveal="title">' + fmt(p.title) + '</h2>' +
      '<div class="gw-diffcard' + (String(p.added).length + String(p.removed).length > 9 ? ' gw-diffcard--long' : '') + '" data-reveal="scale"><div class="gw-diffcard__head"><span>' + esc(head[0]) + '</span><span>' + esc(head[1]) + '</span></div>' +
      '<div class="gw-diffcard__nums"><div><p>+<span data-w26-count="' + p.added + '" data-delay="250">0</span></p><small>' + esc(lab[0]) + '</small></div><div class="is-del"><p>−<span data-w26-count="' + p.removed + '" data-delay="450">0</span></p><small>' + esc(lab[1]) + '</small></div></div>' +
      '<div class="gw-diffcard__ratio"><i style="--a:' + Math.round(100 * p.added / ((p.added + p.removed) || 1)) + '%"></i></div><div class="gw-diffcard__body"></div></div>' +
      '<p class="w26-body gw-scrim" data-reveal="fade" data-delay="1800" style="margin-top:24px">' + fmt(p.caption) + '</p></div>';
  });

  block('covers', { timer: 4000 }, function (p) {
    return '<div class="w26-story__body w26-story__body--top" style="padding-top:132px"><h2 class="w26-h w26-h--sm" data-reveal="title" style="margin-bottom:22px">' + fmt(p.title) + '</h2>' +
      '<div class="w26-collage w26-collage--tilt">' + p.items.map(function (c) { return cover(c, '', ' data-reveal="tile"'); }).join('') + '</div>' +
      '<ol class="w26-names gw-repos">' + p.items.map(function (c, i) { return '<li data-reveal><i>' + (i + 1) + '</i>' + esc(c.name) + '</li>'; }).join('') + '</ol>' +
      '<p class="w26-body" data-reveal="fade" data-delay="1600" style="margin-top:14px">' + fmt(p.caption) + '</p></div>';
  });

  block('card', { timer: 4200 }, function (p) {
    var lk = p.lockup || ['', ''];
    var lkLen = (lk[0] + ' ' + lk[1]).length, lkFs = lkLen > 12 ? ' style="font-size:' + Math.floor(33 * 12 / lkLen) + 'px"' : '';   /* the spine fits 12 characters at 33 px */
    var spine = '<div class="w26-card__spine"><span class="w26-card__disc"></span><span class="w26-card__lockup"' + lkFs + '>' + esc(lk[0]) + ' <em>' + esc(lk[1]) + '</em></span><span class="w26-card__role">' + esc(p.role) + '</span><span class="w26-card__score">' + esc(p.score) + '</span></div>';
    var nfs = ' style="font-size:' + Math.min(60, Math.floor(60 * 9 / Math.max(9, String(p.name).length))) + 'px"';
    function stats(list) { return '<dl class="w26-card__stats">' + list.map(function (s) { return '<div><dt>' + esc(s[0]) + '</dt><dd>' + val(s[1]) + '</dd></div>'; }).join('') + '</dl>'; }
    var c = p.cover || { name: p.name };
    return '<div class="w26-story__body"><p class="w26-eyebrow" data-reveal style="margin-bottom:22px">' + fmt(p.eyebrow) + '</p>' +
      '<div class="w26-cardscene" data-reveal="scale"><i class="w26-sparkle" style="left:-26px;top:150px;z-index:60"></i><i class="w26-sparkle" style="right:-30px;top:330px;z-index:60;transform:scale(0.7)"></i>' +
      '<div class="w26-card" role="button" tabindex="0" aria-label="Flip the ' + esc(p.name) + ' card">' +
      '<div class="w26-card__face"><div class="w26-card__photo">' + cover(c, '', '', true) + '</div>' + spine + '<h3 class="w26-card__name"' + nfs + '>' + esc(p.name) + '</h3><i class="w26-card__rule"></i>' +
      stats(p.front || []).replace('</dl>', '</dl><i class="w26-card__glitter"></i>') + '</div>' +
      '<div class="w26-card__face w26-card__face--back">' + spine + '<h3 class="w26-card__name"' + nfs + '>' + esc(p.name) + '</h3><i class="w26-card__rule"></i>' + stats(p.back || []) + '</div>' +
      '</div></div><p class="w26-hint" data-reveal="fade" data-delay="1400" style="margin-top:18px">' + fmt(p.hint || 'Tap to flip') + '</p></div>';
  });

  block('log', { art: 'rings', timer: 3800 }, function (p) {
    return '<div class="w26-story__body"><h2 class="w26-h w26-h--light gw-scrim" data-reveal="title">' + fmt(p.title) + '</h2>' +
      '<div class="gw-log' + (p.ids === false ? ' gw-log--plain' : '') + '" data-reveal="fade"><div class="gw-log__bar"><i></i><i></i><i></i><span>' + esc(p.command) + '</span></div><div class="gw-log__view"><ol></ol></div></div>' +
      '<ul class="gw-chips">' + (p.chips || []).map(function (w, i) { return '<li data-reveal="pop"' + (i ? '' : ' class="is-on"') + '>' + esc(w.word) + ' <b>' + n(w.n) + '</b></li>'; }).join('') + '</ul>' +
      '<p class="w26-body" data-reveal="fade" data-delay="1500" style="margin-top:22px">' + fmt(p.caption) + '</p></div>';
  });

  var ICONS = {
    merge: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="4" cy="3" r="1.8"/><circle cx="4" cy="13" r="1.8"/><circle cx="12" cy="10" r="1.8"/><path d="M4 4.8v6.4M4.6 4.6C5.5 8 8 9.6 10.2 9.9"/></svg>',
    doc: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.8h5.2L12.4 5v9.2H4z"/><path d="M9 1.8V5.2h3.4M6.2 8.4h4M6.2 11h4"/></svg>',
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M5.2 8.2l2 2 3.8-4"/></svg>',
    star: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8l1.9 4 4.3.5-3.2 2.9.9 4.3L8 11.3l-3.9 2.2.9-4.3-3.2-2.9 4.3-.5z"/></svg>',
    dot: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2.6"/></svg>'
  };
  block('list', { timer: 4200 }, function (p) {
    var head = p.head || ['', ''], items = p.items || [], icon = p.icon === false ? '<span></span>' : ICONS[p.icon || 'merge'] || ICONS.merge;
    return '<div class="w26-story__body w26-story__body--top" style="padding-top:170px"><p class="w26-eyebrow" data-reveal>' + fmt(p.eyebrow) + '</p>' +
      '<p class="w26-hero gw-hero-md" data-w26-count="' + Math.round(p.value) + '" data-reveal>0</p>' +
      (items.length ? '<div class="gw-prs gw-anim" data-reveal="scale"><div class="gw-prs__head"><span>' + esc(head[0]) + '</span><span>' + esc(head[1]) + '</span></div><ul>' +
        items.slice(0, 4).map(function (r, i) {
          return '<li style="--d:' + (350 + i * 120) + 'ms">' + icon + '<div><p class="gw-prs__t">' + esc(r.title) + '</p><p class="gw-prs__m">' + esc(r.meta) + '</p></div>' +
            (r.plus || r.minus ? '<span class="gw-prs__diff"><b>+' + n(r.plus || 0) + '</b><s>−' + n(r.minus || 0) + '</s></span>' : '') + '</li>';
        }).join('') + '</ul></div>' : '') +
      (p.stats ? '<dl class="gw-prs__stats" data-reveal="fade" data-delay="900" style="grid-template-columns:repeat(' + p.stats.length + ',1fr)">' + p.stats.map(function (s) { return '<div><dd>' + n(s.value) + '</dd><dt>' + esc(s.label) + '</dt></div>'; }).join('') + '</dl>' : '') +
      '<p class="w26-body" data-reveal="fade" data-delay="1500" style="margin-top:18px">' + fmt(p.caption) + '</p></div>';
  });

  block('bars', { timer: 4200 }, function (p) {
    var head = p.head || ['', ''], max = Math.max.apply(null, p.rows.map(function (r) { return r.value; })) || 1;
    return '<div class="w26-story__body"><p class="w26-eyebrow gw-scrim" data-reveal>' + fmt(p.eyebrow) + '</p>' +
      '<h2 class="w26-h gw-scrim" data-reveal="title" style="margin-top:12px">' + fmt(p.title) + '</h2>' +
      '<div class="gw-agents gw-anim" data-reveal="scale"><div class="gw-diffcard__head"><span>' + esc(head[0]) + '</span><span>' + esc(head[1]) + '</span></div>' +
      p.rows.map(function (r, i) {
        return '<div class="gw-agents__row" style="--w:' + Math.max(4, Math.round(100 * r.value / max)) + '%;--d:' + (300 + i * 160) + 'ms"><p><b>' + esc(r.name) + '</b><span>' + fmt(r.detail || '') + '</span></p><i><s></s></i></div>';
      }).join('') +
      (p.foot && p.foot.length ? '<div class="gw-agents__foot">' + p.foot.map(function (f, i) { return '<p><b data-w26-count="' + Math.round(f.value) + '" data-delay="' + (f.delay || 700 + i * 200) + '">0</b><span>' + esc(f.label) + '</span></p>'; }).join('') + '</div>' : '') + '</div>' +
      '<p class="w26-body gw-scrim" data-reveal="fade" data-delay="1700" style="margin-top:24px">' + fmt(p.caption) + '</p></div>';
  });

  block('share', { share: false, cta: 'Share your year' }, function (p, spec) {
    function li(list) { return list.map(function (t, k) { return '<li>' + (k + 1) + ' ' + esc(t) + '</li>'; }).join(''); }
    return '<div class="w26-story__body" style="padding-top:20px"><div class="w26-sharecard gw-share" data-reveal="scale">' +
      '<canvas class="w26-sharecard__art" data-w26-field="' + esc(p.field || 'rings') + '" aria-hidden="true"></canvas><i class="w26-grain"></i>' +
      cover(p.cover || { name: spec.title || '' }, 'w26-sharecard__photo') +
      '<div class="w26-sharecard__cols">' + (p.cols || []).map(function (c) { return '<div><h4>' + esc(c.title) + '</h4><ol>' + li(c.items) + '</ol></div>'; }).join('') + '</div>' +
      '<div class="w26-sharecard__stats">' + (p.stats || []).map(function (s) { return '<div><h4>' + esc(s.label) + '</h4><p class="w26-sharecard__big">' + n(s.value) + '</p></div>'; }).join('') + '</div>' +
      '<span class="w26-sharecard__foot">' + (MARKS[spec.mark] || '') + esc(p.foot || '') + '</span></div></div>';
  });

  block('outro', { art: 'arcs', next: false, share: false }, function (p) {
    return '<div class="w26-story__body gw-end"><h2 class="w26-h w26-h--lg" data-reveal="title">' + fmt(p.title) + '</h2>' +
      '<p class="w26-body" data-reveal="fade">' + fmt(p.body) + '</p>' +
      (p.replay === false ? '' : '<button class="w26-pill gw-replay" data-reveal="fade" data-delay="1400" onclick="location.hash=\'\';location.search=location.search.replace(/[?&]page=\\d+/,\'\')">' + esc(p.replay || 'Watch again') + '</button>') + '</div>';
  });

  /* the page frame: theme, art, grain, the auto-advance timer and the share / next controls */
  function frame(p, spec) {
    var b = B[p.type]; if (!b) throw new Error('Unknown block "' + p.type + '". Blocks: ' + Object.keys(B).join(', '));
    var d = b.d, art = p.art || (p.type === 'intro' && p.graph === false ? 'rings' : d.art) || 'glows', pick = function (k) { return p[k] !== undefined ? p[k] : d[k]; };
    var share = pick('share'), timer = pick('timer'), cta = pick('cta');
    return '<section class="w26-story" data-w26-story data-bar="none"' + attr('data-theme', p.theme || 'lime') + (art === 'glows' ? ' data-glows' : attr('data-art', art)) + ' data-grain' +
      attr('data-timer', timer) + (pick('next') === false ? '' : ' data-next') + attr('data-share', share === false ? null : share === undefined || share === true ? 'Share this story' : share) +
      attr('data-badge', p.badge || (p.type === 'rank' || p.type === 'covers' ? 'TOP|' + (p.items || []).length : null)) + attr('data-cta', cta) + '>' + b.body(p, spec) + '</section>';
  }

  var SKY = { lime: ['#C9F56C', '#303621'], lilac: ['#A79CF8', '#2B2840'], coral: ['#FF8A6B', '#3A2620'] };

  function animate(pg, on) {
    [].forEach.call(pg.querySelectorAll('.gw-anim'), function (a) { a.classList.toggle('is-in', on); });
    (pg.__gw || []).forEach(function (x) { if (on) x.play(); else x.reset(); });
    var clock = pg.querySelector('.gw-clock');
    if (clock && on && W26.Roll) { var t = clock.getAttribute('data-t') || clock.textContent; clock.setAttribute('data-t', t); clock.textContent = ''; var sp = document.createElement('span'); sp.className = 'w26-roll'; sp.textContent = '12:00 AM'; clock.appendChild(sp); setTimeout(function () { W26.Roll(sp, t); }, 1100); }
  }

  function play(spec) {
    var pages = spec.pages.filter(Boolean);
    document.title = spec.title || 'Wrapped';
    pagerEl.innerHTML = pages.map(function (p) { return frame(p, spec); }).join('');
    [].forEach.call(pagerEl.children, function (el, i) { el.__props = pages[i]; });
    var start = Math.max(0, (+Q.get('page') || 1) - 1), last = -1;
    if (Q.has('still')) {           /* screenshot mode: keep only the asked-for page so nothing else animates */
      [].slice.call(pagerEl.children).forEach(function (pg, i) { if (i !== start) pg.remove(); });
      start = 0;
    }
    var bar = W26.TopBar(); pagerEl.appendChild(bar.el);
    if (MARKS[spec.mark]) bar.el.querySelector('.w26-topbar__slot').insertAdjacentHTML('beforeend', '<span class="gw-mark">' + MARKS[spec.mark] + '</span>');
    W26.mount(pagerEl);
    GW.coverAll(pagerEl);
    function attach(sel, make) { [].forEach.call(pagerEl.querySelectorAll(sel), function (el) { var pg = el.closest('.w26-story'); (pg.__gw = pg.__gw || []).push(make(el, pg.__props, pg)); }); }
    attach('.gw-dial svg', function (el, p) { return GW.Dial(el, p.hours, p.peak); });
    attach('.gw-diffcard', function (el, p) { return GW.DiffCard(el, { name: String(p.seed || ''), added: p.added, removed: p.removed }); });
    attach('.gw-log:not(.gw-show)', function (el, p) { return GW.Log(el, { name: String(p.seed || ''), words: [{ word: p.highlight || 'fix' }], samples: p.lines }); });
    attach('.gw-graph', function (el) { return GW.Graph(el); });
    function sky() {
      attach('.gw-sky', function (el, p, pg) {
        var c = SKY[p.theme || 'lime'] || SKY.lime;
        return window.GWSkyline(el, { days: calendar(p), key: c[0], glow: c[1], year: p.year, tag: el.querySelector('.gw-sky__tag') });
      });
      var cur = pagerEl.__w26 && pagerEl.children[pagerEl.__w26.index()];
      if (cur && cur.querySelector('.gw-sky')) cur.__gw.forEach(function (x) { x.play(); });
    }
    if (pagerEl.querySelector('.gw-sky')) { if (window.GWSkyline) setTimeout(sky); else addEventListener('gw-skyline', sky, { once: true }); }
    [].forEach.call(pagerEl.querySelectorAll('.w26-card'), function (c) {
      c.addEventListener('click', function (e) { e.stopPropagation(); c.classList.toggle('is-flipped'); });
    });
    var hint = null;
    pagerEl.__w26 = W26.Pager(pagerEl, {
      start: start,
      onChange: function (i, pg) {
        var prev = last; last = i;
        if (prev >= 0) setTimeout(function () { if (last !== prev) animate(pagerEl.children[prev], false); }, 450);   /* reset once the push has carried it off screen */
        setTimeout(function () { if (last === i) animate(pg, true); }, 200);
        if (hint && i > 0) { hint.classList.remove('is-in'); }
      }
    });
    if (start === 0 && !Q.has('still')) {
      hint = document.createElement('div'); hint.className = 'w26-swipehint';
      hint.innerHTML = '<div class="w26-swipehint__touch">' + W26.icons.hand + '</div><p>Swipe up for more</p>';
      pagerEl.appendChild(hint);
      setTimeout(function () { if (pagerEl.__w26.index() === 0) hint.classList.add('is-in'); }, 4200);
      hint.addEventListener('click', function () { hint.classList.remove('is-in'); });
    }
    window.__gw = { pager: pagerEl.__w26, data: spec, ready: true };
  }

  function load() {
    fetch(Q.get('spec') || Q.get('data') || 'demo.json').then(function (r) { return r.json(); }).then(function (j) {
      play(j.pages ? j : WrappedStory.adapter(j));
    });
  }

  window.WrappedStory = { blocks: B, block: block, marks: MARKS, play: play, load: load, adapter: null, fmt: fmt, esc: esc, n: n, hash: hash };
})();
