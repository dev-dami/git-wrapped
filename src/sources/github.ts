// GitHub, through your logged-in `gh` CLI: the contribution calendar, commits per repo per month, pull requests,
// reviews, issues, line counts from repo stats, and up to 500 commit messages with their local times.
import { run, pool, log } from '../util';
import type { Commit } from './git';

async function gh(args: string[]): Promise<any> {
  const out = await run(['gh', ...args]);
  try { return out ? JSON.parse(out) : null; } catch { return null; }
}
const gql = (query: string, vars: Record<string, string> = {}) =>
  gh(['api', 'graphql', '-f', 'query=' + query, ...Object.entries(vars).flatMap(([k, v]) => ['-F', `${k}=${v}`])]).then(r => r?.data ?? null);

export type GitHub = {
  login: string; name: string; id: number;
  totals: { commits: number; prs: number; reviews: number; issues: number; restricted: number; contributions: number; reposWithCommits: number; newRepos: number; merged: number };
  calendar: Record<string, number>;
  repos: { name: string; full: string; lang: string; commits: number; months: number[]; activeDays: number; added: number; removed: number; private: boolean }[];
  langs: Record<string, number>;
  prs: { title: string; number: number; repo: string; additions: number; deletions: number }[];
  commits: Commit[];
};

export async function github(year: number): Promise<GitHub | null> {
  const me = await gh(['api', 'user']);
  if (!me?.login) return null;
  const from = `${year}-01-01T00:00:00Z`, to = `${year}-12-31T23:59:59Z`;
  const main = await gql(`query($from:DateTime!,$to:DateTime!){viewer{contributionsCollection(from:$from,to:$to){
    totalCommitContributions totalPullRequestContributions totalPullRequestReviewContributions totalIssueContributions restrictedContributionsCount
    totalRepositoriesWithContributedCommits totalRepositoryContributions
    contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}
    commitContributionsByRepository(maxRepositories:100){repository{name nameWithOwner isPrivate primaryLanguage{name}} contributions{totalCount}}}}}`, { from, to });
  const cc = main?.viewer?.contributionsCollection;
  if (!cc) return null;

  const calendar: Record<string, number> = {};
  for (const w of cc.contributionCalendar.weeks) for (const d of w.contributionDays) if (d.contributionCount && d.date.startsWith(String(year))) calendar[d.date] = d.contributionCount;

  const repos = new Map<string, GitHub['repos'][number]>(), langs: Record<string, number> = {};
  for (const r of cc.commitContributionsByRepository) {
    const lang = r.repository.primaryLanguage?.name || 'Other', n = r.contributions.totalCount;
    repos.set(r.repository.nameWithOwner, { name: r.repository.name, full: r.repository.nameWithOwner, lang, commits: n, months: Array(12).fill(0), activeDays: 0, added: 0, removed: 0, private: r.repository.isPrivate });
    if (lang !== 'Other') langs[lang] = (langs[lang] || 0) + n;
  }

  // one query per month: commits and active days per repo, so covers and cards use real monthly counts
  await pool([...Array(12).keys()], 4, async m => {
    const end = new Date(Date.UTC(year, m + 1, 1) - 1000).toISOString();
    const d = await gql(`query($from:DateTime!,$to:DateTime!){viewer{contributionsCollection(from:$from,to:$to){
      commitContributionsByRepository(maxRepositories:25){repository{nameWithOwner} contributions(first:31){nodes{commitCount}}}}}}`,
      { from: new Date(Date.UTC(year, m, 1)).toISOString(), to: end });
    for (const r of d?.viewer?.contributionsCollection?.commitContributionsByRepository || []) {
      const x = repos.get(r.repository.nameWithOwner); if (!x) continue;
      x.months[m] = r.contributions.nodes.reduce((s: number, n: any) => s + n.commitCount, 0);
      x.activeDays += r.contributions.nodes.length;
    }
  });

  // lines added and removed, from each top repo's contributor stats (GitHub computes these lazily: retry a 202)
  const topRepos = [...repos.values()].sort((a, b) => b.commits - a.commits).slice(0, 12);
  const y0 = Date.UTC(year, 0, 1) / 1000, y1 = Date.UTC(year + 1, 0, 1) / 1000;
  await pool(topRepos, 4, async r => {
    for (let tries = 0; tries < 3; tries++) {
      const stats = await gh(['api', `repos/${r.full}/stats/contributors`]);
      if (Array.isArray(stats)) {
        const mine = stats.find((s: any) => s.author?.login?.toLowerCase() === me.login.toLowerCase());
        for (const w of mine?.weeks || []) if (w.w >= y0 && w.w < y1) { r.added += w.a; r.removed += w.d; }
        return;
      }
      await Bun.sleep(2500);
    }
  });

  const q = (s: string) => ['api', '-X', 'GET', 'search/issues', '-f', 'q=' + s, '-f', 'per_page=5', '-f', 'sort=updated'];
  const merged = await gh(q(`is:pr author:${me.login} is:merged merged:${year}-01-01..${year}-12-31`));
  const prs = await pool((merged?.items || []).slice(0, 5), 5, async (it: any) => {
    const repo = it.repository_url.split('/').slice(-2).join('/');
    const pr = await gh(['api', `repos/${repo}/pulls/${it.number}`]);
    return { title: it.title, number: it.number, repo: repo.split('/')[1], additions: pr?.additions || 0, deletions: pr?.deletions || 0 };
  });

  // commit messages with their author-local times (public repos only; five pages is plenty)
  const commits: Commit[] = [];
  for (const [order, pages] of [['asc', 1], ['desc', 5]] as const) for (let p = 1; p <= pages; p++) {
    const res = await gh(['api', '-X', 'GET', 'search/commits', '-f', `q=author:${me.login} author-date:${year}-01-01..${year}-12-31`, '-f', 'sort=author-date', '-f', 'order=' + order, '-f', 'per_page=100', '-f', 'page=' + p]);
    const items = res?.items || [];
    for (const it of items) {
      const d: string = it.commit.author.date, subject = String(it.commit.message).split('\n')[0];
      const dow = new Date(d.slice(0, 10) + 'T12:00:00Z').toUTCString().slice(0, 3);
      commits.push({ sha: it.sha, repo: it.repository.name, date: d.slice(0, 10), hour: +d.slice(11, 13), min: d.slice(14, 16), dow, subject, add: 0, del: 0, files: [], coauthors: [] });
    }
    if (items.length < 100) break;
  }
  log(`  github: ${cc.totalCommitContributions} commits, ${cc.totalPullRequestContributions} PRs, ${repos.size} repos, ${commits.length} messages`);
  return {
    login: me.login, name: me.name || me.login, id: me.id,
    totals: {
      commits: cc.totalCommitContributions, prs: cc.totalPullRequestContributions, reviews: cc.totalPullRequestReviewContributions, issues: cc.totalIssueContributions,
      restricted: cc.restrictedContributionsCount, contributions: cc.contributionCalendar.totalContributions, reposWithCommits: cc.totalRepositoriesWithContributedCommits,
      newRepos: cc.totalRepositoryContributions, merged: merged?.total_count || 0
    },
    calendar, repos: [...repos.values()], langs, prs, commits
  };
}
