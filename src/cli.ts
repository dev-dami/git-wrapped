#!/usr/bin/env bun
// git-wrapped: your year in code as a story. Reads local git, your `gh` login, and Claude Code and Codex logs,
// all on this machine, then serves the story at localhost. Nothing is uploaded anywhere.
import { join, resolve } from 'node:path';
import { HOME, run, log } from './util';
import { findRepos, gitCommits } from './sources/git';
import { github } from './sources/github';
import { agents } from './sources/agents';
import { story } from './story';

const HELP = `git-wrapped: your year in code, as a story

  bunx github:dev-dami/git-wrapped [options]

  --year 2026          which year (default: this year)
  --scan ~/code        folders to search for git repos, comma separated (default: your home, 3 levels deep)
  --author a@x.com     your commit emails or names, comma separated (default: git config + GitHub noreply)
  --name Dami          the name the story greets
  --out wrapped.json   also write the data to a file
  --json               print the data and exit, no server
  --demo               skip collecting and play the demo data
  --spec story.json    play a story spec instead of collecting (see skills/wrapped-work-skill)
  --no-github --no-git --no-agents   skip a source
  --port 4174          port for the local server (default: any free port)
`;

const argv = process.argv.slice(2), opt: Record<string, string | true> = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]; if (!a.startsWith('--')) continue;
  const k = a.slice(2), v = argv[i + 1];
  opt[k] = v && !v.startsWith('--') ? (i++, v) : true;
}
if (opt.help || opt.h) { console.log(HELP); process.exit(0); }
const year = +(opt.year || new Date().getFullYear());
const list = (v: unknown) => (typeof v === 'string' ? v.split(',').map(s => s.trim()).filter(Boolean) : []);
const web = resolve(import.meta.dir, '..', 'web');

async function collect() {
  log(`Reading your ${year}…`);
  const gh = opt['no-github'] ? null : await github(year).catch(() => null);
  if (!opt['no-github'] && !gh) log('  github: skipped (run `gh auth login` to include it)');

  let local: Awaited<ReturnType<typeof gitCommits>> = [];
  if (!opt['no-git']) {
    const authors = new Set(list(opt.author).map(s => s.toLowerCase()));
    if (!authors.size) {
      for (const scope of ['--global', '--local']) { const e = (await run(['git', 'config', scope, 'user.email'])).trim(); if (e) authors.add(e.toLowerCase()); }
      if (gh) { authors.add(`${gh.id}+${gh.login}@users.noreply.github.com`.toLowerCase()); authors.add(`${gh.login}@users.noreply.github.com`.toLowerCase()); }
    }
    const roots = list(opt.scan).map(s => resolve(s.replace(/^~/, HOME)));
    const repos = (roots.length ? roots : [HOME]).flatMap(r => findRepos(r, 3));
    log(`  git: ${repos.length} repos, as ${[...authors].join(', ') || 'nobody (pass --author)'}`);
    if (authors.size) local = await gitCommits(repos, [...authors], year);
    log(`  git: ${local.length} commits`);
  }
  const ag = opt['no-agents'] ? [] : await agents(year);
  return story({ year, name: typeof opt.name === 'string' ? opt.name : undefined, local, gh, agents: ag });
}

const data = opt.demo ? await Bun.file(join(web, 'demo.json')).json()
  : typeof opt.spec === 'string' ? await Bun.file(resolve(opt.spec)).json()
  : await collect().catch(e => { log(String(e.message || e)); process.exit(1); });
const body = JSON.stringify(data, null, 1);
if (typeof opt.out === 'string') { await Bun.write(opt.out, body + '\n'); log(`Wrote ${opt.out}`); }
if (opt.json) { console.log(body); process.exit(0); }

const server = Bun.serve({
  port: typeof opt.port === 'string' ? +opt.port : 0, hostname: '127.0.0.1',
  async fetch(req) {
    const p = new URL(req.url).pathname;
    if (p === '/me.json') return new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    const f = Bun.file(join(web, p === '/' ? 'index.html' : decodeURIComponent(p).replace(/\.\.+/g, '')));
    return (await f.exists()) ? new Response(f) : new Response('not found', { status: 404 });
  }
});
const url = `http://127.0.0.1:${server.port}/?data=me.json`;
log(`\nYour ${year} is ready: ${url}\n(Ctrl+C to stop. The data never leaves this machine.)`);
if (!opt['no-open']) {
  const cmd = process.platform === 'darwin' ? ['open', url] : process.platform === 'win32' ? ['cmd', '/c', 'start', '', url] : ['xdg-open', url];
  try { Bun.spawn(cmd, { stdout: 'ignore', stderr: 'ignore' }); } catch { }
}
