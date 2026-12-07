/* Git Wrapped: turns the collector's data (src/story.ts, see demo.json) into a story spec for story.js.
   Chapters: lime (volume), lilac (habits), coral (the work), lilac (the agents), lime to close. */
(function () {
  'use strict';
  var S = WrappedStory, n = S.n;
  function hour12(h) { return (h % 12 || 12) + (h < 12 ? ' am' : ' pm'); }

  S.adapter = function (D) {
    var R = D.repos, L = D.languages, top = R[0], W = D.words, G = D.github, A = D.agents;
    var unit = D.unit || 'commits', y = D.year, pct = Math.round(100 * top.commits / D.commits);
    var firstHash = D.first.sha || (S.hash(D.first.message + D.first.date) >>> 0).toString(16).padStart(8, '0').slice(0, 7);
    var sleeve = function (r) { return { name: r.name, sub: r.lang || '', value: r.commits, months: r.months || null }; };
    var P = [];

    /* ---- chapter 1: lime, the volume ---- */
    P.push({ type: 'intro', theme: 'lime', title: 'Hey ' + D.name + '.\nYour ' + y + ' in code\nis ready.', body: n(D.commits) + ' commits. ' + D.repoCount + ' repos. One year.\nLet’s go back through it.' });
    P.push({ type: 'count', theme: 'lime', praise: ['Solid', 'Steady', 'Prolific', 'Relentless'], value: D.commits, unit: 'commits pushed',
      caption: 'That’s **' + D.perDay + ' a day** across\n**' + D.activeDays + ' days** you showed up.' });
    P.push({ type: 'show', theme: 'lime', eyebrow: 'Your first commit of ' + y, date: D.first.date, time: D.first.time, command: 'git show ' + D.first.repo + '@{' + y + '-01-01}',
      id: firstHash, tag: 'first of ' + y, message: D.first.message, more: n(D.commits - 1) + ' more to go', caption: 'in **' + D.first.repo + '**. The year started small.' });
    P.push({ type: 'skyline', theme: 'lime', eyebrow: 'Your ' + y + ', one bar a day', title: 'Everything you shipped,\nstacked up.', year: y, days: D.calendar, seed: D.name,
      streak: D.streak, peak: { date: D.busiest.date, value: D.busiest.commits, unit: unit },
      caption: 'Your biggest day was **' + D.busiest.date + '**.\n**' + n(D.busiest.commits) + ' ' + unit + '**, one sitting.' });
    P.push({ type: 'count', theme: 'lime', art: 'blobs', label: 'Your longest streak, in days', value: D.streak.days, caption: '**' + D.streak.from + '** to **' + D.streak.to + '**.\nNot one day off.' });

    /* ---- chapter 2: lilac, the habits ---- */
    P.push({ type: 'statement', theme: 'lilac', title: 'You don’t just\nspeak one language.', body: 'You wrote in **' + D.languageCount + '** of them this year.' });
    P.push({ type: 'rank', theme: 'lilac', title: 'Your top languages', badge: 'TOP|5', items: L.map(function (l, i) { return { name: l.name, hint: i ? '' : l.share + '% of your code this year' }; }) });
    P.push({ type: 'dial', theme: 'lilac', label: 'Your peak hour', hours: D.hours, peak: D.peakHour,
      caption: (D.hoursFrom === 'both' ? 'You were at it most at' : 'You pushed most at') + ' **' + hour12(D.peakHour) + '**.\n' + (D.peakHour >= 21 || D.peakHour < 5 ? 'The night shift is yours.' : 'Right on schedule.') });
    P.push({ type: 'reveal', theme: 'lilac', eyebrow: 'Your coding type', name: D.persona.name, line: D.persona.line });

    /* ---- chapter 3: coral, the work ---- */
    P.push({ type: 'diff', theme: 'coral', title: D.files >= 100 ? 'You touched\n**' + n(D.files) + ' files** this year' : 'You moved\n**' + n(D.added + D.removed) + ' lines** this year',
      added: D.added, removed: D.removed, head: [y + '.diff', D.repoCount + ' repos'], labels: ['lines added', 'lines deleted'], seed: D.name,
      caption: D.removed > D.added * 0.4 ? 'Deleting code counts too.\nYou did plenty of it.' : 'You built far more than you broke.' });
    P.push({ type: 'covers', theme: 'coral', title: 'Your top repos', badge: 'TOP|5', items: R.map(sleeve), caption: '**' + top.name + '** got **' + pct + '%** of your commits.' });
    P.push({ type: 'card', theme: 'coral', eyebrow: 'Where you lived this year', name: top.name, cover: sleeve(top), lockup: [String(y), 'SHIPPED'], role: 'TOP REPO', score: 'NO. 1',
      front: [['Commits', top.commits], ['Days in it', top.activeDays]],
      back: [['Lines added', top.added], ['Lines removed', top.removed], ['Main language', top.lang], ['Share of year', pct + '%']] });
    if (W.length) P.push({ type: 'log', theme: 'coral', title: 'You wrote **“' + W[0].word + '”**\n**' + n(W[0].n) + ' times**', command: 'git log --oneline', highlight: W[0].word, lines: D.samples, seed: D.name,
      chips: W, caption: 'Your commit messages, by the numbers.' + (W.some(function (w) { return w.word === 'wip'; }) ? '\nWe won’t mention the **wip**s.' : '') });
    if (G && G.prs) P.push({ type: 'list', theme: 'coral', eyebrow: 'Pull requests you opened', value: G.prs, head: ['recently merged', G.login],
      items: (G.recent || []).map(function (r) { return { title: r.title, meta: '#' + r.number + ' in ' + r.repo, plus: r.additions, minus: r.deletions }; }),
      stats: [{ value: G.merged, label: 'merged' }, { value: G.reviews, label: 'reviews' }, { value: G.issues, label: 'issues' }],
      caption: G.merged >= G.prs * 0.6 ? 'Most of them made it in.' : 'Ship, review, repeat.' });

    /* ---- chapter 4: lilac, the agents ---- */
    if (A && A.prompts) {
      P.push({ type: 'bars', theme: 'lilac', eyebrow: 'You didn’t ship alone', title: 'You sent **' + n(A.prompts) + ' prompts**\nto your agents.', head: ['agents ' + y, n(A.sessions) + ' sessions'],
        rows: A.list.map(function (a) { return { name: a.name, value: a.sessions, detail: n(a.sessions) + ' sessions · ' + n(a.prompts) + ' prompts' }; }),
        foot: (A.subagents ? [{ value: A.subagents, label: 'subagents spun up', delay: 700 }] : []).concat([{ value: A.toolCalls, label: 'tool calls run', delay: 900 }]),
        caption: A.word ? 'Your favourite word to them:\n**“' + A.word + '”**.' : 'You set the direction. They typed.' });
      var big = A.tokens >= 1e10 ? 2 : A.tokens >= 2e6 ? 1 : 0, works = Math.round(A.tokens / 1.2e6);
      P.push({ type: 'count', theme: 'lilac', praise: ['Warming up', 'Busy', 'Heavy', 'Industrial'], value: Math.round(A.tokens / [1e3, 1e6, 1e9][big]), unit: ['thousand', 'million', 'billion'][big] + ' tokens', bright: true,
        caption: (works >= 2 ? 'That’s Shakespeare’s complete works,\n**' + n(works) + ' times over**.' : 'Read, thought and written\non your behalf.') + (A.models && A.models[0] ? '\nMostly on `' + A.models[0].name + '`.' : '') });
      if (A.tools && A.tools.length >= 3) P.push({ type: 'rank', theme: 'lilac', title: 'What your agents\nreached for',
        items: A.tools.map(function (t, i) { return { name: t.name, hint: i ? '' : n(t.n) + ' calls, ' + t.share + '% of all calls' }; }) });
    }

    /* ---- close: lime ---- */
    P.push({ type: 'share', theme: 'lime', cover: sleeve(top), foot: 'GIT ' + y,
      cols: [{ title: 'Top Languages', items: L.map(function (l) { return l.name; }) }, { title: 'Top Repos', items: R.map(function (r) { return r.name; }) }],
      stats: [{ label: 'Commits', value: D.commits }, A && A.prompts ? { label: 'Agent Prompts', value: A.prompts } : { label: 'Longest Streak', value: D.streak.days + ' days' }] });
    P.push({ type: 'outro', theme: 'lime', title: 'That’s a wrap\non ' + y + '.', body: 'Thanks for every commit, even the ones\ncalled **“fix”**. See you in the diff.' });

    return { title: 'Git Wrapped ' + y + ': ' + D.name, mark: 'git', pages: P };
  };

  S.load();
})();
