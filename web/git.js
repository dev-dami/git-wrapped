/* Git Wrapped: builds the story from a data file (?data=me.json, default demo.json) on the Wrapped '26 Study bundle.
   Chapters: lime (volume), lilac (habits), coral (the work), lime again to close. ?page=N opens on page N (1-based). */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var pagerEl = document.getElementById('pager'), fitEl = document.getElementById('fit');

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function n(v) { return Math.round(v).toLocaleString('en-US'); }
  function hour12(h) { return (h % 12 || 12) + (h < 12 ? ' am' : ' pm'); }
  function hash(s) { var x = 2166136261; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }

  /* fit the 402 x 874 frame to the window; never reflow */
  function fit() {
    var s = Math.min(innerWidth / 402, innerHeight / 874);
    if (innerWidth > 520) s = Math.min(s * 0.94, 1.25);
    fitEl.style.transform = 'translate(-50%, -50%) scale(' + s.toFixed(4) + ')';
  }
  addEventListener('resize', fit); fit();

  /* a repo sleeve: placeholder ramp gradient picked by name, the name set large */
  function cover(repo, cls, extra, bare) {
    var len = repo.name.length, fs = Math.max(14, Math.min(34, Math.floor(150 / Math.max(4, len)))) + 'cqw';
    var data = esc(JSON.stringify({ name: repo.name, commits: repo.commits, months: repo.months || null }));
    return '<div class="gw-cover ' + (cls || '') + '" style="--fs:' + fs + '"' + (extra || '') + '><canvas class="gw-cover__art" data-repo="' + data + '" aria-hidden="true"></canvas>' +
      (bare ? '' : '<small>' + esc(repo.lang || '') + '</small><b>' + esc(repo.name) + '</b>') + '</div>';
  }

  /* the year's days for the skyline: real days if the data has them, otherwise a seeded year so the demo reads true */
  function calendar(D) {
    var cal = D.calendar || {}, keys = Object.keys(cal), y = D.year, out = [];
    var start = new Date(Date.UTC(y, 0, 1)), daysIn = (y % 4 === 0 && (y % 100 || y % 400 === 0)) ? 366 : 365;
    var seed = hash(D.name + y);
    function rnd() { seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0; seed = Math.imul(seed ^ (seed >>> 13), 3266489909) >>> 0; return ((seed ^= seed >>> 16) >>> 0) / 4294967296; }
    for (var d = 0; d < daysIn; d++) {
      var dt = new Date(start.getTime() + d * 864e5), iso = dt.toISOString().slice(0, 10), v;
      if (keys.length) v = cal[iso] || 0;
      else { var dow = dt.getUTCDay(), busy = 0.45 + 0.4 * Math.sin(d / 40) + (dow === 0 || dow === 6 ? -0.25 : 0.1); v = rnd() < busy ? Math.round(rnd() * rnd() * 16) : 0; }
      out.push({ iso: iso, dow: dt.getUTCDay(), v: v });
    }
    if (!keys.length) {            /* make the seeded year agree with the stats it sits beside */
      var day = function (s) { return Math.round((Date.parse(s + ' ' + y + ' 12:00 UTC') - start.getTime()) / 864e5); };
      var a = day(D.streak.from), b = day(D.streak.to), pk = day(D.busiest.date);
      for (var k = a; k <= b && k < out.length; k++) if (k >= 0 && !out[k].v) out[k].v = 2 + Math.round(rnd() * 6);
      if (pk >= 0 && pk < out.length) out[pk].v = 40;
    }
    return out;
  }

  function page(attrs, body) { return '<section class="w26-story" data-w26-story data-bar="none" ' + attrs + '>' + body + '</section>'; }

  function build(D) {
    var R = D.repos, L = D.languages, top = R[0], W = D.words;
    var nightish = D.peakHour >= 21 || D.peakHour < 5;
    var firstHash = D.first.sha || (hash(D.first.message + D.first.date) >>> 0).toString(16).padStart(8, '0').slice(0, 7);
    var unit = D.unit || 'commits', G = D.github, A = D.agents;
    var P = [];

    /* ---- chapter 1: lime, the volume ---- */
    P.push(page('data-theme="lime" data-glows data-grain data-timer="2600" data-next',
      '<svg class="gw-graph" viewBox="0 0 402 874" aria-hidden="true">' +
      '<path pathLength="1" style="--d:0ms" d="M201 -20V352"/><path pathLength="1" style="--d:150ms" d="M201 64C201 104 263 100 263 142V224C263 266 201 262 201 304"/>' +
      '<path pathLength="1" style="--d:300ms" d="M201 122C201 156 139 152 139 186V236C139 268 201 266 201 290"/><path pathLength="1" style="--d:450ms" d="M263 160C263 180 317 178 317 196V200C317 216 263 214 263 222"/>' +
      '<path pathLength="1" style="--d:200ms" d="M201 524V900"/><path pathLength="1" style="--d:350ms" d="M201 560C201 600 137 596 137 638V760C137 800 201 796 201 836"/>' +
      '<path pathLength="1" style="--d:500ms" d="M201 600C201 632 271 628 271 662V800C271 830 201 828 201 856"/><path pathLength="1" style="--d:650ms" d="M137 664C137 684 85 682 85 702V716C85 736 137 734 137 752"/>' +
      [[201,24],[263,170],[263,206],[139,200],[317,198],[201,250],[201,560],[137,650],[137,726],[271,690],[271,770],[85,709],[201,700],[201,808]].map(function (c, i) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="5.5" style="--d:' + (700 + i * 60) + 'ms"/>'; }).join('') +
      '<circle class="is-head" cx="201" cy="296" r="7" style="--d:1500ms"/></svg>' +
      '<div class="w26-story__body"><h2 class="w26-h w26-h--lg" data-reveal="title">Hey ' + esc(D.name) + '.<br>Your ' + D.year + ' in code<br>is ready.</h2>' +
      '<p class="w26-body" data-reveal="fade">' + n(D.commits) + ' commits. ' + D.repoCount + ' repos. One year.<br>Let’s go back through it.</p></div>'));

    P.push(page('data-theme="lime" data-art="rings" data-grain data-next data-share="Share this story"',
      '<div class="w26-story__body w26-story__body--count"><div class="w26-count gw-scrim">' +
      '<p class="w26-label w26-label--praise" data-count-label data-reveal>Solid</p>' +
      '<p class="w26-hero w26-hero--stat" data-w26-count="' + D.commits + '" data-preset="minutes" data-labels="Solid|Steady|Prolific|Relentless" data-reveal>0</p>' +
      '<p class="w26-h">commits pushed</p></div>' +
      '<p class="w26-body" data-reveal="fade" data-delay="3400" style="margin-top:40px">That’s <b>' + D.perDay + ' a day</b> across<br><b>' + D.activeDays + ' days</b> you showed up.</p></div>'));

    P.push(page('data-theme="lime" data-glows data-grain data-timer="3600" data-next data-share="Share this story"',
      '<div class="w26-story__body"><p class="w26-eyebrow" data-reveal>Your first commit of ' + D.year + '</p>' +
      '<p class="w26-h w26-h--date" data-reveal>' + esc(D.first.date) + ', <span class="gw-clock">' + esc(D.first.time) + '</span></p>' +
      '<div class="gw-log gw-show" data-reveal="scale"><div class="gw-log__bar"><i></i><i></i><i></i><span>git show ' + esc(D.first.repo) + '@{' + D.year + '-01-01}</span></div>' +
      '<div class="gw-show__body"><p><span class="gw-show__k">commit</span> <b>' + firstHash + '</b> <em>first of ' + D.year + '</em></p>' +
      '<p><span class="gw-show__k">Date:</span>&nbsp;&nbsp; ' + esc(D.first.date) + ', ' + esc(D.first.time) + '</p>' +
      '<p class="gw-show__msg">' + esc(D.first.message) + '</p>' +
      '<p class="gw-show__stat"><span>' + n(D.commits - 1) + ' more to go</span><i>' + '<s></s>'.repeat(18) + '</i></p></div></div>' +
      '<p class="w26-body" data-reveal="fade" data-delay="1200" style="margin-top:27px">in <b>' + esc(D.first.repo) + '</b>. The year started small.</p></div>'));

    P.push(page('data-theme="lime" data-glows data-grain data-timer="4200" data-next data-share="Share this story"',
      '<div class="w26-story__body w26-story__body--top" style="padding-top:150px"><p class="w26-eyebrow" data-reveal>Your ' + D.year + ', one bar a day</p>' +
      '<h2 class="w26-h" data-reveal style="margin-top:10px">Everything you shipped,<br>stacked up.</h2>' +
      '<div class="gw-sky"><div class="gw-sky__tag"><b>' + esc(D.busiest.date) + '</b>' + n(D.busiest.commits) + ' ' + unit + '</div></div>' +
      '<p class="w26-body" data-reveal="fade" data-delay="2300">Your biggest day was <b>' + esc(D.busiest.date) + '</b>.<br><b>' + n(D.busiest.commits) + ' ' + unit + '</b>, one sitting.</p></div>'));

    P.push(page('data-theme="lime" data-art="blobs" data-grain data-next data-share="Share this story"',
      '<div class="w26-story__body w26-story__body--count"><div class="w26-count gw-scrim"><p class="w26-label" data-reveal>Your longest streak, in days</p>' +
      '<p class="w26-hero" data-w26-count="' + D.streak.days + '" data-reveal>0</p></div>' +
      '<p class="w26-body" data-reveal="fade" data-delay="1450" style="margin-top:40px"><b>' + esc(D.streak.from) + '</b> to <b>' + esc(D.streak.to) + '</b>.<br>Not one day off.</p></div>'));

    /* ---- chapter 2: lilac, the habits ---- */
    P.push(page('data-theme="lilac" data-art="fan" data-grain data-timer="2400" data-next',
      '<div class="w26-story__body"><h2 class="w26-h" data-reveal="title">You don’t just<br>speak one language.</h2>' +
      '<p class="w26-body" data-reveal="fade">You wrote in <b>' + D.languageCount + '</b> of them this year.</p></div>'));

    P.push(page('data-theme="lilac" data-glows data-grain data-timer="3600" data-next data-share="Share this story" data-badge="TOP|5"',
      '<div class="w26-story__body"><h2 class="w26-h w26-h--sm" data-reveal="title" style="margin-bottom:27px">Your top languages</h2><ol class="w26-ranklist">' +
      L.map(function (l, i) {
        return '<li' + (i ? '' : ' class="is-active"') + ' data-reveal><span class="w26-ranklist__n">' + (i + 1) + '</span><span class="w26-ranklist__t">' + esc(l.name) + '</span>' +
          (i ? '<svg class="w26-ranklist__icon" viewBox="0 0 15 17.3" aria-hidden="true"><path d="M0 0l15 8.65L0 17.3z"/></svg>' : '<span class="w26-eq w26-eq--row"></span><span class="w26-ranklist__hint">' + l.share + '% of your code this year</span>') + '</li>';
      }).join('') + '</ol></div>'));

    P.push(page('data-theme="lilac" data-art="rings" data-grain data-next data-share="Share this story"',
      '<div class="w26-story__body w26-story__body--top" style="padding-top:192px"><p class="w26-label gw-scrim" data-reveal>Your peak hour</p>' +
      '<div class="gw-dial" data-reveal="scale"><svg viewBox="0 0 354 354" aria-hidden="true"><circle class="gw-dial__face" cx="177" cy="177" r="72"/>' +
      '<text x="177" y="96" text-anchor="middle">12a</text><text x="264" y="181" text-anchor="middle">6a</text><text x="177" y="266" text-anchor="middle">12p</text><text x="90" y="181" text-anchor="middle">6p</text>' +
      '<circle class="gw-dial__arc" cx="177" cy="177" r="96" pathLength="1" transform="rotate(-90 177 177)"/><g class="gw-dial__hand"><circle cx="177" cy="81" r="5"/></g></svg>' +
      '<p class="gw-dial__read"><b data-w26-count="' + (D.peakHour % 12 || 12) + '" data-delay="200">0</b><span>' + (D.peakHour < 12 ? 'am' : 'pm') + '</span></p></div>' +
      '<p class="w26-body" data-reveal="fade" data-delay="2600" style="margin-top:22px">' + (D.hoursFrom === 'both' ? 'You were at it most at' : 'You pushed most at') + ' <b>' + hour12(D.peakHour) + '</b>.<br>' + (nightish ? 'The night shift is yours.' : 'Right on schedule.') + '</p></div>'));

    P.push(page('data-theme="lilac" data-art="portal" data-grain data-timer="3800" data-next data-share="Share this story"',
      '<div class="w26-portal"></div><div class="w26-story__body"><p class="w26-eyebrow" data-reveal>Your coding type</p>' +
      '<h2 class="w26-h w26-h--reveal" data-reveal style="margin:14px 0 27px">' + esc(D.persona.name).replace(/ (\S+)$/, '<br>$1') + '</h2>' +
      '<p class="w26-body" data-reveal="fade" style="max-width:270px">' + esc(D.persona.line) + '</p></div>'));

    /* ---- chapter 3: coral, the work ---- */
    P.push(page('data-theme="coral" data-art="blobs" data-grain data-timer="3400" data-next data-share="Share this story"',
      '<div class="w26-story__body"><h2 class="w26-h w26-h--light gw-scrim" data-reveal="title">' + (D.files >= 100 ? 'You touched<br><b>' + n(D.files) + ' files</b> this year' : 'You moved<br><b>' + n(D.added + D.removed) + ' lines</b> this year') + '</h2>' +
      '<div class="gw-diffcard' + (String(D.added).length + String(D.removed).length > 9 ? ' gw-diffcard--long' : '') + '" data-reveal="scale"><div class="gw-diffcard__head"><span>' + D.year + '.diff</span><span>' + D.repoCount + ' repos</span></div>' +
      '<div class="gw-diffcard__nums"><div><p>+<span data-w26-count="' + D.added + '" data-delay="250">0</span></p><small>lines added</small></div><div class="is-del"><p>−<span data-w26-count="' + D.removed + '" data-delay="450">0</span></p><small>lines deleted</small></div></div>' +
      '<div class="gw-diffcard__ratio"><i style="--a:' + Math.round(100 * D.added / (D.added + D.removed)) + '%"></i></div><div class="gw-diffcard__body"></div></div>' +
      '<p class="w26-body gw-scrim" data-reveal="fade" data-delay="1800" style="margin-top:24px">' + (D.removed > D.added * 0.4 ? 'Deleting code counts too.<br>You did plenty of it.' : 'You built far more than you broke.') + '</p></div>'));

    P.push(page('data-theme="coral" data-glows data-grain data-timer="4000" data-next data-share="Share this story" data-badge="TOP|5"',
      '<div class="w26-story__body w26-story__body--top" style="padding-top:132px"><h2 class="w26-h w26-h--sm" data-reveal="title" style="margin-bottom:22px">Your top repos</h2>' +
      '<div class="w26-collage w26-collage--tilt">' + R.map(function (r) { return cover(r, '', ' data-reveal="tile"'); }).join('') + '</div>' +
      '<ol class="w26-names gw-repos">' + R.map(function (r, i) { return '<li data-reveal><i>' + (i + 1) + '</i>' + esc(r.name) + '</li>'; }).join('') + '</ol>' +
      '<p class="w26-body" data-reveal="fade" data-delay="1600" style="margin-top:14px"><b>' + esc(top.name) + '</b> got <b>' + Math.round(100 * top.commits / D.commits) + '%</b> of your commits.</p></div>'));

    var spine = '<div class="w26-card__spine"><span class="w26-card__disc"></span><span class="w26-card__lockup">' + D.year + ' <em>SHIPPED</em></span><span class="w26-card__role">TOP REPO</span><span class="w26-card__score">NO. 1</span></div>';
    var nfs = ' style="font-size:' + Math.min(60, Math.floor(60 * 9 / Math.max(9, top.name.length))) + 'px"';
    P.push(page('data-theme="coral" data-glows data-grain data-timer="4200" data-next data-share="Share this story"',
      '<div class="w26-story__body"><p class="w26-eyebrow" data-reveal style="margin-bottom:22px">Where you lived this year</p>' +
      '<div class="w26-cardscene" data-reveal="scale"><i class="w26-sparkle" style="left:-26px;top:150px;z-index:60"></i><i class="w26-sparkle" style="right:-30px;top:330px;z-index:60;transform:scale(0.7)"></i>' +
      '<div class="w26-card" role="button" tabindex="0" aria-label="Flip the ' + esc(top.name) + ' card">' +
      '<div class="w26-card__face"><div class="w26-card__photo">' + cover(top, '', '', true) + '</div>' + spine + '<h3 class="w26-card__name"' + nfs + '>' + esc(top.name) + '</h3><i class="w26-card__rule"></i>' +
      '<dl class="w26-card__stats"><div><dt>Commits</dt><dd>' + n(top.commits) + '</dd></div><div><dt>Days in it</dt><dd>' + top.activeDays + '</dd></div></dl><i class="w26-card__glitter"></i></div>' +
      '<div class="w26-card__face w26-card__face--back">' + spine + '<h3 class="w26-card__name"' + nfs + '>' + esc(top.name) + '</h3><i class="w26-card__rule"></i>' +
      '<dl class="w26-card__stats"><div><dt>Lines added</dt><dd>' + n(top.added) + '</dd></div><div><dt>Lines removed</dt><dd>' + n(top.removed) + '</dd></div><div><dt>Main language</dt><dd>' + esc(top.lang) + '</dd></div><div><dt>Share of year</dt><dd>' + Math.round(100 * top.commits / D.commits) + '<small>%</small></dd></div></dl></div>' +
      '</div></div><p class="w26-hint" data-reveal="fade" data-delay="1400" style="margin-top:18px">Tap to flip</p></div>'));

    if (W.length) P.push(page('data-theme="coral" data-art="rings" data-grain data-timer="3800" data-next data-share="Share this story"',
      '<div class="w26-story__body"><h2 class="w26-h w26-h--light gw-scrim" data-reveal="title">You wrote <b>“' + esc(W[0].word) + '”</b><br><b>' + n(W[0].n) + ' times</b></h2>' +
      '<div class="gw-log" data-reveal="fade"><div class="gw-log__bar"><i></i><i></i><i></i><span>git log --oneline</span></div><div class="gw-log__view"><ol></ol></div></div>' +
      '<ul class="gw-chips">' + W.map(function (w, i) { return '<li data-reveal="pop"' + (i ? '' : ' class="is-on"') + '>' + esc(w.word) + ' <b>' + n(w.n) + '</b></li>'; }).join('') + '</ul>' +
      '<p class="w26-body" data-reveal="fade" data-delay="1500" style="margin-top:22px">Your commit messages, by the numbers.' + (W.some(function (w) { return w.word === 'wip'; }) ? '<br>We won’t mention the <b>wip</b>s.' : '') + '</p></div>'));

    if (G && G.prs) P.push(page('data-theme="coral" data-glows data-grain data-timer="4200" data-next data-share="Share this story"',
      '<div class="w26-story__body w26-story__body--top" style="padding-top:170px"><p class="w26-eyebrow" data-reveal>Pull requests you opened</p>' +
      '<p class="w26-hero gw-hero-md" data-w26-count="' + G.prs + '" data-reveal>0</p>' +
      (G.recent && G.recent.length ? '<div class="gw-prs gw-anim" data-reveal="scale"><div class="gw-prs__head"><span>recently merged</span><span>' + G.login + '</span></div><ul>' +
        G.recent.slice(0, 4).map(function (r, i) {
          return '<li style="--d:' + (350 + i * 120) + 'ms"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="4" cy="3" r="1.8"/><circle cx="4" cy="13" r="1.8"/><circle cx="12" cy="10" r="1.8"/><path d="M4 4.8v6.4M4.6 4.6C5.5 8 8 9.6 10.2 9.9"/></svg><div><p class="gw-prs__t">' + esc(r.title) + '</p><p class="gw-prs__m">#' + r.number + ' in ' + esc(r.repo) + '</p></div>' +
            (r.additions || r.deletions ? '<span class="gw-prs__diff"><b>+' + n(r.additions) + '</b><s>−' + n(r.deletions) + '</s></span>' : '') + '</li>';
        }).join('') + '</ul></div>' : '') +
      '<dl class="gw-prs__stats" data-reveal="fade" data-delay="900"><div><dd>' + n(G.merged) + '</dd><dt>merged</dt></div><div><dd>' + n(G.reviews) + '</dd><dt>reviews</dt></div><div><dd>' + n(G.issues) + '</dd><dt>issues</dt></div></dl>' +
      '<p class="w26-body" data-reveal="fade" data-delay="1500" style="margin-top:18px">' + (G.merged >= G.prs * 0.6 ? 'Most of them made it in.' : 'Ship, review, repeat.') + '</p></div>'));

    /* ---- chapter 4: lilac, the agents ---- */
    if (A && A.prompts) {
      var amax = Math.max.apply(null, A.list.map(function (a) { return a.sessions; })) || 1;
      P.push(page('data-theme="lilac" data-glows data-grain data-timer="4200" data-next data-share="Share this story"',
        '<div class="w26-story__body"><p class="w26-eyebrow gw-scrim" data-reveal>You didn’t ship alone</p>' +
        '<h2 class="w26-h gw-scrim" data-reveal="title" style="margin-top:12px">You sent <b>' + n(A.prompts) + ' prompts</b><br>to your agents.</h2>' +
        '<div class="gw-agents gw-anim" data-reveal="scale"><div class="gw-diffcard__head"><span>agents ' + D.year + '</span><span>' + n(A.sessions) + ' sessions</span></div>' +
        A.list.map(function (a, i) {
          return '<div class="gw-agents__row" style="--w:' + Math.max(4, Math.round(100 * a.sessions / amax)) + '%;--d:' + (300 + i * 160) + 'ms"><p><b>' + esc(a.name) + '</b><span>' + n(a.sessions) + ' sessions · ' + n(a.prompts) + ' prompts</span></p><i><s></s></i></div>';
        }).join('') +
        '<div class="gw-agents__foot">' + (A.subagents ? '<p><b data-w26-count="' + A.subagents + '" data-delay="700">0</b><span>subagents spun up</span></p>' : '') +
        '<p><b data-w26-count="' + A.toolCalls + '" data-delay="900">0</b><span>tool calls run</span></p></div></div>' +
        '<p class="w26-body gw-scrim" data-reveal="fade" data-delay="1700" style="margin-top:24px">' + (A.word ? 'Your favourite word to them:<br><b>“' + esc(A.word) + '”</b>.' : 'You set the direction. They typed.') + '</p></div>'));

      var big = A.tokens >= 1e10 ? 2 : A.tokens >= 2e6 ? 1 : 0, per = [1e3, 1e6, 1e9][big], tok = Math.round(A.tokens / per), works = Math.round(A.tokens / 1.2e6);
      P.push(page('data-theme="lilac" data-art="rings" data-grain data-next data-share="Share this story"',
        '<div class="w26-story__body w26-story__body--count"><div class="w26-count gw-scrim">' +
        '<p class="w26-label w26-label--praise" data-count-label data-reveal>Warming up</p>' +
        '<p class="w26-hero w26-hero--stat" data-w26-count="' + tok + '" data-preset="minutes" data-labels="Warming up|Busy|Heavy|Industrial" data-reveal>0</p>' +
        '<p class="w26-h">' + ['thousand', 'million', 'billion'][big] + ' tokens</p></div>' +
        '<p class="w26-body gw-tokbody" data-reveal="fade" data-delay="3400" style="margin-top:40px">' + (works >= 2 ? 'That’s Shakespeare’s complete works,<br><b>' + n(works) + ' times over</b>.' : 'Read, thought and written<br>on your behalf.') +
        (A.models && A.models[0] ? '<br>Mostly on <b class="gw-code">' + esc(A.models[0].name) + '</b>.' : '') + '</p></div>'));

      if (A.tools && A.tools.length >= 3) P.push(page('data-theme="lilac" data-glows data-grain data-timer="3600" data-next data-share="Share this story" data-badge="TOP|' + A.tools.length + '"',
        '<div class="w26-story__body"><h2 class="w26-h w26-h--sm" data-reveal="title" style="margin-bottom:27px">What your agents<br>reached for</h2><ol class="w26-ranklist">' +
        A.tools.map(function (t, i) {
          return '<li' + (i ? '' : ' class="is-active"') + ' data-reveal><span class="w26-ranklist__n">' + (i + 1) + '</span><span class="w26-ranklist__t' + (t.name.length > 11 ? ' gw-rank-long' : '') + '">' + esc(t.name) + '</span>' +
            (i ? '<svg class="w26-ranklist__icon" viewBox="0 0 15 17.3" aria-hidden="true"><path d="M0 0l15 8.65L0 17.3z"/></svg>' : '<span class="w26-eq w26-eq--row"></span><span class="w26-ranklist__hint">' + n(t.n) + ' calls, ' + t.share + '% of all calls</span>') + '</li>';
        }).join('') + '</ol></div>'));
    }

    /* ---- close: lime ---- */
    function li(list) { return list.map(function (t, k) { return '<li>' + (k + 1) + ' ' + esc(t) + '</li>'; }).join(''); }
    P.push(page('data-theme="lime" data-glows data-grain data-next data-cta="Share your year"',
      '<div class="w26-story__body" style="padding-top:20px"><div class="w26-sharecard gw-share" data-reveal="scale">' +
      '<canvas class="w26-sharecard__art" data-w26-field="rings" aria-hidden="true"></canvas><i class="w26-grain"></i>' +
      cover(top, 'w26-sharecard__photo') +
      '<div class="w26-sharecard__cols"><div><h4>Top Languages</h4><ol>' + li(L.map(function (l) { return l.name; })) + '</ol></div><div><h4>Top Repos</h4><ol>' + li(R.map(function (r) { return r.name; })) + '</ol></div></div>' +
      '<div class="w26-sharecard__stats"><div><h4>Commits</h4><p class="w26-sharecard__big">' + n(D.commits) + '</p></div>' + (A && A.prompts ? '<div><h4>Agent Prompts</h4><p class="w26-sharecard__big">' + n(A.prompts) + '</p></div>' : '<div><h4>Longest Streak</h4><p class="w26-sharecard__big">' + D.streak.days + ' days</p></div>') + '</div>' +
      '<span class="w26-sharecard__foot"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 1.5V8M12 16v6.5"/></svg>GIT ' + D.year + '</span></div></div>'));

    P.push(page('data-theme="lime" data-art="arcs" data-grain',
      '<div class="w26-story__body gw-end"><h2 class="w26-h w26-h--lg" data-reveal="title">That’s a wrap<br>on ' + D.year + '.</h2>' +
      '<p class="w26-body" data-reveal="fade">Thanks for every commit, even the ones<br>called <b>“fix”</b>. See you in the diff.</p>' +
      '<button class="w26-pill gw-replay" data-reveal="fade" data-delay="1400" onclick="location.hash=\'\';location.search=location.search.replace(/[?&]page=\\d+/,\'\')">Watch again</button></div>'));

    return P.join('');
  }

  function animate(pg, on) {
    [].forEach.call(pg.querySelectorAll('.gw-anim'), function (a) { a.classList.toggle('is-in', on); });
    (pg.__gw || []).forEach(function (x) { if (on) x.play(); else x.reset(); });
    var clock = pg.querySelector('.gw-clock');
    if (clock && on && W26.Roll) { var t = clock.getAttribute('data-t') || clock.textContent; clock.setAttribute('data-t', t); clock.textContent = ''; var sp = document.createElement('span'); sp.className = 'w26-roll'; sp.textContent = '12:00 AM'; clock.appendChild(sp); setTimeout(function () { W26.Roll(sp, t); }, 1100); }
  }

  fetch(Q.get('data') || 'demo.json').then(function (r) { return r.json(); }).then(function (D) {
    document.title = 'Git Wrapped ' + D.year + ': ' + D.name;
    pagerEl.innerHTML = build(D);
    var start = Math.max(0, (+Q.get('page') || 1) - 1), last = -1;
    if (Q.has('still')) {           /* screenshot mode: keep only the asked-for page so nothing else animates */
      [].slice.call(pagerEl.children).forEach(function (pg, i) { if (i !== start) pg.remove(); });
      start = 0;
    }
    var bar = W26.TopBar(); pagerEl.appendChild(bar.el);
    var slot = bar.el.querySelector('.w26-topbar__slot');
    slot.insertAdjacentHTML('beforeend', '<span class="gw-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 1.5V8M12 16v6.5"/></svg></span>');
    W26.mount(pagerEl);
    GW.coverAll(pagerEl);
    function attach(sel, make) { [].forEach.call(pagerEl.querySelectorAll(sel), function (el) { var pg = el.closest('.w26-story'); (pg.__gw = pg.__gw || []).push(make(el)); }); }
    attach('.gw-dial svg', function (el) { return GW.Dial(el, D.hours, D.peakHour); });
    attach('.gw-diffcard', function (el) { return GW.DiffCard(el, D); });
    attach('.gw-log:not(.gw-show)', function (el) { return GW.Log(el, D); });
    attach('.gw-graph', function (el) { return GW.Graph(el); });
    function sky() {
      attach('.gw-sky', function (el) {
        return window.GWSkyline(el, { days: calendar(D), key: '#C9F56C', glow: '#303621', year: D.year, tag: el.querySelector('.gw-sky__tag') });
      });
      var cur = pagerEl.__w26 && pagerEl.children[pagerEl.__w26.index()];
      if (cur && cur.querySelector('.gw-sky')) cur.__gw.forEach(function (x) { x.play(); });
    }
    if (window.GWSkyline) setTimeout(sky); else addEventListener('gw-skyline', sky, { once: true });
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
    window.__gw = { pager: pagerEl.__w26, data: D, ready: true };
  });
})();
