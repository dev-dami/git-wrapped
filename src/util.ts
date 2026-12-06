// Small helpers shared by the sources.
export const HOME = process.env.HOME || process.env.USERPROFILE || '.';

/** Run a command; resolve stdout, or '' when it fails or is missing. */
export async function run(cmd: string[], cwd = '.'): Promise<string> {
  try {
    const p = Bun.spawn(cmd, { cwd, stdout: 'pipe', stderr: 'ignore', stdin: 'ignore' });
    const out = await new Response(p.stdout).text();
    return (await p.exited) === 0 ? out : '';
  } catch { return ''; }
}

/** Map over items with at most `n` running at once. */
export async function pool<T, R>(items: T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k]); }
  }));
  return out;
}

/** Stream a text file line by line without loading it whole (agent logs run to gigabytes). */
export async function* lines(path: string): AsyncGenerator<string> {
  const dec = new TextDecoder(); let rest = '';
  for await (const chunk of Bun.file(path).stream()) {
    const s = rest + dec.decode(chunk, { stream: true });
    let a = 0, b: number;
    while ((b = s.indexOf('\n', a)) !== -1) { yield s.slice(a, b); a = b + 1; }
    rest = s.slice(a);
  }
  if (rest) yield rest;
}

export const inc = (m: Record<string, number>, k: string, by = 1) => { m[k] = (m[k] || 0) + by; };
export const top = (m: Record<string, number>, n: number) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n);
export const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
export const log = (s: string) => process.stderr.write(s + '\n');
