# git-wrapped

Your year in code, told as a Wrapped-style story: swipe through commits, streaks, a 3D skyline of every day you shipped, your peak hour, top repos, pull requests, and the work you handed to your coding agents.

```bash
bunx github:dev-dami/git-wrapped
```

It reads what's already on your machine, builds the story, and opens it at `127.0.0.1`. **Nothing is uploaded.** The data lives in memory until you stop the server, unless you pass `--out`.

## What it reads

| Source | Where | What it gives the story |
|---|---|---|
| GitHub | your `gh` login (`gh auth login`) | the contribution calendar, commits per repo per month, pull requests, reviews, issues, lines added and removed, and up to 600 public commit messages with their times |
| Local git | every repo under your home folder, 3 levels deep (`--scan` to change) | commits by you: times, messages, files and line counts, including private and unpushed work |
| Claude Code | `~/.claude/projects/**/*.jsonl` | sessions, subagents, prompts you typed, tool calls, tokens, models |
| Codex | `~/.codex/sessions/**/*.jsonl` | sessions, prompts, tool calls, tokens, models |

Each source is optional. A missing one is skipped, and its pages drop out of the story.

## Options

```
--year 2026          which year (default: this year)
--scan ~/code        folders to search for git repos, comma separated
--author a@x.com     your commit emails or names (default: git config + your GitHub noreply addresses)
--name Dami          the name the story greets
--out wrapped.json   also write the data to a file
--json               print the data and exit
--demo               play the invented demo data
--spec story.json    play any story spec instead of collecting
--no-github --no-git --no-agents   skip a source
--port 4174          fixed port for the local server
--no-open            don't open a browser
```

## The story

Four chapters, one key colour each:

1. **Lime, the volume:** a commit graph that draws itself, your commit count, your first commit as a `git show`, the year as a three.js skyline with one bar per day, and your longest streak.
2. **Lilac, the habits:** top languages, a 24-hour dial of when you work, and your coding type.
3. **Coral, the work:** the year as one diff, your top repos with cover art generated from each repo's months, a trading card for your top repo, your commit-message words in a scrolling `git log`, and your pull requests.
4. **Lilac, the agents:** prompts and sessions per agent, tokens, and the tools your agents reached for.

It closes on a share card.

## Files

| Path | What it is |
|---|---|
| `src/cli.ts` | the command: arguments, collecting, the local server |
| `src/sources/` | one reader per source: `git.ts`, `github.ts`, `agents.ts` |
| `src/story.ts` | merges the sources into the JSON the story plays |
| `web/story.js` | the story engine: plays a spec of pages, each one block (count, rank, skyline, card…) |
| `web/git.js` | the Git adapter: turns the collected data into a spec |
| `web/pieces.js`, `web/skyline.js` | the git-native components and the 3D calendar |
| `skills/wrapped-work-skill/` | an agent skill for composing a Wrapped from any work data, plus the 60 fps recorder |
| `web/w26/` | the Wrapped '26 Study design system (tokens, components and motion), vendored |

## Your own Wrapped, for any work

The story is composable: a spec is a list of pages, and each page is one block with its props. Write one for tickets, docs, meetings or sales, then play it:

```bash
bun src/cli.ts --spec skills/wrapped-work-skill/examples/work-year.json
```

The blocks, design rules and a recorder that renders smooth 60 fps video are in [`skills/wrapped-work-skill`](skills/wrapped-work-skill/SKILL.md).

To work on the story without collecting, run `bun src/cli.ts --demo`, or serve `web/` with any static server and open `index.html`.

## Credits

The visual language comes from the *Wrapped '26 Study* design system in `web/w26/`, an unofficial study of Spotify Wrapped 2026. This project is not affiliated with or endorsed by Spotify or GitHub.
