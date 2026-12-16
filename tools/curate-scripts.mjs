import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const dir = 'src/generated/routes';
const files = (await readdir(dir)).filter((f) => f.endsWith('.json'));
const dropUrl = /amplitude|cloudflareinsights|facebook|pinterest|googletagmanager|webvisor|metrika|lepopup/i;
const keepUrl = /wp-content\/themes|slick-carousel|jquery/i;
const dropInline = /amplitude|fbq|pinterest|gtag|googletagmanager|webvisor|metrika|ct\.pinterest|lepopup/i;

for (const file of files) {
  const p = join(dir, file);
  const route = JSON.parse(await readFile(p, 'utf8'));
  const before = (route.externalScripts || []).length;
  route.externalScripts = (route.externalScripts || []).filter(
    (s) => keepUrl.test(s.src) && !dropUrl.test(s.src),
  );
  const beforeInline = (route.deferredInline || []).length;
  route.deferredInline = (route.deferredInline || []).filter((code) => !dropInline.test(code));
  await writeFile(p, JSON.stringify(route), 'utf8');
  console.log(`${file}: scripts ${before}→${route.externalScripts.length}, inline ${beforeInline}→${route.deferredInline.length}`);
}
