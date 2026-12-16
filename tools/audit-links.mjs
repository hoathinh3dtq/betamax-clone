import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const manifest = JSON.parse(await readFile('src/generated/manifest.json', 'utf8'));
const known = new Set(Object.keys(manifest.paths).map((p) => p.replace(/\/+$/, '') || '/'));
const dir = 'src/generated/routes';
const files = (await readdir(dir)).filter((f) => f.endsWith('.json'));

const missing = new Map();
let local = 0;
const re = /\b(?:href|action|formaction)\s*=\s*["'](\/[^"']*)["']/gi;

for (const file of files) {
  const route = JSON.parse(await readFile(join(dir, file), 'utf8'));
  for (const m of (route.bodyHTML || '').matchAll(re)) {
    const path = m[1].split(/[?#]/)[0].replace(/\/+$/, '') || '/';
    local++;
    if (!known.has(path)) missing.set(path, (missing.get(path) || 0) + 1);
  }
}

console.log(`local href/action attrs: ${local}`);
console.log(`distinct paths not built: ${missing.size}`);
console.log([...missing.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([p, n]) => `${n}\t${p}`).join('\n'));
