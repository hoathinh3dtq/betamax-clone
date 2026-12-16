import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const HOST = /^(?:https?:)?\/\/(?:www\.)?therighthairstyles\.com(?=\/|$)/i;
const ATTR = /\b(href|action|formaction)\s*=\s*(["'])(.*?)\2/gi;

function localPath(raw) {
  const url = raw.trim().replace(/&amp;/g, '&');
  if (!HOST.test(url)) return null;
  const noHost = url.replace(HOST, '');
  const [pathPart, ...rest] = noHost.split(/(?=\?|#)/);
  let path = pathPart || '/';
  // Keep only same-site page paths, not admin/ajax/uploads/assets endpoints.
  if (/^\/(wp-admin|wp-json|wp-content|wp-includes|feed|comments)/i.test(path)) return null;
  path = path.replace(/\/+$/, '') || '/';
  const suffix = rest.join('');
  return path + suffix;
}

function rewrite(html) {
  return html.replace(ATTR, (match, name, quote, value) => {
    const local = localPath(value);
    return local === null ? match : `${name}=${quote}${local}${quote}`;
  });
}

function rewriteInline(code) {
  return code.replace(/(["'])(?:https?:)?\/\/(?:www\.)?therighthairstyles\.com(\/[^"']*)?\1/gi,
    (match, quote, path) => `${quote}${(path || '/').replace(/\/+$/, '') || '/'}${quote}`);
}

const dir = 'src/generated/routes';
const files = (await readdir(dir)).filter((f) => f.endsWith('.json'));
let totalLinks = 0;
let touched = 0;

for (const file of files) {
  const p = join(dir, file);
  const route = JSON.parse(await readFile(p, 'utf8'));
  let before = 0;
  const newBody = rewrite(route.bodyHTML || '');
  before += ((route.bodyHTML || '').match(ATTR) || []).filter((m) => HOST.test(m.replace(/^.*?=["']/, ''))).length;
  const newInline = (route.deferredInline || []).map(rewriteInline);
  if (newBody !== route.bodyHTML || newInline.some((c, i) => c !== route.deferredInline[i])) {
    route.bodyHTML = newBody;
    route.deferredInline = newInline;
    await writeFile(p, JSON.stringify(route), 'utf8');
    touched++;
  }
  totalLinks += before;
}

console.log(`files touched: ${touched}/${files.length}, rewritten href/action attrs: ${totalLinks}`);
