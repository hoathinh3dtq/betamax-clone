import fs from "node:fs";
import path from "node:path";

export interface ExternalScript {
  src: string;
  type: string;
  attrs: string;
}

export interface RouteData {
  slug: string;
  path: string;
  lang: string;
  title: string;
  description: string;
  ogImage: string;
  canonical: string;
  hasLoader: boolean;
  prePaint: string;
  preInline?: string[];
  inlineScriptTarget?: string;
  deferredInline: string[];
  externalScripts: ExternalScript[];
  bodyHTML: string;
}

const ROUTES_DIR = path.join(process.cwd(), "src/generated/routes");

export function slugArrToKey(slug?: string[]): string {
  if (!slug || slug.length === 0) return "index";
  return slug.join("__");
}

export function listRouteSlugs(): string[] {
  return fs
    .readdirSync(ROUTES_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""));
}

export function loadRoute(key: string): RouteData | null {
  const file = path.join(ROUTES_DIR, `${key}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8")) as RouteData;
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(amp|lt|gt|quot|#39|apos);/g, (m) => ENTITIES[m] ?? m);
}
