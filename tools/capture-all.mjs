import { chromium } from 'file:///C:/Users/Admin/Downloads/betamax/.opencode/skills/mimic/node_modules/playwright/index.mjs';
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { join } from 'node:path';

const origin = 'https://therighthairstyles.com';
const outDir = 'docs/research/raw-html';
await mkdir(outDir, { recursive: true });

const routes = (await readFile('docs/research/routes.txt', 'utf8'))
  .split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

function slugFor(route) {
  if (route === '/') return 'index';
  return route.replace(/^\/+|\/+$/g, '').replace(/\//g, '__');
}

const exists = async (p) => { try { await access(p); return true; } catch { return false; } };
const pending = [];
for (const route of routes) {
  const target = join(outDir, `${slugFor(route)}.html`);
  if (!(await exists(target))) pending.push({ route, target });
}
console.log(`routes=${routes.length} pending=${pending.length}`);

const failures = [];
const browser = await chromium.launch({ headless: true });
let done = 0;
let cursor = 0;

async function worker(id) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  while (true) {
    const idx = cursor++;
    if (idx >= pending.length) break;
    const { route, target } = pending[idx];
    let ok = false;
    for (let attempt = 0; attempt < 2 && !ok; attempt++) {
      try {
        await page.goto(origin + route, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.evaluate(() => document.fonts.ready).catch(() => {});
        await page.waitForTimeout(700);
        const html = await page.evaluate(() => {
          try { return document.documentElement.getHTML({ serializableShadowRoots: true }); }
          catch { return document.documentElement.outerHTML; }
        });
        await writeFile(target, html, 'utf8');
        ok = true;
      } catch (err) {
        if (attempt === 1) failures.push({ route, error: String(err.message).slice(0, 200) });
      }
    }
    done++;
    if (done % 100 === 0) console.log(`[w${id}] ${done}/${pending.length} (${route})`);
  }
  await page.close();
}

await Promise.all([0, 1, 2, 3].map((i) => worker(i)));
await browser.close();
await writeFile('docs/research/capture-failures.json', JSON.stringify(failures, null, 2), 'utf8');
console.log(`DONE captured=${done - failures.length} failed=${failures.length}`);
