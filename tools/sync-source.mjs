import { readFile, writeFile, mkdir, access, appendFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const ORIGIN = 'https://therighthairstyles.com';
const STATE = 'docs/research/sitemap-state.json';
const ROUTES = 'docs/research/routes.txt';
const RAW = 'docs/research/raw-html';

const exists = async (p) => { try { await access(p); return true; } catch { return false; } };

function parseSitemap(xml) {
  const out = [];
  const blocks = xml.match(/<url>[\s\S]*?<\/url>/g) || [];
  for (const b of blocks) {
    const loc = b.match(/<loc>([\s\S]*?)<\/loc>/)?.[1]?.trim();
    if (!loc) continue;
    let u;
    try { u = new URL(loc); } catch { continue; }
    if (u.origin !== ORIGIN) continue;
    const lastmod = b.match(/<lastmod>([\s\S]*?)<\/lastmod>/)?.[1]?.trim() || '';
    out.push({ path: u.pathname, lastmod });
  }
  return out;
}

async function collect(url, seen = new Set()) {
  if (seen.has(url)) return [];
  seen.add(url);
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; clone-sync/1.0)' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const xml = await res.text();
  if (/<sitemapindex/i.test(xml)) {
    const children = [...xml.matchAll(/<loc>([\s\S]*?)<\/loc>/g)].map((m) => m[1].trim());
    const rows = [];
    for (const child of children) rows.push(...(await collect(child, seen)));
    return rows;
  }
  return parseSitemap(xml);
}

const current = await collect(`${ORIGIN}/sitemap.xml`);
const state = (await exists(STATE))
  ? JSON.parse(await readFile(STATE, 'utf8'))
  : { entries: {} };

const fresh = {};
for (const r of current) fresh[r.path] = r.lastmod;
const firstRun = !state.entries || Object.keys(state.entries).length === 0;

if (firstRun) {
  state.entries = fresh;
  await mkdir('docs/research', { recursive: true });
  await writeFile(STATE, JSON.stringify(state, null, 2), 'utf8');
  console.log(`sync: seeded ${Object.keys(fresh).length} URLs from sitemap; no capture on first run.`);
  process.exit(0);
}

const changed = Object.keys(fresh).filter((p) => !state.entries[p] || state.entries[p] !== fresh[p]);
const knownRoutes = new Set((await readFile(ROUTES, 'utf8')).split(/\r?\n/).map((s) => s.trim()).filter(Boolean));
const newRoutes = changed.filter((p) => !knownRoutes.has(p));
const updated = changed.filter((p) => knownRoutes.has(p));
console.log(`sync: new=${newRoutes.length} updated=${updated.length}`);
if (!changed.length) process.exit(0);

// Capture new or changed pages with Playwright (4 workers, 2 retries).
let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  ({ chromium } = await import('file:///C:/Users/Admin/Downloads/betamax/.opencode/skills/mimic/node_modules/playwright/index.mjs'));
}
await mkdir(RAW, { recursive: true });
const slugFor = (route) => route === '/' ? 'index' : route.replace(/^\/+|\/+$/g, '').replace(/\//g, '__');
const browser = await chromium.launch({ headless: true });
let cursor = 0;
const failures = [];
async function worker(id) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  while (true) {
    const i = cursor++;
    if (i >= changed.length) break;
    const route = changed[i];
    const target = `${RAW}/${slugFor(route)}.html`;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await page.goto(ORIGIN + route, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.evaluate(() => document.fonts.ready).catch(() => {});
        await page.waitForTimeout(700);
        const html = await page.evaluate(() => {
          try { return document.documentElement.getHTML({ serializableShadowRoots: true }); }
          catch { return document.documentElement.outerHTML; }
        });
        await writeFile(target, html, 'utf8');
        break;
      } catch (err) {
        if (attempt === 1) failures.push({ route, error: String(err.message).slice(0, 200) });
      }
    }
  }
  await page.close();
}
await Promise.all([0, 1, 2, 3].map(worker));
await browser.close();
if (failures.length) console.error('sync failures:', failures);

if (newRoutes.length) await appendFile(ROUTES, `\n${newRoutes.join('\n')}\n`, 'utf8');
state.entries = fresh;
await writeFile(STATE, JSON.stringify(state, null, 2), 'utf8');

for (const script of [
  'scripts/slice-routes.mjs',
  'tools/rewrite-links.mjs',
  'tools/fix-broken-links.mjs',
]) {
  const r = spawnSync('node', [script], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`${script} failed`);
}
console.log('sync: content regenerated. Run `npm run build` then commit/push to deploy.');
