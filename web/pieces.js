/* Git Wrapped pieces: the git-native objects the music system had no equivalent for.
   Each takes its host element and data, and returns {play(), reset()} so the pager can run it with the page. */
(function () {
  'use strict';
  var GW = (window.GW = window.GW || {});
  var E = W26.ease, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RAMPS = {
    lilac: ['#2B234B', '#5138C7', '#6A82DF', '#6BA584', '#568320', '#6F9B41', '#BDEFE8', '#E3C976'],
    coral: ['#4F262A', '#A03936', '#B76038', '#849B3D', '#3AD457', '#2EAF9B', '#4891EE', '#A9FFFA'],
    lime: ['#2C4423', '#4E792A', '#856A3D', '#C34D5F', '#A85597', '#7E69F0', '#A1BCF8', '#B5E4FB']
  };
  function hash(s) { var x = 2166136261; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  function rng(seed) { return function () { seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0; seed = Math.imul(seed ^ (seed >>> 13), 3266489909) >>> 0; return ((seed ^= seed >>> 16) >>> 0) / 4294967296; }; }
  function clock(fn) {               /* rAF from play() until stop; fn(ms) */
    var raf = 0, t0 = 0;
    function tick(now) { if (fn(now - t0) !== false) raf = requestAnimationFrame(tick); }
    return { play: function () { cancelAnimationFrame(raf); t0 = performance.now(); raf = requestAnimationFrame(tick); }, stop: function () { cancelAnimationFrame(raf); } };
  }
  GW.months = function (repo) {      /* a repo's 12 monthly commit counts; seeded when the data has none */
    if (repo.months && repo.months.length === 12) return repo.months;
    var r = rng(hash(repo.name)), peak = r() * 12, out = [];
    for (var m = 0; m < 12; m++) out.push(Math.max(0, Math.round(repo.commits / 12 * (0.3 + 1.6 * Math.exp(-Math.pow((m - peak) / 2.6, 2)) + r() * 0.5))));
    return out;
  };

  /* ---------- Cover: a repo's year as art. Twelve bands, one per month, January outermost; a band's thickness is
     that month's commits. Bands take the theme ramp, are blurred like field art, then grained. The name sits on top. */
  GW.cover = function (canvas, repo) {
    var size = canvas.clientWidth || 160, dpr = 2, S = size * dpr;
    canvas.width = canvas.height = S;
    var g = canvas.getContext('2d'), h = hash(repo.name), r = rng(h);
    var ramp = RAMPS[['lilac', 'coral', 'lime'][h % 3]], sq = GW.months(repo).map(Math.sqrt), sqTot = sq.reduce(function (a, b) { return a + b; }, 0) || 1;
    // square-rooted, and every month keeps a sliver, so a year that bursts in one month still shows all its bands
    var months = sq.map(function (v) { return v + sqTot * 0.06; }), tot = months.reduce(function (a, b) { return a + b; }, 0);
    var off = document.createElement('canvas'); off.width = off.height = S; var o = off.getContext('2d');
    o.fillStyle = '#1C1C1C'; o.fillRect(0, 0, S, S);
    var corner = h % 4, cx = (corner & 1 ? 0.92 : 0.08) * S + (r() - 0.5) * S * 0.2, cy = (corner & 2 ? 0.9 : 0.1) * S + (r() - 0.5) * S * 0.2;
    var R = S * 1.45, acc = 0;
    for (var m = 0; m < 12; m++) {
      var rad = R * (1 - acc / tot); acc += months[m];
      o.beginPath(); o.arc(cx, cy, Math.max(1, rad), 0, Math.PI * 2);
      o.fillStyle = ramp[Math.min(7, Math.floor((m / 11) * 8))];
      o.fill();
    }
    g.fillStyle = '#1C1C1C'; g.fillRect(0, 0, S, S);
    g.filter = 'blur(' + Math.round(S * 0.028) + 'px)'; g.drawImage(off, -S * 0.05, -S * 0.05, S * 1.1, S * 1.1); g.filter = 'none';
    var img = g.getImageData(0, 0, S, S), d = img.data;              // monochrome grain, as on the story pages
    for (var i = 0; i < d.length; i += 4) { var nz = (r() - 0.5) * 34; d[i] += nz; d[i + 1] += nz; d[i + 2] += nz; }
    g.putImageData(img, 0, 0);
  };
  GW.coverAll = function (root) { [].forEach.call(root.querySelectorAll('canvas.gw-cover__art'), function (c) { GW.cover(c, JSON.parse(c.getAttribute('data-repo'))); }); };

  /* ---------- Dial: the 24-hour clock. A bar per hour around the face, the peak hour's bar in white, a hand
     that sweeps from midnight to the peak. */
  GW.Dial = function (svg, hours, peak) {
    var NS = 'http://www.w3.org/2000/svg', C = 177, R0 = 104, LEN = 58, max = Math.max.apply(null, hours) || 1, bars = [];
    hours.forEach(function (v, hIx) {
      var a = (hIx / 24) * Math.PI * 2 - Math.PI / 2, l = 6 + LEN * Math.pow(v / max, 0.8), ln = document.createElementNS(NS, 'line');
      ln.setAttribute('class', 'gw-dial__bar' + (hIx === peak ? ' is-peak' : ''));
      svg.appendChild(ln); bars.push({ el: ln, a: a, l: l, h: hIx });
    });
    var hand = svg.querySelector('.gw-dial__hand'), arc = svg.querySelector('.gw-dial__arc');
    function set(t) {
      bars.forEach(function (b) {
        var p = E.out((t - 300 - b.h * 30) / 650), x0 = C + Math.cos(b.a) * R0, y0 = C + Math.sin(b.a) * R0;
        b.el.setAttribute('x1', x0.toFixed(1)); b.el.setAttribute('y1', y0.toFixed(1));
        b.el.setAttribute('x2', (x0 + Math.cos(b.a) * b.l * p).toFixed(1)); b.el.setAttribute('y2', (y0 + Math.sin(b.a) * b.l * p).toFixed(1));
        b.el.style.opacity = p > 0.01 ? '' : 0;
      });
      var hp = E.inOut((t - 1300) / 1400);
      hand.setAttribute('transform', 'rotate(' + (hp * peak * 15).toFixed(2) + ' ' + C + ' ' + C + ')');
      hand.style.opacity = t > 1250 ? 1 : 0;
      arc.style.strokeDasharray = (hp * peak / 24).toFixed(4) + ' 1';
      return t < 3000;
    }
    var k = clock(set);
    set(-1);
    return { play: function () { if (RM) return set(1e6); k.play(); }, reset: function () { k.stop(); set(-1); } };
  };

  /* ---------- DiffCard: the year as one diff. A file header, then rows of code drawn as bars: added rows tinted,
     deleted rows struck and dimmed, in the ratio of the year's added to deleted lines. */
  GW.DiffCard = function (el, D) {
    var r = rng(hash(D.name + D.added)), rows = 13, addRatio = D.added / (D.added + D.removed), html = '';
    for (var i = 0; i < rows; i++) {
      var kind = i < 2 || i === rows - 1 ? 'ctx' : (r() < addRatio ? 'add' : 'del'), indent = [0, 1, 1, 2, 2, 3][Math.floor(r() * 6)];
      html += '<div class="gw-diffcard__row is-' + kind + '" style="--d:' + (300 + i * 70) + 'ms"><span class="gw-diffcard__n">' + (212 + i) + '</span><span class="gw-diffcard__s">' + (kind === 'add' ? '+' : kind === 'del' ? '−' : '') + '</span>' +
        '<span class="gw-diffcard__code" style="padding-left:' + indent * 14 + 'px">' +
        '<i style="width:' + (20 + r() * 40) + 'px"></i><i style="width:' + (30 + r() * 90) + 'px"></i>' + (r() < 0.6 ? '<i style="width:' + (14 + r() * 50) + 'px"></i>' : '') + '</span></div>';
    }
    el.querySelector('.gw-diffcard__body').innerHTML = html;
    return { play: function () { el.classList.add('is-in'); }, reset: function () { el.classList.remove('is-in'); } };
  };

  /* ---------- Log: `git log --oneline` scrolling behind a mask, the top word lit white wherever it appears. */
  GW.Log = function (el, D) {
    var word = (D.words[0] || { word: 'fix' }).word, r = rng(hash(D.name));
    var lines = (D.samples && D.samples.length ? D.samples : [word + ' login redirect loop', 'add retry to upload queue', word + ' flaky snapshot test', 'update deps', word + ' off-by-one in pager',
      'wip', 'add dark theme tokens', word + ' typo in readme', 'revert “add dark theme tokens”', word + ' race in build cache', 'add year picker', word + ' it for real this time']);
    function hex() { var s = ''; for (var i = 0; i < 7; i++) s += '0123456789abcdef'[Math.floor(r() * 16)]; return s; }
    var re = new RegExp('\\b(' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\b', 'gi');
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    var one = lines.map(function (l) { return '<li><span>' + hex() + '</span> ' + esc(l).replace(re, '<b>$1</b>') + '</li>'; }).join('');
    var ol = el.querySelector('ol'), step = 0, id = 0, n = lines.length, LH = 26;
    ol.innerHTML = one + one;
    function move(anim) { ol.style.transition = anim ? 'transform var(--dur-push) var(--ease-push)' : 'none'; ol.style.transform = 'translateY(' + (-step * LH) + 'px)'; }
    function tick() { step++; move(true); if (step >= n) setTimeout(function () { step = 0; move(false); }, 420); }
    return {
      play: function () { el.classList.add('is-in'); clearInterval(id); if (!RM) id = setInterval(tick, 1300); },
      reset: function () { el.classList.remove('is-in'); clearInterval(id); step = 0; move(false); }
    };
  };

  /* ---------- Graph: a commit graph that draws itself down the page, lanes branching and merging, HEAD in white. */
  GW.Graph = function (svg) {
    var paths = svg.querySelectorAll('path'), dots = svg.querySelectorAll('circle');
    return {
      play: function () { svg.classList.remove('is-in'); void svg.getBoundingClientRect(); svg.classList.add('is-in'); },
      reset: function () { svg.classList.remove('is-in'); }
    };
  };
})();
