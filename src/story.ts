// Turns the sources into the one JSON shape the web story plays (see web/demo.json).
import type { Commit } from './sources/git';
import { langOf } from './sources/git';
import type { GitHub } from './sources/github';
import type { Agent } from './sources/agents';
import { inc, top, sum } from './util';

const fmtDay = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const WORD_STOP = new Set(['the', 'a', 'an', 'to', 'and', 'of', 'in', 'for', 'on', 'with', 'from', 'is', 'it', 'at', 'by', 'as', 'be', 'into', 'up', 'out', 'when', 'so', 'not', 'that', 'this', 'its', 'co', 'authored', 'no', 'only', 'all', 'new', 'now', 'can', 'do', 'does', 'after', 'before', 'more', 'every', 'each', 'than', 'then', 'also', 'one', 'are', 'was', 'via', 'use', 'if', 'or', 'but', 'we', 'you', 'i', 'my', 'our', 'they', 'what', 'how']);

function streak(days: string[]) {
  let best = { len: 0, start: '', end: '' }, run: typeof best | null = null;
  for (const d of [...days].sort()) {
    const next = run && new Date(Date.parse(run.end + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10);
    run = run && next === d ? { start: run.start, end: d, len: run.len + 1 } : { start: d, end: d, len: 1 };
    if (run.len > best.len) best = run;
  }
  return best;
}

export function story(o: { year: number; name?: string; local: Commit[]; gh: GitHub | null; agents: Agent[] }) {
  const { year, local, gh, agents } = o;
  // every commit we can see with a message and a time: local git, plus GitHub search for what isn't cloned here
  const seen = new Set(local.map(c => c.sha));
  const all = [...local, ...(gh?.commits || []).filter(c => !seen.has(c.sha) && (seen.add(c.sha), true))]
    .sort((a, b) => (a.date + String(a.hour).padStart(2, '0') + a.min).localeCompare(b.date + String(b.hour).padStart(2, '0') + b.min));
  if (!all.length && !gh) throw new Error(`No commits found for ${year}. Pass --author or --scan, or log in with \`gh auth login\`.`);

  // the calendar: GitHub's contribution graph when there is one (it sees every machine), else local commits
  const localDays: Record<string, number> = {}; for (const c of local) inc(localDays, c.date);
  const calendar = gh && Object.keys(gh.calendar).length ? gh.calendar : localDays;
  const unit = calendar === localDays ? 'commits' : 'contributions';
  const dayKeys = Object.keys(calendar), busiest = top(calendar, 1)[0] || ['', 0], best = streak(dayKeys);
  const commits = Math.max(gh?.totals.commits || 0, local.length);

  // hours: commit times; with few of them, add agent prompts so the dial has a real shape
  const prompts = agents.reduce((h, a) => h.map((v, i) => v + a.hours[i]), Array(24).fill(0) as number[]);
  const ch = Array.from({ length: 24 }, (_, h) => all.filter(c => c.hour === h).length);
  const useBoth = sum(ch) < 150 && sum(prompts) > 0, hours = useBoth ? ch.map((v, i) => v + prompts[i]) : ch;
  const peakHour = hours.indexOf(Math.max(...hours));

  // repos: GitHub's per-repo commits, with local line counts and months where the repo is cloned here
  const byLocal: Record<string, { commits: number; add: number; del: number; days: Set<string>; months: number[]; langs: Record<string, number> }> = {};
  for (const c of local) {
    const r = byLocal[c.repo] ||= { commits: 0, add: 0, del: 0, days: new Set(), months: Array(12).fill(0), langs: {} };
    r.commits++; r.add += c.add; r.del += c.del; r.days.add(c.date); r.months[+c.date.slice(5, 7) - 1]++;
    for (const [f, n] of c.files) { const l = langOf(f); if (l) inc(r.langs, l, n); }
  }
  const repoMap: Record<string, any> = {};
  for (const r of gh?.repos || []) repoMap[r.name] = { name: r.name, commits: r.commits, added: r.added, removed: r.removed, activeDays: r.activeDays, months: r.months, lang: r.lang };
  for (const [name, r] of Object.entries(byLocal)) {
    const x = repoMap[name];
    const lang = (top(r.langs, 1)[0] || ['Other'])[0];
    if (!x) repoMap[name] = { name, commits: r.commits, added: r.add, removed: r.del, activeDays: r.days.size, months: r.months, lang };
    else if (r.commits >= x.commits) Object.assign(x, { commits: r.commits, added: r.add, removed: r.del, activeDays: r.days.size, months: r.months });
    else if (!x.added && !x.removed) Object.assign(x, { added: r.add, removed: r.del });
  }
  const repoList = Object.values(repoMap).sort((a: any, b: any) => b.commits - a.commits);

  // languages: lines you changed locally, plus GitHub commits weighted by each repo's main language
  const langs: Record<string, number> = {};
  const localLines = sum(local.map(c => c.add + c.del)) || 1, ghCommits = sum(Object.values(gh?.langs || {})) || 1;
  for (const r of Object.values(byLocal)) for (const [l, n] of Object.entries(r.langs)) inc(langs, l, n / localLines);
  for (const [l, n] of Object.entries(gh?.langs || {})) inc(langs, l, n / ghCommits);
  const langTotal = sum(Object.values(langs)) || 1;

  const added = sum(repoList.map((r: any) => r.added)), removed = sum(repoList.map((r: any) => r.removed));
  const files = new Set(local.flatMap(c => c.files.map(f => c.repo + '/' + f[0]))).size;

  const words: Record<string, number> = {};
  for (const c of all) for (const w of c.subject.toLowerCase().match(/[a-z']+/g) || []) if (!WORD_STOP.has(w) && w.length > 1) inc(words, w);
  const topWord = (top(words, 1)[0] || [''])[0];
  const samples = all.filter(c => topWord && new RegExp('\\b' + topWord + '\\b', 'i').test(c.subject)).slice(-8).map(c => c.subject.slice(0, 44));

  // the agents chapter
  const A = agents.map(a => ({ name: a.name, sessions: a.sessions, subagents: a.subagents, prompts: a.prompts, toolCalls: a.toolCalls,
    tokens: a.tokens.input + a.tokens.output + a.tokens.cacheRead + a.tokens.cacheWrite, output: a.tokens.output, days: Object.keys(a.days).length }));
  const tools: Record<string, number> = {}, models: Record<string, number> = {}, pwords: Record<string, number> = {}, projects: Record<string, number> = {};
  for (const a of agents) {
    for (const [k, v] of Object.entries(a.tools)) inc(tools, k === 'exec' || k === 'exec_command' || k === 'shell' ? 'Bash' : k, v);
    for (const [k, v] of Object.entries(a.models)) inc(models, k, v);
    for (const [k, v] of Object.entries(a.words)) inc(pwords, k, v);
    for (const [k, v] of Object.entries(a.projects)) inc(projects, k, v);
  }
  const toolTotal = sum(Object.values(tools)) || 1;
  const agentPrompts = sum(A.map(a => a.prompts)), agentSessions = sum(A.map(a => a.sessions));

  const n = all.length || 1, share = (f: (c: Commit) => boolean) => all.filter(f).length / n;
  const night = share(c => c.hour >= 22 || c.hour < 4), early = share(c => c.hour >= 5 && c.hour < 9), weekend = share(c => c.dow === 'Sat' || c.dow === 'Sun');
  const fixes = (words.fix || 0) + (words.fixes || 0) + (words.fixed || 0);
  const persona =
    agentSessions > 60 && agentPrompts > 200 ? { name: 'The Conductor', line: 'You set the tempo and the agents play. Your keyboard mostly types instructions now.' } :
    night > 0.3 ? { name: 'The Night Shipper', line: 'You do your best work after dark, when the build is quiet and nobody pings you.' } :
    early > 0.25 ? { name: 'The Early Pusher', line: 'Your code lands before most people find their coffee.' } :
    weekend > 0.3 ? { name: 'The Weekend Warrior', line: 'Saturday is just a Monday with better music.' } :
    fixes / n > 0.25 ? { name: 'The Fixer', line: 'Something breaks, you are already on it.' } :
    removed > added * 0.8 ? { name: 'The Gardener', line: 'You prune as much as you plant. Your codebase thanks you.' } :
    { name: 'The Steady Builder', line: 'Day in, day out, the work just ships.' };

  const first = all[0];
  return {
    year, name: o.name || (gh?.name || '').split(' ')[0] || 'you',
    commits, activeDays: dayKeys.length, perDay: +(commits / Math.max(1, dayKeys.length)).toFixed(1), unit,
    first: first ? { date: fmtDay(first.date), time: `${first.hour % 12 || 12}:${first.min} ${first.hour < 12 ? 'AM' : 'PM'}`, message: first.subject.slice(0, 64), repo: first.repo, sha: first.sha.slice(0, 7) }
      : { date: fmtDay(dayKeys.sort()[0]), time: '12:00 AM', message: 'the first one', repo: repoList[0]?.name || '', sha: '' },
    busiest: { date: fmtDay(busiest[0]), commits: busiest[1] },
    streak: { days: best.len, from: fmtDay(best.start), to: fmtDay(best.end) },
    calendar, hours, peakHour, hoursFrom: useBoth ? 'both' : 'commits',
    languages: top(langs, 5).map(([name, v]) => ({ name, share: Math.max(1, Math.round(100 * v / langTotal)) })),
    languageCount: new Set([...Object.keys(langs), ...(gh?.repos || []).map(r => r.lang).filter(l => l !== 'Other')]).size,
    added, removed, files, repoCount: Math.max(gh?.totals.reposWithCommits || 0, Object.keys(byLocal).length),
    repos: repoList.slice(0, 5),
    words: top(words, 5).map(([word, n]) => ({ word, n })),
    samples, persona,
    github: gh ? { login: gh.login, prs: Math.max(gh.totals.prs, gh.totals.merged), merged: gh.totals.merged, reviews: gh.totals.reviews, issues: gh.totals.issues, newRepos: gh.totals.newRepos, contributions: gh.totals.contributions, recent: gh.prs } : null,
    agents: A.length ? {
      list: A, sessions: agentSessions, subagents: sum(A.map(a => a.subagents)), prompts: agentPrompts,
      toolCalls: sum(A.map(a => a.toolCalls)), tokens: sum(A.map(a => a.tokens)), output: sum(A.map(a => a.output)),
      tools: top(tools, 5).map(([name, v]) => ({ name, n: v, share: Math.max(1, Math.round(100 * v / toolTotal)) })),
      models: top(models, 3).map(([name, v]) => ({ name, n: v })),
      word: (top(pwords, 1)[0] || [null])[0], projects: top(projects, 3).map(([name, v]) => ({ name, n: v }))
    } : null
  };
}
