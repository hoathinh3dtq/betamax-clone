import { chromium } from 'file:///C:/Users/Admin/Downloads/betamax/.opencode/skills/mimic/node_modules/playwright/index.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const origin = 'https://therighthairstyles.com';
const routes = [
  ['/', 'index.html'],
  ['/10-best-jane-fonda-hairstyles/', '10-best-jane-fonda-hairstyles.html'],
  ['/category/celebrity-hairstyles/', 'category__celebrity-hairstyles.html'],
  ['/author/abby-burns/', 'author__abby-burns.html'],
];
const outDir = 'C:/Users/Admin/Downloads/betamax/clones/therighthairstyles-com/docs/research/raw-html';
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
for (const [route, name] of routes) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    await page.goto(origin + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2000);
    const html = await page.evaluate(() => {
      try { return document.documentElement.getHTML({ serializableShadowRoots: true }); }
      catch { return document.documentElement.outerHTML; }
    });
    await writeFile(`${outDir}/${name}`, html, 'utf8');
    console.log(`${name}\t${html.length} chars`);
  } catch (err) {
    console.error(`${name}\tFAILED: ${err.message}`);
  } finally {
    await page.close();
  }
}
await browser.close();
