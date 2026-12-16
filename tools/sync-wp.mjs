import { readFile, writeFile, mkdir, access, appendFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const ORIGIN = 'https://therighthairstyles.com';
const API = `${ORIGIN}/wp-json/wp/v2`;
const STATE = 'docs/research/wp-state.json';
const ROUTES = 'docs/research/routes.txt';
const RAW = 'docs/research/raw-html';
const exists = async (p) => { try { await access(p); return true; } catch { return false; } };

async function fetchChanged(type, after) {
  const url = new URL(`${API}/${type}`);
  url.searchParams.set('per_page', '100');
  url.searchParams.set('orderby', 'modified');
  url.searchParams.set('order', 'desc');
  url.searchParams.set('_fields', 'id,slug,modified,link,title');
  if (after) url.searchParams.set('modified_after', after);

  const first = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; clone-sync/1.0)' } });
  if (!first.ok) throw new Error(`${first.status} ${url}`);
  const pages = Number(first.headers.get('x-wp-totalpages') || 1);
  let items = await first.json();
  for (let p = 2; p <= pages; p++) {
    url.searchParams.set('page', String(p));
    const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; clone-sync/1.0)' } });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    items = items.concat(await res.json());
  }
  return items;
}

const state = (await exists(STATE)) ? JSON.parse(await readFile(STATE, 'utf8')) : null;
if (!state) {
  const posts = await fetchChanged('posts');
  const pages = await fetchChanged('pages');
  const modifiedBySlug = {};
  for (const item of [...posts, ...pages]) modifiedBySlug[item.slug] = item.modified;
  await writeFile(STATE, JSON.stringify({
    lastSync: new Date().toISOString(),
    modifiedBySlug,
  }, null, 2), 'utf8');
  console.log(`sync-wp: seeded ${Object.keys(modifiedBySlug).length} posts/pages. No capture on first run.`);
  process.exit(0);
}

const after = new Date(new Date(state.lastSync).getTime() - 60_000).toISOString();
const posts = await fetchChanged('posts', after);
const pages = await fetchChanged('pages', after);
const items = [...posts, ...pages];
console.log(`sync-wp: ${items.length} changed item(s) since ${state.lastSync}`);
if (!items.length) process.exit(0);

const knownRoutes = new Set((await readFile(ROUTES, 'utf8')).split(/\r?\n/).map((s) => s.trim()).filter(Boolean));
const newRoutes = [];
for (const item of items) {
  const route = `/${item.slug}/`;
  if (!knownRoutes.has(route)) newRoutes.push(route);
}

await mkdir(RAW, { recursive: true });
const slugFor = (route) => route === '/' ? 'index' : route.replace(/^\/+|\/+$/g, '').replace(/\//g, '__');
let chromium;
try { ({ chromium } = await import('playwright')); }
catch {
  ({ chromium } = await import('file:///C:/Users/Admin/Downloads/betamax/.opencode/skills/mimic/node_modules/playwright/index.mjs'));
}

const browser = await chromium.launch({ headless: true });
let cursor = 0;
const failures = [];
async function worker(id) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  while (true) {
    const i = cursor++;
    if (i >= items.length) break;
    const item = items[i];
    const target = `${RAW}/${slugFor(`/${item.slug}/`)}.html`;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await page.goto(`${ORIGIN}/${item.slug}/`, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.evaluate(() => document.fonts.ready).catch(() => {});
        await page.waitForTimeout(700);
        const html = await page.evaluate(() => {
          try { return document.documentElement.getHTML({ serializableShadowRoots: true }); }
          catch { return document.documentElement.outerHTML; }
        });
        await writeFile(target, html, 'utf8');
        break;
      } catch (err) {
        if (attempt === 1) failures.push({ slug: item.slug, error: String(err.message).slice(0, 200) });
      }
    }
  }
  await page.close();
}
await Promise.all([0, 1, 2, 3].map(worker));
await browser.close();
if (failures.length) console.error('sync-wp failures:', failures);

if (newRoutes.length) await appendFile(ROUTES, `\n${newRoutes.join('\n')}\n`, 'utf8');
state.lastSync = new Date().toISOString();
for (const item of items) state.modifiedBySlug[item.slug] = item.modified;
await writeFile(STATE, JSON.stringify(state, null, 2), 'utf8');

for (const script of ['scripts/slice-routes.mjs', 'tools/rewrite-links.mjs', 'tools/fix-broken-links.mjs']) {
  const r = spawnSync('node', [script], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`${script} failed`);
}
console.log('sync-wp: regenerated. Run `npm run build` and push to deploy.');
