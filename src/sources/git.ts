// Local git: every repo under the scan folders, commits by you in the year, with line counts and hours.
import { readdirSync } from 'node:fs';
import { join, basename, extname } from 'node:path';
import { run, pool } from '../util';

export type Commit = { sha: string; repo: string; date: string; hour: number; min: string; dow: string; subject: string; add: number; del: number; files: [string, number][]; coauthors: string[] };

export const LANG: Record<string, string> = {
  ts: 'TypeScript', tsx: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript', py: 'Python', rs: 'Rust', go: 'Go',
  rb: 'Ruby', java: 'Java', kt: 'Kotlin', swift: 'Swift', c: 'C', h: 'C', cc: 'C++', cpp: 'C++', hpp: 'C++', cs: 'C#', php: 'PHP', lua: 'Lua',
  sh: 'Shell', bash: 'Shell', zsh: 'Shell', css: 'CSS', scss: 'CSS', html: 'HTML', vue: 'Vue', svelte: 'Svelte', sql: 'SQL',
  sol: 'Solidity', zig: 'Zig', ex: 'Elixir', exs: 'Elixir', dart: 'Dart', scala: 'Scala', hs: 'Haskell', nix: 'Nix', ml: 'OCaml', jl: 'Julia'
};
const SKIP = /(^|\/)(node_modules|vendor|dist|build|\.next|target)\/|(\.lock|-lock\.json|\.min\.js|\.map|\.svg|\.snap)$/;
const IGNORE_DIR = new Set(['node_modules', 'Library', 'AppData', 'snap', 'go', 'miniconda3', 'anaconda3']);

export function findRepos(dir: string, depth: number): string[] {
  let ents; try { ents = readdirSync(dir, { withFileTypes: true }); } catch { return []; }
  if (ents.some(e => e.name === '.git')) return [dir];
  if (depth <= 0) return [];
  return ents.filter(e => e.isDirectory() && !e.name.startsWith('.') && !IGNORE_DIR.has(e.name)).flatMap(e => findRepos(join(dir, e.name), depth - 1));
}

export async function gitCommits(repos: string[], authors: string[], year: number): Promise<Commit[]> {
  const MARK = '\u001eC', esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const per = await pool([...new Set(repos)], 6, async repo => {
    const name = basename((await run(['git', 'rev-parse', '--show-toplevel'], repo)).trim() || repo);
    const out = await run(['git', 'log', '--all', '--no-merges', '--numstat', '--regexp-ignore-case', ...authors.map(a => '--author=' + esc(a)),
      `--since=${year}-01-01T00:00:00`, `--until=${year}-12-31T23:59:59`, `--pretty=format:${MARK}%H%x1f%ae%x1f%an%x1f%ad%x1f%s%x1f%b`, '--date=format:%Y-%m-%d %H:%M %a'], repo);
    const list: Commit[] = [];
    for (const chunk of out.split(MARK).slice(1)) {
      const [head, ...rest] = chunk.split('\n');
      const [sha, email, author, date, subject, body0] = head.split('\x1f');
      if (!authors.some(a => email.toLowerCase() === a || author.toLowerCase() === a)) continue;
      let add = 0, del = 0, body = body0 || ''; const files: [string, number][] = [];
      for (const line of rest) {
        const m = line.match(/^(\d+|-)\t(\d+|-)\t(.+)$/);
        if (!m) { body += '\n' + line; continue; }
        if (SKIP.test(m[3])) continue;
        const a = m[1] === '-' ? 0 : +m[1], d = m[2] === '-' ? 0 : +m[2];
        add += a; del += d; files.push([m[3], a + d]);
      }
      const coauthors = [...body.matchAll(/Co-authored-by:\s*([^<\n]+)</gi)].map(m => m[1].trim()).filter(n => !/claude|copilot|codex|bot\b/i.test(n));
      list.push({ sha, repo: name, date: date.slice(0, 10), hour: +date.slice(11, 13), min: date.slice(14, 16), dow: date.slice(17), subject, add, del, files, coauthors });
    }
    return list;
  });
  const seen = new Set<string>();
  return per.flat().filter(c => !seen.has(c.sha) && (seen.add(c.sha), true));
}

export const langOf = (f: string) => LANG[extname(f).slice(1).toLowerCase()];
