// Coding agents: Claude Code (~/.claude/projects) and Codex (~/.codex/sessions). Logs can run to gigabytes, so lines
// are streamed and read with targeted regexes; only short prompt lines are JSON-parsed.
import { join, basename } from 'node:path';
import { existsSync } from 'node:fs';
import { HOME, lines, inc, pool, log } from '../util';

export type Agent = {
  name: string; sessions: number; subagents: number; prompts: number; toolCalls: number;
  tokens: { input: number; output: number; cacheRead: number; cacheWrite: number };
  models: Record<string, number>; tools: Record<string, number>; projects: Record<string, number>;
  days: Record<string, number>; hours: number[]; words: Record<string, number>; promptChars: number;
};
const blank = (name: string): Agent => ({ name, sessions: 0, subagents: 0, prompts: 0, toolCalls: 0, tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  models: {}, tools: {}, projects: {}, days: {}, hours: Array(24).fill(0), words: {}, promptChars: 0 });

const STOP = new Set('the and for you that this with are can not but all have what was its it\'s from just like they them then there your our out get use make also now one any how why who into dont don\'t i\'m im will would should could let lets want need see use using been more some when here only about over very does did done each make sure into than too way well keep same other still look good need yes okay ok'.split(' '));
function words(a: Agent, text: string) {
  for (const w of text.toLowerCase().match(/[a-z][a-z']{2,14}/g) || []) if (!STOP.has(w)) inc(a.words, w);
}
const num = (s: string, re: RegExp) => { const m = s.match(re); return m ? +m[1] : 0; };
// a timestamp's local date and hour: logs store UTC, the story speaks local time
function stamp(a: Agent, iso: string, prompt: boolean) {
  const d = new Date(iso); if (isNaN(+d)) return;
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  inc(a.days, day); if (prompt) a.hours[d.getHours()]++;
}

async function files(root: string, pattern: string) {
  if (!existsSync(root)) return [];
  return Array.fromAsync(new Bun.Glob(pattern).scan({ cwd: root, absolute: true }));
}

export async function claude(year: number, dir = join(HOME, '.claude', 'projects')): Promise<Agent | null> {
  const list = await files(dir, '**/*.jsonl');
  if (!list.length) return null;
  const a = blank('Claude Code'), Y = `"timestamp":"${year}-`;
  await pool(list, 8, async f => {
    const sub = f.includes('/subagents/'), seenMsg = new Set<string>();
    let inYear = false, project = '';
    for await (const l of lines(f)) {
      const ts = l.indexOf('"timestamp":"'); if (ts === -1) continue;
      if (!l.startsWith(Y, ts)) continue;
      inYear = true;
      if (!project) { const m = l.match(/"cwd":"([^"]+)"/); if (m) project = m[1] === HOME ? '~' : basename(m[1]); }
      if (l.includes('"type":"assistant"')) {
        const id = l.match(/"id":"(msg_[^"]+)"/)?.[1];
        if (id && !seenMsg.has(id)) {       // one message is logged once per content block; count its usage once
          seenMsg.add(id);
          const model = l.match(/"model":"([^"]+)"/)?.[1]; if (model && !model.startsWith('<')) inc(a.models, model);
          a.tokens.input += num(l, /"input_tokens":(\d+)/); a.tokens.output += num(l, /"output_tokens":(\d+)/);
          a.tokens.cacheRead += num(l, /"cache_read_input_tokens":(\d+)/); a.tokens.cacheWrite += num(l, /"cache_creation_input_tokens":(\d+)/);
        }
        for (const m of l.matchAll(/"type":"tool_use","id":"[^"]+","name":"([^"]+)"/g)) { inc(a.tools, m[1].startsWith('mcp__') ? 'MCP' : m[1]); a.toolCalls++; }
      } else if (!sub && l.includes('"type":"user"') && l.includes('"role":"user","content":"') && !l.includes('"isMeta":true') && !l.includes('"isSidechain":true')) {
        let o: any; try { o = JSON.parse(l); } catch { continue; }
        const text: string = o.message?.content;
        if (typeof text !== 'string' || /^\s*(<|\[Request interrupted|Caveat:|This session is being continued)/.test(text)) continue;
        a.prompts++; a.promptChars += text.length; stamp(a, o.timestamp, true);
        if (text.length < 600) words(a, text);     // longer ones are mostly pasted docs, not your words
      }
    }
    if (inYear) { if (sub) a.subagents++; else { a.sessions++; if (project) inc(a.projects, project); } }
  });
  return a.sessions || a.prompts ? a : null;
}

export async function codex(year: number, dir = join(HOME, '.codex', 'sessions')): Promise<Agent | null> {
  const list = (await files(dir, '**/*.jsonl')).filter(f => f.includes(`/${year}/`) || f.includes(`rollout-${year}`));
  if (!list.length) return null;
  const a = blank('Codex');
  await pool(list, 8, async f => {
    let project = '', model = '', usageRecords = 0, lastTotal = { input: 0, output: 0, cached: 0 };
    for await (const l of lines(f)) {
      if (!project && l.includes('"session_meta"')) { const m = l.match(/"cwd":"([^"]+)"/); if (m) project = basename(m[1]); }
      if (!model) { const m = l.match(/"model":"([^"]+)"/); if (m) model = m[1]; }
      if (l.includes('"type":"token_usage_record"')) {
        usageRecords++;
        const u = l.slice(l.indexOf('"usage":'));
        a.tokens.input += num(u, /"input_tokens":(\d+)/) - num(u, /"cached_input_tokens":(\d+)/);
        a.tokens.cacheRead += num(u, /"cached_input_tokens":(\d+)/); a.tokens.output += num(u, /"output_tokens":(\d+)/);
      } else if (l.includes('"type":"token_count"')) {          // older logs: running totals only
        const t = l.slice(l.indexOf('"total_token_usage"'));
        if (t.length > 20) lastTotal = { input: num(t, /"input_tokens":(\d+)/), output: num(t, /"output_tokens":(\d+)/), cached: num(t, /"cached_input_tokens":(\d+)/) };
      } else if (/"type":"(custom_tool_call|function_call)"/.test(l)) {
        const name = l.match(/"name":"([^"]+)"/)?.[1]; if (name) { inc(a.tools, name); a.toolCalls++; }
      } else if (l.includes('"type":"user_message"') || l.includes('"type":"UserMessage"')) {
        let o: any; try { o = JSON.parse(l); } catch { continue; }
        const p = o.payload, text: string = p?.message ?? p?.item?.content?.map((c: any) => c.text || '').join(' ') ?? '';
        if (!text || /^\s*</.test(text) || /asked you this through|<environment_context>/.test(text)) continue;
        a.prompts++; a.promptChars += text.length; stamp(a, o.timestamp, true);
        if (text.length < 600) words(a, text);
      }
      if (l.includes('"type":"task_started"')) { const ts = l.match(/"timestamp":"([^"]+)"/)?.[1]; if (ts) stamp(a, ts, false); }
    }
    if (!usageRecords) { a.tokens.input += lastTotal.input - lastTotal.cached; a.tokens.cacheRead += lastTotal.cached; a.tokens.output += lastTotal.output; }
    a.sessions++; if (project) inc(a.projects, project); if (model) inc(a.models, model);
  });
  return a;
}

export async function agents(year: number) {
  const [c, x] = await Promise.all([claude(year), codex(year)]);
  for (const a of [c, x]) if (a) log(`  ${a.name}: ${a.sessions} sessions, ${a.prompts} prompts, ${a.toolCalls} tool calls`);
  return [c, x].filter(Boolean) as Agent[];
}
