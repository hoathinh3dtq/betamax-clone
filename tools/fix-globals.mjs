import { readFile, writeFile } from 'node:fs/promises';

const file = 'src/app/globals.css';
let css = await readFile(file, 'utf8');

// Pull every @import to the top, regardless of surrounding whitespace/line endings.
const imports = [];
css = css.replace(/@import\s+url\([^)]+\);\s*/g, (line) => {
  imports.push(line.trim());
  return '';
});
css = [...new Set(imports)].join('\n') + '\n' + css;

// Relative asset from the plugin stylesheet -> absolute origin URL.
css = css.replace(
  /url\(\.\.\/\.\.\/assets\/images\/ajax-loader\.gif\)/g,
  'url(https://therighthairstyles.com/wp-content/plugins/theia-post-slider-premium/assets/images/ajax-loader.gif)',
);

await writeFile(file, css, 'utf8');
console.log(`imports moved: ${imports.length}, size: ${css.length}`);
