/**
 * Re-checks every source cited in data/*.json against the live web.
 *
 *   node tools/check-sources.mjs             # check links and quotes
 *   node tools/check-sources.mjs --json out  # also write the full result
 *
 * Each source carries a short verbatim `quote`, the passage that supports the
 * entry. For every cited page this script reports:
 *   dead     404/410, or the host no longer exists       → exit code 1
 *   blocked  the site refuses automated readers or is down → warning only
 *   missing  the page loads but the quote is not in it   → warning only
 *            (pages rendered by JavaScript land here too)
 *   ok       the page loads and contains the quote
 */
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const PARALLEL = 8;

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-',
  lsquo: "'", rsquo: "'", ldquo: '"', rdquo: '"', hellip: '...', eacute: 'é', uuml: 'ü', ouml: 'ö', auml: 'ä' };

/** Reduce text to letters and digits so typography cannot cause a mismatch. */
export function normalise(text) {
  return text
    .replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\[nrt]/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m)
    .normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

/** True if every fragment of the quote (split at an ellipsis) is in the page. */
export function containsQuote(html, quote) {
  const visible = normalise(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' '));
  const withScripts = normalise(html.replace(/<[^>]+>/g, ' '));
  const parts = quote.split(/\s*(?:\[?(?:\.\.\.|…)\]?)\s*/).map(normalise).filter(p => p.length > 3);
  return parts.length > 0 && parts.every(p => visible.includes(p) || withScripts.includes(p));
}

export function classify(status, curlCode = 0) {
  if (status === 404 || status === 410 || curlCode === 6) return 'dead';
  if (status >= 200 && status < 300) return 'ok';
  return 'blocked';
}

/** Every object in the data that carries a `url`, with a readable location. */
export function collectSources(data, file) {
  const out = [];
  (function walk(node, where) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(n => walk(n, where));
    if (node.url) out.push({ where: `${file} · ${where}`, url: node.url, quote: node.quote });
    const here = node.titleEn || node.name || (node.source && node.label) || where;
    Object.values(node).forEach(n => walk(n, here));
  })(data, 'site');
  return out;
}

async function fetchPage(url, dir, n) {
  const file = path.join(dir, String(n));
  let status = 0, type = '', code = 0;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt) await new Promise(r => setTimeout(r, 4000));
    try {
      const { stdout } = await run('curl', ['-sSL', '--compressed', '-m', '40', '-A', UA,
        '-H', 'Accept-Language: en,zh;q=0.8,ja;q=0.6,de;q=0.4', '-H', 'Accept: text/html,application/pdf,*/*;q=0.8',
        '-o', file, '-w', '%{http_code} %{content_type}', url]);
      [status, type = ''] = [+stdout.split(' ')[0], stdout.split(' ').slice(1).join(' ')];
      code = 0;
    } catch (e) { status = 0; code = e.code; }
    if (classify(status, code) !== 'blocked') break;
  }
  let text = '';
  if (classify(status, code) === 'ok') {
    const bytes = await readFile(file).catch(() => Buffer.alloc(0));
    if (/pdf/i.test(type) || bytes.subarray(0, 5).toString() === '%PDF-') {
      text = await run('pdftotext', [file, '-'], { maxBuffer: 1 << 28 }).then(r => r.stdout, () => '');
    } else {
      const charset = (/charset=["']?([\w-]+)/i.exec(type) || /charset=["']?([\w-]+)/i.exec(bytes.subarray(0, 3000).toString('latin1')) || [])[1];
      try { text = new TextDecoder(charset || 'utf-8').decode(bytes); } catch { text = bytes.toString('utf8'); }
    }
  }
  return { status, code, text };
}

async function main() {
  const sources = [];
  for (const name of ['timeline', 'humanoid']) {
    sources.push(...collectSources(JSON.parse(await readFile(path.join(ROOT, 'data', `${name}.json`), 'utf8')), name));
  }
  const urls = [...new Set(sources.map(s => s.url))];
  const dir = await mkdtemp(path.join(tmpdir(), 'sources-'));
  const results = [];
  let next = 0;
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    while (next < urls.length) {
      const n = next++, url = urls[n];
      const page = await fetchPage(url, dir, n);
      for (const s of sources.filter(x => x.url === url)) {
        let verdict = classify(page.status, page.code);
        if (verdict === 'ok' && s.quote && !containsQuote(page.text, s.quote)) verdict = 'missing';
        results.push({ ...s, status: page.status, verdict });
      }
    }
  }));
  await rm(dir, { recursive: true, force: true });

  const by = v => results.filter(r => r.verdict === v);
  for (const v of ['dead', 'missing', 'blocked']) {
    by(v).forEach(r => console.log(`${v.padEnd(8)}${String(r.status).padEnd(5)}${r.where}\n             ${r.url}`));
  }
  console.log(`\n${results.length} citations, ${urls.length} pages: ` +
    ['ok', 'missing', 'blocked', 'dead'].map(v => `${by(v).length} ${v}`).join(', '));
  const at = process.argv.indexOf('--json');
  if (at > 0) await writeFile(process.argv[at + 1], JSON.stringify(results, null, 1));
  if (by('dead').length) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
