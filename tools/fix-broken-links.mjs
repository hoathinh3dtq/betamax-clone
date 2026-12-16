import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const manifest = JSON.parse(await readFile('src/generated/manifest.json', 'utf8'));
const known = new Set(Object.keys(manifest.paths).map((p) => p.replace(/\/+$/, '') || '/'));
const dir = 'src/generated/routes';
const files = (await readdir(dir)).filter((f) => f.endsWith('.json'));
const ATTR = /\b(href|action|formaction)\s*=\s*(["'])(\/[^"']*)\2/gi;

function resolve(raw) {
  if (raw.startsWith('//')) return null; // protocol-relative external
  const [pathPart, ...rest] = raw.split(/(?=\?|#)/);
  let p = pathPart.replace(/\/+$/, '') || '/';
  if (known.has(p)) return null;
  let segs = p.split('/').filter(Boolean);
  if (segs.length && /^\d+$/.test(segs[segs.length - 1])) {
    segs.pop();
    p = '/' + segs.join('/');
    if (known.has(p)) return p + rest.join('');
  }
  while (segs.length) {
    segs.pop();
    const candidate = '/' + segs.join('/');
    if (known.has(candidate)) return candidate + rest.join('');
  }
  return '/' + rest.join('');
}

let changed = 0;
for (const file of files) {
  const path = join(dir, file);
  const route = JSON.parse(await readFile(path, 'utf8'));
  const newBody = (route.bodyHTML || '').replace(ATTR, (match, name, quote, value) => {
    const target = resolve(value);
    if (!target) return match;
    changed++;
    return `${name}=${quote}${target}${quote}`;
  });
  if (newBody !== route.bodyHTML) {
    route.bodyHTML = newBody;
    await writeFile(path, JSON.stringify(route), 'utf8');
  }
}
console.log(`broken local links remapped: ${changed}`);
